'use client';
import { useState } from 'react';
import { PageHeader, Card, useData, Loading, ErrorBox } from '@/components/admin/ui';

const RANGES = [['7d', '7 days'], ['30d', '30 days'], ['90d', '90 days']] as const;
const LABEL: Record<string, string> = { direct: 'Direct', search: 'Search engines', social: 'Social', referral: 'Other websites', desktop: 'Desktop', mobile: 'Mobile', tablet: 'Tablet' };
function Bars({ rows, k, v }: { rows: any[]; k: string; v: string }) {
  const max = Math.max(1, ...rows.map((r) => r[v])); const tot = rows.reduce((a, r) => a + r[v], 0) || 1;
  return rows.length ? <ul className="space-y-2">{rows.map((r) => <li key={r[k]} className="text-sm"><div className="mb-0.5 flex justify-between"><span className="truncate">{LABEL[r[k]] ?? r[k]}</span><span className="tabular-nums text-navy/60">{r[v]} · {Math.round((r[v] / tot) * 100)}%</span></div><div className="h-1.5 rounded-full bg-navy/10"><div className="h-full rounded-full bg-royal" style={{ width: `${(r[v] / max) * 100}%` }} /></div></li>)}</ul> : <p className="text-sm text-navy/55">No data yet.</p>;
}
export default function Traffic() {
  const [range, setRange] = useState('30d'); const { data, loading, error, reload } = useData<any>(`/api/admin/website/traffic?range=${range}`);
  if (error) return <ErrorBox message={error} retry={reload} />; if (loading && !data) return <Loading />;
  const t = data.totals; const max = Math.max(1, ...data.daily.map((d: any) => d.views));
  return (
    <>
      <PageHeader title="Website analytics" subtitle="Real visits counted by this website itself — no cookies, no IP addresses stored. Counting starts when tracking is switched on; earlier history does not exist." actions={<div className="flex gap-1">{RANGES.map(([k, l]) => <button key={k} aria-pressed={range === k} onClick={() => setRange(k)} className={`rounded-lg px-3 py-1.5 text-sm font-medium ${range === k ? 'bg-royal text-white' : 'bg-navy/10'}`}>{l}</button>)}</div>} />
      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">{[['Page views', t.views], ['Visitors (daily unique)', t.visitors], ['Inquiries', t.inquiries], ['Inquiry rate', t.conversion == null ? '—' : t.conversion + '%'], ['Chatbot conversations', t.chats], ['New registrations', t.registrations]].map(([k, v]) => <Card key={String(k)} className="p-3"><p className="text-xs text-navy/55">{k}</p><p className="text-2xl font-semibold tabular-nums">{v}</p></Card>)}</div>
      <Card className="mb-4 p-4"><h2 className="mb-3 font-semibold">Daily trend</h2><div className="flex h-32 items-end gap-0.5" role="img" aria-label="Daily page views">{data.daily.map((d: any) => <div key={d.day} title={`${d.day}: ${d.views} views, ${d.visitors} visitors`} className="min-w-0 flex-1 rounded-t bg-royal/80" style={{ height: `${Math.max(2, (d.views / max) * 100)}%` }} />)}</div>
        <p className="mt-1 text-xs text-navy/55">{data.tracking_since ? `Tracking since ${new Date(data.tracking_since).toLocaleDateString()}` : 'No visits recorded yet.'}</p></Card>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-4"><h2 className="mb-3 font-semibold">Top pages</h2>{data.pages.length ? <ul className="space-y-1.5 text-sm">{data.pages.map((p: any) => <li key={p.path} className="flex justify-between gap-2"><span className="truncate font-mono text-xs">{p.path}</span><span className="tabular-nums text-navy/60">{p.views}</span></li>)}</ul> : <p className="text-sm text-navy/55">No data yet.</p>}</Card>
        <Card className="p-4"><h2 className="mb-3 font-semibold">Popular services</h2><Bars rows={data.services} k="title" v="views" /></Card>
        <Card className="p-4"><h2 className="mb-3 font-semibold">Traffic sources</h2><Bars rows={data.sources} k="source" v="n" />{data.refs.length > 0 && <p className="mt-3 text-xs text-navy/55">Top referrers: {data.refs.map((r: any) => `${r.ref_host} (${r.n})`).join(', ')}</p>}</Card>
        <Card className="p-4"><h2 className="mb-3 font-semibold">Devices</h2><Bars rows={data.devices} k="device" v="n" /></Card>
      </div>
    </>
  );
}
