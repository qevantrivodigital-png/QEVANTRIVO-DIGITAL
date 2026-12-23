import { admin, json } from '@/lib/api';
import { query } from '@/lib/db';
import { getSetting } from '@/lib/settings';
import { imageSize } from '@/lib/image-info';
import { USAGE } from '@/lib/media-usage';

export const GET = admin(async (req) => {
  const sp = req.nextUrl.searchParams; const size = 24; const page = Math.max(1, Number(sp.get('page')) || 1);
  const where: string[] = []; const v: unknown[] = [];
  const type = sp.get('type'); if (type && ['image/png', 'image/jpeg', 'image/webp'].includes(type)) { v.push(type); where.push(`m.mime=$${v.length}`); }
  if (sp.get('unused') === '1') where.push(`cardinality(${USAGE}) = 0`);
  const q = sp.get('q')?.trim().toLowerCase();
  const alts = await getSetting<Record<string, string>>('media_alt', {}); const names = await getSetting<Record<string, string>>('media_names', {});
  if (q) { const ids = Array.from(new Set([...Object.entries(alts), ...Object.entries(names)].filter(([, a]) => a.toLowerCase().includes(q)).map(([id]) => id))); v.push(`${q.replace(/[%_]/g, '')}%`); v.push(ids); where.push(`(m.id::text ILIKE $${v.length - 1} OR m.id = ANY($${v.length}::uuid[]))`); }
  const W = where.length ? 'WHERE ' + where.join(' AND ') : '';
  const [rows, [c]] = await Promise.all([
    query(`SELECT m.id, m.mime, octet_length(m.data)::int AS size, m.created_at, ${USAGE} AS usage, substring(m.data from 1 for 65536) AS head FROM media m ${W} ORDER BY m.created_at DESC LIMIT ${size} OFFSET ${(page - 1) * size}`, v),
    query<{ n: number }>(`SELECT count(*)::int AS n FROM media m ${W}`, v),
  ]);
  const items = rows.map((r: any) => { const d = imageSize(r.head); const { head, ...rest } = r; return { ...rest, width: d?.w ?? null, height: d?.h ?? null, alt: alts[r.id] ?? '', name: names[r.id] ?? '' }; });
  return json({ items, total: c.n, page, pageSize: size });
});
