import { z } from 'zod';
import { account } from '@/lib/account-api';
import { body, fail, json } from '@/lib/api';
import { one, query } from '@/lib/db';
import { hit } from '@/lib/ratelimit';
import { LIVE_OFFER } from '@/lib/pricing-data';
import { applyOffer, discountLabel, fmtMoney } from '@/lib/pricing-math';
import { addMsg, effectiveSlug, priceText, saveConv, summaryText, svcDef } from '@/lib/assistant-data';
import { resolveConv } from '@/lib/assistant-session';
import { notifyAdmin, notifyClient } from '@/lib/portal';
import { randomBytes } from 'crypto';

const schema = z.object({ name: z.string().trim().min(2, 'Please enter your name').max(120), phone: z.string().trim().max(30).regex(/^[+()\-\d\s]*$/, 'Phone may only contain digits, spaces and + ( ) -').optional().transform((v) => v || null), consent: z.literal(true, { message: 'Please agree to be contacted.' }) });

// Identity comes from the verified session; the plan, offer and requirements come from the stored conversation, never the request body.
export const POST = account(async (req, { client }) => {
  const d = await body(req, schema);
  if (!(await hit(`aireg:${client.id}`, 6, 3600)).allowed) return fail('Too many requests. Please try again later.', 429);
  const c = await resolveConv(client, false); if (!c) return fail('Conversation not found.', 404);
  if (c.registration_id) return fail('This project is already registered.', 409);
  if (c.status === 'escalated') return fail('A project manager is reviewing this conversation.', 409);
  if (c.step !== 'ready') return fail('Please choose a package first.', 422);
  let plan: any = null, offer: any = null, custom: any = null, title = '', snap: string | null = null, slug = effectiveSlug(c);
  if (c.requirements._custom_offer) {
    custom = await one<any>(`SELECT id, title, price::float8 AS price, currency FROM ai_custom_offers WHERE id=$1 AND conversation_id=$2 AND status='Approved' AND (valid_until IS NULL OR valid_until >= CURRENT_DATE)`, [c.requirements._custom_offer, c.id]);
    if (!custom) return fail('This custom offer is no longer available.', 404);
    title = `Custom offer: ${custom.title}`; snap = custom.price != null ? fmtMoney(custom.price, custom.currency) : null;
  } else if (c.selected_plan_id) {
    plan = await one<any>(`SELECT id, service_slug, name, price::float8 AS price, currency, billing FROM pricing_plans WHERE id=$1 AND status='published'`, [c.selected_plan_id]);
    if (!plan) return fail('This package is no longer available.', 404);
    if (c.selected_offer_id) {
      offer = await one<any>(`SELECT id, title, service_slug, plan_id, discount_type, discount_value::float8 AS discount_value FROM offers WHERE id=$1 AND ${LIVE_OFFER}`, [c.selected_offer_id]);
      if (!offer) return fail('This offer has expired or is no longer available.', 404);
      if ((offer.plan_id && offer.plan_id !== plan.id) || (offer.service_slug && offer.service_slug !== plan.service_slug)) return fail('This offer does not apply to the selected package.', 422);
    }
    const linked = offer && offer.plan_id === plan.id; const { final } = applyOffer(plan.price, linked ? offer : null);
    title = [plan.name, offer && `Offer: ${offer.title}`].filter(Boolean).join(' — ');
    snap = linked && final !== plan.price ? `${priceText({ ...plan, price: final })} (was ${priceText(plan)}, ${discountLabel(offer)})` : priceText(plan); slug = plan.service_slug;
  } else if (c.requirements._quote) { title = `Custom quote — ${svcDef(c.service)?.title ?? 'Project'}`; }
  else return fail('Please choose a package first.', 422);
  const reqText = `[AI Project Assistant]\n${summaryText(c)}`;
  const ref = 'PL-' + randomBytes(4).toString('hex').toUpperCase().slice(0, 6);
  let id: number;
  try {
    const row = await one<{ id: number }>(`INSERT INTO plan_registrations(reference, account_id, plan_id, offer_id, item_title, service_slug, price_snapshot, name, email, phone, requirements, conversation_id) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING id`,
      [ref, client.id, plan?.id ?? null, offer?.id ?? null, title, slug, snap, d.name, client.email, d.phone, reqText, c.id]);
    id = row!.id;
  } catch (e: any) { if (e.code === '23505') return fail('This project is already registered.', 409); throw e; }
  await query('UPDATE ai_conversations SET registration_id=$2, status=$3, account_id=$4, updated_at=now() WHERE id=$1', [c.id, id, 'completed', client.id]);
  await addMsg(c.id, 'system', `Registration confirmed. Reference ${ref}.`, { kind: 'registered', reference: ref });
  await notifyAdmin('New project registration via AI Assistant', `${d.name} registered: ${title} (${ref}).`, '/admin/plan-requests');
  await notifyClient(client.id, 'Project registered', `${title} (${ref}). Our team will contact you soon.`, '/account/projects');
  return json({ reference: ref }, 201);
});
