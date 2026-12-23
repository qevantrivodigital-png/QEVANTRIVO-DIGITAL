import { hiddenLinks } from '@/lib/features';
import { getPublicData } from '@/lib/public-data';
import { Preloader } from '@/components/site/Preloader';
import { Navbar } from '@/components/site/Navbar';
import { safeMenu, getHomeLayout } from '@/lib/cms';
import { CmsSections } from '@/components/site/cms/Sections';
import { defaultHomeLayout } from '@/lib/cms-shared';
import { Hero } from '@/components/site/Hero';
import { About } from '@/components/site/About';
import { Services } from '@/components/site/Services';
import { Why } from '@/components/site/Why';
import { Team } from '@/components/site/Team';
import { getTeamCards } from '@/lib/team-data';
import { Work } from '@/components/site/Work';
import { Process } from '@/components/site/Process';
import { ContactSection } from '@/components/site/ContactSection';
import { FAQ } from '@/components/site/FAQ';
import { FinalCta } from '@/components/site/FinalCta';
import { Footer } from '@/components/site/Footer';

import type { Metadata } from 'next';
import { withSeo } from '@/lib/seo';
import { pageMeta, SITE } from '@/lib/site';
import { JsonLd } from '@/components/site/JsonLd';
export const dynamic = 'force-dynamic';
export const generateMetadata = (): Promise<Metadata> => withSeo('home', pageMeta({ absoluteTitle: true, title: 'QEVANTRIVO | Web, App, Software & AI Automation Development', path: '/',
  description: 'QEVANTRIVO is a digital development and AI solutions agency: business websites, mobile apps, custom software, AI chatbots and automation. Tell us about your project.' })); // admin SEO overrides still apply

export default async function Home() {
  const [{ content: c, contact, services, faqs, portfolio }, team, navHeader, navMobile, layout] = await Promise.all([getPublicData(), getTeamCards().catch(() => []), safeMenu('header'), safeMenu('mobile'), getHomeLayout().catch(() => defaultHomeLayout())]);
  const homeServices = services.filter((x) => x.show_on_home !== false);
  const BUILTIN: Record<string, React.ReactNode> = {
    hero: <Hero heading={c.hero_heading} description={c.hero_description} primary={c.hero_cta_primary} secondary={c.hero_cta_secondary} />,
    about: <About heading={c.about_heading} body={c.about_body} services={homeServices} />, services: <Services heading={c.services_heading} services={homeServices} />, why: <Why />,
    team: <Team heading={c.team_heading} text={c.team_text} members={team} />, work: <Work items={portfolio} services={services} />, process: <Process />,
    contact: <ContactSection heading={c.contact_heading} text={c.contact_text} services={services} contact={contact} />, faq: <FAQ items={faqs} />, cta: <FinalCta heading={c.cta_heading} text={c.cta_text} />,
  };
  const site = SITE;
  const sameAs = ['facebook', 'instagram', 'linkedin', 'x', 'github', 'youtube'].map((k) => (contact as any)[k]).filter(Boolean);
  const org = {
    '@context': 'https://schema.org', '@type': 'Organization', '@id': `${site}/#organization`, name: 'QEVANTRIVO', url: site, logo: `${site}/brand/logo-mark.png`,
    description: c.hero_description, ...(contact.email ? { email: contact.email } : {}), ...(contact.phone ? { telephone: contact.phone } : {}), ...(sameAs.length ? { sameAs } : {}),
    ...(contact.email || contact.phone ? { contactPoint: [{ '@type': 'ContactPoint', contactType: 'customer support', ...(contact.email ? { email: contact.email } : {}), ...(contact.phone ? { telephone: contact.phone } : {}) }] } : {}),
  };
  const jsonLd = [org,
    { '@context': 'https://schema.org', '@type': 'WebSite', '@id': `${site}/#website`, url: site, name: 'QEVANTRIVO', publisher: { '@id': `${site}/#organization` }, inLanguage: 'en' },
    { '@context': 'https://schema.org', '@type': 'WebPage', '@id': `${site}/#webpage`, url: site, name: 'QEVANTRIVO', isPartOf: { '@id': `${site}/#website` }, about: { '@id': `${site}/#organization` }, description: c.hero_description }];
  return (
    <>
      <Preloader />
      <Navbar services={services.filter((x) => x.in_navigation !== false)} hasTeam={team.length > 0} cms={navHeader} cmsMobile={navMobile} hidden={await hiddenLinks()} />
      <main>
        {layout.filter((e) => e.enabled).map((e) => {
          const node = e.kind === 'builtin' ? BUILTIN[e.key] : <CmsSections sections={[{ ...e.section, visible: true }]} />;
          const cls = [e.hideMobile && 'max-sm:hidden', e.hideDesktop && 'sm:hidden'].filter(Boolean).join(' ');
          return cls ? <div key={e.id} className={cls}>{node}</div> : <div key={e.id} className="contents">{node}</div>;
        })}
      </main>
      <Footer hasTeam={team.length > 0} description={c.footer_description} services={services} contact={contact} />
      <JsonLd data={jsonLd} />
    </>
  );
}
