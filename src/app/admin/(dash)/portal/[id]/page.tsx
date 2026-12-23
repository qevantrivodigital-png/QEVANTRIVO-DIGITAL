'use client';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useState } from 'react';
import { PageHeader, Card, useData, Loading, ErrorBox, Badge, Field, inputCls, btnPrimary, btnGhost, btnDanger, run, fmtDate, fmtDateTime } from '@/components/admin/ui';
import { api } from '@/lib/client';
import { Messages } from '@/components/admin/PortalMessages';
import { HubPanel } from '@/components/admin/HubPanel';

const TABS = ['Details', 'Milestones', 'Deliverables', 'Tasks', 'Files', 'Messages'] as const;
const FILE_KINDS = ['Document', 'Design', 'Development', 'Invoice', 'Delivery'];
const d10 = (v: any) => (v ? String(v).slice(0, 10) : '');

export default function PortalAdmin() {
  const id = useParams<{ id: string }>().id; const { data, loading, error, reload } = useData<any>(`/api/admin/portal/${id}`); const [tab, setTab] = useState<(typeof TABS)[number]>('Details');
  if (loading && !data) return <Loading />; if (error || !data) return <ErrorBox message={error || 'Not found'} retry={reload} />;
  const base = `/api/admin/portal/${id}`;
  return (
    <>
      <PageHeader title={`Client portal · ${data.reg.reference}`} subtitle={`${data.reg.project_title} — ${data.reg.name} (${data.reg.email}). What you enter here is visible to this client in their portal.`} actions={<Link href="/admin/registrations" className={btnGhost}>← Registrations</Link>} />
      <p className="mb-4 text-sm text-[#a1a1aa]">Status: <Badge>{data.reg.status}</Badge> · change status and assign a team member from the registration screen.</p>
      <div role="tablist" className="mb-5 flex gap-1 overflow-x-auto rounded-lg border border-line p-1">{TABS.map((t) => <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`rounded-md px-4 py-2 text-sm font-medium ${tab === t ? 'bg-[#27272a] text-white' : 'text-[#a1a1aa]'}`}>{t}</button>)}</div>
      {tab === 'Details' && <Details base={base} d={data.details} reload={reload} />}
      {tab === 'Milestones' && <Milestones base={base} items={data.milestones} reload={reload} />}
      {tab === 'Deliverables' && <HubPanel regId={id} />}
      {tab === 'Tasks' && <Tasks base={base} items={data.tasks} team={data.team} reload={reload} />}
      {tab === 'Files' && <Files base={base} items={data.files} reload={reload} />}
      {tab === 'Messages' && <Messages base={base} items={data.messages} reload={reload} />}
    </>
  );
}

function Details({ base, d, reload }: any) {
  const [f, setF] = useState({ start_date: d1(d?.start_date), due_date: d1(d?.due_date), objectives: d?.objectives ?? '', tech_stack: d?.tech_stack ?? '', deployment: d?.deployment ?? '', budget_note: d?.budget_note ?? '' });
  function d1(v: any) { return d10(v); }
  const set = (k: string) => (e: any) => setF({ ...f, [k]: e.target.value });
  return (
    <Card className="p-5 sm:p-6"><div className="grid gap-4 md:grid-cols-2">
      <Field label="Start date"><input type="date" className={inputCls} value={f.start_date} onChange={set('start_date')} /></Field><Field label="Due date"><input type="date" className={inputCls} value={f.due_date} onChange={set('due_date')} /></Field>
      <div className="md:col-span-2"><Field label="Project objectives"><textarea rows={3} className={inputCls} value={f.objectives} onChange={set('objectives')} /></Field></div>
      <Field label="Technology stack"><input className={inputCls} value={f.tech_stack} onChange={set('tech_stack')} /></Field><Field label="Deployment platform"><input className={inputCls} value={f.deployment} onChange={set('deployment')} /></Field>
      <div className="md:col-span-2"><Field label="Budget note (shown to client)"><input className={inputCls} value={f.budget_note} onChange={set('budget_note')} /></Field></div></div>
      <button className={`${btnPrimary} mt-4`} onClick={async () => { await run(() => api(base, { method: 'PUT', json: f }), 'Details saved'); reload(); }}>Save details</button></Card>
  );
}

function Milestones({ base, items, reload }: any) {
  const [title, setTitle] = useState(''); const url = `${base}/milestones`;
  const save = async (m: any, patch: any) => { await run(() => api(url, { method: 'PUT', json: { id: m.id, title: m.title, description: m.description ?? undefined, status: m.status, due_date: d10(m.due_date) || undefined, ...patch } })); reload(); };
  return (
    <Card className="p-5 sm:p-6">
      {items.length === 0 && <div className="mb-4"><button className={btnGhost} onClick={async () => { await run(() => api(url, { method: 'POST', json: { defaults: true } }), 'Default milestones added'); reload(); }}>Add the 6 standard milestones</button><p className="mt-1 text-xs text-[#71717a]">Discovery, UI/UX design, Development, Testing, Client review, Final delivery.</p></div>}
      <ul className="space-y-2">{items.map((m: any) => <li key={m.id} className="flex flex-wrap items-center gap-3 rounded-lg border border-line p-3"><span className="min-w-[160px] flex-1 font-medium">{m.title}</span>
        <select aria-label={`Status of ${m.title}`} className={`${inputCls} !w-auto`} value={m.status} onChange={(e) => save(m, { status: e.target.value })}>{['Pending', 'In Progress', 'Done'].map((s) => <option key={s}>{s}</option>)}</select>
        <input type="date" aria-label="Due date" className={`${inputCls} !w-auto`} defaultValue={d10(m.due_date)} onBlur={(e) => e.target.value !== d10(m.due_date) && save(m, { due_date: e.target.value || undefined })} />
        <button className={btnDanger} onClick={async () => { await run(() => api(url, { method: 'DELETE', json: { id: m.id } }), 'Removed'); reload(); }}>Delete</button></li>)}</ul>
      <form className="mt-4 flex gap-2" onSubmit={async (e) => { e.preventDefault(); if (!title.trim()) return; await run(() => api(url, { method: 'POST', json: { title, status: 'Pending' } }), 'Milestone added'); setTitle(''); reload(); }}><input className={inputCls} placeholder="New milestone title" value={title} onChange={(e) => setTitle(e.target.value)} /><button className={btnPrimary}>Add</button></form>
    </Card>
  );
}

function Tasks({ base, items, team, reload }: any) {
  const blank = { title: '', description: '', assignee_id: '', status: 'Pending', percent: 0, due_date: '' }; const [f, setF] = useState<any>(blank); const url = `${base}/tasks`;
  const payload = (t: any) => ({ id: t.id, title: t.title, description: t.description ?? undefined, assignee_id: t.assignee_id ? Number(t.assignee_id) : null, status: t.status, percent: Number(t.percent), due_date: d10(t.due_date) || undefined });
  return (
    <Card className="p-5 sm:p-6">
      <ul className="space-y-2">{items.map((t: any) => <li key={t.id} className="grid items-center gap-2 rounded-lg border border-line p-3 md:grid-cols-[1.5fr_1fr_1fr_90px_auto]"><span className="font-medium">{t.title}</span>
        <select aria-label="Assignee" className={inputCls} value={t.assignee_id ?? ''} onChange={async (e) => { await run(() => api(url, { method: 'PUT', json: payload({ ...t, assignee_id: e.target.value }) })); reload(); }}><option value="">Unassigned</option>{team.map((m: any) => <option key={m.id} value={m.id}>{m.full_name}</option>)}</select>
        <select aria-label="Status" className={inputCls} value={t.status} onChange={async (e) => { await run(() => api(url, { method: 'PUT', json: payload({ ...t, status: e.target.value }) })); reload(); }}>{['Pending', 'Accepted', 'Ongoing', 'Under Review', 'Revision Required', 'Completed'].map((s) => <option key={s} value={s}>{s === 'Ongoing' ? 'In Progress' : s}</option>)}</select>
        <input type="number" min={0} max={100} aria-label="Percent" className={inputCls} defaultValue={t.percent} onBlur={async (e) => { if (Number(e.target.value) !== t.percent) { await run(() => api(url, { method: 'PUT', json: payload({ ...t, percent: Number(e.target.value) }) })); reload(); } }} />
        <button className={btnDanger} onClick={async () => { await run(() => api(url, { method: 'DELETE', json: { id: t.id } }), 'Removed'); reload(); }}>Delete</button></li>)}</ul>
      <form className="mt-4 grid gap-2 md:grid-cols-[1.5fr_1fr_1fr_auto]" onSubmit={async (e) => { e.preventDefault(); await run(() => api(url, { method: 'POST', json: { ...payload({ ...f, id: undefined }) } }), 'Task added'); setF(blank); reload(); }}>
        <input className={inputCls} placeholder="New task title" required value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
        <select className={inputCls} aria-label="Assignee" value={f.assignee_id} onChange={(e) => setF({ ...f, assignee_id: e.target.value })}><option value="">Unassigned</option>{team.map((m: any) => <option key={m.id} value={m.id}>{m.full_name}</option>)}</select>
        <input type="date" className={inputCls} aria-label="Due date" value={f.due_date} onChange={(e) => setF({ ...f, due_date: e.target.value })} /><button className={btnPrimary}>Add task</button></form>
    </Card>
  );
}

function Files({ base, items, reload }: any) {
  const [kind, setKind] = useState('Document'); const [busy, setBusy] = useState(false);
  async function up(file?: File) { if (!file) return; setBusy(true); const fd = new FormData(); fd.append('file', file); fd.append('kind', kind); await run(() => api(`${base}/files`, { method: 'POST', body: fd }), 'File uploaded'); setBusy(false); reload(); }
  return (
    <Card className="p-5 sm:p-6"><div className="mb-4 flex flex-wrap items-center gap-3"><select className={`${inputCls} !w-auto`} value={kind} onChange={(e) => setKind(e.target.value)} aria-label="Category">{FILE_KINDS.map((k) => <option key={k}>{k}</option>)}</select><input type="file" disabled={busy} accept="application/pdf,image/png,image/jpeg,image/webp" onChange={(e) => up(e.target.files?.[0])} className={`${inputCls} !w-auto`} /><span className="text-xs text-[#71717a]">PDF/PNG/JPEG/WebP, max 5 MB. The client sees every file here.</span></div>
      {items.length === 0 ? <p className="text-sm text-[#71717a]">No files yet.</p> : <ul className="divide-y divide-line/70">{items.map((f: any) => <li key={f.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm"><a className="font-medium text-royal" href={`${base}/files?file=${f.id}`}>{f.name}</a><span className="text-[#71717a]">{f.kind} · {f.uploaded_by} · {fmtDate(f.created_at)}</span><button className={btnDanger} onClick={async () => { await run(() => api(`${base}/files`, { method: 'DELETE', json: { id: f.id } }), 'Deleted'); reload(); }}>Delete</button></li>)}</ul>}</Card>
  );
}
