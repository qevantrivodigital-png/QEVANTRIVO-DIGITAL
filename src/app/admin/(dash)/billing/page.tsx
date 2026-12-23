'use client';
import { useEffect, useState } from 'react';
import { PageHeader, Card, useData, Loading, ErrorBox, Empty, Badge, Modal, Field, inputCls, btnPrimary, btnGhost, run, fmtDate } from '@/components/admin/ui';
import { api } from '@/lib/client';

const cur = (c: number, k: string) => new Intl.NumberFormat('en-US', { style: 'currency', currency: k }).format(c / 100);
const overdue = (i: any) => (i.status === 'Pending' && new Date(i.due_date).setHours(23, 59, 59) < Date.now() ? 'Overdue' : i.status);

export default function Billing() {
  const inv = useData<any>('/api/admin/invoices'); const subs = useData<any>('/api/admin/subscriptions'); const [tab, setTab] = useState<'Invoices' | 'Subscriptions'>('Invoices'); const [modal, setModal] = useState<null | 'inv' | 'sub'>(null);
  return (
    <>
      <PageHeader title="Invoices & Billing" subtitle="Invoices and subscriptions shown in client portals. No payment provider is connected: you mark invoices as paid yourself after receiving payment." actions={<button className={btnPrimary} onClick={() => setModal(tab === 'Invoices' ? 'inv' : 'sub')}>{tab === 'Invoices' ? 'New invoice' : 'Set subscription'}</button>} />
      <div className="mb-4 flex gap-1 rounded-lg border border-line p-1 w-fit">{(['Invoices', 'Subscriptions'] as const).map((t) => <button key={t} onClick={() => setTab(t)} className={`rounded-md px-4 py-2 text-sm font-medium ${tab === t ? 'bg-[#27272a] text-white' : 'text-[#a1a1aa]'}`}>{t}</button>)}</div>
      {tab === 'Invoices' ? (inv.loading && !inv.data ? <Loading /> : inv.error ? <ErrorBox message={inv.error} /> : !inv.data.items.length ? <Empty title="No invoices" text="Create one for a client — they'll be notified." /> :
        <Card className="overflow-x-auto"><table className="w-full min-w-[760px] text-sm"><thead className="text-left text-xs uppercase text-[#71717a]"><tr><th className="px-5 py-3">Number</th><th className="px-3">Client</th><th className="px-3">Due</th><th className="px-3">Amount</th><th className="px-3">Status</th><th className="px-5" /></tr></thead>
          <tbody>{inv.data.items.map((i: any) => <tr key={i.id} className="border-t border-line/70"><td className="px-5 py-3 font-medium">{i.number}<div className="text-xs font-normal text-[#71717a]">{i.description}</div></td><td className="px-3">{i.name || i.email}</td><td className="px-3">{fmtDate(i.due_date)}</td><td className="px-3">{cur(i.amount_cents, i.currency)}</td><td className="px-3"><Badge>{overdue(i)}</Badge></td>
            <td className="px-5 py-2 text-right whitespace-nowrap">{i.status === 'Pending' && <><button className={btnGhost} onClick={async () => { if (!confirm(`Mark ${i.number} as PAID? Only do this after you have actually received the payment.`)) return; await run(() => api(`/api/admin/invoices/${i.id}`, { method: 'PATCH', json: { status: 'Paid' } }), 'Marked as paid'); inv.reload(); }}>Mark paid</button> <button className={btnGhost} onClick={async () => { await run(() => api(`/api/admin/invoices/${i.id}`, { method: 'PATCH', json: { status: 'Cancelled' } }), 'Cancelled'); inv.reload(); }}>Cancel</button></>}</td></tr>)}</tbody></table></Card>) :
        (subs.loading && !subs.data ? <Loading /> : subs.error ? <ErrorBox message={subs.error} /> : !subs.data.items.length ? <Empty title="No subscriptions" text="Set a plan for a client to show it in their portal." /> :
          <Card className="divide-y divide-line/70">{subs.data.items.map((s: any) => <div key={s.account_id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-sm"><span><b>{s.plan_name}</b> · {s.email}</span><span className="text-[#a1a1aa]">{cur(s.price_cents, s.currency)} / {s.billing_cycle} · renews {fmtDate(s.next_renewal)} <Badge>{s.status}</Badge></span></div>)}</Card>)}
      {modal === 'inv' && <InvoiceForm onClose={() => setModal(null)} done={() => { setModal(null); inv.reload(); }} />}
      {modal === 'sub' && <SubForm onClose={() => setModal(null)} done={() => { setModal(null); subs.reload(); }} />}
    </>
  );
}

function AccountPicker({ value, onChange, onData }: { value: string; onChange: (v: string) => void; onData?: (d: any) => void }) {
  const [q, setQ] = useState(''); const [d, setD] = useState<any>({ accounts: [], registrations: [] });
  useEffect(() => { const t = setTimeout(() => { api(`/api/admin/invoices/options?q=${encodeURIComponent(q)}&account_id=${value || ''}`).then((r) => { setD(r); onData?.(r); }).catch(() => {}); }, q ? 250 : 0); return () => clearTimeout(t); }, [q, value]); // eslint-disable-line react-hooks/exhaustive-deps
  return (<><input className={`${inputCls} mb-2`} placeholder="Search clients by name or email" aria-label="Search clients" value={q} onChange={(e) => setQ(e.target.value)} />
    <select required aria-label="Client" className={inputCls} value={value} onChange={(e) => onChange(e.target.value)}><option value="">Select…</option>{d.accounts.map((a: any) => <option key={a.id} value={a.id}>{a.name || a.email} ({a.email})</option>)}{value && !d.accounts.some((a: any) => String(a.id) === value) && <option value={value}>Selected client #{value}</option>}</select></>);
}
function InvoiceForm({ onClose, done }: any) {
  const [f, setF] = useState<any>({ account_id: '', registration_id: '', kind: 'Project', description: '', due_date: '', amount: '', currency: 'USD' }); const [err, setErr] = useState('');
  const [regs, setRegs] = useState<any[]>([]); const set = (k: string) => (e: any) => setF({ ...f, [k]: e.target.value });
  return (
    <Modal title="New invoice" onClose={onClose}><form className="space-y-3" onSubmit={async (e) => { e.preventDefault(); setErr(''); try { await api('/api/admin/invoices', { method: 'POST', json: { account_id: Number(f.account_id), registration_id: f.registration_id ? Number(f.registration_id) : null, kind: f.kind, description: f.description, due_date: f.due_date, amount: Number(f.amount), currency: f.currency } }); done(); } catch (x: any) { setErr(x.message); } }}>
      <Field label="Client"><AccountPicker value={f.account_id} onChange={(v) => setF({ ...f, account_id: v, registration_id: '' })} onData={(d) => setRegs(d.registrations)} /></Field>
      <Field label="Project (optional)"><select className={inputCls} value={f.registration_id} onChange={set('registration_id')}><option value="">None</option>{regs.map((r: any) => <option key={r.id} value={r.id}>{r.reference} — {r.title}</option>)}</select></Field>
      <Field label="Type"><select className={inputCls} value={f.kind} onChange={set('kind')}><option>Project</option><option>Subscription</option></select></Field>
      <Field label="Description"><input required className={inputCls} value={f.description} onChange={set('description')} /></Field>
      <div className="grid grid-cols-3 gap-2"><Field label="Amount"><input required type="number" min="0" step="0.01" className={inputCls} value={f.amount} onChange={set('amount')} /></Field><Field label="Currency"><input className={inputCls} maxLength={3} value={f.currency} onChange={set('currency')} /></Field><Field label="Due date"><input required type="date" className={inputCls} value={f.due_date} onChange={set('due_date')} /></Field></div>
      {err && <p role="alert" className="text-sm text-red-400">{err}</p>}<button className={btnPrimary}>Create invoice</button></form></Modal>
  );
}
function SubForm({ onClose, done }: any) {
  const [f, setF] = useState<any>({ account_id: '', plan_name: '', status: 'Active', billing_cycle: 'Monthly', price: '', currency: 'USD', next_renewal: '', features: '' }); const [err, setErr] = useState(''); const set = (k: string) => (e: any) => setF({ ...f, [k]: e.target.value });
  return (
    <Modal title="Set subscription" onClose={onClose}><form className="space-y-3" onSubmit={async (e) => { e.preventDefault(); setErr(''); try { await api('/api/admin/subscriptions', { method: 'PUT', json: { account_id: Number(f.account_id), plan_name: f.plan_name, status: f.status, billing_cycle: f.billing_cycle, price: Number(f.price), currency: f.currency, next_renewal: f.next_renewal, features: f.features.split('\n').map((x: string) => x.trim()).filter(Boolean) } }); done(); } catch (x: any) { setErr(x.message); } }}>
      <Field label="Client"><AccountPicker value={f.account_id} onChange={(v) => setF({ ...f, account_id: v })} /></Field>
      <Field label="Plan name"><input required className={inputCls} value={f.plan_name} onChange={set('plan_name')} /></Field>
      <div className="grid grid-cols-2 gap-2"><Field label="Status"><select className={inputCls} value={f.status} onChange={set('status')}>{['Active', 'Paused', 'Past due', 'Cancelled'].map((s) => <option key={s}>{s}</option>)}</select></Field><Field label="Billing cycle"><select className={inputCls} value={f.billing_cycle} onChange={set('billing_cycle')}>{['Monthly', 'Quarterly', 'Yearly'].map((s) => <option key={s}>{s}</option>)}</select></Field>
        <Field label="Price"><input required type="number" min="0" step="0.01" className={inputCls} value={f.price} onChange={set('price')} /></Field><Field label="Currency"><input className={inputCls} maxLength={3} value={f.currency} onChange={set('currency')} /></Field></div>
      <Field label="Next renewal"><input type="date" className={inputCls} value={f.next_renewal} onChange={set('next_renewal')} /></Field>
      <Field label="Plan features (one per line)"><textarea rows={4} className={inputCls} value={f.features} onChange={set('features')} /></Field>
      {err && <p role="alert" className="text-sm text-red-400">{err}</p>}<button className={btnPrimary}>Save subscription</button></form></Modal>
  );
}
