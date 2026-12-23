'use client';
import { useId, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import { Reveal, SplitWords } from './motion';
import { clsx } from 'clsx';

export function FAQ({ items }: { items: { id: number; question: string; answer: string }[] }) {
  const [open, setOpen] = useState<number | null>(items[0]?.id ?? null);
  const uid = useId();
  if (!items.length) return null;
  return (
    <section id="faq" className="bg-mist py-24 sm:py-32">
      <div className="container-x max-w-4xl">
        <div className="mb-14 text-center">
          <Reveal><span className="eyebrow border-line bg-white text-royal">FAQ</span></Reveal>
          <SplitWords text="Frequently Asked Questions" className="h2 mt-5" />
        </div>
        <div className="space-y-3">
          {items.map((f, i) => {
            const isOpen = open === f.id;
            return (
              <Reveal key={f.id} delay={i * 0.05}>
                <div className={clsx('overflow-hidden rounded-2xl border bg-white transition-colors duration-300', isOpen ? 'border-royal' : 'border-line hover:border-royal/50')}>
                  <h3>
                    <button onClick={() => setOpen(isOpen ? null : f.id)} aria-expanded={isOpen} aria-controls={`${uid}-${f.id}`} id={`${uid}-b${f.id}`}
                      className="flex w-full items-center justify-between gap-4 px-5 py-5 text-left text-base font-semibold sm:px-7 sm:text-lg">
                      {f.question}
                      <motion.span animate={{ rotate: isOpen ? 180 : 0 }} transition={{ duration: 0.35 }} className={clsx('grid h-8 w-8 shrink-0 place-items-center rounded-full', isOpen ? 'bg-royal text-white' : 'bg-mist text-navy')}><ChevronDown size={16} /></motion.span>
                    </button>
                  </h3>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div id={`${uid}-${f.id}`} role="region" aria-labelledby={`${uid}-b${f.id}`} initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }} className="overflow-hidden">
                        <motion.p initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.3, delay: 0.1 }} className="whitespace-pre-line px-5 pb-6 text-pretty leading-relaxed text-navy/65 sm:px-7">{f.answer}</motion.p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
