'use client';
import { ArrowUpRight } from 'lucide-react';
import { Reveal, SplitWords } from './motion';
import { ServiceIcon } from './icons';
import { chooseService } from '@/lib/client';
import { clsx } from 'clsx';
import Link from 'next/link';

type Svc = { slug: string; title: string; description: string };

export function Services({ heading, services }: { heading: string; services: Svc[] }) {
  return (
    <section id="services" className="relative overflow-hidden bg-navy py-24 text-white sm:py-32">
      <div className="container-x relative">
        <div className="mx-auto mb-16 max-w-3xl text-center">
          <Reveal><span className="eyebrow border-white/15 bg-white/5 text-white/70">Our Services</span></Reveal>
          <SplitWords text={heading} className="h2 mt-5 text-balance" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
          {services.map((s, i) => (
            <Reveal key={s.slug} as="article" delay={(i % 3) * 0.1}
              className={clsx('group relative flex flex-col rounded-3xl border border-white/10 bg-surface p-7 transition-all duration-500 hover:-translate-y-1.5 hover:border-electric/70 sm:p-8',
                i < 3 ? 'lg:col-span-2' : 'lg:col-span-3', i === 4 && 'sm:col-span-2')}>
              <div className="mb-10 flex items-start justify-between">
                <span className="grid h-14 w-14 place-items-center rounded-2xl bg-royal/15 text-cyan transition-all duration-500 group-hover:-translate-y-1 group-hover:bg-royal group-hover:text-white">
                  <ServiceIcon slug={s.slug} size={26} strokeWidth={1.6} />
                </span>
                <span className="text-sm font-medium tabular-nums text-white/30">{String(i + 1).padStart(2, '0')}</span>
              </div>
              <h3 className="text-xl font-semibold sm:text-2xl">{s.title}</h3>
              <p className="mt-3 flex-1 text-pretty text-[15px] leading-relaxed text-white/60">{s.description}</p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button onClick={() => chooseService(s.slug)} aria-label={`Inquire about ${s.title}`}
                  className="inline-flex w-fit items-center gap-2 rounded-full border border-white/15 px-5 py-2.5 text-sm font-semibold transition-all duration-300 hover:border-electric hover:bg-royal">
                  Inquire Now <ArrowUpRight size={16} className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </button>
                <Link href={`/services/${s.slug}`} className="rounded-full px-2 py-2.5 text-sm font-semibold text-white/80 underline-offset-4 hover:text-white hover:underline">Learn more<span className="sr-only"> about {s.title}</span></Link>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
