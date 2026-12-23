'use client';
import { useId, useMemo, useState } from 'react';
import { motion } from 'framer-motion';

type Pt = { t: string; n: number };
const fmtT = (t: string, unit: string) => { const d = new Date(t + 'T00:00:00'); return unit === 'month' ? d.toLocaleDateString(undefined, { month: 'short', year: '2-digit' }) : d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }); };

/** Monotone-ish smooth path through points. */
function smooth(pts: [number, number][]) {
  if (pts.length < 2) return '';
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], cx = (x0 + x1) / 2;
    d += ` C${cx},${y0} ${cx},${y1} ${x1},${y1}`;
  }
  return d;
}

export function Sparkline({ data, className = 'h-10 w-full' }: { data: number[]; className?: string }) {
  const w = 120, h = 36; const max = Math.max(1, ...data);
  const pts = data.map((v, i) => [data.length === 1 ? w / 2 : (i / (data.length - 1)) * w, h - 3 - (v / max) * (h - 8)] as [number, number]);
  if (!data.some((v) => v > 0)) return <div className={`${className} flex items-end`}><div className="h-px w-full bg-line" /></div>;
  return <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className={className} aria-hidden><path d={smooth(pts)} fill="none" stroke="rgb(var(--c-electric))" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinecap="round" /></svg>;
}

export function AreaChart({ series, unit, height = 260 }: { series: { name: string; color: string; data: Pt[] }[]; unit: string; height?: number }) {
  const uid = useId(); const [hover, setHover] = useState<number | null>(null);
  const W = 800, H = height, P = { l: 34, r: 12, t: 12, b: 26 };
  const n = series[0]?.data.length ?? 0; const max = Math.max(1, ...series.flatMap((s) => s.data.map((p) => p.n)));
  const niceMax = max <= 4 ? 4 : Math.ceil(max / 4) * 4;
  const x = (i: number) => P.l + (n <= 1 ? (W - P.l - P.r) / 2 : (i / (n - 1)) * (W - P.l - P.r));
  const y = (v: number) => P.t + (1 - v / niceMax) * (H - P.t - P.b);
  const lines = useMemo(() => series.map((s) => ({ ...s, pts: s.data.map((p, i) => [x(i), y(p.n)] as [number, number]) })), [series]); // eslint-disable-line
  const empty = series.every((s) => s.data.every((p) => p.n === 0));
  const ticks = [0, 1, 2, 3, 4].map((i) => (niceMax / 4) * i);
  const labelEvery = Math.ceil(n / 7);
  return (
    <div className="relative" role="img" aria-label={`Chart of ${series.map((s) => s.name).join(', ')}`}>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ height }} onMouseLeave={() => setHover(null)}
        onMouseMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); const px = ((e.clientX - r.left) / r.width) * W; setHover(Math.max(0, Math.min(n - 1, Math.round(((px - P.l) / (W - P.l - P.r)) * (n - 1))))); }}>
        {ticks.map((t) => <g key={t}><line x1={P.l} x2={W - P.r} y1={y(t)} y2={y(t)} stroke="rgb(var(--c-line))" strokeDasharray="3 5" /><text x={P.l - 8} y={y(t) + 4} textAnchor="end" fontSize="11" fill="#71717a">{Math.round(t)}</text></g>)}
        {data0(series).map((p, i) => i % labelEvery === 0 || i === n - 1 ? <text key={i} x={x(i)} y={H - 6} textAnchor="middle" fontSize="11" fill="#71717a">{fmtT(p.t, unit)}</text> : null)}
        {lines.map((s, si) => (
          <g key={s.name}>
            {s.pts.length > 1 && <path d={`${smooth(s.pts)} L${x(n - 1)},${y(0)} L${x(0)},${y(0)} Z`} fill={s.color} fillOpacity="0.12" />}
            <motion.path d={smooth(s.pts)} fill="none" stroke={s.color} strokeWidth="2.2" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.9, ease: 'easeOut' }} />
          </g>
        ))}
        {hover != null && <g><line x1={x(hover)} x2={x(hover)} y1={P.t} y2={H - P.b} stroke="#52525b" />{lines.map((s) => <circle key={s.name} cx={x(hover)} cy={y(s.data[hover].n)} r="4" fill={s.color} stroke="#151518" strokeWidth="2" />)}</g>}
      </svg>
      {empty && <p className="pointer-events-none absolute inset-0 grid place-items-center text-sm text-[#71717a]">No activity in this period yet</p>}
      {hover != null && (
        <div className="pointer-events-none absolute top-2 z-10 min-w-[120px] rounded-lg border border-line bg-[#1c1c20] px-3 py-2 text-xs shadow-xl" style={{ left: `clamp(8px, ${(x(hover) / W) * 100}%, calc(100% - 140px))` }}>
          <p className="mb-1 font-semibold text-white">{fmtT(series[0].data[hover].t, unit)}</p>
          {series.map((s) => <p key={s.name} className="flex items-center justify-between gap-3 text-[#a1a1aa]"><span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ background: s.color }} />{s.name}</span><span className="font-semibold tabular-nums text-white">{s.data[hover].n}</span></p>)}
        </div>
      )}
    </div>
  );
}
const data0 = (s: { data: Pt[] }[]) => s[0]?.data ?? [];

export function Legend({ items }: { items: { name: string; color: string }[] }) {
  return <ul className="flex flex-wrap gap-4 text-xs text-[#a1a1aa]">{items.map((i) => <li key={i.name} className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ background: i.color }} />{i.name}</li>)}</ul>;
}

export function Donut({ slices, center }: { slices: { label: string; value: number; color: string }[]; center?: { value: string; label: string } }) {
  const total = slices.reduce((a, s) => a + s.value, 0); const R = 52, C = 2 * Math.PI * R; let off = 0;
  if (!total) return <p className="py-10 text-center text-sm text-[#71717a]">No data yet</p>;
  return (
    <div className="flex flex-wrap items-center gap-6">
      <svg viewBox="0 0 140 140" className="h-36 w-36 shrink-0 -rotate-90" role="img" aria-label="Distribution chart">
        <circle cx="70" cy="70" r={R} fill="none" stroke="#1c1c20" strokeWidth="16" />
        {slices.filter((s) => s.value > 0).map((s, i) => { const len = (s.value / total) * C; const el = <motion.circle key={s.label} cx="70" cy="70" r={R} fill="none" stroke={s.color} strokeWidth="16" strokeDasharray={`${Math.max(0, len - 2)} ${C}`} strokeDashoffset={-off} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.08 }} />; off += len; return el; })}
        {center && <g className="rotate-90" style={{ transformOrigin: '70px 70px' }}><text x="70" y="68" textAnchor="middle" fontSize="22" fontWeight="600" fill="#fafafa">{center.value}</text><text x="70" y="86" textAnchor="middle" fontSize="10" fill="#a1a1aa">{center.label}</text></g>}
      </svg>
      <ul className="min-w-[140px] flex-1 space-y-2 text-sm">{slices.map((s) => <li key={s.label} className="flex items-center justify-between gap-3"><span className="flex items-center gap-2 text-[#d4d4d8]"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: s.color }} />{s.label}</span><span className="font-semibold tabular-nums">{s.value}</span></li>)}</ul>
    </div>
  );
}

export function HBars({ rows, color = '#8b5cf6' }: { rows: { label: string; value: number; suffix?: string }[]; color?: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  if (!rows.length) return <p className="py-8 text-center text-sm text-[#71717a]">No data yet</p>;
  return <ul className="space-y-4">{rows.map((r, i) => (
    <li key={r.label}><div className="mb-1.5 flex justify-between text-sm"><span className="text-[#d4d4d8]">{r.label}</span><span className="font-semibold tabular-nums">{r.value}{r.suffix}</span></div>
      <div className="h-2 overflow-hidden rounded-full bg-[#1c1c20]"><motion.div className="h-full rounded-full" style={{ background: color }} initial={{ width: 0 }} animate={{ width: `${(r.value / max) * 100}%` }} transition={{ duration: 0.7, delay: i * 0.05, ease: 'easeOut' }} /></div></li>))}</ul>;
}
