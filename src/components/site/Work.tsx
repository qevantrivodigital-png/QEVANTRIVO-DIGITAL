'use client';
import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, FolderOpen, X } from 'lucide-react';
import { Reveal, SplitWords } from './motion';
import { clsx } from 'clsx';

type Item = { id: number; title: string; service_slug: string; service_title: string; description: string; image_id: string | null; link_url: string | null };

export function Work({ items, services }: { items: Item[]; services: { slug: string; title: string }[] }) {
  const [filter, setFilter] = useState('all');
  const [open, setOpen] = useState<Item | null>(null);
  const shown = filter === 'all' ? items : items.filter((i) => i.service_slug === filter);

  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(null);
    window.addEventListener('keydown', k); document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = ''; };
  }, [open]);

  return (
    <section id="work" className="bg-navy py-24 text-white sm:py-32">
      <div className="container-x">
        <div className="mx-auto mb-12 max-w-3xl text-center">
          <Reveal><span className="eyebrow border-white/15 bg-white/5 text-white/70">Our Work</span></Reveal>
          <SplitWords text="Explore Our Work" className="h2 mt-5" />
        </div>

        {items.length === 0 ? (
          <Reveal className="mx-auto max-w-2xl rounded-[2rem] border border-dashed border-white/20 bg-surface px-6 py-16 text-center sm:px-12">
            <span className="mx-auto mb-6 grid h-16 w-16 place-items-center rounded-2xl bg-royal/15 text-cyan"><FolderOpen size={28} strokeWidth={1.5} /></span>
            <h3 className="text-xl font-semibold">Our portfolio is being curated</h3>
            <p className="mx-auto mt-3 max-w-md text-pretty text-white/60">Selected projects across App, Web, Software, AI ChatBot and AI Automation will be showcased here. Have something in mind? Let&apos;s talk.</p>
            <a href="#contact" className="btn-primary mt-8">Start Your Project</a>
          </Reveal>
        ) : (
          <>
            <div className="mb-10 flex flex-wrap justify-center gap-2" role="tablist" aria-label="Filter projects by service">
              {[{ slug: 'all', title: 'All' }, ...services].map((s) => (
                <button key={s.slug} role="tab" aria-selected={filter === s.slug} onClick={() => setFilter(s.slug)}
                  className={clsx('rounded-full border px-4 py-2 text-sm font-medium transition-all duration-300', filter === s.slug ? 'border-royal bg-royal text-white' : 'border-white/15 text-white/70 hover:border-white/40 hover:text-white')}>
                  {s.title}
                </button>
              ))}
            </div>
            <motion.div layout className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              <AnimatePresence mode="popLayout">
                {shown.map((p) => (
                  <motion.article layout key={p.id} initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.4 }}
                    className="group flex flex-col overflow-hidden rounded-3xl border border-white/10 bg-surface transition-colors duration-500 hover:border-electric/70">
                    <div className="relative aspect-[16/10] overflow-hidden bg-navy">
                      {p.image_id
                        ? <img src={`/api/media/${p.image_id}`} alt={`${p.title} thumbnail`} loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                        : <div className="grid h-full place-items-center"><img width={256} height={195} src="/brand/logo-mark.png" alt="" className="h-14 w-auto opacity-40" /></div>}
                    </div>
                    <div className="flex flex-1 flex-col p-6">
                      <span className="w-fit rounded-full bg-royal/15 px-3 py-1 text-xs font-medium text-cyan">{p.service_title}</span>
                      <h3 className="mt-4 text-lg font-semibold">{p.title}</h3>
                      <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-white/60">{p.description}</p>
                      <button onClick={() => setOpen(p)} className="mt-6 inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-white transition-colors hover:text-cyan">
                        View Project <ArrowUpRight size={16} className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </button>
                    </div>
                  </motion.article>
                ))}
              </AnimatePresence>
            </motion.div>
          </>
        )}
      </div>

      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[90] grid place-items-center bg-navy/80 p-4" onClick={() => setOpen(null)}>
            <motion.div role="dialog" aria-modal="true" aria-label={open.title} initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 20, opacity: 0 }} onClick={(e) => e.stopPropagation()}
              className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-white/10 bg-surface">
              {open.image_id && <img src={`/api/media/${open.image_id}`} alt={`${open.title} preview`} className="aspect-[16/9] w-full object-cover" />}
              <div className="p-7 sm:p-9">
                <div className="flex items-start justify-between gap-4">
                  <div><span className="rounded-full bg-royal/15 px-3 py-1 text-xs font-medium text-cyan">{open.service_title}</span><h3 className="mt-4 text-2xl font-semibold">{open.title}</h3></div>
                  <button onClick={() => setOpen(null)} aria-label="Close" className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/15 hover:bg-white/10"><X size={18} /></button>
                </div>
                <p className="mt-5 whitespace-pre-line text-pretty leading-relaxed text-white/70">{open.description || 'More details coming soon.'}</p>
                {open.link_url && <a href={open.link_url} target="_blank" rel="noopener noreferrer" className="btn-primary mt-7">Visit Project <ArrowUpRight size={16} /></a>}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
