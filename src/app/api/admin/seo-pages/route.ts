import { admin, json } from '@/lib/api';
import { query } from '@/lib/db';
import { getEntitySeo, type EntityType } from '@/lib/seo';

type Item = { type: EntityType; id: string; name: string; path: string; live: boolean; status: string; own_title: string; own_description: string; own_noindex: boolean };
const S = (v: unknown) => (typeof v === 'string' ? v : '');

/** Every record that has its own public URL, with the SEO the record carries itself and any override saved on this screen. */
export const GET = admin(async () => {
  const [services, team, projects, pages, over] = await Promise.all([
    query<any>(`SELECT slug, title, visible, seo_title, seo_description, seo_noindex FROM services ORDER BY sort_order, slug`),
    query<any>(`SELECT id, slug, full_name, job_title, published, seo_title, seo_description, seo_noindex FROM team_profiles ORDER BY sort_order, id`),
    query<any>(`SELECT id, slug, title, status, seo_title, seo_description, seo_noindex FROM showcase_projects ORDER BY id DESC`),
    query<any>(`SELECT id, slug, title, status, seo FROM cms_pages ORDER BY id DESC`),
    getEntitySeo(),
  ]);
  const items: Item[] = [
    ...services.map((r): Item => ({ type: 'service', id: r.slug, name: r.title, path: `/services/${r.slug}`, live: !!r.visible, status: r.visible ? 'Published' : 'Hidden', own_title: S(r.seo_title), own_description: S(r.seo_description), own_noindex: !!r.seo_noindex })),
    ...team.map((r): Item => ({ type: 'team', id: String(r.id), name: `${r.full_name}, ${r.job_title}`, path: `/team/${r.slug}`, live: !!r.published, status: r.published ? 'Published' : 'Draft', own_title: S(r.seo_title), own_description: S(r.seo_description), own_noindex: !!r.seo_noindex })),
    ...projects.map((r): Item => ({ type: 'project', id: String(r.id), name: r.title, path: `/projects/${r.slug}`, live: r.status === 'published', status: r.status === 'published' ? 'Published' : 'Draft', own_title: S(r.seo_title), own_description: S(r.seo_description), own_noindex: !!r.seo_noindex })),
    ...pages.map((r): Item => ({ type: 'page', id: String(r.id), name: r.title, path: `/${r.slug}`, live: r.status === 'published', status: r.status === 'published' ? 'Published' : 'Draft', own_title: S(r.seo?.title), own_description: S(r.seo?.description), own_noindex: !!r.seo?.noindex })),
  ].map((i) => ({ ...i, entry: over[`${i.type}:${i.id}`] ?? {} })) as any;
  return json({ items, site: process.env.APP_URL || null });
});
