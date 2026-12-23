import Link from 'next/link';
import { clsx } from 'clsx';
import { Reveal } from '../motion';
import { ContactSection } from '../ContactSection';
import { NewsletterForm } from './NewsletterForm';
import { ProjectCard } from '../ProjectCard';
import { getPublicData } from '@/lib/public-data';
import { getTeamCards } from '@/lib/team-data';
import { listProjects } from '@/lib/showcase-data';
import { query } from '@/lib/db';
import { cachedPublic } from '@/lib/cache';
import { cleanHtml, safeHref, videoEmbed } from '@/lib/cms';
import { money } from '@/lib/format';
import type { CmsSection } from '@/lib/cms-shared';

const BG: Record<string, string> = { white: 'bg-white text-navy', mist: 'bg-mist text-navy', navy: 'bg-navy text-white', royal: 'bg-royal text-white', electric: 'bg-electric text-white' };
const PAD: Record<string, string> = { sm: 'py-10 sm:py-14', md: 'py-16 sm:py-24', lg: 'py-24 sm:py-36' };
const dark = (bg?: string) => ['navy', 'royal', 'electric'].includes(bg ?? '');
const GRID: Record<string, string> = { 'grid-2': 'sm:grid-cols-2', 'grid-3': 'sm:grid-cols-2 lg:grid-cols-3', 'grid-4': 'sm:grid-cols-2 lg:grid-cols-4', center: 'sm:grid-cols-2 lg:grid-cols-3', left: 'sm:grid-cols-2 lg:grid-cols-3', right: 'sm:grid-cols-2 lg:grid-cols-3' };

const loadReviews = cachedPublic('cms-reviews', () => query<any>(`SELECT r.id, r.rating, r.title, r.body, r.display_name FROM showcase_reviews r WHERE r.status='approved' AND r.published ORDER BY r.created_at DESC LIMIT 24`), 120);
const loadPlans = cachedPublic('cms-plans', () => query<any>(`SELECT id,service_slug,name,tagline,price::float8 AS price,currency,billing,features,popular FROM pricing_plans WHERE status='published' ORDER BY sort_order, id LIMIT 24`), 120);

function Buttons({ list, onDark }: { list?: { label: string; href: string }[]; onDark: boolean }) {
  const b = (list ?? []).filter((x) => x.label && safeHref(x.href));
  if (!b.length) return null;
  return (
    <div className="mt-8 flex flex-wrap justify-center gap-3">
      {b.map((x, i) => {
        const ext = /^https?:\/\//i.test(x.href);
        const cls = clsx('inline-flex min-h-[44px] items-center rounded-full px-6 py-3 text-sm font-semibold transition-colors', i === 0 ? (onDark ? 'bg-white text-navy hover:bg-cyan' : 'bg-royal text-white hover:bg-electric') : (onDark ? 'border border-white/30 text-white hover:bg-white/10' : 'border border-line text-navy hover:border-royal hover:text-royal'));
        return ext || x.href.startsWith('mailto:') || x.href.startsWith('tel:') ? <a key={i} href={x.href} className={cls} {...(ext ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{x.label}</a> : <Link key={i} href={x.href} className={cls}>{x.label}</Link>;
      })}
    </div>
  );
}
const Img = ({ id, alt = '', className }: { id?: string; alt?: string; className?: string }) => (id ? <img src={`/api/media/${id}`} alt={alt} loading="lazy" decoding="async" className={className} /> : null);

function Head({ s }: { s: CmsSection }) {
  const d = s.data; const dk = dark(d.bg);
  if (!d.heading && !d.subtitle && !d.description) return null;
  return (
    <div className={clsx('mx-auto mb-10 max-w-3xl', d.layout === 'left' ? 'text-left' : 'text-center')}>
      {d.subtitle && <p className={clsx('text-sm font-semibold uppercase tracking-[0.14em]', dk ? 'text-cyan' : 'text-royal')}>{d.subtitle}</p>}
      {d.heading && <h2 className="mt-3 text-balance text-3xl font-semibold tracking-tight sm:text-4xl">{d.heading}</h2>}
      {d.description && <p className={clsx('mt-4 whitespace-pre-line text-pretty text-base leading-relaxed sm:text-lg', dk ? 'text-white/70' : 'text-navy/65')}>{d.description}</p>}
    </div>
  );
}

async function Body({ s }: { s: CmsSection }) {
  const d = s.data; const dk = dark(d.bg); const lim = d.limit ?? 6; const grid = GRID[d.layout ?? 'grid-3'];
  const card = clsx('rounded-2xl border p-6', dk ? 'border-white/10 bg-white/5' : 'border-line bg-white');
  const muted = dk ? 'text-white/65' : 'text-navy/60';
  switch (s.type) {
    case 'hero':
      return (<div className="text-center">{d.subtitle && <p className={clsx('text-sm font-semibold uppercase tracking-[0.14em]', dk ? 'text-cyan' : 'text-royal')}>{d.subtitle}</p>}
        <h1 className="mx-auto mt-4 max-w-4xl text-balance text-4xl font-semibold tracking-tight sm:text-6xl">{d.heading}</h1>
        {d.description && <p className={clsx('mx-auto mt-6 max-w-2xl whitespace-pre-line text-pretty text-lg', muted)}>{d.description}</p>}
        <Buttons list={d.buttons} onDark={dk} />{d.image_id && <Img id={d.image_id} className="mx-auto mt-12 max-h-[480px] w-auto rounded-3xl object-contain" />}</div>);
    case 'about':
      return (<div className={clsx('grid items-center gap-10', d.image_id && 'lg:grid-cols-2')}>
        <div className={d.layout === 'right' ? 'lg:order-2' : ''}>{d.subtitle && <p className={clsx('text-sm font-semibold uppercase tracking-[0.14em]', dk ? 'text-cyan' : 'text-royal')}>{d.subtitle}</p>}
          {d.heading && <h2 className="mt-3 text-balance text-3xl font-semibold tracking-tight sm:text-4xl">{d.heading}</h2>}
          {d.description && <p className={clsx('mt-5 whitespace-pre-line text-pretty text-base leading-relaxed sm:text-lg', muted)}>{d.description}</p>}
          <div className="[&>div]:justify-start"><Buttons list={d.buttons} onDark={dk} /></div></div>
        {d.image_id && <Img id={d.image_id} className="w-full rounded-3xl object-cover" />}</div>);
    case 'services': {
      const { services } = await getPublicData();
      return (<><Head s={s} /><ul className={clsx('grid gap-4', grid)}>{services.slice(0, lim).map((x) => <li key={x.slug} className={card}><h3 className="text-lg font-semibold"><Link href={`/services/${x.slug}`} className="hover:underline">{x.title}</Link></h3><p className={clsx('mt-2 text-sm leading-relaxed', muted)}>{x.description}</p></li>)}</ul></>);
    }
    case 'pricing': {
      const plans = (await loadPlans()).slice(0, lim);
      return (<><Head s={s} />{plans.length === 0 ? <p className={clsx('text-center text-sm', muted)}>Pricing plans will appear here once they are published.</p> :
        <ul className={clsx('grid gap-4', grid)}>{plans.map((p: any) => <li key={p.id} className={clsx(card, p.popular && 'ring-2 ring-royal')}><h3 className="text-lg font-semibold">{p.name}</h3>{p.tagline && <p className={clsx('mt-1 text-sm', muted)}>{p.tagline}</p>}
          <p className="mt-4 text-2xl font-semibold">{p.price == null ? 'Custom quote' : money(p.price, p.currency)}<span className={clsx('ml-1 text-xs font-normal', muted)}>{p.price == null ? '' : p.billing}</span></p>
          <ul className="mt-4 space-y-1.5 text-sm">{(p.features as string[]).slice(0, 8).map((f) => <li key={f}>✓ {f}</li>)}</ul></li>)}</ul>}<Buttons list={[{ label: 'View all plans', href: '/pricing' }]} onDark={dk} /></>);
    }
    case 'portfolio': {
      const { portfolio } = await getPublicData();
      return (<><Head s={s} /><ul className={clsx('grid gap-4', grid)}>{portfolio.slice(0, lim).map((p: any) => <li key={p.id} className={clsx(card, 'overflow-hidden !p-0')}><Img id={p.image_id} className="aspect-[16/10] w-full object-cover" /><div className="p-5"><h3 className="font-semibold">{p.title}</h3><p className={clsx('mt-1 line-clamp-3 text-sm', muted)}>{p.description}</p></div></li>)}</ul></>);
    }
    case 'showcase': {
      const r = await listProjects({ pageSize: lim, page: 1 } as any);
      return (<><Head s={s} /><ul className={clsx('grid gap-5', grid)}>{r.items.map((p: any) => <li key={p.id}><ProjectCard p={p} /></li>)}</ul><Buttons list={[{ label: 'Browse all projects', href: '/projects' }]} onDark={dk} /></>);
    }
    case 'testimonials': {
      const rv = (await loadReviews()).slice(0, lim);
      return (<><Head s={s} />{rv.length === 0 ? <p className={clsx('text-center text-sm', muted)}>Approved client reviews will appear here.</p> :
        <ul className={clsx('grid gap-4', grid)}>{rv.map((r: any) => <li key={r.id} className={card}><p aria-label={`${r.rating} out of 5`} className="text-sm text-amber-500">{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</p><h3 className="mt-2 font-semibold">{r.title}</h3><p className={clsx('mt-1 text-sm', muted)}>{r.body}</p><p className="mt-3 text-sm font-medium">{r.display_name}</p></li>)}</ul>}</>);
    }
    case 'team': {
      const t = (await getTeamCards().catch(() => [])).slice(0, lim);
      return (<><Head s={s} /><ul className={clsx('grid gap-4', grid)}>{t.map((m) => <li key={m.id} className={clsx(card, 'text-center')}>{m.photo_id && <Img id={m.photo_id} alt={m.full_name} className="mx-auto mb-4 h-24 w-24 rounded-full object-cover" />}<h3 className="font-semibold"><Link href={`/team/${m.slug}`} className="hover:underline">{m.full_name}</Link></h3><p className={clsx('text-sm', muted)}>{m.job_title}</p></li>)}</ul></>);
    }
    case 'stats': case 'features': case 'process': case 'tech': {
      const items = (d.items ?? []).filter((i) => i.title);
      return (<><Head s={s} />{items.length > 0 && <ul className={clsx('grid gap-4', grid)}>{items.map((i, n) => (
        <li key={n} className={clsx(card, s.type === 'stats' && 'text-center', s.type === 'tech' && 'text-center')}>
          {s.type === 'process' && <span className="mb-3 grid h-8 w-8 place-items-center rounded-full bg-royal text-sm font-semibold text-white">{n + 1}</span>}
          {i.image_id && <Img id={i.image_id} className="mb-3 h-12 w-12 rounded-lg object-cover" />}
          <p className={clsx(s.type === 'stats' ? 'text-3xl font-semibold' : 'font-semibold')}>{i.title}</p>{i.text && <p className={clsx('mt-1 text-sm', muted)}>{i.text}</p>}</li>))}</ul>}</>);
    }
    case 'gallery': {
      const items = (d.items ?? []).filter((i) => i.image_id);
      return (<><Head s={s} /><ul className={clsx('grid gap-3', grid)}>{items.map((i, n) => <li key={n} className="overflow-hidden rounded-2xl"><Img id={i.image_id} alt={i.title} className="aspect-[4/3] w-full object-cover" />{i.text && <p className={clsx('p-2 text-xs', muted)}>{i.text}</p>}</li>)}</ul></>);
    }
    case 'faq': {
      const { faqs } = await getPublicData();
      return (<><Head s={s} /><div className="mx-auto max-w-3xl space-y-3">{faqs.slice(0, lim).map((f: any) => <details key={f.id} className={clsx(card, 'group !p-0')}><summary className="cursor-pointer list-none px-5 py-4 font-semibold">{f.question}</summary><p className={clsx('px-5 pb-5 text-sm leading-relaxed', muted)}>{f.answer}</p></details>)}</div></>);
    }
    case 'contact': {
      const { services, contact } = await getPublicData();
      return <ContactSection heading={d.heading || 'Have a Project in Mind?'} text={d.description || "Let's discuss your idea."} services={services} contact={contact} />;
    }
    case 'cta':
      return (<div className="text-center">{d.heading && <h2 className="mx-auto max-w-3xl text-balance text-3xl font-semibold tracking-tight sm:text-4xl">{d.heading}</h2>}{d.description && <p className={clsx('mx-auto mt-4 max-w-2xl whitespace-pre-line', muted)}>{d.description}</p>}<Buttons list={d.buttons} onDark={dk} /></div>);
    case 'newsletter':
      return (<div className="text-center">{d.heading && <h2 className="text-balance text-3xl font-semibold tracking-tight sm:text-4xl">{d.heading || 'Stay in the loop'}</h2>}{d.description && <p className={clsx('mx-auto mt-3 max-w-xl', muted)}>{d.description}</p>}<NewsletterForm source={`page:${s.id}`} dark={dk} /></div>);
    case 'html':
      return (<><Head s={s} /><div className="prose-cms mx-auto max-w-3xl space-y-4 [&_a]:text-royal [&_a]:underline [&_blockquote]:border-l-4 [&_blockquote]:pl-4 [&_h2]:text-2xl [&_h2]:font-semibold [&_h3]:text-xl [&_h3]:font-semibold [&_img]:max-w-full [&_img]:rounded-xl [&_ol]:list-decimal [&_ol]:pl-6 [&_table]:w-full [&_td]:border [&_td]:p-2 [&_th]:border [&_th]:p-2 [&_ul]:list-disc [&_ul]:pl-6" dangerouslySetInnerHTML={{ __html: cleanHtml(d.html ?? '') }} /></>);
    case 'video': {
      const v = d.video_url ? videoEmbed(d.video_url) : null;
      return (<><Head s={s} />{v ? <div className="mx-auto aspect-video max-w-4xl overflow-hidden rounded-2xl bg-black">{v.kind === 'iframe' ? <iframe src={v.src} title={d.heading || 'Video'} loading="lazy" allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" sandbox="allow-scripts allow-same-origin allow-presentation allow-popups" className="h-full w-full" /> : <video src={v.src} controls preload="metadata" className="h-full w-full" />}</div> : null}</>);
    }
  }
  return null;
}

/** Renders published sections. Visibility flags are honoured; bound sections read live published data. */
export async function CmsSections({ sections }: { sections: CmsSection[] }) {
  const list = sections.filter((s) => s.visible);
  return (
    <>
      {await Promise.all(list.map(async (s) => {
        const d = s.data; const bg = BG[d.bg ?? 'white'] ?? BG.white;
        const inner = <div className="container-x"><Body s={s} /></div>;
        return (
          <section key={s.id} id={`s-${s.id}`} data-section={s.type} className={clsx(bg, PAD[d.spacing ?? 'md'], s.hideMobile && 'max-sm:hidden', s.hideDesktop && 'sm:hidden')}>
            {d.animation && d.animation !== 'none' ? <Reveal y={d.animation === 'slide' ? 40 : 12}>{inner}</Reveal> : inner}
          </section>
        );
      }))}
    </>
  );
}
