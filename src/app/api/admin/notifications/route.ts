import { z } from 'zod';
import { admin, body, json } from '@/lib/api';
import { query } from '@/lib/db';

// GET            -> latest 15 (bell dropdown, unchanged contract)
// GET ?all=1     -> paginated full list for the Notifications page (?filter=inquiry|registration|review|client|system, ?unread=1)
export const GET = admin(async (req, { admin: me }) => {
  if (!me.notify_new_inquiry) return json({ items: [], unread: 0, total: 0 });
  const sp = req.nextUrl.searchParams;
  if (sp.get('all') !== '1') {
    const items = await query('SELECT * FROM notifications ORDER BY created_at DESC LIMIT 15');
    const [{ n }] = await query<{ n: number }>('SELECT count(*)::int AS n FROM notifications WHERE NOT read');
    return json({ items, unread: n });
  }
  const size = 20; const page = Math.max(1, Number(sp.get('page')) || 1);
  const where: string[] = [];
  const f = sp.get('filter');
  const map: Record<string, string> = { inquiry: `link LIKE '/admin/inquiries%'`, registration: `link LIKE '/admin/registrations%'`, review: `link LIKE '/admin/reviews%'`, client: `title ILIKE 'New client%'`, system: `(title NOT ILIKE 'New client%' AND (link IS NULL OR (link NOT LIKE '/admin/inquiries%' AND link NOT LIKE '/admin/registrations%' AND link NOT LIKE '/admin/reviews%')))` };
  if (f && map[f]) where.push(map[f]);
  if (sp.get('unread') === '1') where.push('NOT read');
  const W = where.length ? 'WHERE ' + where.join(' AND ') : '';
  const [items, [c], [u]] = await Promise.all([
    query(`SELECT * FROM notifications ${W} ORDER BY created_at DESC, id DESC LIMIT ${size} OFFSET ${(page - 1) * size}`),
    query<{ n: number }>(`SELECT count(*)::int AS n FROM notifications ${W}`),
    query<{ n: number }>('SELECT count(*)::int AS n FROM notifications WHERE NOT read'),
  ]);
  return json({ items, total: c.n, unread: u.n, page, pageSize: size });
});

export const POST = admin(async (req) => {
  const d = await body(req, z.union([z.object({ markAllRead: z.literal(true) }), z.object({ markRead: z.number().int().positive(), read: z.boolean().default(true) })]));
  if ('markAllRead' in d) await query('UPDATE notifications SET read=TRUE');
  else await query('UPDATE notifications SET read=$1 WHERE id=$2', [d.read, d.markRead]);
  return json({ ok: true });
});
