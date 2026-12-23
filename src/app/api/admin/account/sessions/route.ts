import { z } from 'zod';
import { admin, body, json } from '@/lib/api';
import { query } from '@/lib/db';

export const GET = admin(async (_r, { admin: me }) => {
  const rows = await query('SELECT id, ip, user_agent, created_at, expires_at FROM sessions WHERE admin_id=$1 AND expires_at>now() ORDER BY created_at DESC', [me.id]);
  return json({ items: rows.map((r) => ({ ...r, current: r.id === me.sessionId })) });
});
// Revoke one session by id, or all other sessions with { all: true }
export const DELETE = admin(async (req, { admin: me }) => {
  const d = await body(req, z.object({ id: z.number().int().optional(), all: z.boolean().optional() }));
  if (d.all) await query('DELETE FROM sessions WHERE admin_id=$1 AND id<>$2', [me.id, me.sessionId]);
  else if (d.id) await query('DELETE FROM sessions WHERE admin_id=$1 AND id=$2 AND id<>$3', [me.id, d.id, me.sessionId]);
  return json({ ok: true });
});
