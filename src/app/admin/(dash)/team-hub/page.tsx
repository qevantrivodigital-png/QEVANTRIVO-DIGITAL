'use client';
import Link from 'next/link';
import { useState } from 'react';
import { Plus, Copy } from 'lucide-react';
import clsx from 'clsx';
import { api } from '@/lib/client';
import { PageHeader, Card, useData, Loading, ErrorBox, Badge, Empty, Modal, Field, inputCls, btnPrimary, btnGhost, run, toast, fmtDate } from '@/components/admin/ui';

const TABS: [string, string][] = [['all', 'All Members'], ['active', 'Active'], ['invited', 'Pending Invitations'], ['pending', 'Pending Approvals'], ['rejected', 'Rejected'], ['suspended', 'Suspended'], ['archived', 'Archived']];
export default function TeamHub() {
  const [tab, setTab] = useState('all'); const [q, setQ] = useState(''); const [page, setPage] = useState(1); const [add, setAdd] = useState(false);
  const { data, loading, error, reload } = useData<any>(`/api/admin/team-hub?tab=${tab}&q=${encodeURIComponent(q)}&page=${page}`);
  return (
    <>
      <PageHeader title="Team Portal Members" subtitle="Invite employees, approve their profiles, assign tasks and review their work." actions={<button className={btnPrimary} onClick={() => setAdd(true)}><Plus size={16} /> Add new member</button>} />
      <div className="mb-4 flex flex-wrap gap-2" role="tablist">{TABS.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => { setTab(k); setPage(1); }} className={clsx('rounded-full border px-3.5 py-1.5 text-sm font-medium', tab === k ? 'border-royal bg-royal text-white' : 'border-line bg-white text-navy hover:border-royal')}>{l}{data?.counts ? ` (${data.counts[k]})` : ''}</button>)}</div>
      <input className={`${inputCls} mb-4 max-w-sm`} placeholder="Search name, email, designation" aria-label="Search members" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
      {loading && !data ? <Loading /> : error || !data ? <ErrorBox message={error || 'Failed'} retry={reload} /> : !data.rows.length ? <Card><Empty title="No members here" text="Use Add new member to send an invitation." /></Card> : (
        <Card className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="text-left text-xs text-navy/55"><th className="p-3">Member</th><th>Role</th><th>Status</th><th>Open tasks</th><th>Done</th><th>Last seen</th></tr></thead><tbody>
          {data.rows.map((m: any) => (<tr key={m.id} className="border-t border-line"><td className="p-3"><Link href={`/admin/team-hub/${m.id}`} className="font-semibold text-royal hover:underline">{m.full_name}</Link><p className="text-xs text-navy/55">{m.email} · {m.designation}</p></td><td>{m.role}</td><td><Badge>{m.archived ? 'Archived' : m.status}</Badge></td><td>{m.open_tasks}</td><td>{m.done_tasks}</td><td className="text-xs text-navy/55">{m.last_seen_at ? fmtDate(m.last_seen_at) : '—'}</td></tr>))}</tbody></table>
          {data.total > data.size && <div className="flex items-center justify-between border-t border-line p-3 text-sm"><span>{data.total} members</span><div className="flex gap-2"><button className={btnGhost} disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button><button className={btnGhost} disabled={page * data.size >= data.total} onClick={() => setPage(page + 1)}>Next</button></div></div>}</Card>)}
      {add && <AddMember onClose={() => { setAdd(false); reload(); }} />}
    </>
  );
}
function AddMember({ onClose }: { onClose: () => void }) {
  const [f, setF] = useState({ full_name: '', email: '', designation: '', department: '', employment_type: 'Full-time', joining_date: '', role: 'Member', skills: '', view_client_name: false, project_discussions: true });
  const [fields, setFields] = useState<Record<string, string>>({}); const [busy, setBusy] = useState(false); const [res, setRes] = useState<any>(null);
  async function save(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setFields({});
    try { setRes(await api('/api/admin/team-hub', { method: 'POST', json: { full_name: f.full_name, email: f.email, designation: f.designation, department: f.department || null, employment_type: f.employment_type, joining_date: f.joining_date || null, role: f.role, skills: f.skills.split(',').map((s) => s.trim()).filter(Boolean), permissions: { view_client_name: f.view_client_name, project_discussions: f.project_discussions } } })); }
    catch (err: any) { setFields(err.fields || {}); toast(err.message, 'err'); } finally { setBusy(false); }
  }
  if (res) return (<Modal title="Invitation created" onClose={onClose}><p className="text-sm">Copy this single-use link and send it to the member (valid {res.expires_hours} hours). It is shown only once.</p>
    <p className="mt-2 text-sm font-medium">{res.emailed ? 'An email was also sent.' : 'Email is not configured, so nothing was emailed. Share the link yourself.'}</p>
    <div className="mt-3 flex gap-2"><input readOnly className={inputCls} value={res.invite_link} aria-label="Invitation link" onFocus={(e) => e.target.select()} /><button className={btnGhost} onClick={() => { navigator.clipboard.writeText(res.invite_link).then(() => toast('Link copied')); }}><Copy size={16} /> Copy</button></div>
    <div className="mt-5 flex justify-end"><Link href={`/admin/team-hub/${res.id}`} className={btnPrimary}>Open member</Link></div></Modal>);
  const set = (k: string) => (e: any) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  return (
    <Modal title="Add new team member" onClose={onClose} wide><form onSubmit={save} className="grid gap-4 sm:grid-cols-2" noValidate>
      <Field label="Full name"><input className={inputCls} value={f.full_name} onChange={set('full_name')} />{fields.full_name && <span className="text-xs text-red-600">{fields.full_name}</span>}</Field>
      <Field label="Email"><input type="email" className={inputCls} value={f.email} onChange={set('email')} />{fields.email && <span className="text-xs text-red-600">{fields.email}</span>}</Field>
      <Field label="Designation"><input className={inputCls} value={f.designation} onChange={set('designation')} />{fields.designation && <span className="text-xs text-red-600">{fields.designation}</span>}</Field>
      <Field label="Department"><input className={inputCls} value={f.department} onChange={set('department')} /></Field>
      <Field label="Employment type"><select className={inputCls} value={f.employment_type} onChange={set('employment_type')}>{['Full-time', 'Part-time', 'Contract', 'Intern'].map((x) => <option key={x}>{x}</option>)}</select></Field>
      <Field label="Joining date"><input type="date" className={inputCls} value={f.joining_date} onChange={set('joining_date')} /></Field>
      <Field label="Role"><select className={inputCls} value={f.role} onChange={set('role')}><option>Member</option><option>Team Lead</option></select></Field>
      <Field label="Skills (comma separated)"><input className={inputCls} value={f.skills} onChange={set('skills')} /></Field>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.view_client_name} onChange={set('view_client_name')} /> Can see client name</label>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.project_discussions} onChange={set('project_discussions')} /> Can join project discussions</label>
      <p className="text-xs text-navy/55 sm:col-span-2">The member sets their own password and completes their profile from the invitation link. Photo and details are added by them during onboarding. Status starts as Invited.</p>
      <div className="flex justify-end gap-2 sm:col-span-2"><button type="button" className={btnGhost} onClick={onClose}>Cancel</button><button className={btnPrimary} disabled={busy}>{busy ? 'Creating…' : 'Create invitation'}</button></div></form></Modal>
  );
}
