'use client';
import { useServices } from '@/lib/use-services';
import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { PageHeader, Card, useData, Loading, ErrorBox, Badge, Empty, inputCls, btnGhost, fmtDate, run } from '@/components/admin/ui';
import {INQUIRY_STATUSES, serviceTitle} from '@/lib/constants';
import { api } from '@/lib/client';

function List() {
  const { services: SERVICES } = useServices();
  const sp = useSearchParams();
  const [f, setF] = useState({ q: '', service: '', status: sp.get('status') || '', from: '', to: '', archived: false });
  const [dq, setDq] = useState('');
  useEffect(() => { const t = setTimeout(() => setDq(f.q), 300); return () => clearTimeout(t); }, [f.q]);
  const qs = new URLSearchParams({ ...(dq && { q: dq }), ...(f.service && { service: f.service }), ...(f.status && { status: f.status }), ...(f.from && { from: f.from }), ...(f.to && { to: f.to }), ...(f.archived && { archived: '1' }) }).toString();
  const { data, loading, error, reload } = useData<{ items: any[] }>(`/api/admin/inquiries?${qs}`);
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF((o) => ({ ...o, [k]: e.target.value }));

  async function setStatus(id: number, status: string) { await run(() => api(`/api/admin/inquiries/${id}`, { method: 'PATCH', json: { status } }), 'Status updated'); reload(); }

  return (
    <>
      <PageHeader title="Inquiries" subtitle="Every submission from the website contact form." actions={<button className={btnGhost} onClick={() => setF((o) => ({ ...o, archived: !o.archived }))}>{f.archived ? 'Show active' : 'Show archived'}</button>} />
      <Card className="mb-5 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-5">
        <input placeholder="Search name, email, company…" aria-label="Search inquiries" value={f.q} onChange={set('q')} className={`${inputCls} lg:col-span-2`} />
        <select aria-label="Filter by service" value={f.service} onChange={set('service')} className={inputCls}><option value="">All services</option>{SERVICES.map((s) => <option key={s.slug} value={s.slug}>{s.title}</option>)}</select>
        <select aria-label="Filter by status" value={f.status} onChange={set('status')} className={inputCls}><option value="">All statuses</option>{INQUIRY_STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
        <div className="flex gap-2"><input type="date" aria-label="From date" value={f.from} onChange={set('from')} className={inputCls} /><input type="date" aria-label="To date" value={f.to} onChange={set('to')} className={inputCls} /></div>
      </Card>
      {loading && !data ? <Loading /> : error ? <ErrorBox message={error} retry={reload} /> : data!.items.length === 0 ? <Empty title="No inquiries found" text="Adjust the filters, or wait for new submissions from the website." /> : (
        <Card className="overflow-hidden"><div className="overflow-x-auto"><table className="w-full min-w-[820px] text-sm">
          <thead className="bg-mist text-left text-xs uppercase tracking-wide text-navy/45"><tr><th className="px-5 py-3">Client</th><th className="px-3 py-3">Phone</th><th className="px-3 py-3">Service</th><th className="px-3 py-3">Budget</th><th className="px-3 py-3">Status</th><th className="px-5 py-3">Submitted</th></tr></thead>
          <tbody>{data!.items.map((r) => (
            <tr key={r.id} className="border-t border-line/70 hover:bg-mist/60">
              <td className="px-5 py-3"><Link href={`/admin/inquiries/${r.id}`} className="font-semibold hover:text-royal">{r.name}</Link><div className="text-xs text-navy/50">{r.email}{r.company ? ` · ${r.company}` : ''}</div></td>
              <td className="px-3 py-3">{r.phone}</td><td className="px-3 py-3">{serviceTitle(r.service_slug)}</td><td className="px-3 py-3 text-navy/60">{r.budget || '—'}</td>
              <td className="px-3 py-3"><select aria-label={`Status for ${r.name}`} value={r.status} onChange={(e) => setStatus(r.id, e.target.value)} className="rounded-lg border border-line bg-white px-2 py-1 text-xs font-semibold">{INQUIRY_STATUSES.map((s) => <option key={s}>{s}</option>)}</select></td>
              <td className="whitespace-nowrap px-5 py-3 text-navy/60">{fmtDate(r.created_at)}</td>
            </tr>))}</tbody></table></div></Card>
      )}
    </>
  );
}
export default function InquiriesPage() { return <Suspense fallback={<Loading />}><List /></Suspense>; }
