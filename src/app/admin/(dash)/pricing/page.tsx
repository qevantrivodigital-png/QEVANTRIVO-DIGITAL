'use client';
import { useServices } from '@/lib/use-services';
import { useState } from 'react';
import { PageHeader, Card, useData, Loading, ErrorBox, Empty, Badge, Modal, Field, inputCls, btnPrimary, btnGhost, btnDanger, run } from '@/components/admin/ui';
import { api } from '@/lib/client';
import {serviceTitle} from '@/lib/constants';
import { fmtMoney } from '@/lib/pricing-math';

const blank = { service_slug: 'web-development' as string, name: '', tagline: '', price: '', currency: 'USD', billing: 'One-time', features: '', delivery_days: '', popular: false, status: 'draft', sort_order: '0' };
export default function Pricing() {
  const { services: SERVICES } = useServices();
  const { data, loading, error, reload } = useData<any>('/api/admin/pricing'); const [edit, setEdit] = useState<any>(null);
  return (
    <>
      <PageHeader title="Pricing Plans" subtitle="Plans shown on the public Pricing page. Only Published plans are visible. Leave price empty for “Custom quote”." actions={<button className={btnPrimary} onClick={() => setEdit({ ...blank })}>New plan</button>} />
      {loading && !data ? <Loading /> : error ? <ErrorBox message={error} retry={reload} /> : !data.items.length ? <Empty title="No plans yet" text="Create your first pricing plan. Nothing is shown publicly until you publish it." /> : (
        <Card className="overflow-x-auto"><table className="w-full min-w-[760px] text-sm"><thead className="text-left text-xs uppercase tracking-wide text-[#71717a]"><tr><th className="px-5 py-3">Plan</th><th className="px-3">Service</th><th className="px-3">Price</th><th className="px-3">Status</th><th className="px-3">Requests</th><th className="px-5" /></tr></thead>
          <tbody>{data.items.map((p: any) => <tr key={p.id} className="border-t border-line/70"><td className="px-5 py-3 font-medium">{p.name}{p.popular && <span className="ml-2 text-xs text-royal">Popular</span>}</td><td className="px-3">{serviceTitle(p.service_slug)}</td><td className="px-3">{fmtMoney(p.price, p.currency)} <span className="text-[#71717a]">{p.billing}</span></td><td className="px-3"><Badge>{p.status}</Badge></td><td className="px-3">{p.requests}</td>
            <td className="whitespace-nowrap px-5 py-2 text-right"><button className={btnGhost} onClick={() => setEdit({ ...p, price: p.price ?? '', delivery_days: p.delivery_days ?? '', features: p.features.join('\n'), sort_order: String(p.sort_order) })}>Edit</button> <button className={btnDanger} onClick={async () => { if (!confirm(`Delete "${p.name}"? Existing client requests are kept.`)) return; await run(() => api(`/api/admin/pricing/${p.id}`, { method: 'DELETE' }), 'Deleted'); reload(); }}>Delete</button></td></tr>)}</tbody></table></Card>)}
      {edit && <PlanForm init={edit} onClose={() => setEdit(null)} done={() => { setEdit(null); reload(); }} />}
    </>
  );
}
function PlanForm({ init, onClose, done }: any) {
  const { services: SERVICES } = useServices();
  const [f, setF] = useState(init); const [err, setErr] = useState(''); const [fields, setFields] = useState<Record<string, string>>({}); const set = (k: string) => (e: any) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const fe = (k: string) => fields[k] && <span className="text-xs text-red-400">{fields[k]}</span>;
  return (
    <Modal title={f.id ? 'Edit plan' : 'New plan'} onClose={onClose} wide><form className="grid gap-4 md:grid-cols-2" onSubmit={async (e) => { e.preventDefault(); setErr(''); setFields({});
      const json = { service_slug: f.service_slug, name: f.name, tagline: f.tagline, price: f.price === '' ? null : Number(f.price), currency: f.currency, billing: f.billing, features: String(f.features).split('\n').map((x) => x.trim()).filter(Boolean), delivery_days: f.delivery_days === '' ? null : Number(f.delivery_days), popular: !!f.popular, status: f.status, sort_order: Number(f.sort_order) || 0 };
      try { await api(f.id ? `/api/admin/pricing/${f.id}` : '/api/admin/pricing', { method: f.id ? 'PUT' : 'POST', json }); done(); } catch (x: any) { setErr(x.message); setFields(x.fields ?? {}); } }}>
      <Field label="Service"><select className={inputCls} value={f.service_slug} onChange={set('service_slug')}>{SERVICES.map((s) => <option key={s.slug} value={s.slug}>{s.title}</option>)}</select></Field>
      <Field label="Plan name"><input required className={inputCls} value={f.name} onChange={set('name')} />{fe('name')}</Field>
      <div className="md:col-span-2"><Field label="Tagline"><input className={inputCls} value={f.tagline} onChange={set('tagline')} /></Field></div>
      <Field label="Price" hint="Empty = Custom quote"><input type="number" min="0" step="0.01" className={inputCls} value={f.price} onChange={set('price')} /></Field>
      <div className="grid grid-cols-2 gap-3"><Field label="Currency"><input className={inputCls} maxLength={3} value={f.currency} onChange={set('currency')} />{fe('currency')}</Field><Field label="Billing"><select className={inputCls} value={f.billing} onChange={set('billing')}>{['One-time', 'Monthly', 'Yearly', 'Custom'].map((b) => <option key={b}>{b}</option>)}</select></Field></div>
      <div className="md:col-span-2"><Field label="Features (one per line)"><textarea rows={5} className={inputCls} value={f.features} onChange={set('features')} /></Field></div>
      <Field label="Delivery (days)"><input type="number" min="1" className={inputCls} value={f.delivery_days} onChange={set('delivery_days')} /></Field>
      <div className="grid grid-cols-2 gap-3"><Field label="Status"><select className={inputCls} value={f.status} onChange={set('status')}>{['draft', 'published', 'archived'].map((b) => <option key={b}>{b}</option>)}</select></Field><Field label="Sort order"><input type="number" className={inputCls} value={f.sort_order} onChange={set('sort_order')} /></Field></div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!f.popular} onChange={set('popular')} />Mark as “Most popular”</label>
      <div className="md:col-span-2">{err && !Object.keys(fields).length && <p role="alert" className="mb-2 text-sm text-red-400">{err}</p>}<button className={btnPrimary}>Save plan</button></div></form></Modal>
  );
}
