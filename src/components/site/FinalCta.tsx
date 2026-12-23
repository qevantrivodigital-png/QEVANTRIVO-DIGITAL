'use client';
import { ArrowRight } from 'lucide-react';
import { Reveal, SplitWords } from './motion';

export function FinalCta({ heading, text }: { heading: string; text: string }) {
  return (
    <section className="bg-mist px-3 pb-3 sm:px-5 sm:pb-5">
      <div className="relative mx-auto overflow-hidden rounded-[2rem] bg-royal px-6 py-20 text-center text-white sm:rounded-[2.5rem] sm:py-28">
        <div className="pointer-events-none absolute right-6 top-6 hidden opacity-20 sm:block" aria-hidden><img width={256} height={195} src="/brand/logo-mark.png" alt="" className="w-40" /></div>
        <div className="relative mx-auto max-w-3xl">
          <SplitWords text={heading} className="text-balance text-3xl font-semibold leading-[1.1] sm:text-5xl lg:text-6xl" />
          <Reveal delay={0.2}><p className="mx-auto mt-6 max-w-xl text-pretty text-lg text-white/80">{text}</p></Reveal>
          <Reveal delay={0.3}>
            <button onClick={() => document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' })} className="btn-white mt-10 !px-8 !py-4 text-base">Start Your Project <ArrowRight size={18} /></button>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
