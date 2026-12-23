import { requireFeature } from '@/lib/features';
import type { Metadata } from 'next';
import { SiteHeader } from '@/components/site/SiteHeader';
import { Footer } from '@/components/site/Footer';
import { ProjectsBrowser } from '@/components/site/ProjectsBrowser';
import { getFacets, listProjects, parseFilters } from '@/lib/showcase-data';
import { getPublicData } from '@/lib/public-data';

export const revalidate = 60; // ISR; admin changes also revalidate this path immediately
const title = 'Projects and Case Studies';
const description = 'Explore QEVANTRIVO projects across app, web and software development, AI chatbots and AI automation. See technologies, delivery estimates and register your interest.';
import { withSeo } from '@/lib/seo';
import { pageMeta } from '@/lib/site';
export async function generateMetadata(): Promise<Metadata> {
  return withSeo('projects', pageMeta({ title, description, path: '/projects' }));
}

export default async function ProjectsPage() {
  await requireFeature('projects');
  const [initial, facets, pub] = await Promise.all([
    listProjects(parseFilters({})).catch(() => ({ items: [], total: 0, page: 1, pageSize: 9 })),
    getFacets().catch(() => ({ categories: [], languages: [], techs: [], hostings: [] })),
    getPublicData(),
  ]);
  const site = process.env.APP_URL || 'http://localhost:3000';
  const crumbs = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: site }, { '@type': 'ListItem', position: 2, name: 'Projects', item: `${site}/projects` }] };
  return (
    <>
      <SiteHeader />
      <main>
        <section className="bg-navy pb-16 pt-32 text-white sm:pb-20 sm:pt-40"><div className="container-x">
          <nav aria-label="Breadcrumb" className="mb-6 text-sm text-white/50"><ol className="flex gap-2"><li><a href="/" className="hover:text-white">Home</a></li><li aria-hidden>/</li><li aria-current="page" className="text-white/80">Projects</li></ol></nav>
          <h1 className="max-w-3xl text-balance text-4xl font-semibold sm:text-5xl">Projects built with care, ready to be built for you</h1>
          <p className="mt-5 max-w-2xl text-pretty text-lg text-white/65">Browse our work, see exactly what technology and features each project includes, and register your interest in the one that fits your idea.</p>
        </div></section>
        <section className="bg-mist py-12 sm:py-16"><div className="container-x"><ProjectsBrowser initial={initial as any} facets={facets} /></div></section>
      </main>
      <Footer hasTeam description={pub.content.footer_description} services={pub.services} contact={pub.contact} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(crumbs) }} />
    </>
  );
}
