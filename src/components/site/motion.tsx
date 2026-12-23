'use client';
import { motion, useReducedMotion } from 'framer-motion';
import type { ElementType } from 'react';

export const ease = [0.22, 1, 0.36, 1] as const;

export function Reveal({ children, delay = 0, y = 28, className, as = 'div' }: { children: React.ReactNode; delay?: number; y?: number; className?: string; as?: 'div' | 'li' | 'article' | 'section' }) {
  const M = (motion as any)[as];
  return (
    <M initial={{ opacity: 0, y }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-60px' }} transition={{ duration: 0.8, delay, ease }} className={className}>
      {children}
    </M>
  );
}

/** Headline that reveals word by word (staggered), like the reference. */
export function SplitWords({ text, as: Tag = 'h2', className, delay = 0, inView = true }: { text: string; as?: ElementType; className?: string; delay?: number; inView?: boolean }) {
  const reduce = useReducedMotion();
  const words = text.split(' ');
  const trigger = inView ? { whileInView: 'show', viewport: { once: true, margin: '-60px' } } : { animate: 'show' };
  return (
    <Tag className={className} aria-label={text}>
      <motion.span initial="hidden" {...trigger} transition={{ staggerChildren: 0.06, delayChildren: delay }} aria-hidden className="inline">
        {words.map((w, i) => (
          <span key={i} className="inline-block overflow-hidden align-bottom pb-[0.16em] -mb-[0.16em] pt-[0.04em] -mt-[0.04em]">
            <motion.span
              className="inline-block"
              variants={{ hidden: { y: reduce ? 0 : '110%', opacity: reduce ? 1 : 0 }, show: { y: 0, opacity: 1 } }}
              transition={{ duration: 0.75, ease }}
            >
              {w}
              {i < words.length - 1 ? ' ' : ''}
            </motion.span>
          </span>
        ))}
      </motion.span>
    </Tag>
  );
}
