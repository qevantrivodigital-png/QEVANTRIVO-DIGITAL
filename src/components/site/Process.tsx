'use client';
import { useRef } from 'react';
import { motion, useScroll, useSpring } from 'framer-motion';
import { Reveal, SplitWords } from './motion';

const STEPS = [
  { n: '01', title: 'Discovery', text: "Understand the client's requirements and project goals." },
  { n: '02', title: 'Planning', text: 'Define the project scope, structure, and development approach.' },
  { n: '03', title: 'Development', text: 'Build and refine the requested digital solution.' },
  { n: '04', title: 'Delivery', text: 'Present the completed project and handle final client feedback.' },
];

export function Process() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 80%', 'end 60%'] });
  const p = useSpring(scrollYProgress, { stiffness: 90, damping: 28 });
  return (
    <section id="process" className="bg-mist py-24 sm:py-32">
      <div className="container-x">
        <div className="mx-auto mb-16 max-w-3xl text-center">
          <Reveal><span className="eyebrow border-line bg-white text-royal">Our Process</span></Reveal>
          <SplitWords text="From Idea to Digital Reality" className="h2 mt-5" />
        </div>
        <div ref={ref} className="relative">
          {/* connector: horizontal on desktop, vertical on mobile */}
          <div className="absolute left-[27px] top-4 hidden h-[calc(100%-2rem)] w-0.5 bg-line max-lg:block" aria-hidden><motion.div style={{ scaleY: p, transformOrigin: 'top' }} className="h-full w-full bg-royal" /></div>
          <div className="absolute left-[12.5%] right-[12.5%] top-[27px] block h-0.5 bg-line max-lg:hidden" aria-hidden><motion.div style={{ scaleX: p, transformOrigin: 'left' }} className="h-full w-full bg-royal" /></div>
          <ol className="grid gap-10 lg:grid-cols-4 lg:gap-6">
            {STEPS.map((s, i) => (
              <Reveal as="li" key={s.n} delay={i * 0.12} className="relative flex gap-5 lg:block lg:text-center">
                <span className="relative z-10 grid h-14 w-14 shrink-0 place-items-center rounded-full border-2 border-royal bg-white text-sm font-semibold text-royal lg:mx-auto">{s.n}</span>
                <div className="lg:mt-6">
                  <h3 className="text-xl font-semibold">{s.title}</h3>
                  <p className="mt-2 text-pretty text-[15px] leading-relaxed text-navy/60 lg:mx-auto lg:max-w-[16rem]">{s.text}</p>
                </div>
              </Reveal>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
