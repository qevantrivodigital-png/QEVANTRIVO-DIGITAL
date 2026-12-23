'use client';
import { useServices } from '@/lib/use-services';
import { Suspense, useEffect, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Plus, Trash2 } from 'lucide-react';
import { PageHeader, Card, useData, Loading, ErrorBox, Empty, Modal, Field, inputCls, btnPrimary, btnGhost, btnDanger, Badge, fmtDate, fmtDateTime, run, Spin } from '@/components/admin/ui';
import {PROJECT_STATUSES, serviceTitle} from '@/lib/constants';
import { api } from '@/lib/client';

const blank = { title: '', client_id: '', service_slug: 'web-development', description: '', status: 'Planning', progress: 0, deadline: '' };

function Editor({ id, onClose, onChanged }: { id: number | 'new'; onClose: () => void; onChanged: () => void }) {
  const { services: SERVICES } = useServices();
  const { data, loading } = useData<any>(id === 'new' ? null : `/api/admin/projects/${id}`);
  const clients = useData<{ items: any[] }>('/api/admin/clients');
  const [f, setF] = useState<any>(blank); const [busy, setBusy] = useState(false);
  useEffect(() => { const p = data?.item; if (p) setF({ title: p.title, client_id: p.client_id ?? '', service_slug: p.service_slug, description: p.description, status: p.status, progress: p.progress, deadline: p.deadline ? String(p.deadline).slice(0, 10) : '', inquiry_id: p.inquiry_id }); }, [data]);
  const set = (k: string) => (e: React.ChangeEvent<any>) => setF((o: any) => ({ ...o, [k]: e.target.value }));
  async function save(e: React.FormEvent) {
    e.preventDefault(); setBusy(true);
    const json = { ...f, client_id: f.client_id === '' ? null : Number(f.client_id), progress: Number(f.progress), inquiry_id: f.inquiry_id ?? null };
    const r = await run(() => id === 'new' ? api('/api/admin/projects', { method: 'POST', json }) : api(`/api/admin/projects/${id}`, { method: 'PUT', json }), 'Project saved');
    setBusy(false); if (r) { onChanged(); onClose(); }
  }
  async function del() { if (!confirm('Delete this project?')) return; if (await run(() => api(`/api/admin/projects/${id}`, { method: 'DELETE' }), 'Project deleted')) { onChanged(); onClose(); } }
  return (
    <Modal title={id === 'new' ? 'New project' : 'Edit project'} onClose={onClose} wide>
      {id !== 'new' && loading ? <Loading /> : (
        <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2"><Field label="Project title *"><input required value={f.title} onChange={set('title')} className={inputCls} /></Field></div>
          <Field label="Client"><select value={f.client_id} onChange={set('client_id')} className={inputCls}><option value="">— No client —</option>{clients.data?.items.map((c) => <option key={c.id} value={c.id}>{c.name}{c.company ? ` (${c.company})` : ''}</option>)}</select></Field>
          <Field label="Related service"><select value={f.service_slug} onChange={set('service_slug')} className={inputCls}>{SERVICES.map((s) => <option key={s.slug} value={s.slug}>{s.title}</option>)}</select></Field>
          <Field label="Status"><select value={f.status} onChange={set('status')} className={inputCls}>{PROJECT_STATUSES.map((s) => <option key={s}>{s}</option>)}</select></Field>
          <Field label="Deadline"><input type="date" value={f.deadline} onChange={set('deadline')} className={inputCls} /></Field>
          <div className="sm:col-span-2"><Field label={`Progress: ${f.progress}%`}><input type="range" min={0} max={100} step={5} value={f.progress} onChange={set('progress')} className="w-full accent-royal" /></Field></div>
          <div className="sm:col-span-2"><Field label="Description"><textarea rows={4} value={f.description} onChange={set('description')} className={inputCls} /></Field></div>
          {data?.history?.length > 0 && <div className="sm:col-span-2"><h3 className="mb-2 text-sm font-semibold">History</h3><ul className="max-h-40 space-y-1.5 overflow-y-auto">{data.history.map((h: any) => <li key={h.id} className="flex justify-between gap-3 rounded-lg bg-mist px-3 py-2 text-sm"><span>{h.event}</span><span className="shrink-0 text-xs text-navy/45">{fmtDateTime(h.created_at)}</span></li>)}</ul></div>}
          <div className="flex flex-wrap justify-between gap-2 sm:col-span-2">
            {id !== 'new' ? <button type="button" onClick={del} className={btnDanger}><Trash2 size={16} />Delete</button> : <span />}
            <div className="flex gap-2"><button type="button" onClick={onClose} className={btnGhost}>Cancel</button><button disabled={busy} className={btnPrimary}>{busy ? <Spin /> : 'Save project'}</button></div>
          </div>
        </form>
      )}
    </Modal>
  );
}

function List() {
  const { services: SERVICES } = useServices();
  const sp = useSearchParams(); const router = useRouter();
  const [status, setStatus] = useState(sp.get('status') || '');
  const { data, loading, error, reload } = useData<{ items: any[] }>(`/api/admin/projects${status ? `?status=${encodeURIComponent(status)}` : ''}`);
  const openParam = sp.get('open'); const [open, setOpen] = useState<number | 'new' | null>(openParam ? Number(openParam) : null);
  const close = () => { setOpen(null); if (openParam) router.replace('/admin/projects'); };
  return (
    <>
      <PageHeader title="Projects" subtitle="Track client work from planning to completion." actions={<button className={btnPrimary} onClick={() => setOpen('new')}><Plus size={16} />New project</button>} />
      <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status" className={`${inputCls} mb-5 max-w-xs`}><option value="">All statuses</option>{PROJECT_STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
      {loading && !data ? <Loading /> : error ? <ErrorBox message={error} retry={reload} /> : data!.items.length === 0 ? <Empty title="No projects yet" text="Create a project here, or convert an inquiry into one from its detail page." action={<button className={btnPrimary} onClick={() => setOpen('new')}>New project</button>} /> : (
        <Card className="overflow-hidden"><div className="overflow-x-auto"><table className="w-full min-w-[760px] text-sm">
          <thead className="bg-mist text-left text-xs uppercase tracking-wide text-navy/45"><tr><th className="px-5 py-3">Project</th><th className="px-3 py-3">Service</th><th className="px-3 py-3">Status</th><th className="px-3 py-3">Progress</th><th className="px-5 py-3">Deadline</th></tr></thead>
          <tbody>{data!.items.map((p) => <tr key={p.id} className="cursor-pointer border-t border-line/70 hover:bg-mist/60" onClick={() => setOpen(p.id)}>
            <td className="px-5 py-3"><button className="text-left font-semibold hover:text-royal">{p.title}</button><div className="text-xs text-navy/50">{p.client_name || 'No client'}</div></td>
            <td className="px-3 py-3">{serviceTitle(p.service_slug)}</td><td className="px-3 py-3"><Badge>{p.status}</Badge></td>
            <td className="px-3 py-3"><div className="flex items-center gap-2"><div className="h-2 w-24 overflow-hidden rounded-full bg-mist"><div className="h-full bg-royal" style={{ width: `${p.progress}%` }} /></div><span className="text-xs tabular-nums text-navy/60">{p.progress}%</span></div></td>
            <td className="px-5 py-3 text-navy/60">{fmtDate(p.deadline)}</td></tr>)}</tbody></table></div></Card>
      )}
      {open !== null && <Editor id={open} onClose={close} onChanged={reload} />}
    </>
  );
}
export default function ProjectsPage() { return <Suspense fallback={<Loading />}><List /></Suspense>; }
