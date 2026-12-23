import { admin, json } from '@/lib/api';
import { query, one } from '@/lib/db';
export const GET = admin(async () => {
  const t0 = Date.now(); await query('SELECT 1'); const dbMs = Date.now() - t0;
  const [pages, svc, nav, promos, seo, ai, recent, subs] = await Promise.all([
    query<{ status: string; n: number }>(`SELECT status, count(*)::int AS n FROM cms_pages GROUP BY status`),
    one<any>(`SELECT count(*)::int AS total, count(*) FILTER (WHERE visible)::int AS active FROM services`),
    one<any>(`SELECT count(*)::int AS n FROM cms_nav_items`),
    one<any>(`SELECT (SELECT count(*) FROM offers WHERE status='published' AND (ends_on IS NULL OR ends_on >= current_date))::int AS offers, (SELECT count(*) FROM pricing_plans WHERE status='published')::int AS plans`),
    one<any>(`SELECT (SELECT count(*) FROM cms_pages WHERE status='published' AND (coalesce(seo->>'title','')='' OR coalesce(seo->>'description','')=''))::int AS missing`),
    one<any>(`SELECT (SELECT count(*) FROM services WHERE visible)::int AS services, (SELECT count(*) FROM faqs WHERE published)::int AS faqs, (SELECT count(*) FROM pricing_plans WHERE status='published')::int AS plans`).catch(() => null),
    query(`SELECT id, admin_email, action, resource, resource_id, created_at FROM cms_changes ORDER BY id DESC LIMIT 8`),
    one<any>(`SELECT count(*)::int AS n FROM cms_subscribers`),
  ]);
  const by = Object.fromEntries(pages.map((p) => [p.status, p.n]));
  const sections = await one<any>(`SELECT coalesce(sum(jsonb_array_length(published_sections)),0)::int AS n FROM cms_pages WHERE status='published'`);
  return json({
    pages: { total: pages.reduce((a, p) => a + p.n, 0), published: by.published ?? 0, draft: by.draft ?? 0, archived: by.archived ?? 0 },
    services: svc, sections: sections?.n ?? 0, navLinks: nav?.n ?? 0, promotions: promos, seo: { pagesMissingMeta: seo?.missing ?? 0 }, ai, recent, subscribers: subs?.n ?? 0, performance: { dbMs, publicCacheSeconds: 120 },
  });
});
