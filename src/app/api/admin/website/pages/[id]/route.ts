import { admin, body, fail, intParam, json } from '@/lib/api';
import { query, one } from '@/lib/db';
import { audit, cleanSections, pageSchema } from '@/lib/cms';

export const GET = admin(async (_req, { params }) => {
  const row = await one(`SELECT * FROM cms_pages WHERE id=$1`, [intParam(params.id)]);
  return row ? json({ item: row }) : fail('Page not found', 404);
});

const snap = (r: any) => ({ title: r.title, description: r.description, sections: r.sections, seo: r.seo, style: r.style });
/** Save the working copy as a draft. The public page only changes when you Publish. */
export const PUT = admin(async (req, { params, admin: me }) => {
  const id = intParam(params.id); const d = await body(req, pageSchema);
  const cur = await one<any>('SELECT * FROM cms_pages WHERE id=$1', [id]); if (!cur) return fail('Page not found', 404);
  if (cur.status === 'archived') return fail('Restore this archived page before editing it.', 409);
  const sections = cleanSections(d.sections);
  // The URL of a published page is not changed silently: unpublish first (prevents broken inbound links).
  if (cur.status === 'published' && d.slug !== cur.slug) return fail('Unpublish the page before changing its URL.', 409);
  const row = await one<any>(`UPDATE cms_pages SET title=$1,slug=$2,description=$3,featured_image_id=$4,category=$5,template=$6,sections=$7::jsonb,seo=$8::jsonb,style=$9::jsonb,updated_by=$10,updated_at=now() WHERE id=$11 RETURNING *`,
    [d.title, d.slug, d.description, d.featured_image_id ?? null, d.category, d.template, JSON.stringify(sections), JSON.stringify(d.seo), JSON.stringify(d.style), me.email, id]);
  const next = snap(row);
  if (JSON.stringify(next) !== JSON.stringify(snap(cur))) {
    await query(`INSERT INTO cms_revisions(page_id,snapshot,label,admin_email) VALUES ($1,$2::jsonb,'Saved',$3)`, [id, JSON.stringify(next), me.email]);
    await query(`DELETE FROM cms_revisions WHERE page_id=$1 AND id NOT IN (SELECT id FROM cms_revisions WHERE page_id=$1 ORDER BY id DESC LIMIT 50)`, [id]);
    await audit(me.email, 'Page Updated', 'page', id, { title: cur.title, slug: cur.slug, sections: (cur.sections as any[]).length }, { title: row.title, slug: row.slug, sections: sections.length });
  }
  return json({ item: row });
});

/** Only archived pages can be deleted; deleting also removes their navigation links and revisions. */
export const DELETE = admin(async (_req, { params, admin: me }) => {
  const id = intParam(params.id); const cur = await one<any>('SELECT title,slug,status FROM cms_pages WHERE id=$1', [id]); if (!cur) return fail('Page not found', 404);
  if (cur.status !== 'archived') return fail('Archive the page first; only archived pages can be deleted.', 409);
  await query(`DELETE FROM cms_nav_items WHERE kind='page' AND ref=$1`, [cur.slug]);
  await query('DELETE FROM cms_pages WHERE id=$1', [id]);
  await audit(me.email, 'Page Deleted', 'page', id, { title: cur.title, slug: cur.slug });
  return json({ ok: true });
});
