'use client';
import { useServices } from '@/lib/use-services';
import { useState } from 'react';
import { PageHeader, Card, useData, Loading, ErrorBox, Empty, Badge, inputCls, btnPrimary, run, fmtDateTime } from '@/components/admin/ui';
import { api } from '@/lib/client';
import {serviceTitle} from '@/lib/constants';

const STATUSES = ['New', 'Contacted', 'In Discussion', 'Converted', 'Closed'];
export default function PlanRequests() {
  const { data, loading, error, reload } = useData<any>('/api/admin/plan-requests'); const [f, setF] = useState('');
  const items = data?.items.filter((r: any) => !f || r.status === f) ?? [];
  return (
    <>
      <PageHeader title="Plan & Offer Requests" subtitle="Clients who registered for a pricing plan or an offer. Updating the status notifies the client in their portal." />
      <div className="mb-4 flex flex-wrap gap-2">{['', ...STATUSES].map((s) => <button key={s} onClick={() => setF(s)} className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${f === s ? 'border-royal bg-royal/15 text-royal' : 'border-line text-[#a1a1aa]'}`}>{s || 'All'}</button>)}</div>
      {loading && !data ? <Loading /> : error ? <ErrorBox message={error} retry={reload} /> : !items.length ? <Empty title="No requests" text="When a client registers on the Pricing or Offers page it will appear here." /> : <div className="space-y-3">{items.map((r: any) => <Row key={r.id} r={r} reload={reload} />)}</div>}
    </>
  );
}
function Row({ r, reload }: any) {
  const { services: SERVICES } = useServices();
  const [status, setStatus] = useState(r.status); const [note, setNote] = useState(r.admin_note ?? '');
  return (
    <Card className="p-4"><div className="flex flex-wrap items-start justify-between gap-2"><div><b>{r.item_title}</b> <span className="text-xs text-[#71717a]">{r.reference}</span><p className="text-sm text-[#a1a1aa]">{r.name} · <a className="text-royal" href={`mailto:${r.email}`}>{r.email}</a>{r.phone && ` · ${r.phone}`}</p><p className="text-xs text-[#71717a]">{r.service_slug ? serviceTitle(r.service_slug) + ' · ' : ''}{r.price_snapshot && `${r.price_snapshot} · `}{fmtDateTime(r.created_at)}</p></div><Badge>{r.status}</Badge></div>
      {r.requirements && <p className="mt-2 whitespace-pre-wrap rounded-lg bg-[#1c1c20] p-3 text-sm">{r.requirements}</p>}
      <div className="mt-3 grid gap-2 md:grid-cols-[180px_1fr_auto]"><select aria-label="Status" className={inputCls} value={status} onChange={(e) => setStatus(e.target.value)}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select><input className={inputCls} placeholder="Internal note (never shown to client)" value={note} onChange={(e) => setNote(e.target.value)} /><button className={btnPrimary} onClick={async () => { await run(() => api(`/api/admin/plan-requests/${r.id}`, { method: 'PATCH', json: { status, admin_note: note } }), 'Saved'); reload(); }}>Save</button></div></Card>
  );
}
