import { z } from 'zod';
import { admin, body, json, fail } from '@/lib/api';
import { one, query, logActivity } from '@/lib/db';
import { draftSummary } from '@/lib/workforce-ai';
export const GET = admin(async (req) => {
  const rid = Number(req.nextUrl.searchParams.get('registration_id')) || null;
  return json({ rows: await query(`SELECT s.id, s.registration_id, s.body, s.status, s.generated_by, s.created_at, s.published_at, sp.title, r.reference FROM project_summaries s JOIN showcase_registrations r ON r.id=s.registration_id JOIN showcase_projects sp ON sp.id=r.project_id
    WHERE ($1::int IS NULL OR s.registration_id=$1) AND s.status<>'Discarded' ORDER BY s.created_at DESC LIMIT 60`, [rid]) });
});
export const POST = admin(async (req) => {
  const { registration_id } = await body(req, z.object({ registration_id: z.number().int().positive() }));
  if (!(await one('SELECT 1 AS x FROM showcase_registrations WHERE id=$1', [registration_id]))) return fail('Project not found.', 404);
  const s = await draftSummary(registration_id); if (!s) return fail('Project not found.', 404);
  await logActivity(`AI progress summary drafted for registration #${registration_id}`); return json({ ok: true, ...s }, 201);
});
