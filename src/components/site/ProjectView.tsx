import Link from 'next/link';
import * as Icons from 'lucide-react';
import { ArrowUpRight, Check, Clock, ExternalLink, Info, Star } from 'lucide-react';
import { SectionNav } from './ProfileClient';
import { money } from '@/lib/format';
import type { ProjectDetail } from '@/lib/showcase-data';

const Icon = ({ name }: { name?: string | null }) => { const C = ((name && (Icons as any)[name]) || Icons.Sparkles) as React.ElementType; return <C size={22} strokeWidth={1.6} />; };
const H = ({ id, title, sub }: { id: string; title: string; sub?: string }) => <header className="mb-8"><h2 id={id} className="scroll-mt-28 text-2xl font-semibold text-navy sm:text-3xl">{title}</h2>{sub && <p className="mt-2 max-w-3xl text-navy/60">{sub}</p>}</header>;
const Tags = ({ items }: { items: string[] }) => <ul className="flex flex-wrap gap-1.5">{items.map((t) => <li key={t} className="rounded-full bg-mist px-3 py-1 text-sm font-medium text-navy/75">{t}</li>)}</ul>;
const sec = 'border-b border-line py-14 sm:py-16';
const Stars = ({ n }: { n: number }) => <span className="inline-flex text-amber-500" role="img" aria-label={`${n} out of 5 stars`}>{[1, 2, 3, 4, 5].map((i) => <Star key={i} size={16} fill={i <= Math.round(n) ? 'currentColor' : 'none'} />)}</span>;

export function ProjectView({ p, preview = false, register }: { p: ProjectDetail; preview?: boolean; register?: React.ReactNode }) {
  const price = money(p.starting_price, p.currency);
  const tech: [string, string[]][] = ([['Programming languages', p.languages], ['Frontend', p.frontend], ['Backend', p.backend], ['Databases', p.databases], ['Frameworks & libraries', p.frameworks], ['APIs & third-party integrations', p.integrations], ['Development tools', p.dev_tools]] as [string, string[]][]).filter(([, v]) => v.length);
  const hasTech = tech.length > 0 || p.hosting || p.security_measures.length > 0;
  const hasDelivery = p.delivery_days || p.stages.length || p.milestones.length || p.testing_process || p.deployment_process || p.support_details || p.support_days != null || p.maintenance_available;
  const nav = [
    { id: 'overview', label: 'Overview' }, hasTech && { id: 'architecture', label: 'Architecture' }, hasDelivery && { id: 'delivery', label: 'Delivery' },
    p.features.length > 0 && { id: 'features', label: 'Features' }, p.gallery.length > 0 && { id: 'gallery', label: 'Gallery' }, (p.benefits.length > 0 || p.responsive) && { id: 'benefits', label: 'What you get' },
    p.reviews.length > 0 && { id: 'reviews', label: 'Reviews' }, !preview && { id: 'register', label: 'Register' },
  ].filter(Boolean) as { id: string; label: string }[];
  const cover = p.cover_image_id || p.thumb_image_id;
  const facts = [
    p.delivery_days ? ['Estimated delivery', `~${p.delivery_days} days`] : null, p.complexity ? ['Complexity', p.complexity] : null, price ? ['Starting from', price] : null,
    p.clients > 0 ? ['Clients', String(p.clients)] : null, p.completed > 0 ? ['Completed deliveries', String(p.completed)] : null, p.active > 0 ? ['Active projects', String(p.active)] : null,
    p.review_count > 0 && p.rating != null ? ['Average rating', `${p.rating} / 5 (${p.review_count})`] : null,
  ].filter(Boolean) as string[][];

  return (
    <>
      <section className="bg-navy pb-14 pt-28 text-white sm:pb-20 sm:pt-32"><div className="container-x">
        {preview ? <p className="mb-6 rounded-xl border border-amber-300/40 bg-amber-400/10 px-4 py-3 text-sm text-amber-200">Preview mode: this project is <b>{p.status}</b> and not visible to the public.</p>
          : <nav aria-label="Breadcrumb" className="mb-8 text-sm text-white/50"><ol className="flex flex-wrap gap-2"><li><Link href="/" className="hover:text-white">Home</Link></li><li aria-hidden>/</li><li><Link href="/projects" className="hover:text-white">Projects</Link></li><li aria-hidden>/</li><li aria-current="page" className="text-white/80">{p.title}</li></ol></nav>}
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div id="overview" className="scroll-mt-28">
            <div className="flex flex-wrap gap-2"><span className="rounded-full bg-royal px-3 py-1 text-xs font-semibold">{p.category_title}</span>{p.project_type && <span className="rounded-full border border-white/20 px-3 py-1 text-xs text-white/80">{p.project_type}</span>}<span className="rounded-full border border-white/20 px-3 py-1 text-xs text-white/80 capitalize">{p.status === 'published' ? 'Available' : p.status}</span></div>
            <h1 className="mt-4 text-balance text-4xl font-semibold sm:text-5xl">{p.title}</h1>
            {p.short_description && <p className="mt-4 text-pretty text-lg text-white/70">{p.short_description}</p>}
            {(p.languages.length + p.frontend.length + p.backend.length > 0) && <div className="mt-5"><ul className="flex flex-wrap gap-1.5">{p.techs.map((t: string) => <li key={t} className="rounded-full border border-white/15 px-3 py-1 text-sm text-white/80">{t}</li>)}</ul></div>}
            {facts.length > 0 && <dl className="mt-7 flex flex-wrap gap-3">{facts.map(([k, v]) => <div key={k} className="min-w-[130px] rounded-2xl border border-white/10 bg-surface px-5 py-3"><dt className="text-xs uppercase tracking-wider text-white/45">{k}</dt><dd className="mt-0.5 font-semibold">{v}</dd></div>)}</dl>}
            <div className="mt-8 flex flex-wrap gap-3 print:hidden">
              {!preview && <a href="#register" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-royal px-6 py-3 font-semibold hover:bg-electric">Register for This Project</a>}
              {p.demo_url && <a href={p.demo_url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/20 px-5 py-3 font-medium hover:bg-white/10">Live demo<ExternalLink size={15} /></a>}
              {p.case_study_url && <a href={p.case_study_url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/20 px-5 py-3 font-medium hover:bg-white/10">Case study<ArrowUpRight size={15} /></a>}
              {p.video_url && <a href={p.video_url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/20 px-5 py-3 font-medium hover:bg-white/10">Watch video<ArrowUpRight size={15} /></a>}
            </div>
          </div>
          <div className="overflow-hidden rounded-3xl border border-white/10 bg-surface">{cover ? <img src={`/api/media/${cover}`} alt={`${p.title} main preview`} width={1200} height={750} decoding="async" fetchPriority="high" className="aspect-[16/10] w-full object-cover" /> : <div className="grid aspect-[16/10] place-items-center text-white/30">No preview image</div>}</div>
        </div>
      </div></section>
      <SectionNav items={nav} />
      <div className="bg-white"><div className="container-x">
        {p.description && <section className={sec}><H id="about" title="About this project" /><div className="max-w-3xl space-y-4 text-pretty text-lg leading-relaxed text-navy/75">{p.description.split(/\n{2,}/).map((x: string, i: number) => <p key={i}>{x}</p>)}</div></section>}

        {hasTech && <section className={sec}><H id="architecture" title="Technical architecture" sub="The technology this project is built with." />
          <div className="grid gap-6 md:grid-cols-2">{tech.map(([k, v]) => <div key={k} className="rounded-2xl border border-line p-5"><h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-navy/55">{k}</h3><Tags items={v} /></div>)}
            {p.hosting && <div className="rounded-2xl border border-line p-5"><h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-navy/55">Hosting / deployment</h3><p className="font-medium text-navy">{p.hosting}</p></div>}
            {p.security_measures.length > 0 && <div className="rounded-2xl border border-line p-5"><h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-navy/55">Security measures</h3><ul className="space-y-2">{p.security_measures.map((x: string) => <li key={x} className="flex gap-2 text-navy/75"><Icons.ShieldCheck size={18} className="mt-0.5 shrink-0 text-royal" />{x}</li>)}</ul></div>}</div></section>}

        {hasDelivery && <section className={sec}><H id="delivery" title="Development & delivery" />
          <p className="mb-8 flex max-w-3xl gap-3 rounded-2xl bg-mist p-4 text-sm text-navy/70"><Info size={18} className="mt-0.5 shrink-0 text-royal" /><span>Delivery times shown are <b>estimates</b> based on similar work. They are not a guaranteed delivery date; the final timeline is agreed with you after we review your requirements.</span></p>
          <div className="grid gap-8 md:grid-cols-2">
            {p.delivery_days && <div className="flex items-center gap-4 rounded-2xl border border-line p-5"><Clock className="text-royal" /><div><p className="text-sm text-navy/55">Estimated delivery</p><p className="text-2xl font-semibold text-navy">~{p.delivery_days} days</p></div></div>}
            {p.stages.length > 0 && <div><h3 className="mb-3 font-semibold text-navy">Development phases</h3><ol className="space-y-2">{p.stages.map((x: string, i: number) => <li key={x} className="flex gap-3 text-navy/75"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-royal text-xs font-semibold text-white">{i + 1}</span>{x}</li>)}</ol></div>}
            {p.milestones.length > 0 && <div><h3 className="mb-3 font-semibold text-navy">Expected milestones</h3><ul className="space-y-2">{p.milestones.map((x: string) => <li key={x} className="flex gap-2 text-navy/75"><Check size={18} className="mt-0.5 shrink-0 text-royal" />{x}</li>)}</ul></div>}
            {p.testing_process && <div><h3 className="mb-2 font-semibold text-navy">Testing</h3><p className="whitespace-pre-wrap text-navy/70">{p.testing_process}</p></div>}
            {p.deployment_process && <div><h3 className="mb-2 font-semibold text-navy">Deployment</h3><p className="whitespace-pre-wrap text-navy/70">{p.deployment_process}</p></div>}
            {(p.support_details || p.support_days != null || p.maintenance_available) && <div><h3 className="mb-2 font-semibold text-navy">Maintenance & support</h3><p className="text-navy/70">{[p.maintenance_available ? 'Maintenance available.' : '', p.support_days ? `${p.support_days} days of support included.` : ''].filter(Boolean).join(' ')}</p>{p.support_details && <p className="mt-2 whitespace-pre-wrap text-navy/70">{p.support_details}</p>}</div>}
          </div></section>}

        {p.features.length > 0 && <section className={sec}><H id="features" title="Complete feature breakdown" />
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{p.features.map((f: any, i: number) => <li key={i} className="rounded-2xl border border-line bg-white p-6 transition-colors hover:border-royal"><span className="mb-4 grid h-11 w-11 place-items-center rounded-xl bg-royal/10 text-royal"><Icon name={f.icon} /></span>
            {f.category && <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-navy/45">{f.category}</p>}<h3 className="font-semibold text-navy">{f.title}</h3>
            {f.description && <p className="mt-2 text-sm leading-relaxed text-navy/65">{f.description}</p>}{f.benefit && <p className="mt-3 text-sm font-medium text-royal">Benefit: <span className="font-normal text-navy/70">{f.benefit}</span></p>}</li>)}</ul></section>}

        {p.gallery.length > 0 && <section className={sec}><H id="gallery" title="Project gallery" />
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{p.gallery.map((g: any, i: number) => <li key={i} className="overflow-hidden rounded-2xl border border-line bg-mist"><a href={`/api/media/${g.image_id}`} target="_blank" rel="noopener noreferrer" aria-label={`Open ${g.kind} image full size`}><img src={`/api/media/${g.image_id}`} alt={g.alt || `${p.title} ${g.kind.toLowerCase()}`} width={800} height={500} loading="lazy" decoding="async" className="aspect-[16/10] w-full object-cover transition-transform duration-300 hover:scale-[1.03]" /></a><p className="px-4 py-2 text-xs font-medium text-navy/55">{g.kind}</p></li>)}</ul></section>}

        {(p.benefits.length > 0 || p.responsive) && <section className={sec}><H id="benefits" title="What you receive" sub="Only what is included in this project’s package." />
          <ul className="grid gap-3 sm:grid-cols-2">{[...(p.responsive ? ['Fully responsive design for mobile, tablet and desktop'] : []), ...p.benefits].map((x: string) => <li key={x} className="flex gap-3 rounded-xl bg-mist p-4 text-navy/80"><Check size={20} className="mt-0.5 shrink-0 text-royal" />{x}</li>)}</ul></section>}

        {p.reviews.length > 0 && <section className={sec}><H id="reviews" title="Client reviews" sub={`Average ${p.rating} out of 5 from ${p.review_count} approved review${p.review_count > 1 ? 's' : ''}.`} />
          <ul className="grid gap-5 md:grid-cols-2">{p.reviews.map((r: any, i: number) => <li key={i} className="rounded-2xl border border-line p-6"><div className="flex items-center justify-between gap-3"><Stars n={r.rating} /><span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700"><Icons.BadgeCheck size={14} />Verified client</span></div>
            <h3 className="mt-3 font-semibold text-navy">{r.title}</h3><p className="mt-2 whitespace-pre-wrap text-navy/70">{r.body}</p><p className="mt-4 text-sm text-navy/50">{r.display_name} · {new Date(r.created_at).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })} · Project {r.registration_status === 'Completed' ? 'completed' : r.registration_status.toLowerCase()}</p></li>)}</ul></section>}

        {!preview && <section className="py-14 sm:py-20"><H id="register" title="Register for this project" sub="Tell us what you need. Sign in with Google, share your requirements and we will get back to you." />{register}</section>}
      </div></div>
    </>
  );
}
