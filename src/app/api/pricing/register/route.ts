import { account } from '@/lib/account-api';
import { body, fail, json } from '@/lib/api';
import { one } from '@/lib/db';
import { hit } from '@/lib/ratelimit';
import { registerSchema } from '@/lib/pricing-schema';
import { LIVE_OFFER } from '@/lib/pricing-data';
import { applyOffer, discountLabel, fmtMoney, BILLING_SUFFIX } from '@/lib/pricing-math';
import { notifyAdmin, notifyClient } from '@/lib/portal';
import { randomBytes } from 'crypto';

// Identity (account + email) always comes from the verified session, never from the request body.
export const POST = account(async (req, { client }) => {
  const d = await body(req, registerSchema);
  if (!(await hit(`planreg:${client.id}`, 8, 3600)).allowed) return fail('Too many requests. Please try again later.', 429);
  const plan = d.plan_id ? await one<any>(`SELECT id, service_slug, name, price::float8 AS price, currency, billing FROM pricing_plans WHERE id=$1 AND status='published'`, [d.plan_id]) : null;
  if (d.plan_id && !plan) return fail('This plan is no longer available.', 404);
  const offer = d.offer_id ? await one<any>(`SELECT id, title, service_slug, plan_id, discount_type, discount_value::float8 AS discount_value, code FROM offers WHERE id=$1 AND ${LIVE_OFFER}`, [d.offer_id]) : null;
  if (d.offer_id && !offer) return fail('This offer has expired or is no longer available.', 404);
  if (plan && offer && ((offer.plan_id && offer.plan_id !== plan.id) || (offer.service_slug && offer.service_slug !== plan.service_slug))) return fail('This offer does not apply to the selected plan.', 422);
  const target = plan ?? (offer.plan_id ? await one<any>(`SELECT id, service_slug, name, price::float8 AS price, currency, billing FROM pricing_plans WHERE id=$1 AND status='published'`, [offer.plan_id]) : null);
  const planId = plan?.id ?? target?.id ?? null;
  let snap: string | null = null; const title = [target?.name, offer && `Offer: ${offer.title}`].filter(Boolean).join(' — ') || offer.title;
  if (target) { const { final } = applyOffer(target.price, offer); snap = offer && final !== target.price ? `${fmtMoney(final, target.currency)}${BILLING_SUFFIX[target.billing]} (was ${fmtMoney(target.price, target.currency)}, ${discountLabel(offer)})` : `${fmtMoney(target.price, target.currency)}${BILLING_SUFFIX[target.billing]}`; }
  else if (offer) snap = discountLabel(offer);
  const ref = 'PL-' + randomBytes(4).toString('hex').toUpperCase().slice(0, 6);
  try {
    await one(`INSERT INTO plan_registrations(reference, account_id, plan_id, offer_id, item_title, service_slug, price_snapshot, name, email, phone, requirements) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING id`,
      [ref, client.id, planId, offer?.id ?? null, title, target?.service_slug ?? offer?.service_slug ?? null, snap, d.name, client.email, d.phone, d.requirements]);
  } catch (e: any) { if (e.code === '23505') return fail('You already have an open request for this. We will be in touch soon.', 409); throw e; }
  await notifyAdmin('New plan / offer request', `${d.name} registered for ${title}.`, '/admin/plan-requests');
  await notifyClient(client.id, 'Request received', `${title} (${ref}). Our team will contact you soon.`, '/account/projects');
  return json({ reference: ref }, 201);
});
