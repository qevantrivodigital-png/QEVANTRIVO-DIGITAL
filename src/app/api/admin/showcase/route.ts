import { revalidatePath } from 'next/cache';
import { admin, body, json } from '@/lib/api';
import { query } from '@/lib/db';
import { showcaseSchema } from '@/lib/showcase-schema';
import { saveShowcase } from '@/lib/showcase-admin';

export const GET = admin(async () => {
  const items = await query(`
    SELECT p.id, p.slug, p.title, p.category, p.status, p.featured, p.thumb_image_id, p.cover_image_id, p.views, p.updated_at,
           (SELECT count(*)::int FROM showcase_registrations r WHERE r.project_id=p.id) AS registrations,
           (SELECT count(*)::int FROM showcase_registrations r WHERE r.project_id=p.id AND r.status='Completed') AS completed,
           (SELECT count(*)::int FROM showcase_reviews v WHERE v.project_id=p.id AND v.status='approved' AND v.published) AS reviews,
           (SELECT round(avg(v.rating)::numeric,1)::float FROM showcase_reviews v WHERE v.project_id=p.id AND v.status='approved' AND v.published) AS rating
    FROM showcase_projects p ORDER BY p.created_at DESC`);
  return json({ items });
});

export const POST = admin(async (req) => {
  const d = await body(req, showcaseSchema);
  const id = await saveShowcase(null, d);
  revalidatePath('/projects'); revalidatePath('/sitemap.xml');
  return json({ id }, 201);
});
