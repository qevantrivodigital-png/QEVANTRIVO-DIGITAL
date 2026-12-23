'use client';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { clsx } from 'clsx';
import { Reveal, SplitWords } from './motion';
import type { TeamCard } from '@/lib/team-data';

export function MemberCard({ m, delay = 0 }: { m: TeamCard; delay?: number }) {
  return (
    <Reveal as="article" delay={delay} className="group flex h-full w-full flex-col overflow-hidden rounded-3xl border border-line bg-white transition-all duration-500 hover:-translate-y-1 hover:border-royal">
      <Link href={`/team/${m.slug}`} className="relative block aspect-[4/5] overflow-hidden bg-navy" aria-label={`View ${m.full_name}'s profile`}>
        {m.photo_id ? <img src={`/api/media/${m.photo_id}`} alt={m.full_name} loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
          : <div className="grid h-full place-items-center text-7xl font-semibold text-white/25">{m.full_name.slice(0, 1)}</div>}
        {m.is_leader && <span className="absolute left-4 top-4 rounded-full bg-royal px-3 py-1 text-xs font-semibold text-white">Leadership</span>}
      </Link>
      <div className="flex flex-1 flex-col p-6">
        <h3 className="text-xl font-semibold text-navy">{m.full_name}</h3>
        <p className="mt-1 text-sm font-medium text-royal">{m.job_title}</p>
        {m.department && <span className="mt-3 w-fit rounded-full bg-mist px-3 py-1 text-xs font-medium text-navy/70">{m.department}</span>}
        {m.short_bio && <p className="mt-3 line-clamp-3 text-pretty text-sm leading-relaxed text-navy/60">{m.short_bio}</p>}
        {m.services.length > 0 && <ul className="mt-4 flex flex-wrap gap-1.5">{m.services.map((s) => <li key={s.slug} className="rounded-full border border-line px-2.5 py-0.5 text-xs text-navy/65">{s.title}</li>)}</ul>}
        <div className="mt-auto flex items-center justify-between gap-3 pt-6">
          <ul className="flex gap-1.5" aria-label={`${m.full_name} on social media`}>
            {m.socials.slice(0, 4).map((s) => <li key={s.key}><a href={s.url} target="_blank" rel="noopener noreferrer" aria-label={`${m.full_name} on ${s.label}`} className="grid h-8 min-w-8 place-items-center rounded-full border border-line px-1.5 text-[11px] font-bold text-navy/70 transition-colors hover:border-royal hover:bg-royal hover:text-white">{s.short}</a></li>)}
          </ul>
          <Link href={`/team/${m.slug}`} className="inline-flex items-center gap-1 text-sm font-semibold text-royal hover:text-electric">View Profile<ArrowUpRight size={16} /></Link>
        </div>
      </div>
    </Reveal>
  );
}

export function Team({ heading, text, members }: { heading: string; text: string; members: TeamCard[] }) {
  const [svc, setSvc] = useState('all');
  const chips = useMemo(() => { const m = new Map<string, string>(); members.forEach((x) => x.services.forEach((s) => m.set(s.slug, s.title))); return [...m]; }, [members]);
  const shown = svc === 'all' ? members : members.filter((m) => m.services.some((s) => s.slug === svc));
  if (!members.length) return null;
  return (
    <section id="team" className="bg-mist py-24 sm:py-32">
      <div className="container-x">
        <div className="mx-auto mb-12 max-w-3xl text-center">
          <Reveal><span className="eyebrow border-line bg-white text-royal">Our Team</span></Reveal>
          <SplitWords text={heading} className="h2 mt-5 text-balance text-navy" />
          {text && <Reveal delay={0.1}><p className="mx-auto mt-5 max-w-2xl text-pretty text-navy/60">{text}</p></Reveal>}
        </div>
        {members.length >= 2 && chips.length > 1 && (
          <div className="mb-10 flex flex-wrap justify-center gap-2" role="group" aria-label="Filter team by service">
            {[['all', 'All'], ...chips].map(([k, l]) => <button key={k} onClick={() => setSvc(k)} aria-pressed={svc === k} className={clsx('rounded-full border px-4 py-1.5 text-sm font-medium transition-colors', svc === k ? 'border-royal bg-royal text-white' : 'border-line bg-white text-navy hover:border-royal')}>{l}</button>)}
          </div>
        )}
        <div data-team-grid className="flex flex-wrap justify-center gap-6">
          {shown.map((m, i) => <div key={m.id} data-team-card className="flex min-w-0 w-full max-w-[26rem] sm:w-[calc(50%-12px)] sm:max-w-none lg:w-[calc(33.333%-16px)] xl:w-[calc(25%-18px)]"><MemberCard m={m} delay={(i % 4) * 0.08} /></div>)}
        </div>
      </div>
    </section>
  );
}
