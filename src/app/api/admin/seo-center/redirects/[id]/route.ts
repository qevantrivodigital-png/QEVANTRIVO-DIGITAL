import { admin, body, fail, intParam, json } from '@/lib/api';
import { one, query } from '@/lib/db';
import { audit } from '@/lib/cms';
import { redirectSchema } from '@/lib/seo-center';

export const PATCH = admin(async (req, { params, admin: me }) => {
  const id = intParam(params.id); const d = await body(req, redirectSchema); const cur = await one<any>('SELECT * FROM seo_redirects WHERE id=$1', [id]); if (!cur) return fail('Not found', 404);
  if (d.to_path.startsWith('/') && (await one(`SELECT 1 FROM seo_redirects WHERE from_path=$1 AND to_path=$2 AND id<>$3`, [d.to_path, d.from_path, id]))) return fail('This would create a redirect loop.', 422);
  await query(`UPDATE seo_redirects SET from_path=$2, to_path=$3, status=$4, enabled=$5, updated_at=now() WHERE id=$1`, [id, d.from_path, d.to_path, d.status, d.enabled]);
  await audit(me.email, 'Redirect Updated', 'redirect', String(id), { from: cur.from_path, to: cur.to_path, enabled: cur.enabled }, d); return json({ ok: true });
});
export const DELETE = admin(async (_req, { params, admin: me }) => {
  const id = intParam(params.id); const cur = await one<any>('SELECT * FROM seo_redirects WHERE id=$1', [id]); if (!cur) return fail('Not found', 404);
  await query('DELETE FROM seo_redirects WHERE id=$1', [id]); await audit(me.email, 'Redirect Deleted', 'redirect', String(id), { from: cur.from_path, to: cur.to_path }, undefined); return json({ ok: true });
});
