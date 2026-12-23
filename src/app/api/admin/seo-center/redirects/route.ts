import { admin, body, fail, json } from '@/lib/api';
import { one, query } from '@/lib/db';
import { audit } from '@/lib/cms';
import { redirectSchema } from '@/lib/seo-center';

export const GET = admin(async () => json({ items: await query(`SELECT id, from_path, to_path, status, enabled, hits, created_at FROM seo_redirects ORDER BY id DESC LIMIT 500`) }));
export const POST = admin(async (req, { admin: me }) => {
  const d = await body(req, redirectSchema);
  if (d.to_path.startsWith('/') && (await one(`SELECT 1 FROM seo_redirects WHERE from_path=$1 AND to_path=$2`, [d.to_path, d.from_path]))) return fail('This would create a redirect loop.', 422);
  const r = await one<any>(`INSERT INTO seo_redirects(from_path,to_path,status,enabled,created_by) VALUES ($1,$2,$3,$4,$5) RETURNING id`, [d.from_path, d.to_path, d.status, d.enabled, me.email]);
  await audit(me.email, 'Redirect Created', 'redirect', String(r.id), undefined, d); return json({ id: r.id }, 201);
});
