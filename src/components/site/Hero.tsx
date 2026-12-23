'use client';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { SplitWords, ease } from './motion';
import { HeroVisual } from './HeroVisual';

export function Hero({ heading, description, primary, secondary }: { heading: string; description: string; primary: string; secondary: string }) {
  const go = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  const fade = (d: number) => ({ initial: { opacity: 0, y: 22 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.7, delay: d, ease } });
  return (
    <section id="home" className="relative overflow-hidden bg-navy pb-16 pt-32 text-white sm:pt-40 lg:pb-24">
      <div className="pointer-events-none absolute -top-40 right-[-10%] h-[520px] w-[520px] rounded-full bg-royal/30 blur-[120px]" aria-hidden />
      <div className="pointer-events-none absolute left-[-15%] top-1/2 h-[380px] w-[380px] rounded-full bg-cyan/10 blur-[120px]" aria-hidden />
      <div className="container-x relative">
        <div className="mx-auto max-w-4xl text-center">
          <motion.div {...fade(0.8)} className="mb-6 flex justify-center">
            <span className="eyebrow border-white/15 bg-white/5 text-white/75"><span className="h-1.5 w-1.5 rounded-full bg-cyan" />Digital Development &amp; AI Solutions Agency</span>
          </motion.div>
          <SplitWords as="h1" text={heading} inView={false} delay={0.9} className="text-balance text-[2.5rem] font-semibold leading-[1.05] sm:text-6xl lg:text-7xl" />
          <motion.p {...fade(1.3)} className="mx-auto mt-6 max-w-2xl text-pretty text-base leading-relaxed text-white/65 sm:text-lg">{description}</motion.p>
          <motion.div {...fade(1.4)} className="mt-9 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
            <button onClick={() => go('contact')} className="btn-primary">{primary}<ArrowRight size={16} /></button>
            <button onClick={() => go('services')} className="btn-outline-dark">{secondary}</button>
          </motion.div>
        </div>
        <motion.div initial={{ opacity: 0, y: 50 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, delay: 1.5, ease }} className="mt-14 sm:mt-20">
          <HeroVisual />
        </motion.div>
      </div>
    </section>
  );
}
