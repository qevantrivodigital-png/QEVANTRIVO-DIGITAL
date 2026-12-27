import type { Metadata } from 'next';
import { notFound, permanentRedirect, redirect } from 'next/navigation';
import { countHit, findRedirect } from '@/lib/seo-center';
import { PageView } from '@/components/site/cms/PageView';
import { getPublishedPage, getPublishedPageSlugs } from '@/lib/cms';
import { pageMeta, clip } from '@/lib/site';
import { fallbackUnlessTransient } from '@/lib/db-errors';
import { withEntitySeo } from '@/lib/seo';

export const dynamic = 'force-dynamic';
type P = { params: Promise<{ slug: string }> };

// Only slugs on the published list reach the database/cache, so random URLs cannot create cache entries.
async function load(slug: string) {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || slug.length > 80) return null;
  const list = await getPublishedPageSlugs().catch(fallbackUnlessTransient([] as { slug: string }[]));
  if (!list.some((r) => r.slug === slug)) return null;
  return getPublishedPage(slug).catch(fallbackUnlessTransient(null));
}

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const page = await load((await params).slug);
  if (!page) return { title: 'Page not found', robots: { index: false, follow: false } };
  const s = page.seo ?? {};
  return withEntitySeo('page', page.id, pageMeta({ title: s.title || page.title, description: clip(s.description || page.description || page.title, 180), path: `/${page.slug}`, canonical: s.canonical, noindex: !!s.noindex,
    image: s.og_image_id ? `/api/media/${s.og_image_id}` : page.featured_image_id ? `/api/media/${page.featured_image_id}` : null, keywords: s.keywords ? String(s.keywords).split(',').map((x: string) => x.trim()).filter(Boolean) : undefined }));
}

export default async function CmsPage({ params }: P) {
  const slug = (await params).slug; const page = await load(slug);
  if (!page) { const r = await findRedirect(`/${slug}`); if (r) { void countHit(r.id); if (r.status === 301) permanentRedirect(r.to_path); redirect(r.to_path); } notFound(); }
  return <PageView page={page} sections={page.sections} />;
}
