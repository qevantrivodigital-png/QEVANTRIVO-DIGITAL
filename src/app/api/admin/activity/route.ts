import { admin, json } from '@/lib/api';
import { query } from '@/lib/db';

export const GET = admin(async (req) => {
  const sp = req.nextUrl.searchParams; const size = 25; const page = Math.max(1, Number(sp.get('page')) || 1);
  const where: string[] = []; const v: unknown[] = [];
  const q = sp.get('q')?.trim(); if (q) { v.push(`%${q.replace(/[%_]/g, '')}%`); where.push(`text ILIKE $${v.length}`); }
  const from = sp.get('from'); if (from && /^\d{4}-\d{2}-\d{2}$/.test(from)) { v.push(from); where.push(`created_at >= $${v.length}::date`); }
  const to = sp.get('to'); if (to && /^\d{4}-\d{2}-\d{2}$/.test(to)) { v.push(to); where.push(`created_at < $${v.length}::date + 1`); }
  const W = where.length ? 'WHERE ' + where.join(' AND ') : '';
  const [items, [c]] = await Promise.all([
    query(`SELECT id, text, created_at FROM activity ${W} ORDER BY created_at DESC, id DESC LIMIT ${size} OFFSET ${(page - 1) * size}`, v),
    query<{ n: number }>(`SELECT count(*)::int AS n FROM activity ${W}`, v),
  ]);
  return json({ items, total: c.n, page, pageSize: size });
});
