import { z } from 'zod';
import { admin, body, fail, json } from '@/lib/api';
import { getSetting, setSetting } from '@/lib/settings';
import { one, query, logActivity } from '@/lib/db';
import { USAGE } from '@/lib/media-usage';
import { audit } from '@/lib/cms';

const UUID = /^[0-9a-f-]{36}$/i;

export const PATCH = admin(async (req, { params, admin: me }) => {
  if (!UUID.test(params.id)) return fail('Invalid id', 400);
  const d = await body(req, z.object({ alt: z.string().trim().max(200).optional(), name: z.string().trim().max(120).regex(/^[^<>\u0000-\u001f]*$/, 'Name contains invalid characters').optional() }).refine((v) => v.alt !== undefined || v.name !== undefined, 'Nothing to update'));
  if (!(await one('SELECT 1 FROM media WHERE id=$1', [params.id]))) return fail('Not found', 404);
  for (const [key, val] of [['media_alt', d.alt], ['media_names', d.name]] as const) {
    if (val === undefined) continue; const m = await getSetting<Record<string, string>>(key, {});
    if (val) m[params.id] = val; else delete m[params.id]; await setSetting(key, m);
  }
  await audit(me.email, d.name !== undefined ? 'Media Renamed' : 'Media Alt Text Changed', 'media', params.id, undefined, d);
  return json({ ok: true });
});

// Deletes only files that nothing references (the FKs would otherwise null out or cascade into live content).
export const DELETE = admin(async (_r, { params, admin: me }) => {
  if (!UUID.test(params.id)) return fail('Invalid id', 400);
  const rows = await query(`DELETE FROM media m WHERE m.id=$1 AND cardinality(${USAGE}) = 0 RETURNING id`, [params.id]);
  if (!rows.length) return fail('This file is in use (or does not exist) and cannot be deleted.', 409);
  for (const key of ['media_alt', 'media_names']) { const m = await getSetting<Record<string, string>>(key, {}); if (m[params.id]) { delete m[params.id]; await setSetting(key, m); } }
  await logActivity('Media file deleted'); await audit(me.email, 'Media Deleted', 'media', params.id);
  return json({ ok: true });
});
