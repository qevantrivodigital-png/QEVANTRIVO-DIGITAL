'use client';
import { PageHeader, Card, useData, Loading, ErrorBox, Empty, fmtDateTime } from '@/components/admin/ui';
import { KPI } from '@/components/admin/workforce';

export default function Comm() {
  const { data: d, loading, error, reload } = useData<any>('/api/admin/workforce/communication');
  if (loading && !d) return <Loading />; if (error || !d) return <ErrorBox message={error || 'Failed'} retry={reload} />;
  return (
    <>
      <PageHeader title="Communication Insights" subtitle="Last 14 days of team and client messages you are permitted to see." />
      <p className="mb-4 text-xs text-navy/55">{d.method}</p>
      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4"><KPI label="Messages" value={d.total} /><KPI label="Unread" value={d.unread} tone={d.unread ? 'bad' : undefined} /><KPI label="Threads" value={d.threads.length} /><KPI label="Flagged important" value={d.important.length} /></div>
      {!d.total ? <Card><Empty title="No recent messages" /></Card> : <div className="grid gap-5 lg:grid-cols-2">
        <Card className="p-5"><h2 className="font-semibold">Thread summaries</h2><ul className="mt-3 divide-y divide-line text-sm">{d.threads.map((t: any) => <li key={t.thread} className="py-2"><p className="font-medium">{t.thread} <span className="text-xs text-navy/50">· {t.count} msg{t.unread ? ` · ${t.unread} unread` : ''}</span></p><p className="truncate text-navy/60">{t.last}</p><p className="text-[11px] text-navy/45">{fmtDateTime(t.last_at)}</p></li>)}</ul></Card>
        <div className="grid content-start gap-5">
          <Card className="p-5"><h2 className="font-semibold">Important messages</h2>{!d.important.length ? <p className="mt-2 text-sm text-navy/55">None detected.</p> : <ul className="mt-3 grid gap-2 text-sm">{d.important.map((m: any, i: number) => <li key={i} className="rounded-lg bg-amber-50 p-2"><b>{m.sender}</b> · {m.thread}<br />{m.text}</li>)}</ul>}</Card>
          <Card className="p-5"><h2 className="font-semibold">Action items</h2>{!d.action_items.length ? <p className="mt-2 text-sm text-navy/55">None detected.</p> : <ul className="mt-3 list-disc pl-5 text-sm">{d.action_items.map((m: any, i: number) => <li key={i}>{m.text} <span className="text-xs text-navy/45">({m.from}, {m.thread})</span></li>)}</ul>}</Card></div></div>}
    </>
  );
}
