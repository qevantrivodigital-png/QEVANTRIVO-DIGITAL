import { admin, json } from '@/lib/api';
import { query } from '@/lib/db';

export const GET = admin(async (req) => {
  const u = new URL(req.url); const q = (u.searchParams.get('q') ?? '').trim().slice(0, 80); const service = u.searchParams.get('service') ?? ''; const status = u.searchParams.get('status') ?? '';
  const page = Math.max(1, Number(u.searchParams.get('page')) || 1); const size = 15; const p: unknown[] = []; const w: string[] = [];
  if (service) { p.push(service); w.push(`c.service=$${p.length}`); }
  if (status === 'abandoned') w.push(`c.status='active' AND c.updated_at <= now() - interval '24 hours'`);
  else if (['active', 'completed', 'escalated', 'resolved'].includes(status)) { p.push(status); w.push(`c.status=$${p.length}`); }
  if (q) { p.push(`%${q}%`); w.push(`(a.name ILIKE $${p.length} OR a.email ILIKE $${p.length} OR c.requirements::text ILIKE $${p.length} OR EXISTS (SELECT 1 FROM ai_messages m WHERE m.conversation_id=c.id AND m.content ILIKE $${p.length}) OR c.id::text = ${'$' + p.length}::text)`); }
  const where = w.length ? 'WHERE ' + w.join(' AND ') : '';
  const [{ n }] = await query<any>(`SELECT count(*)::int AS n FROM ai_conversations c LEFT JOIN client_accounts a ON a.id=c.account_id ${where}`, p);
  const items = await query<any>(`SELECT c.id, c.service, c.status, c.mode, c.step, c.updated_at, c.created_at, a.name AS client_name, a.email AS client_email, r.reference,
    (SELECT count(*)::int FROM ai_messages m WHERE m.conversation_id=c.id) AS messages, (SELECT status FROM ai_escalations e WHERE e.conversation_id=c.id ORDER BY id DESC LIMIT 1) AS escalation
    FROM ai_conversations c LEFT JOIN client_accounts a ON a.id=c.account_id LEFT JOIN plan_registrations r ON r.id=c.registration_id ${where}
    ORDER BY (c.status='escalated') DESC, c.updated_at DESC LIMIT ${size} OFFSET ${(page - 1) * size}`, p);
  return json({ items, total: n, page, pages: Math.max(1, Math.ceil(n / size)) });
});
