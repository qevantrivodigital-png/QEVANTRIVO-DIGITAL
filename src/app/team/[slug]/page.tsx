import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, ArrowUpRight, ExternalLink, Mail, MapPin, Phone } from 'lucide-react';
import { getOtherMembers, getTeamMember } from '@/lib/team-data';
import { getPublicData } from '@/lib/public-data';
import { SectionNav, CopyLink } from '@/components/site/ProfileClient';
import { MemberCard } from '@/components/site/Team';
import { Footer } from '@/components/site/Footer';
import { JsonLd, breadcrumbLd } from '@/components/site/JsonLd';
import { SITE, SITE_NAME, abs, fillDesc, pageMeta } from '@/lib/site';
import { fallbackUnlessTransient } from '@/lib/db-errors';
import { withEntitySeo } from '@/lib/seo';

export const dynamic = 'force-dynamic';
type P = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const m = await getTeamMember((await params).slug).catch(fallbackUnlessTransient(null));
  if (!m) return { title: 'Profile not found', robots: { index: false, follow: false } };
  const desc = fillDesc(m.seo_description || m.short_bio || m.summary || `${m.full_name}, ${m.job_title}`, `${m.full_name} is ${m.job_title} at QEVANTRIVO.`);
  return withEntitySeo('team', m.id, pageMeta({ title: m.seo_title || `${m.full_name}, ${m.job_title}`, description: desc, path: `/team/${m.slug}`, image: m.photo_id ? `/api/media/${m.photo_id}` : null, imageAlt: m.photo_alt || m.full_name, type: 'profile', noindex: m.seo_noindex }));
}

const month = (d: string | null) => (d ? new Date(d + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', year: 'numeric' }) : '');
const H = ({ id, title, sub }: { id: string; title: string; sub?: string }) => (
  <header className="mb-8"><h2 id={id} className="scroll-mt-28 text-2xl font-semibold text-navy sm:text-3xl">{title}</h2>{sub && <p className="mt-2 text-navy/55">{sub}</p>}</header>
);
const btnSocial = 'inline-flex min-h-10 items-center gap-1.5 rounded-full border border-white/20 px-4 py-2 text-sm font-medium text-white/85 transition-colors hover:border-electric hover:bg-royal hover:text-white';

export default async function ProfilePage({ params }: P) {
  const { slug } = await params;
  const m = await getTeamMember(slug);
  if (!m) notFound();
  const [others, pub] = await Promise.all([getOtherMembers(slug), getPublicData()]);
  const first = m.full_name.split(' ')[0];
  const site = process.env.APP_URL || 'http://localhost:3000';
  const facts = [
    m.years != null && m.years > 0 ? ['Experience', `${m.years}+ years`] : null,
    m.projects.length ? ['Projects', String(m.projects.length)] : null,
    m.services.length ? ['Services', String(m.services.length)] : null,
    m.location ? ['Location', m.location] : null,
    m.languages?.length ? ['Languages', m.languages.join(', ')] : null,
  ].filter(Boolean) as string[][];
  const hasLevels = (s: any) => s.level != null;
  const nav = [
    (m.summary || m.quote) && { id: 'summary', label: 'Summary' },
    (m.services.length || m.expertise.length || m.responsibilities.length) && { id: 'expertise', label: 'Expertise' },
    m.experience.length && { id: 'experience', label: 'Experience' },
    m.projects.length && { id: 'projects', label: 'Projects' },
    m.skills.length && { id: 'skills', label: 'Skills' },
    m.milestones.length && { id: 'milestones', label: 'Milestones' },
    (m.education.length || m.certifications.length) && { id: 'education', label: 'Education' },
    (m.socials.length || m.public_email || m.public_phone) && { id: 'connect', label: 'Connect' },
  ].filter(Boolean) as { id: string; label: string }[];
  const url = abs(`/team/${m.slug}`);
  const jsonLd = [
    { '@context': 'https://schema.org', '@type': 'ProfilePage', '@id': `${url}#webpage`, url, name: m.seo_title || `${m.full_name}, ${m.job_title}`, isPartOf: { '@id': `${SITE}#website` }, breadcrumb: { '@id': `${url}#breadcrumb` }, mainEntity: { '@id': `${url}#person` } },
    { ...breadcrumbLd([['Home', abs('/')], ['Team', abs('/#team')], [m.full_name, url]]), '@id': `${url}#breadcrumb` },
    { '@context': 'https://schema.org', '@type': 'Person', '@id': `${url}#person`, name: m.full_name, jobTitle: m.job_title, url,
      worksFor: { '@type': 'Organization', '@id': `${SITE}#organization`, name: SITE_NAME, url: abs('/') },
      ...(m.photo_id ? { image: abs(`/api/media/${m.photo_id}`) } : {}), ...(m.short_bio ? { description: m.short_bio } : {}),
      ...(m.socials.length ? { sameAs: m.socials.map((s: any) => s.url) } : {}), ...(m.expertise.length ? { knowsAbout: m.expertise } : {}) },
  ];
  const sec = 'border-b border-line py-14 sm:py-20';

  return (
    <>
      <header className="absolute inset-x-0 top-0 z-40 print:hidden"><div className="container-x flex items-center justify-between py-5">
        <Link href="/" className="flex items-center gap-2.5 text-white"><img src="/brand/logo-mark.png" alt="" width={46} height={36} className="h-9 w-auto" /><span className="font-semibold tracking-[0.18em]">QEVANTRIVO</span></Link>
        <Link href="/#team" className="rounded-full border border-white/20 px-4 py-2 text-sm font-medium text-white hover:bg-white/10">All team</Link>
      </div></header>

      <main>
        <section className="bg-navy pb-16 pt-28 text-white sm:pb-20 sm:pt-32">
          <div className="container-x">
            <nav aria-label="Breadcrumb" className="mb-8 text-sm text-white/50"><ol className="flex flex-wrap items-center gap-2"><li><Link href="/" className="hover:text-white">Home</Link></li><li aria-hidden>/</li><li><Link href="/#team" className="hover:text-white">Team</Link></li><li aria-hidden>/</li><li aria-current="page" className="text-white/80">{m.full_name}</li></ol></nav>
            <div className="grid items-center gap-10 md:grid-cols-[300px_1fr] lg:grid-cols-[360px_1fr] lg:gap-16">
              <div className="mx-auto w-full max-w-[320px] overflow-hidden rounded-3xl border border-white/10 bg-surface md:max-w-none">
                <div className="aspect-[4/5]">{m.photo_id ? <img src={`/api/media/${m.photo_id}`} alt={m.photo_alt || m.full_name} width={640} height={800} fetchPriority="high" decoding="async" className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center text-8xl font-semibold text-white/20">{m.full_name.slice(0, 1)}</div>}</div>
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  {m.is_leader && <span className="rounded-full bg-royal px-3 py-1 text-xs font-semibold">Leadership</span>}
                  {m.department && <span className="rounded-full border border-white/20 px-3 py-1 text-xs font-medium text-white/80">{m.department}</span>}
                  {m.availability && <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-3 py-1 text-xs font-medium text-white/80"><span className={`h-2 w-2 rounded-full ${m.availability === 'Available' ? 'bg-cyan' : 'bg-white/40'}`} />{m.availability}</span>}
                </div>
                <h1 className="mt-4 text-balance text-4xl font-semibold sm:text-5xl">{m.full_name}</h1>
                <p className="mt-2 text-xl text-cyan">{m.job_title}</p>
                {m.short_bio && <p className="mt-5 max-w-2xl text-pretty text-lg leading-relaxed text-white/65">{m.short_bio}</p>}
                {facts.length > 0 && <dl className="mt-8 flex flex-wrap gap-3">{facts.map(([k, v]) => <div key={k} className="min-w-[130px] rounded-2xl border border-white/10 bg-surface px-5 py-4"><dt className="text-xs uppercase tracking-wider text-white/45">{k}</dt><dd className="mt-1 font-semibold">{v}</dd></div>)}</dl>}
                <div className="mt-8 flex flex-wrap items-center gap-3 print:hidden">
                  <Link href={`/?service=${m.services[0]?.slug ?? ''}#contact`.replace('service=&', '').replace('?service=#', '#')} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-royal px-6 py-3 font-semibold transition-colors hover:bg-electric">Start a Project with {first}<ArrowRight size={18} /></Link>
                  <CopyLink className={btnSocial} />
                  {m.socials.slice(0, 3).map((s: any) => <a key={s.key} href={s.url} target="_blank" rel="noopener noreferrer" className={btnSocial}>{s.label}<ExternalLink size={14} /></a>)}
                </div>
              </div>
            </div>
          </div>
        </section>

        {nav.length > 0 && <SectionNav items={nav} />}

        <div className="bg-white"><div className="container-x">
          {(m.summary || m.quote) && <section className={sec}><H id="summary" title="Professional summary" />
            {m.summary && <div className="max-w-3xl space-y-4 text-pretty text-lg leading-relaxed text-navy/75">{m.summary.split(/\n{2,}/).map((p: string, i: number) => <p key={i}>{p}</p>)}</div>}
            {m.quote && <blockquote className="mt-8 max-w-3xl border-l-4 border-royal bg-mist py-5 pl-6 pr-5 text-xl font-medium text-navy">“{m.quote}”</blockquote>}</section>}

          {(m.services.length > 0 || m.expertise.length > 0 || m.responsibilities.length > 0) && <section className={sec}><H id="expertise" title="Services & expertise" />
            {m.services.length > 0 && <ul className="mb-8 flex flex-wrap gap-2">{m.services.map((s: any) => <li key={s.slug}><Link href={`/?service=${s.slug}#contact`} className="inline-flex rounded-full bg-royal/10 px-4 py-2 text-sm font-semibold text-royal hover:bg-royal hover:text-white">{s.title}</Link></li>)}</ul>}
            <div className="grid gap-8 md:grid-cols-2">
              {m.expertise.length > 0 && <div><h3 className="mb-3 font-semibold text-navy">Areas of expertise</h3><ul className="space-y-2">{m.expertise.map((x: string) => <li key={x} className="flex gap-3 text-navy/70"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-royal" />{x}</li>)}</ul></div>}
              {m.responsibilities.length > 0 && <div><h3 className="mb-3 font-semibold text-navy">Responsibilities</h3><ul className="space-y-2">{m.responsibilities.map((x: string) => <li key={x} className="flex gap-3 text-navy/70"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan" />{x}</li>)}</ul></div>}
            </div>
            {m.experience_summary && <p className="mt-8 max-w-3xl text-navy/65">{m.experience_summary}</p>}</section>}

          {m.experience.length > 0 && <section className={sec}><H id="experience" title="Experience" />
            <ol className="relative space-y-8 border-l-2 border-line pl-8">{m.experience.map((x: any, i: number) => (
              <li key={i} className="relative"><span className="absolute -left-[41px] top-1.5 h-4 w-4 rounded-full border-4 border-white bg-royal" />
                <h3 className="text-lg font-semibold text-navy">{x.role}{x.company && <span className="font-normal text-navy/60"> · {x.company}</span>}</h3>
                {(x.start_date || x.end_date) && <p className="text-sm font-medium text-royal">{month(x.start_date)} – {x.end_date ? month(x.end_date) : 'Present'}</p>}
                {x.description && <p className="mt-2 max-w-3xl text-pretty text-navy/65">{x.description}</p>}</li>))}</ol></section>}

          {m.projects.length > 0 && <section className={sec}><H id="projects" title="Projects" sub={`Selected work ${first} has contributed to.`} />
            <div className="grid gap-6 md:grid-cols-2">{m.projects.map((p: any, i: number) => (
              <article key={i} className="overflow-hidden rounded-3xl border border-line bg-white">
                {p.image_id && <img src={`/api/media/${p.image_id}`} alt={p.title} loading="lazy" className="aspect-[16/9] w-full object-cover" />}
                <div className="p-6">{p.service_title && <span className="rounded-full bg-mist px-3 py-1 text-xs font-medium text-navy/70">{p.service_title}</span>}
                  <h3 className="mt-3 text-lg font-semibold text-navy">{p.title}</h3>
                  {p.role_in_project && <p className="text-sm font-medium text-royal">{p.role_in_project}</p>}
                  {p.description && <p className="mt-2 text-pretty text-sm leading-relaxed text-navy/65">{p.description}</p>}
                  {p.project_url && <a href={p.project_url} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-royal hover:text-electric">View project<ArrowUpRight size={15} /></a>}</div>
              </article>))}</div></section>}

          {m.skills.length > 0 && <section className={sec}><H id="skills" title="Skills" />
            <div className="grid gap-x-12 gap-y-5 md:grid-cols-2">{m.skills.filter(hasLevels).map((s: any) => (
              <div key={s.name}><div className="mb-1.5 flex justify-between text-sm font-medium text-navy"><span>{s.name}</span><span className="text-navy/55">{s.level}%</span></div>
                <div className="h-2 overflow-hidden rounded-full bg-mist" role="progressbar" aria-valuenow={s.level} aria-valuemin={0} aria-valuemax={100} aria-label={s.name}><div className="h-full rounded-full bg-royal" style={{ width: `${s.level}%` }} /></div></div>))}</div>
            {m.skills.some((s: any) => !hasLevels(s)) && <ul className={`flex flex-wrap gap-2 ${m.skills.some(hasLevels) ? 'mt-8' : ''}`}>{m.skills.filter((s: any) => !hasLevels(s)).map((s: any) => <li key={s.name} className="rounded-full border border-line bg-mist px-4 py-1.5 text-sm font-medium text-navy">{s.name}</li>)}</ul>}</section>}

          {m.milestones.length > 0 && <section className={sec}><H id="milestones" title="Milestones & achievements" />
            <ul className="grid gap-4 md:grid-cols-2">{m.milestones.map((x: any, i: number) => <li key={i} className="rounded-2xl border border-line bg-mist p-5">{x.date && <p className="text-xs font-semibold uppercase tracking-wider text-royal">{month(x.date)}</p>}<h3 className="mt-1 font-semibold text-navy">{x.title}</h3>{x.description && <p className="mt-1 text-sm text-navy/65">{x.description}</p>}</li>)}</ul></section>}

          {(m.education.length > 0 || m.certifications.length > 0) && <section className={sec}><H id="education" title="Education & certifications" />
            <div className="grid gap-10 md:grid-cols-2">
              {m.education.length > 0 && <ul className="space-y-5">{m.education.map((x: any, i: number) => <li key={i}><h3 className="font-semibold text-navy">{x.degree}</h3>{x.institution && <p className="text-navy/65">{x.institution}</p>}{(x.start_year || x.end_year) && <p className="text-sm text-royal">{[x.start_year, x.end_year].filter(Boolean).join(' – ')}</p>}</li>)}</ul>}
              {m.certifications.length > 0 && <ul className="space-y-5">{m.certifications.map((x: any, i: number) => <li key={i}><h3 className="font-semibold text-navy">{x.title}</h3><p className="text-navy/65">{[x.issuer, x.year].filter(Boolean).join(' · ')}</p>{x.credential_url && <a href={x.credential_url} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-royal hover:text-electric">View credential</a>}</li>)}</ul>}
            </div></section>}

          {(m.socials.length > 0 || m.public_email || m.public_phone) && <section className={sec}><H id="connect" title={`Connect with ${first}`} />
            <div className="flex flex-wrap gap-3">
              {m.public_email && <a href={`mailto:${m.public_email}`} className="inline-flex items-center gap-2 rounded-full border border-line px-5 py-2.5 text-sm font-medium text-navy hover:border-royal hover:text-royal"><Mail size={16} />{m.public_email}</a>}
              {m.public_phone && <a href={`tel:${m.public_phone.replace(/[^+\d]/g, '')}`} className="inline-flex items-center gap-2 rounded-full border border-line px-5 py-2.5 text-sm font-medium text-navy hover:border-royal hover:text-royal"><Phone size={16} />{m.public_phone}</a>}
              {m.location && <span className="inline-flex items-center gap-2 rounded-full border border-line px-5 py-2.5 text-sm text-navy/70"><MapPin size={16} />{m.location}</span>}
              {m.socials.map((s: any) => <a key={s.key} href={s.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-full bg-navy px-5 py-2.5 text-sm font-medium text-white hover:bg-royal">{s.label}<ExternalLink size={14} /></a>)}
            </div></section>}
        </div></div>

        {others.length > 0 && <section className="bg-mist py-16 sm:py-24"><div className="container-x"><h2 className="mb-10 text-2xl font-semibold text-navy sm:text-3xl">Meet the rest of the team</h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{others.map((o) => <MemberCard key={o.id} m={o} />)}</div></div></section>}

        <section className="bg-royal py-16 text-center text-white print:hidden"><div className="container-x">
          <h2 className="text-balance text-3xl font-semibold">Ready to build something with QEVANTRIVO?</h2>
          <p className="mx-auto mt-3 max-w-xl text-white/80">Tell us about your project and {first} and the team will get back to you.</p>
          <Link href="/#contact" className="mt-8 inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-7 py-3 font-semibold text-royal hover:bg-mist">Start a Project<ArrowRight size={18} /></Link>
        </div></section>
      </main>
      <Footer hasTeam description={pub.content.footer_description} services={pub.services} contact={pub.contact} />
      <JsonLd data={jsonLd} />
    </>
  );
}
