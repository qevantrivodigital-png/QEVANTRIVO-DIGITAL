import { z } from 'zod';
import { admin, body, fail, intParam, json } from '@/lib/api';
import { one } from '@/lib/db';
import { addMsg, getConvById } from '@/lib/assistant-data';
import { notifyClient } from '@/lib/portal';
import { fmtMoney } from '@/lib/pricing-math';

const customOfferSchema = z.object({
  title: z.string().trim().min(2, 'Title is required').max(120), description: z.string().trim().max(1500).default(''),
  price: z.number().min(0).max(1e9).nullable(), currency: z.string().trim().toUpperCase().length(3, 'Currency must be a 3-letter code'),
  delivery_days: z.number().int().min(1).max(1500).nullable(), valid_until: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use a valid date').nullable(),
  status: z.enum(['Draft', 'Approved']),
}).refine((o) => o.status !== 'Approved' || o.price != null, { message: 'A price is required to approve and send an offer.', path: ['price'] });

export const POST = admin(async (req, { params }) => {
  const d = await body(req, customOfferSchema); const c = await getConvById(intParam(params.id)); if (!c) return fail('Not found', 404);
  const esc = await one<any>(`SELECT id FROM ai_escalations WHERE conversation_id=$1 ORDER BY id DESC LIMIT 1`, [c.id]);
  const o = await one<any>(`INSERT INTO ai_custom_offers(conversation_id, escalation_id, account_id, title, description, price, currency, delivery_days, valid_until, status) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id`,
    [c.id, esc?.id ?? null, c.account_id, d.title, d.description, d.price, d.currency, d.delivery_days, d.valid_until, d.status]);
  if (d.status === 'Approved') {
    await addMsg(c.id, 'admin', `A custom offer has been approved for you: ${d.title} — ${fmtMoney(d.price, d.currency)}${d.valid_until ? ` (valid until ${d.valid_until})` : ''}.`, { kind: 'custom_offer', id: o.id });
    if (c.account_id) await notifyClient(c.account_id, 'Custom offer approved', `${d.title}: ${fmtMoney(d.price, d.currency)}`, '/');
  }
  return json({ id: o.id }, 201);
});
