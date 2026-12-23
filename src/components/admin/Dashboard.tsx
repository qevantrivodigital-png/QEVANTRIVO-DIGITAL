'use client';
import { useServices } from '@/lib/use-services';
import { useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { ArrowDownRight, ArrowUpRight, Minus, FolderKanban, Hammer, Users, Inbox, ClipboardList } from 'lucide-react';
import { clsx } from 'clsx';
import { Card, Skeleton, useData, ErrorBox } from './ui';
import { Sparkline, Legend } from './charts';
import {serviceTitle} from '@/lib/constants';

const chartFallback = () => <Skeleton className="h-64 w-full" />;
export const AreaChart = dynamic(() => import('./charts').then((m) => m.AreaChart), { ssr: false, loading: chartFallback });
export const Donut = dynamic(() => import('./charts').then((m) => m.Donut), { ssr: false, loading: chartFallback });
export const HBars = dynamic(() => import('./charts').then((m) => m.HBars), { ssr: false, loading: chartFallback });

export const RANGE_OPTS = [['7d', '7 days'], ['30d', '30 days'], ['90d', '90 days'], ['12m', '12 months']] as const;
export const PALETTE = ['#8b5cf6', '#10b981', '#f59e0b', '#38bdf8', '#f43f5e', '#a1a1aa'];

export function RangeTabs({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div role="tablist" aria-label="Time range" className="inline-flex rounded-lg border border-line bg-[#0f0f12] p-0.5">
      {RANGE_OPTS.map(([k, l]) => <button key={k} role="tab" aria-selected={value === k} onClick={() => onChange(k)} className={clsx('rounded-md px-3 py-1.5 text-xs font-medium transition-colors', value === k ? 'bg-[#27272a] text-white' : 'text-[#a1a1aa] hover:text-white')}>{l}</button>)}
    </div>
  );
}

export function Delta({ cur, prev }: { cur: number; prev: number }) {
  if (!prev && !cur) return <span className="flex items-center gap-1 text-xs text-[#71717a]"><Minus size={12} />No change</span>;
  if (!prev) return <span className="text-xs text-[#71717a]">{cur} new · no prior data</span>;
  const p = Math.round(((cur - prev) / prev) * 100); const up = p > 0, flat = p === 0;
  return <span className={clsx('flex items-center gap-0.5 text-xs font-medium', flat ? 'text-[#71717a]' : up ? 'text-emerald-400' : 'text-red-400')}>{flat ? <Minus size={12} /> : up ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}{Math.abs(p)}%<span className="ml-1 font-normal text-[#71717a]">vs previous period</span></span>;
}

export function StatCard({ label, value, Icon, href, change, trend }: { label: string; value: number; Icon: any; href: string; change?: { cur: number; prev: number }; trend?: number[] }) {
  return (
    <Link href={href} className="group block rounded-xl border border-line bg-white p-5 transition-colors hover:border-[#3f3f46]">
      <div className="flex items-start justify-between"><p className="text-sm text-[#a1a1aa]">{label}</p><span className="grid h-8 w-8 place-items-center rounded-lg bg-[#7c3aed]/15 text-[#a78bfa]"><Icon size={16} /></span></div>
      <p className="mt-3 text-3xl font-semibold tabular-nums tracking-tight">{value}</p>
      <div className="mt-1 min-h-[18px]">{change ? <Delta {...change} /> : <span className="text-xs text-[#71717a]">Current total</span>}</div>
      {trend && <div className="mt-3"><Sparkline data={trend} /></div>}
    </Link>
  );
}

export function useAnalytics() {
  const [range, setRange] = useState('30d');
  const q = useData<any>(`/api/admin/analytics?range=${range}`);
  return { range, setRange, ...q };
}

export function KpiRow({ d }: { d: any }) {
  const t = d.totals, c = d.change, s = d.series;
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
      <StatCard label="Total Projects" value={t.projects} Icon={FolderKanban} href="/admin/projects" change={c.projects} />
      <StatCard label="Active Projects" value={t.active} Icon={Hammer} href="/admin/projects" />
      <StatCard label="Total Clients" value={t.clients} Icon={Users} href="/admin/clients" change={c.clients} trend={s.clients.map((x: any) => x.n)} />
      <StatCard label="New Inquiries" value={t.new_inquiries} Icon={Inbox} href="/admin/inquiries?status=New" change={c.inquiries} trend={s.inquiries.map((x: any) => x.n)} />
      <StatCard label="Project Registrations" value={t.registrations} Icon={ClipboardList} href="/admin/registrations" change={c.registrations} trend={s.registrations.map((x: any) => x.n)} />
    </div>
  );
}

export function TrendCard({ d, range, setRange, keys }: { d: any; range: string; setRange: (r: string) => void; keys: ('registrations' | 'clients' | 'inquiries')[] }) {
  const meta = { registrations: ['Registrations', '#8b5cf6'], clients: ['New clients', '#10b981'], inquiries: ['Inquiries', '#38bdf8'] } as const;
  const series = keys.map((k) => ({ name: meta[k][0], color: meta[k][1], data: d.series[k] }));
  return (
    <Card className="p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h2 className="font-semibold">Activity over time</h2><p className="mt-0.5 text-xs text-[#71717a]">Real counts from your database, grouped by {d.unit}.</p></div>
        <RangeTabs value={range} onChange={setRange} />
      </div>
      <div className="mt-3"><Legend items={series} /></div>
      <div className="mt-3"><AreaChart series={series} unit={d.unit} /></div>
    </Card>
  );
}

export function StatusServices({ d }: { d: any }) {
  const { services: SERVICES } = useServices();
  const total = d.statusDist.reduce((a: number, x: any) => a + x.n, 0);
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card className="p-5 sm:p-6"><h2 className="mb-4 font-semibold">Project status</h2>
        <Donut center={{ value: String(total), label: 'projects' }} slices={d.statusDist.map((x: any, i: number) => ({ label: x.status, value: x.n, color: PALETTE[i % PALETTE.length] }))} /></Card>
      <Card className="p-5 sm:p-6"><h2 className="mb-1 font-semibold">Popular services</h2><p className="mb-4 text-xs text-[#71717a]">Inquiries and registrations in the selected period.</p>
        <HBars rows={d.services.slice(0, 6).map((x: any) => ({ label: serviceTitle(x.slug), value: x.n }))} /></Card>
    </div>
  );
}

export function RatingsCard({ d }: { d: any }) {
  const r = d.ratings; const map: Record<number, number> = Object.fromEntries(r.dist.map((x: any) => [x.rating, x.n]));
  return (
    <Card className="p-5 sm:p-6"><div className="flex items-start justify-between"><h2 className="font-semibold">Review ratings</h2>{r.avg != null && <span className="text-sm text-[#a1a1aa]"><b className="text-lg text-white">{r.avg}</b> / 5 · {r.total} approved</span>}</div>
      <div className="mt-4"><HBars color="#f59e0b" rows={[5, 4, 3, 2, 1].map((n) => ({ label: `${n} star${n > 1 ? 's' : ''}`, value: map[n] ?? 0 }))} /></div>
      {!r.total && <p className="mt-3 text-xs text-[#71717a]">No approved reviews yet.</p>}
    </Card>
  );
}

export function Gate({ q, children }: { q: { data: any; loading: boolean; error: string | null; reload: () => void }; children: (d: any) => React.ReactNode }) {
  if (q.error) return <ErrorBox message={q.error} retry={q.reload} />;
  if (!q.data) return <div className="space-y-4"><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">{[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-36" />)}</div><Skeleton className="h-80" /></div>;
  return <>{children(q.data)}</>;
}
