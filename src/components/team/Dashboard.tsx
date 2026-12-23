'use client';
import Link from 'next/link';
import { useState } from 'react';
import { Pill, useLoad, Skel, Err, Empty, fmtDate } from './kit';
import { Bars, Donut } from './charts';

const RANGES = [['today', 'Today'], ['7d', '7 days'], ['30d', '30 days'], ['month', 'This month'], ['custom', 'Custom']];
export function Dashboard({ name }: { name: string }) {
  const [range, setRange] = useState('month'); const [from, setFrom] = useState(''); const [to, setTo] = useState('');
  const url = `/api/team/dashboard?range=${range}${range === 'custom' && from && to ? `&from=${from}&to=${to}` : ''}`;
  const { data: d, err, loading } = useLoad<any>(range === 'custom' && !(from && to) ? null : url);
  const hr = new Date().getHours(); const greet = hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening';
  return (
    <div className="grid gap-5">
      <section className="tp-banner relative overflow-hidden p-6 sm:p-8">
        <p className="text-sm opacity-80">{greet}</p><h2 className="mt-1 text-2xl font-bold sm:text-3xl">Hi, {name.split(' ')[0]}</h2>
        <p className="mt-2 max-w-xl text-sm opacity-90">{d ? (d.kpi.overdue ? `You have ${d.kpi.overdue} overdue task${d.kpi.overdue > 1 ? 's' : ''}. ` : '') + (d.pendingReviews ? `${d.pendingReviews} deliverable${d.pendingReviews > 1 ? 's are' : ' is'} waiting for review.` : 'Here is your work at a glance.') : 'Loading your work…'}</p>
        <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Date range">
          {RANGES.map(([k, l]) => <button key={k} onClick={() => setRange(k)} aria-pressed={range === k} className="rounded-full px-3.5 py-1.5 text-xs font-semibold" style={{ background: range === k ? '#fff' : 'rgba(255,255,255,.18)', color: range === k ? '#3B1D8F' : '#fff' }}>{l}</button>)}
        </div>
        {range === 'custom' && <div className="mt-3 flex flex-wrap gap-2"><input type="date" aria-label="From" value={from} onChange={(e) => setFrom(e.target.value)} className="!w-40" /><input type="date" aria-label="To" value={to} onChange={(e) => setTo(e.target.value)} className="!w-40" /></div>}
      </section>
      {err && <Err msg={err} />}
      {loading && !d ? <Skel h={110} n={2} /> : d && (<>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Kpi cls="kpi-pink" label="Assigned tasks" v={d.kpi.assigned} sub={d.range.label} /><Kpi cls="kpi-purple" label="Total tasks" v={d.kpi.total} sub={`${d.kpi.rate ?? 0}% completion rate`} />
          <Kpi cls="kpi-blue" label="Overdue tasks" v={d.kpi.overdue} sub="Open and past due" /><Kpi cls="kpi-orange" label="Completed" v={d.kpi.completed} sub={d.range.label} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Mini label="Active projects" v={d.activeProjects} /><Mini label="Completed projects" v={d.completedProjects} /><Mini label="Pending reviews" v={d.pendingReviews} /><Mini label="Hours worked" v={`${d.hours}h`} />
        </div>
        <div className="grid gap-5 xl:grid-cols-3">
          <Card title="Weekly performance" sub="Tasks completed, last 7 days"><Bars data={d.weekly} /></Card>
          <Card title="Monthly productivity" sub="Tasks completed, last 6 months"><Bars data={d.monthly} color="#A78BFA" /></Card>
          <Card title="Task status"><Donut data={d.status} /></Card>
        </div>
        <div className="grid gap-5 lg:grid-cols-2">
          <Card title="Upcoming deadlines" action={<Link href="/team/tasks" className="text-xs underline">All tasks</Link>}>
            {!d.deadlines.length ? <Empty title="No upcoming deadlines" hint="Tasks with due dates will appear here." /> : <ul className="grid gap-2">{d.deadlines.map((t: any) => (
              <li key={t.id}><Link href={`/team/tasks/${t.id}`} className="tp-glass flex items-center gap-3 p-3"><span className="min-w-0 flex-1 truncate font-medium">{t.title}</span><Pill s={t.priority} /><span className="text-xs" style={{ color: 'var(--tp-mute)' }}>{fmtDate(t.due_date)}</span></Link></li>))}</ul>}
          </Card>
          <Card title="Project progress" action={<Link href="/team/projects" className="text-xs underline">All projects</Link>}>
            {!d.projects.length ? <Empty title="No projects yet" hint="Projects appear when an admin assigns you work." /> : <ul className="grid gap-3">{d.projects.map((p: any) => { const pct = p.ms_total ? Math.round((p.ms_done / p.ms_total) * 100) : 0; return (
              <li key={p.id}><Link href={`/team/projects/${p.id}`} className="block"><div className="mb-1 flex justify-between text-sm"><span className="truncate font-medium">{p.title}</span><span>{p.ms_total ? pct + '%' : p.status}</span></div><div className="tp-bar"><i style={{ width: pct + '%' }} /></div></Link></li>); })}</ul>}
          </Card>
        </div></>)}
    </div>
  );
}
const Kpi = ({ cls, label, v, sub }: { cls: string; label: string; v: number | string; sub: string }) => (<div className={`kpi ${cls}`}><p className="text-sm font-medium opacity-90">{label}</p><p className="mt-2 text-4xl font-bold">{v}</p><p className="mt-1 text-xs opacity-80">{sub}</p></div>);
const Mini = ({ label, v }: { label: string; v: number | string }) => (<div className="tp-card p-4"><p className="text-xs" style={{ color: 'var(--tp-mute)' }}>{label}</p><p className="mt-1 text-2xl font-bold">{v}</p></div>);
export const Card = ({ title, sub, action, children }: { title: string; sub?: string; action?: React.ReactNode; children: React.ReactNode }) => (
  <section className="tp-card p-5"><div className="mb-4 flex items-start justify-between gap-3"><div><h3 className="font-bold">{title}</h3>{sub && <p className="text-xs" style={{ color: 'var(--tp-mute)' }}>{sub}</p>}</div>{action}</div>{children}</section>
);
