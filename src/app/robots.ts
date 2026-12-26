import type { MetadataRoute } from 'next';
import { SITE } from '@/lib/site';
import { getSeoTools } from '@/lib/seo-center';
import { robotsRules } from '@/lib/robots-rules';
import { fallbackUnlessTransient } from '@/lib/db-errors';

export const dynamic = 'force-dynamic';
/** Public pages and public images are crawlable; admin, client portal, login and private APIs are not. Admin-added rules extend (never loosen) the built-in ones. */
export default async function robots(): Promise<MetadataRoute.Robots> {
  const t = await getSeoTools().catch(fallbackUnlessTransient({ robots_disallow: [] as string[], sitemap_exclude: [] as string[] }));
  const r = robotsRules(t);
  return { rules: [{ userAgent: '*', allow: r.allow, disallow: r.disallow }], sitemap: `${SITE}/sitemap.xml`, host: SITE };
}
