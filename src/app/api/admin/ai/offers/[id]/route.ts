import { z } from 'zod';
import { admin, body, fail, intParam, json } from '@/lib/api';
import { one, query } from '@/lib/db';
import { addMsg } from '@/lib/assistant-data';
import { notifyClient } from '@/lib/portal';
import { fmtMoney } from '@/lib/pricing-math';

const schema = z.object({ status: z.enum(['Draft', 'Approved', 'Rejected']), admin_response: z.string().trim().max(1000).optional() });
export const PATCH = admin(async (req, { params }) => {
  const d = await body(req, schema); const o = await one<any>(`SELECT id, conversation_id, account_id, title, price::float8 AS price, currency, status FROM ai_custom_offers WHERE id=$1`, [intParam(params.id)]); if (!o) return fail('Not found', 404);
  if (d.status === 'Approved' && o.price == null) return fail('A price is required to approve an offer.', 422);
  await query(`UPDATE ai_custom_offers SET status=$2, admin_response=COALESCE($3, admin_response), updated_at=now() WHERE id=$1`, [o.id, d.status, d.admin_response ?? null]);
  if (d.status !== o.status) {
    if (d.status === 'Approved') { await addMsg(o.conversation_id, 'admin', `A custom offer has been approved for you: ${o.title} — ${fmtMoney(o.price, o.currency)}.`, { kind: 'custom_offer', id: o.id }); if (o.account_id) await notifyClient(o.account_id, 'Custom offer approved', o.title, '/'); }
    if (d.status === 'Rejected') { await addMsg(o.conversation_id, 'admin', d.admin_response || 'We are unable to approve a custom offer for this request right now. Our team will follow up with the available options.'); if (o.account_id) await notifyClient(o.account_id, 'Custom offer update', 'Our team has replied about your custom offer request.', '/'); }
  }
  return json({ ok: true });
});
