'use client';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Copy } from 'lucide-react';
import clsx from 'clsx';
import { api } from '@/lib/client';
import { PageHeader, Card, useData, Loading, ErrorBox, Badge, Empty, Modal, Field, ConfirmDialog, inputCls, btnPrimary, btnGhost, btnDanger, run, toast, fmtDate, fmtDateTime } from '@/components/admin/ui';

const TABS = ['Overview', 'Tasks & Projects', 'Deliverables', 'Attendance', 'Performance', 'Activity', 'Messages'];
export default function Member() {
  const id = String(useParams().id); const { data: d, loading, error, reload } = useData<any>(`/api/admin/team-hub/${id}`); const [tab, setTab] = useState('Overview'); const [link, setLink] = useState<{ title: string; url: string } | null>(null); const [confirm, setConfirm] = useState<string | null>(null); const [reject, setReject] = useState(false); const [reason, setReason] = useState('');
  useEffect(() => { const t = new URLSearchParams(location.search).get('tab'); if (t === 'messages') setTab('Messages'); }, []);
  if (loading && !d) return <Loading />; if (error || !d) return <ErrorBox message={error || 'Not found'} retry={reload} />;
  const m = d.member;
  async function act(action: string, extra: any = {}) { const r: any = await run(() => api(`/api/admin/team-hub/${id}/action`, { method: 'POST', json: { action, ...extra } }), 'Done'); if (r?.invite_link) setLink({ title: 'New invitation link', url: r.invite_link }); if (r?.reset_link) setLink({ title: 'Password reset link (valid 1 hour)', url: r.reset_link }); reload(); }
  const A = ({ a, label, cls = btnGhost, ask }: { a: string; label: string; cls?: string; ask?: string }) => <button className={cls} onClick={() => (ask ? setConfirm(a) : act(a))}>{label}</button>;
  return (
    <>
      <Link href="/admin/team-hub" className="text-sm text-royal hover:underline">← All members</Link>
      <PageHeader title={m.full_name} subtitle={`${m.designation} · ${m.email}`} actions={<><Badge>{m.archived ? 'Archived' : m.status}</Badge><Badge>{m.role}</Badge></>} />
      <div className="mb-5 flex flex-wrap gap-2">
        {m.status === 'Pending Approval' && <><A a="approve" label="Approve" cls={btnPrimary} /><button className={btnDanger} onClick={() => setReject(true)}>Reject</button></>}
        {m.status === 'Rejected' && <A a="approve" label="Approve anyway" cls={btnPrimary} />}
        {m.status === 'Approved' && <><A a="suspend" label="Suspend" cls={btnDanger} ask="Suspend this member? They are signed out immediately and cannot sign in." /><button className={btnDanger} onClick={() => setReject(true)}>Reject</button></>}
        {m.status === 'Suspended' && <A a="reactivate" label="Reactivate" cls={btnPrimary} />}
        {m.status === 'Invited' && <A a="reinvite" label="New invitation link" />}
        {['Approved', 'Profile Incomplete'].includes(m.status) && <A a="reset_link" label="Password reset link" />}
        {d.active_sessions > 0 && <A a="revoke_sessions" label={`Sign out ${d.active_sessions} session(s)`} />}
        {m.public_sync_pending && <A a="apply_public" label="Apply profile changes to public page" />}
        {!m.archived ? <A a="archive" label="Archive" ask="Archive this member? They are signed out and hidden from active lists." /> : <A a="unarchive" label="Unarchive" />}
      </div>
      <div className="mb-5 flex gap-2 overflow-x-auto" role="tablist">{TABS.map((t) => <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={clsx('whitespace-nowrap rounded-full border px-3.5 py-1.5 text-sm font-medium', tab === t ? 'border-royal bg-royal text-white' : 'border-line bg-white text-navy')}>{t}</button>)}</div>
      {tab === 'Overview' && <Overview m={m} id={id} reload={reload} invite={d.invite} />}
      {tab === 'Tasks & Projects' && <TasksTab d={d} id={id} reload={reload} />}
      {tab === 'Deliverables' && <Card className="overflow-x-auto">{!d.deliverables.length ? <Empty title="No submissions yet" /> : <table className="w-full text-sm"><thead><tr className="text-left text-xs text-navy/55"><th className="p-3">Task</th><th>Version</th><th>Status</th><th>Submitted</th><th>Feedback</th></tr></thead><tbody>{d.deliverables.map((x: any) => <tr key={x.id} className="border-t border-line"><td className="p-3">{x.task}</td><td>v{x.version}</td><td><Badge>{x.status}</Badge></td><td>{fmtDateTime(x.submitted_at)}</td><td className="max-w-xs truncate">{x.admin_feedback || '—'}</td></tr>)}</tbody></table>}<p className="p-3 text-xs text-navy/55">Review submissions from <Link className="text-royal hover:underline" href="/admin/team-hub/deliverables">Deliverable Reviews</Link>.</p></Card>}
      {tab === 'Attendance' && <Card className="p-5"><p className="text-sm">Today: <b>{d.attendance.today_hours} h</b> · This month: <b>{d.attendance.month.hours} h</b> over {d.attendance.month.days} day(s)</p>{!d.attendance.history.length ? <Empty title="No attendance records" /> : <table className="mt-3 w-full text-sm"><thead><tr className="text-left text-xs text-navy/55"><th>Date</th><th>In</th><th>Out</th><th>Break</th><th>Hours</th></tr></thead><tbody>{d.attendance.history.map((h: any) => <tr key={h.id} className="border-t border-line"><td className="py-2">{fmtDate(h.clock_in)}</td><td>{new Date(h.clock_in).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</td><td>{h.clock_out ? new Date(h.clock_out).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Active'}</td><td>{Math.round(h.break_seconds / 60)} min</td><td>{h.hours}</td></tr>)}</tbody></table>}</Card>}
      {tab === 'Performance' && <Card className="grid gap-4 p-5 sm:grid-cols-3">{[['Completed', d.performance.completed], ['In progress', d.performance.in_progress], ['On-time rate', d.performance.on_time_rate === null ? '—' : d.performance.on_time_rate + '%'], ['Avg. completion (h)', d.performance.avg_hours ?? '—'], ['Projects', d.performance.projects], ['Approved deliverables', d.performance.approved_deliverables]].map(([l, v]) => <div key={String(l)}><p className="text-xs text-navy/55">{l}</p><p className="text-2xl font-semibold">{String(v)}</p></div>)}</Card>}
      {tab === 'Activity' && <Card className="p-5">{!d.activity.length ? <Empty title="No activity yet" /> : <ul className="divide-y divide-line text-sm">{d.activity.map((a: any) => <li key={a.id} className="flex justify-between gap-3 py-2"><span>{a.actor} · {a.action.replace(/_/g, ' ')}{a.detail ? ` · ${a.detail}` : ''}</span><span className="text-xs text-navy/55">{fmtDateTime(a.created_at)}</span></li>)}</ul>}</Card>}
      {tab === 'Messages' && <Msgs id={id} />}
      {link && <Modal title={link.title} onClose={() => setLink(null)}><p className="text-sm">Copy and share this link. It works once and is shown only now.</p><div className="mt-3 flex gap-2"><input readOnly className={inputCls} value={link.url} aria-label="Link" onFocus={(e) => e.target.select()} /><button className={btnGhost} onClick={() => navigator.clipboard.writeText(link.url).then(() => toast('Link copied'))}><Copy size={16} /> Copy</button></div></Modal>}
      {confirm && <ConfirmDialog title="Please confirm" text={confirm === 'suspend' ? 'Suspend this member? They are signed out immediately and cannot sign in.' : 'Archive this member? They are signed out and hidden from active lists.'} confirmLabel="Confirm" onCancel={() => setConfirm(null)} onConfirm={() => { const a = confirm; setConfirm(null); act(a); }} />}
      {reject && <Modal title="Reject member" onClose={() => setReject(false)}><Field label="Reason (shown to the member)"><textarea rows={3} className={inputCls} value={reason} onChange={(e) => setReason(e.target.value)} /></Field><div className="mt-4 flex justify-end gap-2"><button className={btnGhost} onClick={() => setReject(false)}>Cancel</button><button className={btnDanger} disabled={!reason.trim()} onClick={() => { setReject(false); act('reject', { reason }); }}>Reject</button></div></Modal>}
    </>
  );
}
function Overview({ m, id, reload, invite }: { m: any; id: string; reload: () => void; invite: any }) {
  const [f, setF] = useState({ designation: m.designation || '', department: m.department || '', employment_type: m.employment_type || 'Full-time', joining_date: m.joining_date ? String(m.joining_date).slice(0, 10) : '', role: m.role, skills: (m.skills || []).join(', '), view_client_name: !!m.permissions?.view_client_name, project_discussions: m.permissions?.project_discussions !== false });
  async function save(e: React.FormEvent) { e.preventDefault(); await run(() => api(`/api/admin/team-hub/${id}`, { method: 'PUT', json: { designation: f.designation, department: f.department || null, employment_type: f.employment_type, joining_date: f.joining_date || null, role: f.role, skills: f.skills.split(',').map((s: string) => s.trim()).filter(Boolean), permissions: { view_client_name: f.view_client_name, project_discussions: f.project_discussions } } }), 'Saved'); reload(); }
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Card className="p-5"><h2 className="mb-3 font-semibold">Submitted profile</h2><dl className="grid gap-2 text-sm">{[['Phone', m.phone], ['Location', m.location], ['Joined', m.joining_date ? fmtDate(m.joining_date) : null], ['Approved', m.approved_at ? fmtDate(m.approved_at) : null], ['Last login', m.last_login_at ? fmtDateTime(m.last_login_at) : null]].map(([l, v]) => <div key={String(l)} className="flex justify-between"><dt className="text-navy/55">{l}</dt><dd>{v || '—'}</dd></div>)}</dl>
        {m.bio && <p className="mt-3 whitespace-pre-wrap text-sm">{m.bio}</p>}
        {m.rejection_reason && <p className="mt-3 rounded-md bg-red-50 p-2 text-sm text-red-800">Rejection reason: {m.rejection_reason}</p>}
        {m.status === 'Invited' && invite && <p className="mt-3 text-sm text-navy/60">Invitation {invite.used_at ? 'used' : invite.revoked_at ? 'revoked' : `expires ${fmtDateTime(invite.expires_at)}`}.</p>}
        {!!m.experience?.length && <div className="mt-3"><p className="text-xs font-semibold text-navy/55">Experience</p><ul className="mt-1 text-sm">{m.experience.map((x: any, i: number) => <li key={i}>{x.role}{x.company ? ` · ${x.company}` : ''} {x.start ? `(${x.start}${x.end ? ' – ' + x.end : ''})` : ''}</li>)}</ul></div>}
        {!!m.portfolio_links?.length && <div className="mt-3 text-sm">{m.portfolio_links.map((l: string) => <a key={l} className="block truncate text-royal hover:underline" href={l} target="_blank" rel="noopener noreferrer nofollow">{l}</a>)}</div>}</Card>
      <Card className="p-5"><h2 className="mb-3 font-semibold">Role, details & permissions</h2><form onSubmit={save} className="grid gap-3 sm:grid-cols-2">
        <Field label="Designation"><input className={inputCls} value={f.designation} onChange={(e) => setF({ ...f, designation: e.target.value })} /></Field><Field label="Department"><input className={inputCls} value={f.department} onChange={(e) => setF({ ...f, department: e.target.value })} /></Field>
        <Field label="Employment"><select className={inputCls} value={f.employment_type} onChange={(e) => setF({ ...f, employment_type: e.target.value })}>{['Full-time', 'Part-time', 'Contract', 'Intern'].map((x) => <option key={x}>{x}</option>)}</select></Field><Field label="Joining date"><input type="date" className={inputCls} value={f.joining_date} onChange={(e) => setF({ ...f, joining_date: e.target.value })} /></Field>
        <Field label="Role"><select className={inputCls} value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })}><option>Member</option><option>Team Lead</option></select></Field><Field label="Skills"><input className={inputCls} value={f.skills} onChange={(e) => setF({ ...f, skills: e.target.value })} /></Field>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.view_client_name} onChange={(e) => setF({ ...f, view_client_name: e.target.checked })} /> Can see client name</label><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.project_discussions} onChange={(e) => setF({ ...f, project_discussions: e.target.checked })} /> Project discussions</label>
        <div className="sm:col-span-2"><button className={btnPrimary}>Save</button></div></form></Card>
    </div>
  );
}
function TasksTab({ d, id, reload }: { d: any; id: string; reload: () => void }) {
  const [add, setAdd] = useState(false); const [del, setDel] = useState<any>(null); const [assign, setAssign] = useState(false); const m = d.member; const ok = m.status === 'Approved';
  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap gap-2"><button className={btnPrimary} disabled={!ok} onClick={() => setAdd(true)}>Assign task</button><button className={btnGhost} disabled={!ok} onClick={() => setAssign(true)}>Assign as project lead</button>{!ok && <span className="self-center text-sm text-navy/55">Only approved members can receive work.</span>}</div>
      <Card className="overflow-x-auto">{!d.tasks.length ? <Empty title="No tasks assigned" /> : <table className="w-full text-sm"><thead><tr className="text-left text-xs text-navy/55"><th className="p-3">Task</th><th>Project</th><th>Status</th><th>Priority</th><th>Due</th><th /></tr></thead><tbody>{d.tasks.map((t: any) => <tr key={t.id} className="border-t border-line"><td className="p-3 font-medium">{t.title}</td><td>{t.project}</td><td><Badge>{t.status === 'Ongoing' ? 'In Progress' : t.status}</Badge></td><td>{t.priority}</td><td>{fmtDate(t.due_date)}</td><td className="pr-3 text-right"><button className="text-sm text-red-600 hover:underline" onClick={() => setDel(t)}>Delete</button></td></tr>)}</tbody></table>}</Card>
      <Card className="p-5"><h2 className="mb-2 font-semibold">Projects</h2>{!d.projects.length ? <p className="text-sm text-navy/55">Not on any project yet.</p> : <ul className="text-sm">{d.projects.map((p: any) => <li key={p.id}><Link className="text-royal hover:underline" href={`/admin/portal/${p.id}`}>{p.title}</Link> · {p.reference} · {p.status}</li>)}</ul>}</Card>
      {add && <TaskForm id={id} onClose={() => { setAdd(false); reload(); }} />}
      {assign && <AssignProject id={id} onClose={() => { setAssign(false); reload(); }} />}
      {del && <ConfirmDialog title="Delete task" text={`Delete "${del.title}"? Its history and files are removed.`} onCancel={() => setDel(null)} onConfirm={async () => { const t = del; setDel(null); await run(() => api(`/api/admin/team-hub/tasks/${t.id}`, { method: 'DELETE' }), 'Deleted'); reload(); }} />}
    </div>
  );
}
function useProjects() { return useData<any>('/api/admin/team-hub/projects'); }
function TaskForm({ id, onClose }: { id: string; onClose: () => void }) {
  const { data } = useProjects(); const [f, setF] = useState({ registration_id: '', title: '', description: '', due_date: '', priority: 'Medium', estimated_hours: '', admin_instructions: '' }); const [files, setFiles] = useState<FileList | null>(null); const [busy, setBusy] = useState(false); const [fields, setFields] = useState<Record<string, string>>({});
  async function save(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setFields({}); const fd = new FormData(); Object.entries(f).forEach(([k, v]) => v !== '' && fd.set(k, v)); Array.from(files || []).forEach((x) => fd.append('files', x));
    try { const r: any = await api(`/api/admin/team-hub/${id}/tasks`, { method: 'POST', body: fd }); toast(r.file_errors?.length ? `Assigned. ${r.file_errors[0]}` : 'Task assigned', r.file_errors?.length ? 'err' : 'ok'); onClose(); } catch (err: any) { setFields(err.fields || {}); toast(err.message, 'err'); } finally { setBusy(false); }
  }
  const E = ({ k }: { k: string }) => (fields[k] ? <span className="text-xs text-red-600">{fields[k]}</span> : null);
  return (
    <Modal title="Assign task" onClose={onClose} wide><form onSubmit={save} className="grid gap-4 sm:grid-cols-2" noValidate>
      <div className="sm:col-span-2"><Field label="Project"><select className={inputCls} value={f.registration_id} onChange={(e) => setF({ ...f, registration_id: e.target.value })}><option value="">Select a project…</option>{data?.rows.map((p: any) => <option key={p.id} value={p.id}>{p.title} · {p.reference}</option>)}</select><E k="registration_id" /></Field></div>
      <div className="sm:col-span-2"><Field label="Title"><input className={inputCls} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /><E k="title" /></Field></div>
      <div className="sm:col-span-2"><Field label="Description"><textarea rows={3} className={inputCls} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field></div>
      <Field label="Due date"><input type="date" className={inputCls} value={f.due_date} onChange={(e) => setF({ ...f, due_date: e.target.value })} /><E k="due_date" /></Field>
      <Field label="Priority"><select className={inputCls} value={f.priority} onChange={(e) => setF({ ...f, priority: e.target.value })}>{['Low', 'Medium', 'High', 'Urgent'].map((x) => <option key={x}>{x}</option>)}</select></Field>
      <Field label="Estimated hours"><input type="number" min={0} className={inputCls} value={f.estimated_hours} onChange={(e) => setF({ ...f, estimated_hours: e.target.value })} /></Field>
      <Field label="Attachments (max 5)"><input type="file" multiple className={inputCls} onChange={(e) => setFiles(e.target.files)} /></Field>
      <div className="sm:col-span-2"><Field label="Instructions"><textarea rows={2} className={inputCls} value={f.admin_instructions} onChange={(e) => setF({ ...f, admin_instructions: e.target.value })} /></Field></div>
      <div className="flex justify-end gap-2 sm:col-span-2"><button type="button" className={btnGhost} onClick={onClose}>Cancel</button><button className={btnPrimary} disabled={busy}>{busy ? 'Assigning…' : 'Assign task'}</button></div></form></Modal>
  );
}
function AssignProject({ id, onClose }: { id: string; onClose: () => void }) {
  const { data } = useProjects(); const [rid, setRid] = useState('');
  return <Modal title="Assign as project lead" onClose={onClose}><Field label="Project"><select className={inputCls} value={rid} onChange={(e) => setRid(e.target.value)}><option value="">Select…</option>{data?.rows.map((p: any) => <option key={p.id} value={p.id}>{p.title} · {p.reference}</option>)}</select></Field>
    <div className="mt-4 flex justify-end gap-2"><button className={btnGhost} onClick={onClose}>Cancel</button><button className={btnPrimary} disabled={!rid} onClick={async () => { const r = await run(() => api(`/api/admin/team-hub/${id}/assign-project`, { method: 'POST', json: { registration_id: Number(rid) } }), 'Project assigned'); if (r) onClose(); }}>Assign</button></div></Modal>;
}
function Msgs({ id }: { id: string }) {
  const { data, reload } = useData<any>(`/api/admin/team-hub/${id}/messages`); const [t, setT] = useState(''); const [file, setFile] = useState<File | null>(null);
  async function send(e: React.FormEvent) { e.preventDefault(); const fd = new FormData(); fd.set('body', t); if (file) fd.set('file', file); const r = await run(() => api(`/api/admin/team-hub/${id}/messages`, { method: 'POST', body: fd })); if (r) { setT(''); setFile(null); reload(); } }
  return <Card className="p-5"><div className="grid max-h-96 gap-2 overflow-auto">{!data?.rows.length ? <Empty title="No messages" /> : data.rows.map((m: any) => <div key={m.id} className={clsx('max-w-[80%] rounded-xl px-3 py-2 text-sm', m.sender === 'admin' ? 'ml-auto bg-royal text-white' : 'bg-mist')}><p className="text-[11px] font-semibold opacity-70">{m.sender === 'admin' ? 'Admin' : m.sender_name}</p><p className="whitespace-pre-wrap">{m.body}</p>{m.file_id && <a className="text-xs underline" href={`/api/admin/team-hub/files/${m.file_id}`}>{m.file_name}</a>}<p className="text-[10px] opacity-60">{fmtDateTime(m.created_at)}</p></div>)}</div>
    <form onSubmit={send} className="mt-3 flex flex-wrap gap-2"><input className={`${inputCls} flex-1`} placeholder="Write a message" aria-label="Message" value={t} onChange={(e) => setT(e.target.value)} /><input type="file" aria-label="Attach file" className="text-xs" onChange={(e) => setFile(e.target.files?.[0] ?? null)} /><button className={btnPrimary} disabled={!t.trim() && !file}>Send</button></form></Card>;
}
