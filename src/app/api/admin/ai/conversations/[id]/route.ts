import { z } from 'zod';
import { admin, body, fail, intParam, json } from '@/lib/api';
import { one, query } from '@/lib/db';
import { addMsg, getConvById, summaryLines } from '@/lib/assistant-data';
import { notifyClient } from '@/lib/portal';

export const GET = admin(async (_r, { params }) => {
  const c = await getConvById(intParam(params.id)); if (!c) return fail('Not found', 404);
  const [client, messages, escalations, offers, reg, recPlan] = await Promise.all([
    c.account_id ? one<any>('SELECT id, name, email FROM client_accounts WHERE id=$1', [c.account_id]) : null,
    query<any>('SELECT id, sender, content, meta, created_at FROM ai_messages WHERE conversation_id=$1 ORDER BY id', [c.id]),
    query<any>('SELECT id, reason, status, admin_response, created_at FROM ai_escalations WHERE conversation_id=$1 ORDER BY id DESC', [c.id]),
    query<any>(`SELECT id, title, description, price::float8 AS price, currency, delivery_days, to_char(valid_until,'YYYY-MM-DD') AS valid_until, status, admin_response, created_at FROM ai_custom_offers WHERE conversation_id=$1 ORDER BY id DESC`, [c.id]),
    c.registration_id ? one<any>('SELECT id, reference, status, item_title, price_snapshot FROM plan_registrations WHERE id=$1', [c.registration_id]) : null,
    c.recommended_plan_id ? one<any>('SELECT name FROM pricing_plans WHERE id=$1', [c.recommended_plan_id]) : null,
  ]);
  const sel = c.selected_plan_id ? await one<any>('SELECT name FROM pricing_plans WHERE id=$1', [c.selected_plan_id]) : null;
  const offer = c.selected_offer_id ? await one<any>('SELECT title FROM offers WHERE id=$1', [c.selected_offer_id]) : null;
  return json({ conversation: { id: c.id, status: c.status, mode: c.mode, step: c.step, service: c.service, created_at: c.created_at, updated_at: c.updated_at, summary: summaryLines(c), recommended: recPlan?.name ?? null, selected: sel?.name ?? null, offer: offer?.title ?? null }, client, messages, escalations, offers, registration: reg });
});

const act = z.discriminatedUnion('action', [
  z.object({ action: z.literal('reply'), text: z.string().trim().min(1, 'Write a message').max(2000) }),
  z.object({ action: z.literal('takeover') }), z.object({ action: z.literal('release') }),
  z.object({ action: z.literal('resolve'), response: z.string().trim().max(1000).optional() }),
]);
export const POST = admin(async (req, { params }) => {
  const a = await body(req, act); const c = await getConvById(intParam(params.id)); if (!c) return fail('Not found', 404);
  const note = (t: string, link = '/') => c.account_id && notifyClient(c.account_id, 'Message from QEVANTRIVO', t.slice(0, 140), link);
  if (a.action === 'takeover' || a.action === 'reply') {
    if (c.status === 'resolved' || c.status === 'completed') return fail('This conversation is closed.', 409);
    if (c.mode !== 'admin') { await query(`UPDATE ai_conversations SET mode='admin', updated_at=now() WHERE id=$1`, [c.id]); await addMsg(c.id, 'system', 'A QEVANTRIVO team member has joined this conversation.'); }
    await query(`UPDATE ai_escalations SET status='In Progress', updated_at=now() WHERE conversation_id=$1 AND status='Open'`, [c.id]);
    if (a.action === 'reply') { await addMsg(c.id, 'admin', a.text); await note(a.text); }
  } else if (a.action === 'release') {
    if (c.status === 'escalated') return fail('Resolve the escalation first.', 409);
    await query(`UPDATE ai_conversations SET mode='ai', updated_at=now() WHERE id=$1`, [c.id]);
  } else {
    await query(`UPDATE ai_escalations SET status='Resolved', admin_response=COALESCE($2, admin_response), updated_at=now() WHERE conversation_id=$1 AND status<>'Resolved'`, [c.id, a.response ?? null]);
    await query(`UPDATE ai_conversations SET status=CASE WHEN registration_id IS NULL THEN 'resolved' ELSE status END, mode='ai', updated_at=now() WHERE id=$1`, [c.id]);
    if (a.response) await addMsg(c.id, 'admin', a.response);
    await addMsg(c.id, 'system', 'This conversation has been marked as resolved.');
    await note(a.response || 'Your request has been resolved.');
  }
  return json({ ok: true });
});
