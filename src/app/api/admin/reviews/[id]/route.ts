import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { admin, body, fail, intParam, json } from '@/lib/api';
import { query, logActivity } from '@/lib/db';

export const PATCH = admin(async (req, { params }) => {
  const id = intParam(params.id);
  const d = await body(req, z.object({
    status: z.enum(['pending', 'approved', 'rejected']).optional(), published: z.boolean().optional(),
    title: z.string().trim().min(3).max(120).optional(), body: z.string().trim().min(10).max(3000).optional(), display_name: z.string().trim().min(2).max(80).optional(),
  }));
  // A review can only be public while approved; rejecting or returning to pending always unpublishes it.
  const r = await query<{ slug: string }>(
    `UPDATE showcase_reviews v SET status=coalesce($1,v.status), title=coalesce($2,v.title), body=coalesce($3,v.body), display_name=coalesce($4,v.display_name), updated_at=now(),
       published = CASE WHEN coalesce($1,v.status) <> 'approved' THEN FALSE ELSE coalesce($5, v.published) END
     FROM showcase_projects p WHERE v.id=$6 AND p.id=v.project_id RETURNING p.slug`,
    [d.status ?? null, d.title ?? null, d.body ?? null, d.display_name ?? null, d.published ?? null, id]);
  if (!r[0]) return fail('Not found', 404);
  await logActivity(`Review #${id} updated${d.status ? ` (${d.status})` : ''}`);
  revalidatePath(`/projects/${r[0].slug}`); revalidatePath('/projects');
  return json({ ok: true });
});

export const DELETE = admin(async (_r, { params }) => {
  const r = await query<{ slug: string }>('DELETE FROM showcase_reviews v USING showcase_projects p WHERE v.id=$1 AND p.id=v.project_id RETURNING p.slug', [intParam(params.id)]);
  if (r[0]) revalidatePath(`/projects/${r[0].slug}`);
  return json({ ok: true });
});
