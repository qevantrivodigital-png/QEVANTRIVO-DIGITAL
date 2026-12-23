import Link from 'next/link';
import { ArrowRight, Clock, Star, Users } from 'lucide-react';
import { money } from '@/lib/format';
import type { ProjectCard as P } from '@/lib/showcase-data';

export function ProjectCard({ p, level = 3 }: { p: P; level?: 2 | 3 }) {
  const H: 'h2' | 'h3' = level === 2 ? 'h2' : 'h3';
  const price = money(p.starting_price, p.currency);
  const img = p.thumb_image_id || p.cover_image_id;
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-3xl border border-line bg-white shadow-[0_1px_2px_rgba(0,10,53,0.04)] transition-all duration-300 hover:-translate-y-1 hover:border-royal hover:shadow-[0_20px_40px_-20px_rgba(0,10,53,0.25)]">
      <Link href={`/projects/${p.slug}`} className="relative block aspect-[16/10] overflow-hidden bg-navy" tabIndex={-1} aria-hidden>
        {img ? <img src={`/api/media/${img}`} alt="" width={640} height={400} loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" /> : <div className="grid h-full place-items-center text-sm text-white/30">No preview image</div>}
        <span className="absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-navy">{p.category_title}</span>
        {p.featured && <span className="absolute right-4 top-4 rounded-full bg-royal px-3 py-1 text-xs font-semibold text-white">Featured</span>}
      </Link>
      <div className="flex flex-1 flex-col p-6">
        <H className="text-lg font-semibold text-navy"><Link href={`/projects/${p.slug}`} className="hover:text-royal">{p.title}</Link></H>
        {p.short_description && <p className="mt-2 line-clamp-3 text-pretty text-sm leading-relaxed text-navy/60">{p.short_description}</p>}
        {p.techs.length > 0 && <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Technologies">{p.techs.map((t: string) => <li key={t} className="rounded-full bg-mist px-2.5 py-1 text-xs font-medium text-navy/70">{t}</li>)}</ul>}
        <dl className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-navy/65">
          {p.delivery_days && <div className="flex items-center gap-1.5"><Clock size={14} className="text-royal" /><dt className="sr-only">Estimated delivery</dt><dd>~{p.delivery_days} days</dd></div>}
          {p.clients > 0 && <div className="flex items-center gap-1.5"><Users size={14} className="text-royal" /><dt className="sr-only">Clients</dt><dd>{p.clients} client{p.clients > 1 ? 's' : ''}</dd></div>}
          {p.review_count > 0 && p.rating != null && <div className="flex items-center gap-1.5"><Star size={14} className="text-royal" fill="currentColor" /><dt className="sr-only">Average rating</dt><dd>{p.rating} ({p.review_count})</dd></div>}
          {price && <div className="ml-auto font-semibold text-navy"><dt className="inline text-xs font-normal text-navy/50">From </dt><dd className="inline">{price}</dd></div>}
        </dl>
        <div className="mt-auto flex gap-2 pt-6">
          <Link href={`/projects/${p.slug}`} className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-full border border-line px-4 text-sm font-semibold text-navy transition-colors hover:border-royal hover:text-royal">View Details</Link>
          <Link href={`/projects/${p.slug}#register`} className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-full bg-royal px-4 text-sm font-semibold text-white transition-colors hover:bg-electric">Register Now<ArrowRight size={15} /></Link>
        </div>
      </div>
    </article>
  );
}
