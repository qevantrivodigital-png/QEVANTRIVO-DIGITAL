import { z } from 'zod';
import { admin, body, fail, intParam, json } from '@/lib/api';
import { one, logActivity } from '@/lib/db';
import { notifyClient } from '@/lib/portal';

// Payment is recorded manually by an admin (no payment provider is connected). Marking paid is an explicit, logged action.
export const PATCH = admin(async (req, { params, admin: me }) => {
  const id = intParam(params.id);
  const d = await body(req, z.object({ status: z.enum(['Pending', 'Paid', 'Cancelled']), payment_note: z.string().trim().max(300).optional().transform((v) => v || null) }));
  const inv = await one<any>(`UPDATE invoices SET status=$1, paid_at = CASE WHEN $1='Paid' THEN coalesce(paid_at, now()) ELSE NULL END, payment_note=$2 WHERE id=$3 RETURNING number, account_id`, [d.status, d.payment_note, id]);
  if (!inv) return fail('Not found', 404);
  if (d.status === 'Paid') await notifyClient(inv.account_id, 'Payment received', `${inv.number} was marked as paid.`, '/account/invoices');
  await logActivity(`Invoice ${inv.number} set to ${d.status} by ${me.name || 'admin'}`);
  return json({ ok: true });
});
