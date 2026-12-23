import { admin, fail, intParam, json } from '@/lib/api';
import { one, query, logActivity } from '@/lib/db';
import { saveTeamFile } from '@/lib/hub';

/** Final handover files. Stored now, released to the client only when the project is marked Completed. */
export const POST = admin(async (req, { params }) => {
  const id = intParam(params.id);
  if (!(await one('SELECT 1 AS x FROM showcase_registrations WHERE id=$1', [id]))) return fail('Not found', 404);
  const file = (await req.formData().catch(() => null))?.get('file');
  if (!(file instanceof File) || !file.size) return fail('No file received.', 400);
  if (((await one<{ n: number }>('SELECT count(*)::int AS n FROM registration_files WHERE registration_id=$1 AND is_final', [id]))?.n ?? 0) >= 20) return fail('Final files limit reached (20).', 422);
  const r = await saveTeamFile(id, file, 'Delivery', true); if ('error' in r) return fail(r.error, r.status);
  await logActivity(`Final file added to registration #${id}`);
  return json({ id: r.id }, 201);
});
export const DELETE = admin(async (req, { params }) => {
  const id = intParam(params.id); const f = req.nextUrl.searchParams.get('file') ?? '';
  if (!/^[0-9a-f-]{36}$/i.test(f)) return fail('Bad file id', 400);
  const r = await query('DELETE FROM registration_files WHERE id=$1 AND registration_id=$2 AND is_final RETURNING id', [f, id]);
  return r.length ? json({ ok: true }) : fail('Not found', 404);
});
