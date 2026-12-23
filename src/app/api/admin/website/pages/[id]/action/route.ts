import { z } from 'zod';
import { admin, body, fail, intParam, json } from '@/lib/api';
import { query, one } from '@/lib/db';
import { audit, cleanSections, sectionsSchema } from '@/lib/cms';

const snap = (r: any) => ({ title: r.title, description: r.description, sections: r.sections, seo: r.seo, style: r.style });
export const POST = admin(async (req, { params, admin: me }) => {
  const id = intParam(params.id);
  const d = await body(req, z.object({ action: z.enum(['publish', 'unpublish', 'archive', 'restore', 'duplicate', 'revert']), revision_id: z.number().int().optional() }));
  const cur = await one<any>('SELECT * FROM cms_pages WHERE id=$1', [id]); if (!cur) return fail('Page not found', 404);
  const rev = (label: string, row: any) => query(`INSERT INTO cms_revisions(page_id,snapshot,label,admin_email) VALUES ($1,$2::jsonb,$3,$4)`, [id, JSON.stringify(snap(row)), label, me.email]);

  if (d.action === 'publish') {
    if (cur.status === 'archived') return fail('Restore the page first.', 409);
    const secs = cleanSections(sectionsSchema.parse(cur.sections));
    if (!secs.some((s) => s.visible)) return fail('Add at least one visible section before publishing.', 422);
    const row = await one<any>(`UPDATE cms_pages SET status='published', published_sections=$2::jsonb, published_at=now(), updated_at=now(), updated_by=$3 WHERE id=$1 RETURNING *`, [id, JSON.stringify(secs), me.email]);
    await rev('Published', row); await audit(me.email, 'Page Published', 'page', id, { status: cur.status }, { status: 'published', slug: cur.slug });
    return json({ item: row });
  }
  if (d.action === 'unpublish') {
    if (cur.status !== 'published') return fail('Page is not published.', 409);
    const row = await one<any>(`UPDATE cms_pages SET status='draft', updated_at=now(), updated_by=$2 WHERE id=$1 RETURNING *`, [id, me.email]);
    await audit(me.email, 'Page Unpublished', 'page', id, { status: 'published' }, { status: 'draft' }); return json({ item: row });
  }
  if (d.action === 'archive') {
    const row = await one<any>(`UPDATE cms_pages SET status='archived', updated_at=now(), updated_by=$2 WHERE id=$1 RETURNING *`, [id, me.email]);
    await audit(me.email, 'Page Archived', 'page', id, { status: cur.status }, { status: 'archived' }); return json({ item: row });
  }
  if (d.action === 'restore') {
    if (cur.status !== 'archived') return fail('Page is not archived.', 409);
    const row = await one<any>(`UPDATE cms_pages SET status='draft', updated_at=now(), updated_by=$2 WHERE id=$1 RETURNING *`, [id, me.email]);
    await audit(me.email, 'Page Restored', 'page', id, { status: 'archived' }, { status: 'draft' }); return json({ item: row });
  }
  if (d.action === 'duplicate') {
    let n = 1, slug = `${cur.slug}-copy`.slice(0, 76);
    while (await one('SELECT 1 FROM cms_pages WHERE slug=$1', [slug])) slug = `${cur.slug}-copy-${++n}`.slice(0, 80);
    const row = await one<any>(`INSERT INTO cms_pages(title,slug,description,featured_image_id,category,template,sections,seo,style,created_by,updated_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb,$8::jsonb,$9::jsonb,$10,$10) RETURNING id,title,slug,status`,
      [`${cur.title} (copy)`.slice(0, 160), slug, cur.description, cur.featured_image_id, cur.category, cur.template, JSON.stringify(cur.sections), JSON.stringify(cur.seo), JSON.stringify(cur.style), me.email]);
    await audit(me.email, 'Page Duplicated', 'page', row.id, { from: id }, { slug }); return json({ item: row }, 201);
  }
  // revert: copy an old snapshot into the working copy (as a draft change); the public page is untouched until Publish.
  if (!d.revision_id) return fail('Choose a revision.', 422);
  if (cur.status === 'archived') return fail('Restore this archived page first.', 409);
  const r = await one<any>('SELECT snapshot FROM cms_revisions WHERE id=$1 AND page_id=$2', [d.revision_id, id]); if (!r) return fail('Revision not found', 404);
  const s = r.snapshot; const secs = cleanSections(sectionsSchema.parse(s.sections ?? []));
  await rev('Before restore', cur);
  const row = await one<any>(`UPDATE cms_pages SET title=$2,description=$3,sections=$4::jsonb,seo=$5::jsonb,style=$6::jsonb,updated_at=now(),updated_by=$7 WHERE id=$1 RETURNING *`,
    [id, String(s.title ?? cur.title).slice(0, 160), String(s.description ?? '').slice(0, 500), JSON.stringify(secs), JSON.stringify(s.seo ?? {}), JSON.stringify(s.style ?? {}), me.email]);
  await rev('Restored', row); await audit(me.email, 'Page Revision Restored', 'page', id, undefined, { revision_id: d.revision_id });
  return json({ item: row });
});
