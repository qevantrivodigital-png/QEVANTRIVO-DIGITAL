import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { admin, body, fail, intParam, json } from '@/lib/api';
import { query, logActivity } from '@/lib/db';
import { showcaseSchema } from '@/lib/showcase-schema';
import { getShowcaseForEdit, saveShowcase } from '@/lib/showcase-admin';
import { cleanupMedia } from '@/lib/media-cleanup';

const refresh = (slug?: string) => { revalidatePath('/projects'); revalidatePath('/sitemap.xml'); if (slug) revalidatePath(`/projects/${slug}`); };

export const GET = admin(async (_r, { params }) => {
  const item = await getShowcaseForEdit(intParam(params.id));
  return item ? json({ item }) : fail('Not found', 404);
});

export const PUT = admin(async (req, { params }) => {
  const id = intParam(params.id);
  const d = await body(req, showcaseSchema);
  await saveShowcase(id, d); refresh(d.slug);
  return json({ id });
});

export const PATCH = admin(async (req, { params }) => {
  const id = intParam(params.id);
  const d = await body(req, z.object({ status: z.enum(['draft', 'published', 'archived']).optional(), featured: z.boolean().optional() }));
  const r = await query<{ slug: string; title: string }>(
    `UPDATE showcase_projects SET status=coalesce($1,status), featured=coalesce($2,featured), updated_at=now(),
       published_at = CASE WHEN $1='published' AND published_at IS NULL THEN now() ELSE published_at END WHERE id=$3 RETURNING slug, title`, [d.status ?? null, d.featured ?? null, id]);
  if (!r[0]) return fail('Not found', 404);
  if (d.status) await logActivity(`Showcase project "${r[0].title}" set to ${d.status}`);
  refresh(r[0].slug);
  return json({ ok: true });
});

export const DELETE = admin(async (req, { params }) => {
  const id = intParam(params.id);
  if (req.nextUrl.searchParams.get('confirm') !== 'yes') return fail('Deletion must be confirmed explicitly.', 400);
  const imgs = await query<{ id: string }>(`SELECT cover_image_id AS id FROM showcase_projects WHERE id=$1 UNION SELECT thumb_image_id FROM showcase_projects WHERE id=$1 UNION SELECT logo_image_id FROM showcase_projects WHERE id=$1 UNION SELECT image_id FROM showcase_gallery WHERE project_id=$1`, [id]);
  const r = await query<{ slug: string; title: string }>('DELETE FROM showcase_projects WHERE id=$1 RETURNING slug, title', [id]).catch((e) => {
    if (e?.code === '23503') return null; throw e;
  });
  if (r === null) return fail('This project has client registrations and cannot be deleted. Archive it instead.', 409);
  if (r[0]) { await logActivity(`Showcase project "${r[0].title}" deleted`); await cleanupMedia(imgs.map((x) => x.id)); refresh(r[0].slug); }
  return json({ ok: true });
});
