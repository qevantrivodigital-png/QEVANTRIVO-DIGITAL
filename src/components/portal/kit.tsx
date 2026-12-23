'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { animate, motion, useInView, useReducedMotion } from 'framer-motion';
import { clsx } from 'clsx';

export function CountUp({ value, className }: { value: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null); const reduce = useReducedMotion(); const inView = useInView(ref, { once: true });
  const [v, setV] = useState(reduce ? value : 0);
  useEffect(() => { if (!inView) return; if (reduce) { setV(value); return; } const c = animate(0, value, { duration: 0.8, ease: 'easeOut', onUpdate: (x) => setV(Math.round(x)) }); return () => c.stop(); }, [inView, value, reduce]);
  return <span ref={ref} className={className}>{v}</span>;
}

export function Ring({ percent, size = 64, label, empty }: { percent: number | null; size?: number; label?: string; empty?: string }) {
  const r = size / 2 - 6; const c = 2 * Math.PI * r; const p = percent ?? 0;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={percent == null ? empty || 'No data' : `${label ?? 'Progress'} ${p}%`}>
      <svg viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,.12)" strokeWidth="6" />
        {percent != null && <motion.circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#E7A23E" strokeWidth="6" strokeLinecap="round" strokeDasharray={c} initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - p / 100) }} transition={{ duration: 0.9, ease: 'easeOut' }} />}
      </svg>
      <span className="absolute inset-0 grid place-items-center text-[13px] font-semibold text-white">{percent == null ? '—' : `${p}%`}</span>
    </div>
  );
}

export function Segments({ total, filled, labels, dark = true }: { total: number; filled: number; labels?: string[]; dark?: boolean }) {
  return (
    <div>
      <div className="flex gap-1.5">{Array.from({ length: total }, (_, i) => <motion.span key={i} className="h-2 flex-1 rounded-full" style={{ background: i < filled ? '#E7A23E' : dark ? 'rgba(255,255,255,.14)' : 'rgba(25,24,39,.12)' }} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: i * 0.06 }} />)}</div>
      {labels && <div className="mt-2 flex gap-1.5">{labels.map((l, i) => <span key={l} className={clsx('flex-1 text-center text-[10px] leading-tight sm:text-[11px]', i < filled ? 'font-semibold text-white' : 'text-[#A9A6B5]')}>{l}</span>)}</div>}
    </div>
  );
}

export function Bar({ percent, dark }: { percent: number; dark?: boolean }) {
  return <div className={clsx('h-2 overflow-hidden rounded-full', dark ? 'bg-white/12' : 'bg-[#191827]/10')} role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}><motion.div className="h-full rounded-full bg-[#E7A23E]" initial={{ width: 0 }} animate={{ width: `${percent}%` }} transition={{ duration: 0.8, ease: 'easeOut' }} /></div>;
}

const TONE: Record<string, string> = { Completed: 'bg-[#36C779]/15 text-[#1c8a52]', Paid: 'bg-[#36C779]/15 text-[#1c8a52]', Confirmed: 'bg-[#36C779]/15 text-[#1c8a52]', Active: 'bg-[#36C779]/15 text-[#1c8a52]', Done: 'bg-[#36C779]/15 text-[#1c8a52]',
  Pending: 'bg-[#F0AD45]/20 text-[#9a6410]', Requested: 'bg-[#F0AD45]/20 text-[#9a6410]', Overdue: 'bg-[#E35B63]/15 text-[#b8323b]', Rejected: 'bg-[#E35B63]/15 text-[#b8323b]', Cancelled: 'bg-[#191827]/10 text-[#191827]/60', 'Past due': 'bg-[#E35B63]/15 text-[#b8323b]' };
export const Pill = ({ children }: { children: string }) => <span className={clsx('inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold', TONE[children] ?? 'bg-[#E7A23E]/18 text-[#8a5a0c]')}>{children}</span>;

export function PEmpty({ title, text, href, cta }: { title: string; text: string; href?: string; cta?: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-[#191827]/20 bg-[#fffaf2] px-6 py-12 text-center">
      <svg viewBox="0 0 64 64" className="mx-auto h-14 w-14" aria-hidden><rect x="10" y="14" width="44" height="36" rx="8" fill="#F7F1E6" stroke="#191827" strokeOpacity=".25" strokeWidth="2" /><path d="M20 28h24M20 36h14" stroke="#E7A23E" strokeWidth="3" strokeLinecap="round" /></svg>
      <p className="mt-3 text-lg font-semibold">{title}</p><p className="mx-auto mt-1 max-w-sm text-sm text-[#191827]/60">{text}</p>
      {href && cta && <Link href={href} className="p-btn mt-5">{cta}</Link>}
    </div>
  );
}
export const PSkeleton = ({ className }: { className?: string }) => <div className={clsx('p-skel', className)} aria-hidden />;
export const Avatar = ({ id, name, has }: { id: number; name: string; has: boolean }) => has ? <img src={`/api/account/team-photo/${id}`} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover" /> : <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#E7A23E] text-sm font-bold text-[#191827]">{name.slice(0, 1)}</span>;
