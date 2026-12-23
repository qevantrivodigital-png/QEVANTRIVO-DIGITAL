'use client';
import Link from 'next/link';
import { PageHeader, Card, useData, Loading, ErrorBox, Empty, Badge, fmtDate } from '@/components/admin/ui';
import { HBars, Donut } from '@/components/admin/charts';
import { AskPanel, KPI, HealthBadge } from '@/components/admin/workforce';

export default function Command() {
  const { data: o, loading, error, reload } = useData<any>('/api/admin/workforce/overview'); const { data: pr } = useData<any>('/api/admin/workforce/projects');
  if (loading && !o) return <Loading />; if (error || !o) return <ErrorBox message={error || 'Failed'} retry={reload} />;
  const emps = o.employees.filter((e: any) => !e.on_leave); const top = [...emps].sort((a, b) => b.workload_pct - a.workload_pct)[0]; const spare = [...emps].sort((a, b) => a.workload_pct - b.workload_pct)[0];
  const reliable = emps.filter((e: any) => e.on_time_rate !== null && e.rated_tasks >= 3).sort((a: any, b: any) => b.on_time_rate - a.on_time_rate).slice(0, 3);
  const risky = (pr?.rows || []).filter((p: any) => ['At Risk', 'Delayed', 'Needs Attention'].includes(p.health));
  const insights: { t: string; d: string; p: 'high' | 'med' | 'ok' }[] = [];
  if (top) insights.push({ t: 'Highest workload', d: `${top.name}: ${top.workload_pct}% (${top.open_hours} h of ${top.capacity} h, ${top.open_tasks} open task(s))`, p: top.workload_pct > 100 ? 'high' : 'med' });
  if (spare && spare !== top) insights.push({ t: 'Most spare capacity', d: `${spare.name}: ${spare.workload_pct}% loaded`, p: 'ok' });
  if (o.tasks.overdue) insights.push({ t: 'Overdue tasks', d: `${o.tasks.overdue} task(s) are past their due date`, p: 'high' });
  if (reliable.length) insights.push({ t: 'Consistently on time', d: reliable.map((e: any) => `${e.name} ${e.on_time_rate}%`).join(', '), p: 'ok' });
  if (risky.length) insights.push({ t: 'Projects needing attention', d: risky.map((p: any) => `${p.title} (${p.health})`).join(', '), p: risky.some((p: any) => p.health !== 'Needs Attention') ? 'high' : 'med' });
  if (o.deadlines.length) insights.push({ t: 'Deadlines this week', d: `${o.deadlines.length} item(s), next: ${o.deadlines[0].title} on ${fmtDate(o.deadlines[0].due_date)}`, p: 'med' });
  const dot = { high: 'bg-red-500', med: 'bg-amber-500', ok: 'bg-emerald-500' };
  return (
    <>
      <PageHeader title="Workforce Command Center" subtitle="Live view of team capacity, tasks and project health, calculated from recorded data." />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 xl:grid-cols-6">
        <KPI label="Team members" value={o.members.total} /><KPI label="Active employees" value={o.members.active} /><KPI label="Available (<80% load)" value={o.members.available} tone="ok" /><KPI label="Working now (clocked in)" value={o.members.working} /><KPI label="On leave" value={o.members.on_leave} />
        <KPI label="Active projects" value={o.projects.active} /><KPI label="Pending tasks" value={o.tasks.pending} /><KPI label="Completed tasks" value={o.tasks.completed} /><KPI label="Overdue tasks" value={o.tasks.overdue} tone={o.tasks.overdue ? 'bad' : undefined} />
        <KPI label="On-time rate (30 days)" value={o.productivity.on_time_rate_30d === null ? '—' : o.productivity.on_time_rate_30d + '%'} sub={o.productivity.rated ? `${o.productivity.rated} rated task(s)` : 'No rated tasks yet'} /><KPI label="Completed (30 days)" value={o.productivity.completed_30d} /><KPI label="Upcoming deadlines" value={o.deadlines.length} />
      </div>
      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2"><h2 className="font-semibold">AI workforce insights</h2><p className="text-xs text-navy/50">Calculated from actual tasks, hours and dates.</p>
          {!insights.length ? <Empty title="No data yet" text="Insights appear once members are approved and tasks are assigned." /> : <ul className="mt-3 grid gap-2 sm:grid-cols-2">{insights.map((i) => <li key={i.t} className="rounded-lg border border-line p-3"><p className="flex items-center gap-2 text-sm font-semibold"><i className={`h-2 w-2 rounded-full ${dot[i.p]}`} />{i.t}</p><p className="mt-1 text-sm text-navy/70">{i.d}</p></li>)}</ul>}</Card>
        <Card className="p-5"><h2 className="font-semibold">Project health</h2>{pr && Object.keys(pr.counts).length ? <div className="mt-3"><Donut slices={Object.entries(pr.counts).map(([k, v]: any) => ({ label: k, value: v, color: ({ 'On Track': '#10b981', 'Needs Attention': '#f59e0b', 'At Risk': '#f97316', Delayed: '#ef4444', Completed: '#6366f1' } as any)[k] }))} center={{ value: String(Object.values(pr.counts).reduce((a: any, b: any) => a + b, 0)), label: 'projects' }} /></div> : <p className="mt-3 text-sm text-navy/55">No active projects.</p>}</Card>
        <Card className="p-5 lg:col-span-2"><h2 className="font-semibold">Workload by employee</h2>{!emps.length ? <p className="mt-3 text-sm text-navy/55">No approved members yet.</p> : <div className="mt-3"><HBars rows={emps.map((e: any) => ({ label: e.name, value: e.workload_pct, suffix: '%' }))} /></div>}</Card>
        <Card className="p-5"><h2 className="font-semibold">Upcoming deadlines</h2>{!o.deadlines.length ? <p className="mt-3 text-sm text-navy/55">Nothing due soon.</p> : <ul className="mt-3 divide-y divide-line text-sm">{o.deadlines.map((d: any) => <li key={d.kind + d.id} className="flex justify-between gap-2 py-2"><span className="min-w-0 truncate">{d.title}{d.who ? ` · ${d.who}` : ''} <Badge>{d.kind === 'project' ? 'Project' : 'Task'}</Badge></span><span className="shrink-0 text-navy/55">{fmtDate(d.due_date)}</span></li>)}</ul>}</Card>
        <Card className="p-5 lg:col-span-3"><h2 className="font-semibold">Projects needing attention</h2>{!risky.length ? <p className="mt-3 text-sm text-navy/55">All active projects are On Track.</p> : <ul className="mt-3 divide-y divide-line text-sm">{risky.map((p: any) => <li key={p.id} className="flex flex-wrap items-center gap-2 py-2"><HealthBadge h={p.health} /><Link href="/admin/workforce/projects" className="font-medium text-royal hover:underline">{p.title}</Link><span className="text-navy/60">{p.reasons[0]}</span></li>)}</ul>}</Card>
      </div>
      <div className="mt-5"><AskPanel endpoint="/api/admin/workforce/ask" hints={['Which employee has the highest workload?', 'Who has available capacity?', 'Which projects are at risk?', 'Which tasks are overdue?', 'Who is consistently on time?', 'Which employees need support?', 'How can I improve productivity?']} /></div>
    </>
  );
}
