import { z } from 'zod';
import { fail, json } from '@/lib/api';
import { member } from '@/lib/team-api';
import { query } from '@/lib/db';
export const GET = member(async (req, { me }) => {
  const all = req.nextUrl.searchParams.get('all') === '1';
  const rows = await query(`SELECT id, title, body, link, kind, read, created_at FROM team_notifications WHERE account_id=$1 ${all ? '' : 'AND NOT read'} ORDER BY created_at DESC LIMIT ${all ? 100 : 15}`, [me.id]);
  const n = await query('SELECT count(*)::int AS n FROM team_notifications WHERE account_id=$1 AND NOT read', [me.id]);
  return json({ rows, unread: n[0].n });
});
export const POST = member(async (req, { me }) => {
  const p = z.object({ id: z.number().int().optional(), all: z.boolean().optional() }).safeParse(await req.json().catch(() => null)); if (!p.success) return fail('Invalid request.', 422);
  if (p.data.all) await query('UPDATE team_notifications SET read=true WHERE account_id=$1', [me.id]);
  else if (p.data.id) await query('UPDATE team_notifications SET read=true WHERE id=$1 AND account_id=$2', [p.data.id, me.id]);
  return json({ ok: true });
});
