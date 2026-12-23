'use client';
import { useServices } from '@/lib/use-services';
import { useState } from 'react';
import { PageHeader, Card, useData, Loading, ErrorBox, Empty, Badge, Modal, Field, inputCls, btnPrimary, btnGhost, btnDanger, run } from '@/components/admin/ui';
import { api } from '@/lib/client';
import {serviceTitle} from '@/lib/constants';
import { discountLabel } from '@/lib/pricing-math';

const blank = { title: '', description: '', service_slug: '', plan_id: '', discount_type: 'percent', discount_value: '10', code: '', starts_on: '', ends_on: '', terms: '', status: 'draft' };
export default function Offers() {
  const { services: SERVICES } = useServices();
  const { data, loading, error, reload } = useData<any>('/api/admin/offers'); const [edit, setEdit] = useState<any>(null);
  return (
    <>
      <PageHeader title="Offers" subtitle="Offers appear on the public Offers page only while Published and inside their start/end dates." actions={<button className={btnPrimary} onClick={() => setEdit({ ...blank })}>New offer</button>} />
      {loading && !data ? <Loading /> : error ? <ErrorBox message={error} retry={reload} /> : !data.items.length ? <Empty title="No offers yet" text="Create an offer, link it to a plan to show a discounted price." /> : (
        <Card className="overflow-x-auto"><table className="w-full min-w-[760px] text-sm"><thead className="text-left text-xs uppercase tracking-wide text-[#71717a]"><tr><th className="px-5 py-3">Offer</th><th className="px-3">Applies to</th><th className="px-3">Discount</th><th className="px-3">Dates</th><th className="px-3">State</th><th className="px-3">Requests</th><th className="px-5" /></tr></thead>
          <tbody>{data.items.map((o: any) => <tr key={o.id} className="border-t border-line/70"><td className="px-5 py-3 font-medium">{o.title}</td><td className="px-3">{o.plan_id ? data.plans.find((p: any) => p.id === o.plan_id)?.name : o.service_slug ? serviceTitle(o.service_slug) : 'All services'}</td><td className="px-3">{discountLabel(o)}</td><td className="px-3 text-[#a1a1aa]">{o.starts_on || '—'} → {o.ends_on || 'open'}</td><td className="px-3"><Badge>{o.live ? 'Live' : o.status}</Badge></td><td className="px-3">{o.requests}</td>
            <td className="whitespace-nowrap px-5 py-2 text-right"><button className={btnGhost} onClick={() => setEdit({ ...o, plan_id: o.plan_id ?? '', service_slug: o.service_slug ?? '', code: o.code ?? '', starts_on: o.starts_on ?? '', ends_on: o.ends_on ?? '', terms: o.terms ?? '', discount_value: String(o.discount_value) })}>Edit</button> <button className={btnDanger} onClick={async () => { if (!confirm(`Delete "${o.title}"?`)) return; await run(() => api(`/api/admin/offers/${o.id}`, { method: 'DELETE' }), 'Deleted'); reload(); }}>Delete</button></td></tr>)}</tbody></table></Card>)}
      {edit && data && <OfferForm init={edit} plans={data.plans} onClose={() => setEdit(null)} done={() => { setEdit(null); reload(); }} />}
    </>
  );
}
function OfferForm({ init, plans, onClose, done }: any) {
  const { services: SERVICES } = useServices();
  const [f, setF] = useState(init); const [err, setErr] = useState(''); const [fields, setFields] = useState<Record<string, string>>({}); const set = (k: string) => (e: any) => setF({ ...f, [k]: e.target.value }); const fe = (k: string) => fields[k] && <span className="text-xs text-red-400">{fields[k]}</span>;
  return (
    <Modal title={f.id ? 'Edit offer' : 'New offer'} onClose={onClose} wide><form className="grid gap-4 md:grid-cols-2" onSubmit={async (e) => { e.preventDefault(); setErr(''); setFields({});
      const json = { title: f.title, description: f.description, service_slug: f.service_slug || null, plan_id: f.plan_id ? Number(f.plan_id) : null, discount_type: f.discount_type, discount_value: f.discount_type === 'none' ? 0 : Number(f.discount_value), code: f.code, starts_on: f.starts_on, ends_on: f.ends_on, terms: f.terms, status: f.status };
      try { await api(f.id ? `/api/admin/offers/${f.id}` : '/api/admin/offers', { method: f.id ? 'PUT' : 'POST', json }); done(); } catch (x: any) { setErr(x.message); setFields(x.fields ?? {}); } }}>
      <div className="md:col-span-2"><Field label="Title"><input required className={inputCls} value={f.title} onChange={set('title')} />{fe('title')}</Field></div>
      <div className="md:col-span-2"><Field label="Description"><textarea rows={3} className={inputCls} value={f.description} onChange={set('description')} /></Field></div>
      <Field label="Service" hint="Empty = any service"><select className={inputCls} value={f.service_slug} onChange={set('service_slug')}><option value="">Any service</option>{SERVICES.map((s) => <option key={s.slug} value={s.slug}>{s.title}</option>)}</select></Field>
      <Field label="Linked plan" hint="Shows discounted price on that plan"><select className={inputCls} value={f.plan_id} onChange={set('plan_id')}><option value="">None</option>{plans.map((p: any) => <option key={p.id} value={p.id}>{p.name} ({serviceTitle(p.service_slug)})</option>)}</select></Field>
      <div className="grid grid-cols-2 gap-3"><Field label="Discount type"><select className={inputCls} value={f.discount_type} onChange={set('discount_type')}><option value="percent">Percent</option><option value="amount">Fixed amount</option><option value="none">No discount (special offer)</option></select></Field><Field label="Value"><input type="number" min="0" step="0.01" className={inputCls} value={f.discount_value} onChange={set('discount_value')} />{fe('discount_value')}</Field></div>
      <Field label="Code (optional)"><input className={inputCls} value={f.code} onChange={set('code')} />{fe('code')}</Field>
      <Field label="Starts on"><input type="date" className={inputCls} value={f.starts_on} onChange={set('starts_on')} /></Field><Field label="Ends on"><input type="date" className={inputCls} value={f.ends_on} onChange={set('ends_on')} />{fe('ends_on')}</Field>
      <div className="md:col-span-2"><Field label="Terms (optional)"><textarea rows={2} className={inputCls} value={f.terms} onChange={set('terms')} /></Field></div>
      <Field label="Status"><select className={inputCls} value={f.status} onChange={set('status')}>{['draft', 'published', 'archived'].map((b) => <option key={b}>{b}</option>)}</select></Field>
      <div className="md:col-span-2">{err && !Object.keys(fields).length && <p role="alert" className="mb-2 text-sm text-red-400">{err}</p>}<button className={btnPrimary}>Save offer</button></div></form></Modal>
  );
}
