'use client';
import Link from 'next/link';
import { useState } from 'react';
import { Pill, useLoad, Skel, Err, Empty, fmtDate, fmtTime, fmtSize, tapi, useToast, statusLabel } from './kit';
import { Card } from './Dashboard';

const STAT = ['', 'Pending', 'Accepted', 'Ongoing', 'Under Review', 'Revision Required', 'Completed'];
export function TaskList() {
  const [status, setStatus] = useState(''); const [priority, setPriority] = useState(''); const [q, setQ] = useState(''); const [overdue, setOverdue] = useState(false);
  const url = `/api/team/tasks?${new URLSearchParams({ ...(status && { status }), ...(priority && { priority }), ...(q && { q }), ...(overdue && { overdue: '1' }) })}`;
  const { data, err, loading } = useLoad<{ rows: any[] }>(url);
  return (
    <div className="grid gap-4">
      <div className="tp-card grid gap-3 p-4 sm:grid-cols-4">
        <input placeholder="Search tasks" aria-label="Search tasks" value={q} onChange={(e) => setQ(e.target.value)} />
        <select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>{STAT.map((s) => <option key={s} value={s}>{s ? statusLabel(s) : 'All statuses'}</option>)}</select>
        <select aria-label="Priority" value={priority} onChange={(e) => setPriority(e.target.value)}><option value="">All priorities</option>{['Urgent', 'High', 'Medium', 'Low'].map((s) => <option key={s}>{s}</option>)}</select>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={overdue} onChange={(e) => setOverdue(e.target.checked)} /> Overdue only</label>
      </div>
      {err && <Err msg={err} />}
      {loading && !data ? <Skel n={4} h={64} /> : !data?.rows.length ? <div className="tp-card"><Empty title="No tasks found" hint="Tasks assigned to you by an administrator will appear here." /></div> : (
        <div className="grid gap-3">{data.rows.map((t) => (
          <Link key={t.id} href={`/team/tasks/${t.id}`} className="tp-card flex flex-wrap items-center gap-3 p-4 transition hover:-translate-y-0.5">
            <div className="min-w-0 flex-1"><p className="truncate font-semibold">{t.title}</p><p className="truncate text-xs" style={{ color: 'var(--tp-mute)' }}>{t.project}</p></div>
            <Pill s={t.priority} /><Pill s={t.status} />
            <div className="w-28"><div className="tp-bar"><i style={{ width: t.percent + '%' }} /></div><p className="mt-0.5 text-right text-[11px]" style={{ color: 'var(--tp-mute)' }}>{t.percent}%</p></div>
            <span className="w-24 text-right text-xs" style={{ color: t.overdue ? '#FCA5A5' : 'var(--tp-mute)' }}>{t.due_date ? (t.overdue ? 'Overdue · ' : '') + fmtDate(t.due_date) : 'No due date'}</span>
          </Link>))}</div>)}
    </div>
  );
}

export function TaskDetail({ id }: { id: string }) {
  const { data: d, err, loading, reload } = useLoad<any>(`/api/team/tasks/${id}`); const toast = useToast();
  const [note, setNote] = useState(''); const [pct, setPct] = useState(0); const [busy, setBusy] = useState(false); const [desc, setDesc] = useState(''); const [files, setFiles] = useState<FileList | null>(null); const [formErr, setFormErr] = useState(''); const [open, setOpen] = useState(false);
  async function act(action: string, extra: Record<string, unknown> = {}) {
    setBusy(true); const r = await tapi(`/api/team/tasks/${id}`, { json: { action, ...extra } }); setBusy(false);
    if (r.ok) { toast.ok('Updated'); setNote(''); reload(); } else toast.err(r.data.error || 'Failed');
  }
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setFormErr(''); setBusy(true); const fd = new FormData(); fd.set('action', 'submit'); fd.set('description', desc); fd.set('note', note); Array.from(files || []).forEach((f) => fd.append('files', f));
    const r = await tapi(`/api/team/tasks/${id}`, { form: fd }); setBusy(false);
    if (r.ok) { toast.ok('Submitted for review'); setOpen(false); setDesc(''); setNote(''); setFiles(null); reload(); } else setFormErr(r.data.error || 'Failed');
  }
  if (loading && !d) return <Skel n={3} h={120} />; if (err || !d) return <Err msg={err || 'Not found'} />;
  const t = d.task; const done = t.status === 'Completed';
  return (
    <div className="grid gap-5">
      <Link href="/team/tasks" className="text-sm underline" style={{ color: 'var(--tp-mute)' }}>← All tasks</Link>
      <section className="tp-card p-6">
        <div className="flex flex-wrap items-start gap-3"><div className="min-w-0 flex-1"><h2 className="text-xl font-bold">{t.title}</h2><p className="text-sm" style={{ color: 'var(--tp-mute)' }}>{d.project}{d.client ? ` · ${d.client}` : ''}</p></div><Pill s={t.priority} /><Pill s={t.status} /></div>
        {t.description && <p className="mt-4 whitespace-pre-wrap text-sm">{t.description}</p>}
        {t.instructions && <div className="tp-glass mt-4 p-4"><p className="text-xs font-semibold" style={{ color: 'var(--tp-mute)' }}>Instructions from admin</p><p className="mt-1 whitespace-pre-wrap text-sm">{t.instructions}</p></div>}
        <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-4"><div><dt style={{ color: 'var(--tp-mute)' }} className="text-xs">Due</dt><dd style={t.overdue ? { color: '#FCA5A5' } : undefined}>{fmtDate(t.due_date)}{t.overdue ? ' (overdue)' : ''}</dd></div><div><dt style={{ color: 'var(--tp-mute)' }} className="text-xs">Estimate</dt><dd>{t.estimated_hours ? t.estimated_hours + ' h' : '—'}</dd></div><div><dt style={{ color: 'var(--tp-mute)' }} className="text-xs">Assigned</dt><dd>{fmtDate(t.assigned_at)}</dd></div><div><dt style={{ color: 'var(--tp-mute)' }} className="text-xs">Progress</dt><dd>{t.percent}%</dd></div></dl>
        <div className="tp-bar mt-3"><i style={{ width: t.percent + '%' }} /></div>
        {d.files.length > 0 && <div className="mt-4"><p className="text-xs font-semibold" style={{ color: 'var(--tp-mute)' }}>Attachments</p><ul className="mt-1 grid gap-1">{d.files.map((f: any) => <li key={f.id}><a className="underline" href={`/api/team/files/${f.id}`}>{f.name}</a> <span className="text-xs" style={{ color: 'var(--tp-mute)' }}>{fmtSize(f.size)}</span></li>)}</ul></div>}
        {!done && (
          <div className="mt-5 flex flex-wrap items-end gap-3">
            {t.status === 'Pending' && <button className="tp-btn" disabled={busy} onClick={() => act('accept')}>Accept task</button>}
            {['Accepted', 'Revision Required'].includes(t.status) && <button className="tp-btn" disabled={busy} onClick={() => act('start')}>{t.status === 'Accepted' ? 'Start working' : 'Start revision'}</button>}
            {t.status === 'Ongoing' && (<>
              <div className="flex items-end gap-2"><div><label className="tp-l text-xs" style={{ color: 'var(--tp-mute)' }}>Progress %</label><input type="number" min={0} max={99} className="!w-24" value={pct} onChange={(e) => setPct(Number(e.target.value))} /></div><button className="tp-btn tp-btn-ghost" disabled={busy} onClick={() => act('progress', { percent: pct, note })}>Update progress</button></div>
            </>)}
            {['Ongoing', 'Revision Required'].includes(t.status) && <button className="tp-btn" disabled={busy} onClick={() => setOpen(true)}>Submit for review</button>}
            {t.status === 'Under Review' && <p className="text-sm" style={{ color: 'var(--tp-mute)' }}>Submitted. Waiting for admin review.</p>}
          </div>)}
        {done && <p className="mt-4 text-sm" style={{ color: '#6EE7B7' }}>Approved and completed {fmtDate(t.completed_at)}.</p>}
      </section>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Deliverables">{!d.deliverables.length ? <Empty title="Nothing submitted yet" /> : <ul className="grid gap-3">{d.deliverables.map((v: any) => (
          <li key={v.id} className="tp-glass p-4"><div className="flex items-center gap-2"><b>Version {v.version}</b><Pill s={v.status === 'Revision Requested' ? 'Revision Required' : v.status} /><span className="ml-auto text-xs" style={{ color: 'var(--tp-mute)' }}>{fmtTime(v.submitted_at)}</span></div>
            <p className="mt-2 whitespace-pre-wrap text-sm">{v.description}</p>{v.files?.map((f: any) => <a key={f.id} href={`/api/team/files/${f.id}`} className="mt-1 block text-sm underline">{f.name}</a>)}
            {v.admin_feedback && <div className="mt-3 rounded-xl border p-3 text-sm" style={{ borderColor: 'rgba(251,191,36,.4)' }}><b className="text-xs">Admin feedback</b><p className="whitespace-pre-wrap">{v.admin_feedback}</p></div>}</li>))}</ul>}</Card>
        <Card title="Activity & notes">
          <div className="mb-3 flex gap-2"><input placeholder="Add a note or reply to feedback" aria-label="Note" value={note} onChange={(e) => setNote(e.target.value)} /><button className="tp-btn tp-btn-ghost" disabled={busy || !note.trim() || done} onClick={() => act(t.status === 'Revision Required' ? 'respond' : 'note', { note })}>Post</button></div>
          {!d.events.length ? <Empty title="No activity yet" /> : <ul className="grid gap-2 text-sm">{[...d.events].reverse().map((e: any) => (<li key={e.id} className="tp-glass p-3"><p><b>{e.actor === 'admin' ? 'Admin' : 'You'}</b> · {e.kind}{e.to_status && e.kind === 'status' ? ` → ${statusLabel(e.to_status)}` : ''}{e.kind === 'progress' ? ` → ${e.to_status}%` : ''}</p>{e.body && <p className="whitespace-pre-wrap" style={{ color: 'var(--tp-mute)' }}>{e.body}</p>}<p className="text-[11px]" style={{ color: 'var(--tp-mute)' }}>{fmtTime(e.created_at)}</p></li>))}</ul>}
        </Card>
      </div>
      {open && <div className="tp-overlay" role="dialog" aria-modal="true" aria-label="Submit deliverable" onClick={() => setOpen(false)}><form onSubmit={submit} onClick={(e) => e.stopPropagation()} className="tp-card grid max-h-[90vh] w-full max-w-lg gap-3 overflow-auto p-6">
        <h3 className="text-lg font-bold">Submit for review</h3>
        <div><label className="tp-l text-xs" style={{ color: 'var(--tp-mute)' }}>What are you submitting?</label><textarea rows={4} required value={desc} onChange={(e) => setDesc(e.target.value)} /></div>
        <div><label className="tp-l text-xs" style={{ color: 'var(--tp-mute)' }}>Notes (optional)</label><input value={note} onChange={(e) => setNote(e.target.value)} /></div>
        <div><label className="tp-l text-xs" style={{ color: 'var(--tp-mute)' }}>Files (PDF, images, ZIP, DOCX, XLSX, PPTX — 8 MB each, max 5)</label><input type="file" multiple onChange={(e) => setFiles(e.target.files)} /></div>
        {formErr && <p className="tp-err" role="alert">{formErr}</p>}
        <div className="flex justify-end gap-2"><button type="button" className="tp-btn tp-btn-ghost" onClick={() => setOpen(false)}>Cancel</button><button className="tp-btn" disabled={busy}>{busy ? 'Submitting…' : 'Submit'}</button></div></form></div>}
      {toast.node}
    </div>
  );
}
