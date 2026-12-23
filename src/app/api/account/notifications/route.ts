import { z } from 'zod';
import { account } from '@/lib/account-api';
import { body, json } from '@/lib/api';
import { query } from '@/lib/db';

export const GET = account(async (req, { client }) => {
  const all = req.nextUrl.searchParams.get('all') === '1';
  const [items, [c]] = await Promise.all([
    query(`SELECT id, title, body, link, read, created_at FROM client_notifications WHERE account_id=$1 ORDER BY created_at DESC LIMIT ${all ? 100 : 8}`, [client.id]),
    query<{ n: number }>('SELECT count(*)::int AS n FROM client_notifications WHERE account_id=$1 AND NOT read', [client.id]),
  ]);
  return json({ items, unread: c.n });
});
export const POST = account(async (req, { client }) => {
  const d = await body(req, z.object({ markAllRead: z.boolean().optional(), markRead: z.number().int().optional() }));
  if (d.markAllRead) await query('UPDATE client_notifications SET read=TRUE WHERE account_id=$1', [client.id]);
  else if (d.markRead) await query('UPDATE client_notifications SET read=TRUE WHERE id=$1 AND account_id=$2', [d.markRead, client.id]);
  return json({ ok: true });
});
