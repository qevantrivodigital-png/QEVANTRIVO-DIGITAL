'use client';
import { useEffect, useState } from 'react';
import { Check, Link2 } from 'lucide-react';
import { clsx } from 'clsx';

export function CopyLink({ className }: { className?: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(window.location.href); setOk(true); setTimeout(() => setOk(false), 2000); } catch {} }} className={className}>
      {ok ? <Check size={16} /> : <Link2 size={16} />}{ok ? 'Link copied' : 'Copy link'}
    </button>
  );
}

export function SectionNav({ items }: { items: { id: string; label: string }[] }) {
  const [active, setActive] = useState(items[0]?.id);
  useEffect(() => {
    const els = items.map((i) => document.getElementById(i.id)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && setActive(e.target.id)), { rootMargin: '-30% 0px -60% 0px' });
    els.forEach((e) => io.observe(e)); return () => io.disconnect();
  }, [items]);
  return (
    <nav aria-label="Profile sections" className="sticky top-0 z-30 border-b border-line bg-white/90 backdrop-blur print:hidden">
      <ul className="container-x flex gap-1 overflow-x-auto py-2.5 [scrollbar-width:none]">
        {items.map((i) => (
          <li key={i.id} className="shrink-0"><a href={`#${i.id}`} onClick={(e) => { e.preventDefault(); document.getElementById(i.id)?.scrollIntoView({ behavior: 'smooth' }); }} aria-current={active === i.id ? 'true' : undefined}
            className={clsx('block rounded-full px-4 py-1.5 text-sm font-medium transition-colors', active === i.id ? 'bg-royal text-white' : 'text-navy/70 hover:bg-mist hover:text-navy')}>{i.label}</a></li>
        ))}
      </ul>
    </nav>
  );
}
