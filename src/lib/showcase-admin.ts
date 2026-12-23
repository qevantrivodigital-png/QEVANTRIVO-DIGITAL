import { ZodError } from 'zod';
import { query, tx, logActivity } from './db';
import { cleanupMedia } from './media-cleanup';
import type { ShowcaseInput } from './showcase-schema';

const SCALARS = ['slug', 'title', 'short_description', 'description', 'category', 'project_type', 'featured', 'status', 'cover_image_id', 'thumb_image_id', 'logo_image_id', 'video_url', 'demo_url', 'case_study_url',
  'languages', 'frontend', 'backend', 'databases', 'frameworks', 'integrations', 'dev_tools', 'security_measures', 'hosting', 'delivery_days', 'complexity', 'stages', 'milestones',
  'testing_process', 'deployment_process', 'support_details', 'maintenance_available', 'support_days', 'responsive', 'benefits', 'starting_price', 'currency', 'seo_title', 'seo_description', 'seo_keywords', 'seo_canonical', 'seo_og_image_id', 'seo_noindex'] as const;

export async function saveShowcase(id: number | null, d: ShowcaseInput): Promise<number> {
  const old: string[] = [];
  const pid = await tx(async (q) => {
    const dup = await q('SELECT id FROM showcase_projects WHERE slug=$1 AND id <> $2', [d.slug, id ?? 0]);
    if (dup.length) throw new ZodError([{ code: 'custom', path: ['slug'], message: 'This URL slug is already used by another project.' }]);
    const vals = SCALARS.map((c) => (d as any)[c]);
    let out: number;
    if (id) {
      const prev = await q<any>('SELECT cover_image_id, thumb_image_id, logo_image_id, status FROM showcase_projects WHERE id=$1 FOR UPDATE', [id]);
      if (!prev.length) throw new ZodError([{ code: 'custom', path: [], message: 'Project not found.' }]);
      old.push(prev[0].cover_image_id, prev[0].thumb_image_id, prev[0].logo_image_id);
      (await q<{ image_id: string }>('SELECT image_id FROM showcase_gallery WHERE project_id=$1', [id])).forEach((r) => old.push(r.image_id));
      await q(`UPDATE showcase_projects SET ${SCALARS.map((c, i) => `${c}=$${i + 1}`).join(', ')}, updated_at=now(),
               published_at = CASE WHEN $${SCALARS.length + 1}='published' AND published_at IS NULL THEN now() ELSE published_at END WHERE id=$${SCALARS.length + 2}`, [...vals, d.status, id]);
      await q('DELETE FROM showcase_features WHERE project_id=$1', [id]);
      await q('DELETE FROM showcase_gallery WHERE project_id=$1', [id]);
      out = id;
    } else {
      const r = await q<{ id: number }>(`INSERT INTO showcase_projects(${SCALARS.join(',')}, published_at) VALUES (${SCALARS.map((_, i) => `$${i + 1}`).join(',')}, ${d.status === 'published' ? 'now()' : 'NULL'}) RETURNING id`, vals);
      out = r[0].id;
    }
    for (const [i, f] of d.features.entries()) await q('INSERT INTO showcase_features(project_id,title,description,benefit,icon,category,sort_order) VALUES ($1,$2,$3,$4,$5,$6,$7)', [out, f.title, f.description, f.benefit, f.icon, f.category, i]);
    for (const [i, g] of d.gallery.entries()) await q('INSERT INTO showcase_gallery(project_id,image_id,kind,alt,sort_order) VALUES ($1,$2,$3,$4,$5)', [out, g.image_id, g.kind, g.alt, i]);
    return out;
  });
  const keep = new Set([d.cover_image_id, d.thumb_image_id, d.logo_image_id, ...d.gallery.map((g) => g.image_id)]);
  await cleanupMedia(old.filter((x) => x && !keep.has(x)));
  await logActivity(`Showcase project "${d.title}" ${id ? 'updated' : 'created'} (${d.status})`);
  return pid;
}

export async function getShowcaseForEdit(id: number) {
  const [rows, features, gallery] = await Promise.all([
    query('SELECT * FROM showcase_projects WHERE id=$1', [id]),
    query('SELECT title, description, benefit, icon, category FROM showcase_features WHERE project_id=$1 ORDER BY sort_order, id', [id]),
    query('SELECT image_id, kind, alt FROM showcase_gallery WHERE project_id=$1 ORDER BY sort_order, id', [id]),
  ]);
  if (!rows[0]) return null;
  return { ...rows[0], starting_price: rows[0].starting_price == null ? null : Number(rows[0].starting_price), features, gallery };
}
