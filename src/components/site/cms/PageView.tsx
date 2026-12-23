import { SiteHeader } from '../SiteHeader';
import { Footer } from '../Footer';
import { CmsSections } from './Sections';
import { getPublicData } from '@/lib/public-data';
import { safeMenu } from '@/lib/cms';
import { JsonLd, breadcrumbLd } from '../JsonLd';
import { SITE_NAME, abs } from '@/lib/site';
import type { CmsSection } from '@/lib/cms-shared';

const BG: Record<string, string> = { white: 'bg-white', mist: 'bg-mist', navy: 'bg-navy' };
export async function PageView({ page, sections, preview }: { page: { title: string; slug: string; description: string; template: string; style: any }; sections: CmsSection[]; preview?: boolean }) {
  const [pub, side] = await Promise.all([getPublicData(), page.template === 'default' ? safeMenu('sidebar') : Promise.resolve([])]);
  const first = sections.find((s) => s.visible);
  const needsTop = !(first && ['hero', 'cta'].includes(first.type) && ['navy', 'royal', 'electric'].includes(first.data.bg ?? ''));
  return (
    <>
      {!preview && <JsonLd data={[breadcrumbLd([['Home', abs('/')], [page.title, abs(`/${page.slug}`)]]), { '@context': 'https://schema.org', '@type': 'WebPage', name: page.title, description: page.description, url: abs(`/${page.slug}`), isPartOf: { '@type': 'WebSite', name: SITE_NAME, url: abs('/') } }]} />}
      <SiteHeader />
      <main id="main" className={`${BG[page.style?.bg ?? 'white'] ?? 'bg-white'} ${needsTop ? 'pt-28 sm:pt-32' : 'pt-24'} ${page.template === 'minimal' ? '[&_.container-x]:max-w-3xl' : page.style?.width === 'wide' || page.template === 'landing' ? '[&_.container-x]:max-w-[1400px]' : ''}`}>
        <div className={side.length ? 'mx-auto grid max-w-[1400px] gap-0 lg:grid-cols-[240px_minmax(0,1fr)]' : ''}>
        {side.length > 0 && <aside aria-label="Page menu" className="hidden px-6 py-16 lg:block"><ul className="sticky top-28 space-y-1">{side.map((n) => <li key={n.id}><a href={n.href || undefined} className="block rounded-lg px-3 py-2 text-sm font-medium text-navy/75 hover:bg-mist hover:text-navy">{n.label}</a>{n.children.length > 0 && <ul className="ml-3 border-l border-line pl-2">{n.children.map((c) => <li key={c.id}><a href={c.href} className="block rounded-lg px-3 py-1.5 text-sm text-navy/60 hover:text-navy">{c.label}</a></li>)}</ul>}</li>)}</ul></aside>}
        <div className="min-w-0">
        {sections.filter((s) => s.visible).length === 0 ? <div className="container-x py-24 text-center text-navy/60">This page has no visible sections yet.</div> : <CmsSections sections={sections} />}
        </div></div>
      </main>
      <Footer hasTeam description={pub.content.footer_description} services={pub.services} contact={pub.contact} />
    </>
  );
}
