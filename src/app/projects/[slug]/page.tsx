import { requireFeature } from '@/lib/features';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { SiteHeader } from '@/components/site/SiteHeader';
import { Footer } from '@/components/site/Footer';
import { ProjectView } from '@/components/site/ProjectView';
import { RegistrationPanel } from '@/components/site/RegistrationPanel';
import { ViewPing } from '@/components/site/ViewPing';
import { getProjectBySlug } from '@/lib/showcase-data';
import { getPublicData } from '@/lib/public-data';
import { fallbackUnlessTransient } from '@/lib/db-errors';
import { withEntitySeo } from '@/lib/seo';
import { JsonLd, breadcrumbLd } from '@/components/site/JsonLd';
import { SITE, SITE_NAME, abs, fillDesc, pageMeta } from '@/lib/site';

export const revalidate = 60;
type P = { params: Promise<{ slug: string }> };
const get = (slug: string) => (/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) ? getProjectBySlug(slug).catch(fallbackUnlessTransient(null)) : Promise.resolve(null));

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const p = await get((await params).slug);
  if (!p) return { title: 'Project not found', robots: { index: false, follow: false } };
  const desc = fillDesc(p.seo_description || p.short_description || p.description || p.title, `${p.category_title ?? 'Digital'} project by QEVANTRIVO.`);
  const img = p.seo_og_image_id || p.cover_image_id || p.thumb_image_id;
  const kws = p.seo_keywords ? p.seo_keywords.split(',').map((x: string) => x.trim()).filter(Boolean) : ([p.category_title, ...p.techs, p.project_type].filter(Boolean) as string[]);
  return withEntitySeo('project', p.id, pageMeta({ title: p.seo_title || p.title, description: desc, path: `/projects/${p.slug}`, canonical: p.seo_canonical, image: img ? `/api/media/${img}` : null, imageAlt: p.title, type: 'article', noindex: p.seo_noindex, keywords: kws }));
}

export default async function ProjectPage({ params }: P) {
  await requireFeature('projects');
  const { slug } = await params;
  const p = await get(slug); if (!p) notFound();
  const pub = await getPublicData(); const url = abs(`/projects/${p.slug}`); const img = p.seo_og_image_id || p.cover_image_id || p.thumb_image_id;
  const desc = p.seo_description || p.short_description || p.description || undefined;
  const ld: any[] = [
    { '@context': 'https://schema.org', '@type': 'WebPage', '@id': `${url}#webpage`, url, name: p.seo_title || p.title, description: desc, isPartOf: { '@id': `${SITE}#website` }, breadcrumb: { '@id': `${url}#breadcrumb` }, mainEntity: { '@id': `${url}#project` } },
    { ...breadcrumbLd([['Home', abs('/')], ['Projects', abs('/projects')], [p.title, url]]), '@id': `${url}#breadcrumb` },
    // Rating markup only when real, approved reviews exist.
    { '@context': 'https://schema.org', '@type': 'CreativeWork', '@id': `${url}#project`, name: p.title, description: desc, url, image: img ? abs(`/api/media/${img}`) : undefined, creator: { '@type': 'Organization', '@id': `${SITE}#organization`, name: SITE_NAME },
      ...(p.review_count > 0 && p.rating != null ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: p.rating, reviewCount: p.review_count, bestRating: 5, worstRating: 1 } } : {}) },
  ];
  return (
    <>
      <SiteHeader />
      <main><ProjectView p={p} register={<RegistrationPanel slug={p.slug} title={p.title} />} /></main>
      <Footer hasTeam description={pub.content.footer_description} services={pub.services} contact={pub.contact} />
      <ViewPing slug={p.slug} />
      <JsonLd data={ld} />
    </>
  );
}
