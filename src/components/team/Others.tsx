'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Avatar, Empty, Err, Field, Pill, Skel, fmtDate, fmtSize, fmtTime, tapi, useLoad, useToast } from './kit';
import { Card } from './Dashboard';
import { Bars } from './charts';
import { Thread } from './Thread';

export const Messages = () => (<div className="tp-card p-5"><h2 className="mb-1 font-bold">Conversation with admin</h2><p className="mb-4 text-xs" style={{ color: 'var(--tp-mute)' }}>Only you and the administrators can see this thread.</p><Thread scope="direct" tall /></div>);

export function Files() {
  const { data, err, loading } = useLoad<{ rows: any[] }>('/api/team/files');
  if (loading && !data) return <Skel n={3} h={60} />; if (err) return <Err msg={err} />;
  return <div className="tp-card p-5">{!data?.rows.length ? <Empty title="No files yet" hint="Files you upload with deliverables, and files admins attach to your tasks, appear here." /> : (
    <div className="overflow-x-auto"><table className="tp-t"><thead><tr><th>Name</th><th>Task</th><th>From</th><th>Size</th><th>Date</th></tr></thead><tbody>{data.rows.map((f) => <tr key={f.id}><td><a className="underline" href={`/api/team/files/${f.id}`}>{f.name}</a></td><td>{f.task || '—'}</td><td>{f.uploaded_by === 'admin' ? 'Admin' : 'You'}</td><td>{fmtSize(f.size)}</td><td>{fmtDate(f.created_at)}</td></tr>)}</tbody></table></div>)}</div>;
}

const dur = (s: number) => `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m`;
export function Attendance() {
  const { data: d, err, loading, reload } = useLoad<any>('/api/team/attendance'); const toast = useToast(); const [busy, setBusy] = useState(false); const [, tick] = useState(0);
  useEffect(() => { const t = setInterval(() => tick((n) => n + 1), 30000); return () => clearInterval(t); }, []);
  async function act(action: string) { setBusy(true); const r = await tapi('/api/team/attendance', { json: { action } }); setBusy(false); if (r.ok) { toast.ok('Saved'); reload(); } else toast.err(r.data.error || 'Failed'); }
  if (loading && !d) return <Skel n={3} h={100} />; if (err || !d) return <Err msg={err || 'Failed'} />;
  const a = d.active;
  return (
    <div className="grid gap-5">
      <section className="tp-banner p-6"><p className="text-sm opacity-80">{a ? (a.break_started_at ? 'On a break' : 'Clocked in') : 'Not clocked in'}</p>
        <p className="mt-1 text-3xl font-bold">{a ? `Since ${new Date(a.clock_in).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}` : 'Ready when you are'}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {!a && <button className="tp-btn !bg-white !text-indigo-900" style={{ background: '#fff', color: '#3B1D8F' }} disabled={busy} onClick={() => act('clock_in')}>Clock in</button>}
          {a && !a.break_started_at && <button className="tp-btn tp-btn-ghost" disabled={busy} onClick={() => act('break_start')}>Start break</button>}
          {a?.break_started_at && <button className="tp-btn tp-btn-ghost" disabled={busy} onClick={() => act('break_end')}>End break</button>}
          {a && <button className="tp-btn tp-btn-danger" disabled={busy} onClick={() => act('clock_out')}>Clock out</button>}</div></section>
      <div className="grid gap-4 sm:grid-cols-3"><Stat l="Worked today" v={`${d.today_hours} h`} /><Stat l="Days this month" v={d.month.days} /><Stat l="Hours this month" v={`${d.month.hours} h`} /></div>
      <Card title="History">{!d.history.length ? <Empty title="No attendance yet" hint="Clock in to start tracking your hours." /> : <div className="overflow-x-auto"><table className="tp-t"><thead><tr><th>Date</th><th>In</th><th>Out</th><th>Break</th><th>Hours</th></tr></thead><tbody>{d.history.map((h: any) => <tr key={h.id}><td>{fmtDate(h.clock_in)}</td><td>{new Date(h.clock_in).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</td><td>{h.clock_out ? new Date(h.clock_out).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : 'Active'}</td><td>{Math.round(h.break_seconds / 60)} min</td><td>{h.hours} h</td></tr>)}</tbody></table></div>}</Card>
      {toast.node}
    </div>
  );
}
const Stat = ({ l, v }: { l: string; v: string | number }) => <div className="tp-card p-4"><p className="text-xs" style={{ color: 'var(--tp-mute)' }}>{l}</p><p className="mt-1 text-2xl font-bold">{v}</p></div>;

export function Performance() {
  const { data, err, loading } = useLoad<any>('/api/team/performance'); if (loading && !data) return <Skel n={3} h={100} />; if (err || !data) return <Err msg={err || 'Failed'} />;
  const p = data.performance;
  return (
    <div className="grid gap-5">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><Stat l="Tasks completed" v={p.completed} /><Stat l="In progress" v={p.in_progress} /><Stat l="On-time rate" v={p.on_time_rate === null ? '—' : p.on_time_rate + '%'} /><Stat l="Avg. completion time" v={p.avg_hours === null ? '—' : p.avg_hours + ' h'} /><Stat l="Projects participated" v={p.projects} /><Stat l="Approved deliverables" v={p.approved_deliverables} /><Stat l="Deliverables submitted" v={p.submitted_deliverables} /></div>
      <Card title="Monthly productivity" sub="Tasks completed, last 6 months"><Bars data={p.monthly} color="#A78BFA" /></Card>
      <Card title="Your activity">{!data.activity.length ? <Empty title="No activity yet" /> : <ul className="grid gap-2 text-sm">{data.activity.map((a: any) => <li key={a.id} className="tp-glass flex gap-3 p-3"><span className="flex-1">{a.action.replace(/_/g, ' ')}{a.detail ? ` · ${a.detail}` : ''}</span><span className="text-xs" style={{ color: 'var(--tp-mute)' }}>{fmtTime(a.created_at)}</span></li>)}</ul>}</Card>
    </div>
  );
}

export function Notifications() {
  const { data, err, loading, reload } = useLoad<any>('/api/team/notifications?all=1');
  async function readAll() { await tapi('/api/team/notifications', { json: { all: true } }); reload(); }
  if (loading && !data) return <Skel n={4} h={64} />; if (err) return <Err msg={err} />;
  return <div className="tp-card p-5"><div className="mb-3 flex items-center justify-between"><h2 className="font-bold">All notifications</h2>{data.unread > 0 && <button className="tp-btn tp-btn-ghost" onClick={readAll}>Mark all read</button>}</div>
    {!data.rows.length ? <Empty title="No notifications yet" /> : <ul className="grid gap-2">{data.rows.map((n: any) => <li key={n.id}><Link href={n.link || '#'} onClick={() => tapi('/api/team/notifications', { json: { id: n.id } })} className="tp-glass flex items-start gap-3 p-3"><i className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: n.read ? 'transparent' : '#EC4899', border: '1px solid var(--tp-line)' }} /><span className="min-w-0 flex-1"><b className="block text-sm">{n.title}</b>{n.body && <span className="block truncate text-xs" style={{ color: 'var(--tp-mute)' }}>{n.body}</span>}</span><span className="text-xs" style={{ color: 'var(--tp-mute)' }}>{fmtTime(n.created_at)}</span></Link></li>)}</ul>}</div>;
}

export function Profile() {
  const { data, err, loading, reload } = useLoad<any>('/api/team/profile'); const toast = useToast(); const [f, setF] = useState<any>(null); const [photo, setPhoto] = useState<File | null>(null); const [busy, setBusy] = useState(false); const [fields, setFields] = useState<Record<string, string>>({});
  useEffect(() => { if (data && !f) { const p = data.profile; setF({ phone: p.phone || '', location: p.location || '', bio: p.bio || '', skills: (p.skills || []).join(', '), links: (p.portfolio_links || []).join('\n'), linkedin: p.social_links?.linkedin || '', github: p.social_links?.github || '' }); } }, [data, f]);
  async function save(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setFields({});
    const body = { phone: f.phone, location: f.location, bio: f.bio, skills: f.skills.split(',').map((s: string) => s.trim()).filter(Boolean), portfolio_links: f.links.split('\n').map((s: string) => s.trim()).filter(Boolean), social_links: { linkedin: f.linkedin.trim(), github: f.github.trim() } };
    const fd = new FormData(); fd.set('data', JSON.stringify(body)); if (photo) fd.set('photo', photo);
    const r = await tapi('/api/team/profile', { method: 'PUT', form: fd }); setBusy(false);
    if (r.ok) { toast.ok('Profile saved'); setPhoto(null); reload(); } else { toast.err(r.data.error || 'Check the form'); setFields(r.data.fields || {}); }
  }
  if (loading && !data) return <Skel n={3} h={120} />; if (err || !data || !f) return err ? <Err msg={err} /> : <Skel n={3} h={120} />;
  const p = data.profile;
  return (
    <div className="grid gap-5 lg:grid-cols-3">
      <section className="tp-card p-6 text-center"><div className="mx-auto w-fit"><Avatar id={p.photo_id} name={p.full_name} size={96} /></div><h2 className="mt-3 text-lg font-bold">{p.full_name}</h2><p className="text-sm" style={{ color: 'var(--tp-mute)' }}>{p.designation}{p.department ? ` · ${p.department}` : ''}</p>
        <p className="mt-1 text-xs" style={{ color: 'var(--tp-mute)' }}>{p.email}</p><dl className="mt-4 grid gap-2 text-left text-sm"><div className="flex justify-between"><dt style={{ color: 'var(--tp-mute)' }}>Role</dt><dd>{p.role}</dd></div><div className="flex justify-between"><dt style={{ color: 'var(--tp-mute)' }}>Employment</dt><dd>{p.employment_type || '—'}</dd></div><div className="flex justify-between"><dt style={{ color: 'var(--tp-mute)' }}>Joined</dt><dd>{fmtDate(p.joining_date)}</dd></div></dl>
        <p className="mt-4 text-xs" style={{ color: 'var(--tp-mute)' }}>Name, role, designation and department are managed by an administrator.</p></section>
      <form onSubmit={save} className="tp-card grid gap-4 p-6 sm:grid-cols-2 lg:col-span-2" noValidate>
        <Field label="Phone" error={fields.phone}><input value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field><Field label="Location" error={fields.location}><input value={f.location} onChange={(e) => setF({ ...f, location: e.target.value })} /></Field>
        <div className="sm:col-span-2"><Field label="Bio" error={fields.bio}><textarea rows={3} value={f.bio} onChange={(e) => setF({ ...f, bio: e.target.value })} /></Field></div>
        <div className="sm:col-span-2"><Field label="Skills (comma separated)" error={fields.skills}><input value={f.skills} onChange={(e) => setF({ ...f, skills: e.target.value })} /></Field></div>
        <div className="sm:col-span-2"><Field label="Portfolio links (one per line)" error={fields.portfolio_links}><textarea rows={2} value={f.links} onChange={(e) => setF({ ...f, links: e.target.value })} /></Field></div>
        <Field label="LinkedIn"><input value={f.linkedin} onChange={(e) => setF({ ...f, linkedin: e.target.value })} /></Field><Field label="GitHub"><input value={f.github} onChange={(e) => setF({ ...f, github: e.target.value })} /></Field>
        <div className="sm:col-span-2"><Field label="New photo (PNG, JPEG, WebP, max 2 MB)"><input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => setPhoto(e.target.files?.[0] ?? null)} /></Field></div>
        <div className="sm:col-span-2"><button className="tp-btn" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button></div></form>
      {toast.node}
    </div>
  );
}

export function Settings() {
  const toast = useToast(); const [cur, setCur] = useState(''); const [nw, setNw] = useState(''); const [nw2, setNw2] = useState(''); const [busy, setBusy] = useState(false); const [fields, setFields] = useState<Record<string, string>>({});
  const { data: ses, reload } = useLoad<{ rows: any[] }>('/api/team/sessions');
  async function change(e: React.FormEvent) {
    e.preventDefault(); setFields({}); if (nw !== nw2) return setFields({ next: 'Passwords do not match.' }); setBusy(true);
    const r = await tapi('/api/team/settings/password', { json: { current: cur, next: nw } }); setBusy(false);
    if (r.ok) { toast.ok('Password changed. Other devices were signed out.'); setCur(''); setNw(''); setNw2(''); reload(); } else { setFields(r.data.fields || {}); toast.err(r.data.error || 'Failed'); }
  }
  async function others() { const r = await tapi('/api/team/sessions', { method: 'DELETE' }); if (r.ok) { toast.ok('Other devices signed out'); reload(); } }
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <form onSubmit={change} className="tp-card grid gap-4 p-6"><h2 className="font-bold">Change password</h2>
        <Field label="Current password" error={fields.current}><input type="password" autoComplete="current-password" required value={cur} onChange={(e) => setCur(e.target.value)} /></Field>
        <Field label="New password" error={fields.next}><input type="password" autoComplete="new-password" required value={nw} onChange={(e) => setNw(e.target.value)} /></Field>
        <Field label="Confirm new password"><input type="password" autoComplete="new-password" required value={nw2} onChange={(e) => setNw2(e.target.value)} /></Field><button className="tp-btn" disabled={busy}>{busy ? 'Saving…' : 'Update password'}</button></form>
      <section className="tp-card min-w-0 p-6"><div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h2 className="font-bold">Active sessions</h2><button className="tp-btn tp-btn-ghost" onClick={others}>Sign out other devices</button></div>
        <ul className="grid gap-2 text-sm">{ses?.rows.map((s) => <li key={s.id} className="tp-glass min-w-0 p-3"><p className="break-all">{s.user_agent || 'Unknown device'}{s.current ? ' · this device' : ''}</p><p className="text-xs" style={{ color: 'var(--tp-mute)' }}>Signed in {fmtTime(s.created_at)} · expires {fmtTime(s.expires_at)}</p></li>)}</ul></section>
      {toast.node}
    </div>
  );
}
