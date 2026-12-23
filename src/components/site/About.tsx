'use client';
import { motion } from 'framer-motion';
import { Reveal, SplitWords, ease } from './motion';
import { ServiceIcon } from './icons';

export function About({ heading, body, services }: { heading: string; body: string; services: { slug: string; title: string }[] }) {
  const paras = body.split(/\n\s*\n/).filter(Boolean);
  return (
    <section id="about" className="bg-mist py-24 sm:py-32">
      <div className="container-x">
        <div className="mx-auto mb-14 max-w-3xl text-center">
          <Reveal><span className="eyebrow border-line bg-white text-royal">About QEVANTRIVO</span></Reveal>
          <SplitWords text={heading} className="h2 mt-5 text-balance" />
        </div>
        <div className="grid items-stretch gap-6 lg:grid-cols-2 lg:gap-10">
          {/* visual panel: reveals with a clip animation */}
          <motion.div initial={{ clipPath: 'inset(0 0 100% 0 round 32px)' }} whileInView={{ clipPath: 'inset(0 0 0% 0 round 32px)' }} viewport={{ once: true, margin: '-80px' }} transition={{ duration: 1.1, ease }}
            className="relative min-h-[360px] overflow-hidden rounded-[2rem] bg-navy p-6 sm:p-10" aria-hidden>
            <div className="relative flex h-full flex-col justify-between gap-8">
              <div className="rounded-2xl border border-white/10 bg-surface p-4 sm:p-5">
                <div className="mb-4 flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-white/20" /><i className="h-2.5 w-2.5 rounded-full bg-white/20" /><i className="h-2.5 w-2.5 rounded-full bg-white/20" /></div>
                <div className="space-y-2.5 font-mono text-xs text-white/50">
                  {[['w-1/3', 'bg-cyan'], ['w-2/3', 'bg-white/20'], ['w-1/2', 'bg-royal'], ['w-3/4', 'bg-white/20'], ['w-2/5', 'bg-electric']].map(([w, c], i) => (
                    <motion.div key={i} initial={{ scaleX: 0 }} whileInView={{ scaleX: 1 }} viewport={{ once: true }} transition={{ duration: 0.8, delay: 0.6 + i * 0.12, ease }} style={{ transformOrigin: 'left' }} className={`h-2 rounded-full ${w} ${c}`} />
                  ))}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {services.map((s, i) => (
                  <motion.span key={s.slug} initial={{ opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: 0.9 + i * 0.1, duration: 0.6 }}
                    className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3.5 py-2 text-xs font-medium text-white/80 sm:text-sm">
                    <ServiceIcon slug={s.slug} size={15} className="text-cyan" />{s.title}
                  </motion.span>
                ))}
              </div>
            </div>
          </motion.div>
          <Reveal delay={0.15} className="flex flex-col justify-center rounded-[2rem] border border-line bg-white p-7 sm:p-12">
            <div className="space-y-5 text-pretty text-base leading-relaxed text-navy/70 sm:text-lg">
              {paras.map((p, i) => <p key={i}>{p}</p>)}
            </div>
            <a href="#contact" className="btn-primary mt-8 w-fit">Discuss Your Project</a>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
