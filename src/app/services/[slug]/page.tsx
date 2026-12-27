import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, permanentRedirect, redirect } from 'next/navigation';
import { countHit, findRedirect } from '@/lib/seo-center';
import { ArrowRight, Check } from 'lucide-react';
import { SiteHeader } from '@/components/site/SiteHeader';
import { Footer } from '@/components/site/Footer';
import { Breadcrumbs } from '@/components/site/Breadcrumbs';
import { JsonLd, breadcrumbLd } from '@/components/site/JsonLd';
import { ProjectCard } from '@/components/site/ProjectCard';
import { ServiceIcon } from '@/components/site/icons';
import { getPublicData } from '@/lib/public-data';
import { getServicePage, serviceCopy } from '@/lib/service-data';
import { query } from '@/lib/db';
import { listProjects } from '@/lib/showcase-data';
import { SITE, SITE_NAME, abs, clip, pageMeta } from '@/lib/site';
import { withEntitySeo } from '@/lib/seo';

export const dynamic = 'force-dynamic';  // data is cached per service and refreshed instantly when an admin edits it
type P = { params: Promise<{ slug: string }> };
const kw = (s?: string | null) => (s ? s.split(',').map((x) => x.trim()).filter(Boolean) : []);
const STEPS = [['Discovery', "We learn your goals, users and constraints."], ['Planning', 'We agree scope, structure and approach.'], ['Development', 'We build and refine, sharing progress along the way.'], ['Delivery', 'We hand over the finished work and handle final feedback.']];

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const slug = (await params).slug; const s = await getServicePage(slug); const c = s ? serviceCopy(s) : null;
  if (!s || !c) return { title: 'Service not found', robots: { index: false, follow: false } };
  return withEntitySeo('service', slug, pageMeta({ title: s.seo_title || c.metaTitle, description: clip(s.seo_description || c.metaDescription, 180), path: `/services/${slug}`, keywords: kw(s.seo_keywords).length ? kw(s.seo_keywords) : c.keywords, noindex: s.seo_noindex }));
}

export default async function ServicePage({ params }: P) {
  const slug = (await params).slug; const s = await getServicePage(slug); const c = s ? serviceCopy(s) : null;
  if (!s || !c) { const r = await findRedirect(`/services/${slug}`); if (r) { void countHit(r.id); if (r.status === 301) permanentRedirect(r.to_path); redirect(r.to_path); } notFound(); }
  const [pub, projects, related] = await Promise.all([getPublicData(), listProjects({ category: slug, pageSize: 3 }).catch(() => ({ items: [] as any[], total: 0 })), query<{ project_id: number }>('SELECT project_id FROM service_related_projects WHERE service_slug=$1 ORDER BY sort_order LIMIT 6', [slug]).catch(() => [])]);
  const relIds = new Set(related.map((r) => r.project_id));
  const shown = relIds.size ? (await listProjects({ pageSize: 24 }).catch(() => ({ items: [] as any[] }))).items.filter((p: any) => relIds.has(p.id)).slice(0, 6) : projects.items;
  const paras = (s.long_description || '').split(/\n\s*\n/).map((x: string) => x.trim()).filter(Boolean).slice(s.builtin || !s.long_description ? 0 : 1);
  const faq = (Array.isArray(s.faq) ? s.faq : []).filter((f: any) => f?.q && f?.a);
  const techs: string[] = s.builtin ? [] : (c.deliverables ?? []);
  const url = abs(`/services/${slug}`); const others = pub.services.filter((x) => x.slug !== slug);
  const ld = [
    { '@context': 'https://schema.org', '@type': 'WebPage', '@id': `${url}#webpage`, url, name: s.seo_title || c.metaTitle, description: s.seo_description || c.metaDescription, isPartOf: { '@id': `${SITE}#website` }, breadcrumb: { '@id': `${url}#breadcrumb` } },
    { ...breadcrumbLd([['Home', abs('/')], ['Services', abs('/#services')], [s.title, url]]), '@id': `${url}#breadcrumb` },
    { '@context': 'https://schema.org', '@type': 'Service', '@id': `${url}#service`, name: s.title, serviceType: s.title, description: s.description, url, provider: { '@type': 'Organization', '@id': `${SITE}#organization`, name: SITE_NAME, url: abs('/') } },
  ];
  return (
    <>
      <SiteHeader />
      <main>
        <section className="bg-navy pb-16 pt-28 text-white sm:pb-20 sm:pt-32">
          <div className="container-x max-w-4xl">
            <Breadcrumbs dark items={[{ name: 'Home', href: '/' }, { name: 'Services', href: '/#services' }, { name: s.title }]} />
            <div className="mt-8 flex items-center gap-4"><span className="grid h-14 w-14 place-items-center rounded-2xl bg-royal/20 text-cyan"><ServiceIcon slug={slug} size={26} strokeWidth={1.6} /></span></div>
            <h1 className="mt-5 text-balance text-4xl font-semibold leading-tight sm:text-5xl">{c.h1}</h1>
            <p className="mt-5 max-w-2xl text-pretty text-lg leading-relaxed text-white/75">{c.intro}</p>
            <p className="mt-3 max-w-2xl text-pretty text-white/60">{s.description}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href={s.cta_label && s.cta_href ? s.cta_href : `/?service=${slug}#contact`} className="btn-primary">{s.cta_label || 'Discuss your project'}</Link>
              <Link href={`/pricing?service=${slug}`} className="inline-flex min-h-11 items-center rounded-full border border-white/25 px-6 text-sm font-semibold hover:bg-white/10">See pricing</Link>
            </div>
          </div>
        </section>

        {c.build.length > 0 && <section className="bg-white py-16 sm:py-20"><div className="container-x max-w-5xl">
          <h2 className="text-2xl font-semibold text-navy sm:text-3xl">What we build</h2>
          <ul className="mt-8 grid gap-5 sm:grid-cols-2">{(c.build ?? []).map((b) => <li key={b.title} className="rounded-2xl border border-line bg-mist p-6"><h3 className="text-lg font-semibold text-navy">{b.title}</h3><p className="mt-2 text-[15px] leading-relaxed text-navy/70">{b.text}</p></li>)}</ul>
        </div></section>}

        {(c.whoFor.length > 0 || c.deliverables.length > 0) && <section className="bg-mist py-16 sm:py-20"><div className="container-x grid max-w-5xl gap-10 md:grid-cols-2">
          <div><h2 className="text-2xl font-semibold text-navy">{s.builtin ? 'Who this is for' : 'Benefits'}</h2><ul className="mt-5 space-y-3">{c.whoFor.map((w) => <li key={w} className="flex gap-3 text-navy/75"><Check size={18} className="mt-0.5 shrink-0 text-royal" aria-hidden />{w}</li>)}</ul></div>
          <div><h2 className="text-2xl font-semibold text-navy">{s.builtin ? 'What is included' : 'Technologies'}</h2><ul className="mt-5 space-y-3">{c.deliverables.map((w) => <li key={w} className="flex gap-3 text-navy/75"><Check size={18} className="mt-0.5 shrink-0 text-royal" aria-hidden />{w}</li>)}</ul></div>
        </div></section>}

        {(paras.length > 0 || s.image_id || s.delivery_timeline || s.pricing_note || faq.length > 0) && <section className="bg-white py-16 sm:py-20"><div className="container-x max-w-4xl">
          {s.image_id && <img src={`/api/media/${s.image_id}`} alt={s.title} loading="lazy" decoding="async" className="mb-10 w-full rounded-3xl object-cover" />}
          {paras.length > 0 && <div className="space-y-4 text-lg leading-relaxed text-navy/75">{paras.map((x: string, n: number) => <p key={n} className="whitespace-pre-line">{x}</p>)}</div>}
          {(s.delivery_timeline || s.pricing_note) && <dl className="mt-10 grid gap-4 sm:grid-cols-2">
            {s.delivery_timeline && <div className="rounded-2xl border border-line bg-mist p-5"><dt className="text-sm font-semibold text-royal">Typical delivery</dt><dd className="mt-1 text-navy/80">{s.delivery_timeline}</dd></div>}
            {s.pricing_note && <div className="rounded-2xl border border-line bg-mist p-5"><dt className="text-sm font-semibold text-royal">Pricing</dt><dd className="mt-1 text-navy/80">{s.pricing_note}</dd></div>}
          </dl>}
          {faq.length > 0 && <div className="mt-12"><h2 className="text-2xl font-semibold text-navy">Frequently asked questions</h2><div className="mt-5 space-y-3">{faq.map((f: any, n: number) => <details key={n} className="rounded-2xl border border-line p-5"><summary className="cursor-pointer font-semibold text-navy">{f.q}</summary><p className="mt-3 text-navy/70">{f.a}</p></details>)}</div></div>}
        </div></section>}

        <section className="bg-white py-16 sm:py-20"><div className="container-x max-w-5xl">
          <h2 className="text-2xl font-semibold text-navy sm:text-3xl">How we work</h2>
          <ol className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{STEPS.map(([t, d], i) => <li key={t} className="rounded-2xl border border-line p-6"><span className="text-sm font-semibold tabular-nums text-royal">{String(i + 1).padStart(2, '0')}</span><h3 className="mt-2 text-lg font-semibold text-navy">{t}</h3><p className="mt-2 text-sm leading-relaxed text-navy/65">{d}</p></li>)}</ol>
        </div></section>

        {shown.length > 0 && <section className="bg-mist py-16 sm:py-20"><div className="container-x">
          <div className="flex flex-wrap items-end justify-between gap-3"><h2 className="text-2xl font-semibold text-navy sm:text-3xl">{s.title} projects</h2><Link href={`/projects?category=${slug}`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-royal hover:underline">All {s.title.toLowerCase()} projects <ArrowRight size={15} aria-hidden /></Link></div>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{shown.map((p: any) => <ProjectCard key={p.slug} p={p} />)}</div>
        </div></section>}

        <section className="bg-navy py-16 text-white sm:py-20"><div className="container-x max-w-4xl text-center">
          <h2 className="text-2xl font-semibold sm:text-3xl">Ready to talk about {s.title.toLowerCase()}?</h2>
          <p className="mx-auto mt-3 max-w-xl text-white/70">Send your requirements, or look at plans and current offers for this service first.</p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link href={`/?service=${slug}#contact`} className="btn-primary">Send an enquiry</Link>
            <Link href={`/pricing?service=${slug}`} className="inline-flex min-h-11 items-center rounded-full border border-white/25 px-6 text-sm font-semibold hover:bg-white/10">Pricing</Link>
            <Link href={`/offers?service=${slug}`} className="inline-flex min-h-11 items-center rounded-full border border-white/25 px-6 text-sm font-semibold hover:bg-white/10">Offers</Link>
          </div>
        </div></section>

        <nav aria-label="Other services" className="bg-white py-12"><div className="container-x max-w-5xl">
          <h2 className="text-lg font-semibold text-navy">Other services</h2>
          <ul className="mt-4 flex flex-wrap gap-3">{others.map((o) => <li key={o.slug}><Link href={`/services/${o.slug}`} className="inline-flex min-h-11 items-center rounded-full border border-line px-5 text-sm font-medium text-navy hover:border-royal hover:text-royal">{o.title}</Link></li>)}</ul>
        </div></nav>
      </main>
      <Footer hasTeam description={pub.content.footer_description} services={pub.services} contact={pub.contact} />
      <JsonLd data={ld} />
    </>
  );
}
