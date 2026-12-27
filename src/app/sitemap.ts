import type { MetadataRoute } from 'next';
import { query } from '@/lib/db';
import { abs } from '@/lib/site';
import { getServiceSlugs } from '@/lib/service-data';
import { getPublishedPageSlugs } from '@/lib/cms';
import { getSeoTools } from '@/lib/seo-center';
import { hiddenLinks } from '@/lib/features';
import { fallbackUnlessTransient } from '@/lib/db-errors';
import { entityNoindexPaths } from '@/lib/seo-entities';

export const dynamic = 'force-dynamic';
const rows = <T extends Record<string, any>>(sql: string) => query<T>(sql).catch(fallbackUnlessTransient([] as T[]));

/** Only public, indexable, published URLs. Drafts, noindex items and private areas are never listed. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [services, projects, team, plans, offers, cmsPages] = await Promise.all([
    getServiceSlugs(),
    rows<{ slug: string; updated_at: string }>(`SELECT slug, updated_at FROM showcase_projects WHERE status='published' AND NOT seo_noindex ORDER BY published_at DESC`),
    rows<{ slug: string; updated_at: string }>(`SELECT slug, updated_at FROM team_profiles WHERE published AND NOT seo_noindex ORDER BY sort_order`),
    rows<{ m: string | null }>(`SELECT max(updated_at) AS m FROM pricing_plans WHERE status='published'`),
    rows<{ m: string | null }>(`SELECT max(updated_at) AS m FROM offers WHERE status='published'`),
    getPublishedPageSlugs().catch(fallbackUnlessTransient([] as { slug: string; updated_at: string; noindex: boolean }[])),
  ]);
  const d = (v?: string | null) => (v ? new Date(v) : undefined);
  const e = (url: string, lastModified: Date | undefined, changeFrequency: 'weekly' | 'monthly' | 'yearly', priority: number) => ({ url, ...(lastModified ? { lastModified } : {}), changeFrequency, priority });
  const ex = new Set([...(await getSeoTools().catch(fallbackUnlessTransient({ sitemap_exclude: [] as string[] }))).sitemap_exclude, ...(await hiddenLinks()), ...(await entityNoindexPaths())]);
  const hidden = [...ex];
  const all = [
    e(abs('/'), undefined, 'weekly', 1),
    ...services.map((s) => e(abs(`/services/${s.slug}`), undefined, 'monthly', 0.9)),
    e(abs('/projects'), d(projects[0]?.updated_at), 'weekly', 0.8),
    e(abs('/pricing'), d(plans[0]?.m), 'weekly', 0.7),
    e(abs('/offers'), d(offers[0]?.m), 'weekly', 0.6),
    ...projects.map((p) => e(abs(`/projects/${p.slug}`), d(p.updated_at), 'monthly', 0.7)),
    ...team.map((t) => e(abs(`/team/${t.slug}`), d(t.updated_at), 'monthly', 0.5)),
    ...cmsPages.filter((p) => !p.noindex).map((p) => e(abs(`/${p.slug}`), d(p.updated_at), 'monthly', 0.6)),
    e(abs('/privacy'), undefined, 'yearly', 0.2),
    e(abs('/terms'), undefined, 'yearly', 0.2),
  ];
  return all.filter((x) => { const pth = new URL(x.url).pathname; return !ex.has(pth) && !hidden.some((h) => (h === '/projects' || h === '/offers' || h === '/pricing') && pth.startsWith(h + '/')); });
}
