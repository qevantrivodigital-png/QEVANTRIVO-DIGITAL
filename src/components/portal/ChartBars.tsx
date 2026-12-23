'use client';
import { motion } from 'framer-motion';

export function ChartBars({ data }: { data: { label: string; n: number }[] }) {
  const max = Math.max(1, ...data.map((d) => d.n));
  return (
    <div className="flex h-24 items-end gap-1.5" role="img" aria-label="Tasks added per month">
      {data.map((d, i) => <div key={i} className="flex flex-1 flex-col items-center justify-end gap-1"><span className="text-[10px] text-[#cfcce0]">{d.n}</span>
        <motion.div className="w-full rounded-t-md" style={{ background: d.n ? '#E7A23E' : 'rgba(255,255,255,.12)', minHeight: 4 }} initial={{ height: 0 }} animate={{ height: `${Math.max(6, (d.n / max) * 56)}px` }} transition={{ duration: 0.7, delay: i * 0.05 }} /><span className="text-[10px] text-[#A9A6B5]">{d.label}</span></div>)}
    </div>
  );
}
