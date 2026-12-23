import { z } from 'zod';
import { admin, body, json } from '@/lib/api';
import { query, one } from '@/lib/db';
import { audit, cleanSections, pageSchema } from '@/lib/cms';

const esc = (s: string) => s.replace(/[\\%_]/g, '\\$&');
export const GET = admin(async (req) => {
  const u = new URL(req.url); const q = (u.searchParams.get('q') || '').trim().slice(0, 80); const st = u.searchParams.get('status');
  const page = Math.max(1, Number(u.searchParams.get('page')) || 1); const size = 25;
  const where: string[] = []; const p: unknown[] = [];
  if (q) { p.push(`%${esc(q)}%`); where.push(`(title ILIKE $${p.length} OR slug ILIKE $${p.length})`); }
  if (st && ['draft', 'published', 'archived'].includes(st)) { p.push(st); where.push(`status=$${p.length}`); }
  const w = where.length ? 'WHERE ' + where.join(' AND ') : '';
  const [items, c, counts] = await Promise.all([
    query(`SELECT id,title,slug,category,template,status,updated_at,published_at,updated_by,jsonb_array_length(sections) AS section_count,
           (published_sections IS NOT NULL AND sections IS DISTINCT FROM published_sections) AS unpublished_changes FROM cms_pages ${w} ORDER BY updated_at DESC LIMIT ${size} OFFSET ${(page - 1) * size}`, p),
    one<{ n: string }>(`SELECT count(*) AS n FROM cms_pages ${w}`, p),
    query(`SELECT status, count(*)::int AS n FROM cms_pages GROUP BY status`),
  ]);
  return json({ items, total: Number(c?.n ?? 0), page, size, counts: Object.fromEntries(counts.map((r: any) => [r.status, r.n])) });
});

export const POST = admin(async (req, { admin: me }) => {
  const d = await body(req, pageSchema.partial({ sections: true, seo: true, style: true, description: true, category: true, template: true }).extend({ title: z.string().trim().min(1).max(160) }));
  const parsed = pageSchema.parse({ ...d, sections: d.sections ?? [] });
  const sections = cleanSections(parsed.sections);
  const row = await one(`INSERT INTO cms_pages(title,slug,description,featured_image_id,category,template,sections,seo,style,created_by,updated_by)
     VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb,$8::jsonb,$9::jsonb,$10,$10) RETURNING id,title,slug,status`,
    [parsed.title, parsed.slug, parsed.description, parsed.featured_image_id ?? null, parsed.category, parsed.template, JSON.stringify(sections), JSON.stringify(parsed.seo), JSON.stringify(parsed.style), me.email]);
  await audit(me.email, 'Page Created', 'page', (row as any).id, undefined, { title: parsed.title, slug: parsed.slug });
  return json({ item: row }, 201);
});
