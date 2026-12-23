'use client';
import { useServices } from '@/lib/use-services';
import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import { Plus, Trash2 } from 'lucide-react';
import { PageHeader, Card, useData, Loading, ErrorBox, Empty, Modal, Field, inputCls, btnPrimary, btnGhost, btnDanger, Badge, fmtDate, run, Spin } from '@/components/admin/ui';
import {serviceTitle} from '@/lib/constants';
import { api } from '@/lib/client';

const blank = { name: '', email: '', phone: '', company: '', notes: '' };

function Profile({ id, onClose, onChanged }: { id: number | 'new'; onClose: () => void; onChanged: () => void }) {
  const { services: SERVICES } = useServices();
  const { data, loading, error } = useData<any>(id === 'new' ? null : `/api/admin/clients/${id}`);
  const [f, setF] = useState<any>(blank); const [busy, setBusy] = useState(false);
  useEffect(() => { if (data?.item) setF({ name: data.item.name, email: data.item.email, phone: data.item.phone ?? '', company: data.item.company ?? '', notes: data.item.notes ?? '' }); }, [data]);
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF((o: any) => ({ ...o, [k]: e.target.value }));
  async function save(e: React.FormEvent) {
    e.preventDefault(); setBusy(true);
    const r = await run(() => id === 'new' ? api('/api/admin/clients', { method: 'POST', json: f }) : api(`/api/admin/clients/${id}`, { method: 'PUT', json: f }), 'Client saved');
    setBusy(false); if (r) { onChanged(); onClose(); }
  }
  async function del() { if (!confirm('Delete this client record? Their inquiries and projects stay, but are unlinked.')) return; if (await run(() => api(`/api/admin/clients/${id}`, { method: 'DELETE' }), 'Client deleted')) { onChanged(); onClose(); } }
  return (
    <Modal title={id === 'new' ? 'Add client' : 'Client profile'} onClose={onClose} wide>
      {id !== 'new' && loading ? <Loading /> : error ? <ErrorBox message={error} /> : (
        <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name *"><input required value={f.name} onChange={set('name')} className={inputCls} /></Field>
          <Field label="Email *"><input required type="email" value={f.email} onChange={set('email')} className={inputCls} /></Field>
          <Field label="Phone"><input value={f.phone} onChange={set('phone')} className={inputCls} /></Field>
          <Field label="Company"><input value={f.company} onChange={set('company')} className={inputCls} /></Field>
          <div className="sm:col-span-2"><Field label="Private notes" hint="Internal only. Never shown on the public website."><textarea rows={4} value={f.notes} onChange={set('notes')} className={inputCls} /></Field></div>
          {id !== 'new' && data && (
            <div className="grid gap-5 sm:col-span-2 sm:grid-cols-2">
              <div><h3 className="mb-2 text-sm font-semibold">Inquiries ({data.inquiries.length})</h3>{data.inquiries.length === 0 ? <p className="text-sm text-navy/45">None linked.</p> : <ul className="space-y-1.5">{data.inquiries.map((q: any) => <li key={q.id} className="flex items-center justify-between gap-2 rounded-lg bg-mist px-3 py-2 text-sm"><Link href={`/admin/inquiries/${q.id}`} className="font-medium text-royal hover:underline">#{q.id} · {serviceTitle(q.service_slug)}</Link><Badge>{q.status}</Badge></li>)}</ul>}</div>
              <div><h3 className="mb-2 text-sm font-semibold">Projects ({data.projects.length})</h3>{data.projects.length === 0 ? <p className="text-sm text-navy/45">None yet.</p> : <ul className="space-y-1.5">{data.projects.map((p: any) => <li key={p.id} className="flex items-center justify-between gap-2 rounded-lg bg-mist px-3 py-2 text-sm"><Link href={`/admin/projects?open=${p.id}`} className="truncate font-medium text-royal hover:underline">{p.title}</Link><Badge>{p.status}</Badge></li>)}</ul>}</div>
            </div>
          )}
          <div className="flex flex-wrap justify-between gap-2 sm:col-span-2">
            {id !== 'new' ? <button type="button" onClick={del} className={btnDanger}><Trash2 size={16} />Delete</button> : <span />}
            <div className="flex gap-2"><button type="button" onClick={onClose} className={btnGhost}>Cancel</button><button disabled={busy} className={btnPrimary}>{busy ? <Spin /> : 'Save client'}</button></div>
          </div>
        </form>
      )}
    </Modal>
  );
}

function List() {
  const sp = useSearchParams(); const router = useRouter();
  const [q, setQ] = useState(''); const [dq, setDq] = useState('');
  useEffect(() => { const t = setTimeout(() => setDq(q), 300); return () => clearTimeout(t); }, [q]);
  const { data, loading, error, reload } = useData<{ items: any[] }>(`/api/admin/clients${dq ? `?q=${encodeURIComponent(dq)}` : ''}`);
  const openParam = sp.get('open'); const [open, setOpen] = useState<number | 'new' | null>(openParam ? Number(openParam) : null);
  const close = () => { setOpen(null); if (openParam) router.replace('/admin/clients'); };
  return (
    <>
      <PageHeader title="Clients" subtitle="People and companies you work with." actions={<button className={btnPrimary} onClick={() => setOpen('new')}><Plus size={16} />Add client</button>} />
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search clients…" aria-label="Search clients" className={`${inputCls} mb-5 max-w-md`} />
      {loading && !data ? <Loading /> : error ? <ErrorBox message={error} retry={reload} /> : data!.items.length === 0 ? <Empty title="No clients yet" text="Add a client manually, or create one from an inquiry." action={<button className={btnPrimary} onClick={() => setOpen('new')}>Add client</button>} /> : (
        <Card className="overflow-hidden"><div className="overflow-x-auto"><table className="w-full min-w-[680px] text-sm">
          <thead className="bg-mist text-left text-xs uppercase tracking-wide text-navy/45"><tr><th className="px-5 py-3">Client</th><th className="px-3 py-3">Phone</th><th className="px-3 py-3">Inquiries</th><th className="px-3 py-3">Projects</th><th className="px-5 py-3">Added</th></tr></thead>
          <tbody>{data!.items.map((c) => <tr key={c.id} className="cursor-pointer border-t border-line/70 hover:bg-mist/60" onClick={() => setOpen(c.id)}>
            <td className="px-5 py-3"><button className="text-left font-semibold hover:text-royal">{c.name}</button><div className="text-xs text-navy/50">{c.email}{c.company ? ` · ${c.company}` : ''}</div></td>
            <td className="px-3 py-3">{c.phone || '—'}</td><td className="px-3 py-3">{c.inquiries}</td><td className="px-3 py-3">{c.projects}</td><td className="px-5 py-3 text-navy/60">{fmtDate(c.created_at)}</td></tr>)}</tbody></table></div></Card>
      )}
      {open !== null && <Profile id={open} onClose={close} onChanged={reload} />}
    </>
  );
}
export default function ClientsPage() { return <Suspense fallback={<Loading />}><List /></Suspense>; }
