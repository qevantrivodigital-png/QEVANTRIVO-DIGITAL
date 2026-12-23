'use client';
import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { PageHeader, Card, useData, Loading, ErrorBox, Empty, Modal, Field, inputCls, btnPrimary, btnGhost, run, fmtDateTime, Spin } from '@/components/admin/ui';
import { REG_STATUSES } from '@/lib/showcase-schema';
import { api } from '@/lib/client';

const TONE: Record<string, string> = { Pending: 'bg-amber-50 text-amber-700', 'Under Review': 'bg-blue-50 text-blue-700', Contacted: 'bg-sky-50 text-sky-700', Discussion: 'bg-indigo-50 text-indigo-700', Approved: 'bg-emerald-50 text-emerald-700', 'In Development': 'bg-royal/10 text-royal', Completed: 'bg-emerald-100 text-emerald-800', Rejected: 'bg-red-50 text-red-700', Cancelled: 'bg-slate-100 text-slate-500' };
const Pill = ({ s }: { s: string }) => <span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${TONE[s] ?? 'bg-mist'}`}>{s}</span>;

function Detail({ id, onClose, onChanged }: { id: number; onClose: () => void; onChanged: () => void }) {
  const { data, loading, error, reload } = useData<any>(`/api/admin/registrations/${id}`);
  const team = useData<{ items: any[] }>('/api/admin/team');
  const [status, setStatus] = useState(''); const [msg, setMsg] = useState(''); const [note, setNote] = useState(''); const [busy, setBusy] = useState(false);
  useEffect(() => { if (data) setStatus(data.item.status); }, [data]);
  if (loading && !data) return <Modal title="Registration" onClose={onClose} wide><Loading /></Modal>;
  if (error || !data) return <Modal title="Registration" onClose={onClose}><ErrorBox message={error || 'Not found'} /></Modal>;
  const r = data.item;
  const patch = async (json: any, ok: string) => { setBusy(true); const x = await run(() => api(`/api/admin/registrations/${id}`, { method: 'PATCH', json }), ok); setBusy(false); if (x) { setMsg(''); reload(); onChanged(); } };
  const row = (k: string, v: any) => v ? <div><dt className="text-xs uppercase tracking-wide text-navy/45">{k}</dt><dd className="mt-0.5 whitespace-pre-wrap text-sm">{v}</dd></div> : null;
  return (
    <Modal title={`Registration ${r.reference}`} onClose={onClose} wide>
      <a href={`/admin/portal/${r.id}`} className={`${btnPrimary} mb-4`}>Manage client portal (milestones, tasks, files, messages)</a>
      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <div className="space-y-4">
          <div className="flex items-center gap-2"><Pill s={r.status} /><span className="text-sm text-navy/55">{r.project_title} · {fmtDateTime(r.created_at)}</span></div>
          <dl className="grid gap-3 sm:grid-cols-2">{row('Name', r.name)}{row('Email (verified Google)', <a className="text-royal" href={`mailto:${r.email}`}>{r.email}</a>)}{row('Phone', <a className="text-royal" href={`tel:${r.phone.replace(/[^+\d]/g, '')}`}>{r.phone}</a>)}{row('Business', r.business_name)}{row('Timeline', r.timeline)}{row('Budget', r.budget)}</dl>
          <dl className="space-y-3">{row('Requirements', r.requirements)}{row('Additional features', r.extra_features)}{row('Message', r.message)}</dl>
          {r.file_ids?.length > 0 && <div><p className="mb-1 text-xs uppercase tracking-wide text-navy/45">Reference files</p><div className="flex flex-wrap gap-2">{r.file_ids.map((f: string) => <a key={f} href={`/api/admin/media/${f}`} target="_blank" rel="noreferrer"><img src={`/api/admin/media/${f}`} alt="Reference file" className="h-20 w-28 rounded-lg border border-line object-cover" /></a>)}</div></div>}
          <div><p className="mb-2 text-sm font-semibold">Activity</p><ul className="space-y-2 text-sm">{data.history.map((h: any) => <li key={h.id} className="rounded-lg bg-mist p-3"><p className="text-xs text-navy/50">{fmtDateTime(h.created_at)} · {h.actor} · {h.kind === 'status' ? `Status → ${h.status}` : h.kind === 'admin_message' ? 'Reply to client' : 'Client update'}</p>{h.message && <p className="mt-1 whitespace-pre-wrap">{h.message}</p>}</li>)}{data.history.length === 0 && <li className="text-navy/50">No activity yet.</li>}</ul></div>
        </div>
        <div className="space-y-5">
          <div className="space-y-3 rounded-xl border border-line p-4">
            <Field label="Status"><select value={status} onChange={(e) => setStatus(e.target.value)} className={inputCls}>{REG_STATUSES.map((s) => <option key={s}>{s}</option>)}</select></Field>
            <Field label="Assigned to"><select value={r.assigned_to ?? ''} onChange={(e) => patch({ assigned_to: e.target.value ? Number(e.target.value) : null }, 'Assignment saved')} className={inputCls}><option value="">Unassigned</option>{team.data?.items.map((t) => <option key={t.id} value={t.id}>{t.full_name}</option>)}</select></Field>
            <Field label="Message visible to the client (optional)" hint="Shown in the client dashboard. Email is not sent automatically."><textarea rows={3} value={msg} onChange={(e) => setMsg(e.target.value)} className={inputCls} /></Field>
            <button disabled={busy || (status === r.status && !msg.trim())} onClick={() => patch({ ...(status !== r.status ? { status } : {}), ...(msg.trim() ? { message: msg.trim() } : {}) }, 'Updated')} className={btnPrimary}>{busy ? <Spin /> : status !== r.status ? 'Update status' : 'Send reply'}</button>
          </div>
          <div className="rounded-xl border border-line p-4"><p className="mb-2 text-sm font-semibold">Internal notes <span className="font-normal text-navy/45">(never shown to clients)</span></p>
            <textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} className={inputCls} aria-label="Internal note" />
            <button disabled={!note.trim()} onClick={async () => { const x = await run(() => api(`/api/admin/registrations/${id}`, { method: 'POST', json: { note } }), 'Note added'); if (x) { setNote(''); reload(); } }} className={`${btnGhost} mt-2`}>Add note</button>
            <ul className="mt-3 space-y-2 text-sm">{data.notes.map((n: any) => <li key={n.id} className="rounded-lg bg-mist p-3"><p className="text-xs text-navy/50">{n.author} · {fmtDateTime(n.created_at)}</p><p className="mt-1 whitespace-pre-wrap">{n.body}</p></li>)}</ul></div>
        </div>
      </div>
    </Modal>
  );
}

export default function RegistrationsAdmin() {
  const [f, setF] = useState({ q: '', project: '', status: '', from: '', to: '' });
  const [debounced, setD] = useState(f); const [open, setOpen] = useState<number | null>(null);
  useEffect(() => { const t = setTimeout(() => setD(f), 300); return () => clearTimeout(t); }, [f]);
  const qs = new URLSearchParams(Object.entries(debounced).filter(([, v]) => v)).toString();
  const { data, loading, error, reload } = useData<{ items: any[]; summary: any[] }>(`/api/admin/registrations?${qs}`);
  const projects = useData<{ items: any[] }>('/api/admin/showcase');
  const set = (k: string) => (e: React.ChangeEvent<any>) => setF((o) => ({ ...o, [k]: e.target.value }));
  return (
    <>
      <PageHeader title="Project Registrations" subtitle="Registrations come from clients who signed in with Google. Client contact details are private." />
      <div className="mb-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative lg:col-span-2"><Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-navy/40" /><input aria-label="Search name, email or reference" placeholder="Search name, email or reference" value={f.q} onChange={set('q')} className={`${inputCls} pl-9`} /></div>
        <select aria-label="Project" value={f.project} onChange={set('project')} className={inputCls}><option value="">All projects</option>{projects.data?.items.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}</select>
        <select aria-label="Status" value={f.status} onChange={set('status')} className={inputCls}><option value="">All statuses</option>{REG_STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
        <div className="flex gap-2"><input aria-label="From date" type="date" value={f.from} onChange={set('from')} className={inputCls} /><input aria-label="To date" type="date" value={f.to} onChange={set('to')} className={inputCls} /></div>
      </div>
      {loading && !data ? <Loading /> : error ? <ErrorBox message={error} retry={reload} /> : data!.items.length === 0 ? <Empty title="No registrations found" text="They appear here when signed-in clients register for a published project." /> : (
        <Card className="overflow-x-auto"><table className="w-full min-w-[720px] text-left text-sm"><thead className="border-b border-line text-xs uppercase tracking-wide text-navy/50"><tr><th className="p-3">Reference</th><th className="p-3">Client</th><th className="p-3">Project</th><th className="p-3">Status</th><th className="p-3">Assigned</th><th className="p-3">Date</th></tr></thead>
          <tbody>{data!.items.map((r) => <tr key={r.id} onClick={() => setOpen(r.id)} className="cursor-pointer border-b border-line last:border-0 hover:bg-mist/60"><td className="p-3 font-mono text-xs"><button className="text-royal hover:underline" onClick={() => setOpen(r.id)}>{r.reference}</button></td><td className="p-3"><p className="font-medium">{r.name}</p><p className="text-xs text-navy/50">{r.email}</p></td><td className="p-3">{r.project_title}</td><td className="p-3"><Pill s={r.status} /></td><td className="p-3 text-navy/60">{r.assigned_name ?? '—'}</td><td className="p-3 text-navy/60">{new Date(r.created_at).toLocaleDateString()}</td></tr>)}</tbody></table></Card>
      )}
      {open && <Detail id={open} onClose={() => setOpen(null)} onChanged={reload} />}
    </>
  );
}
