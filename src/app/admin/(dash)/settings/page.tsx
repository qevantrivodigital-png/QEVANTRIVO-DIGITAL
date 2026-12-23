'use client';
import { useEffect, useState } from 'react';
import { LogOut } from 'lucide-react';
import { PageHeader, Card, useData, Loading, ErrorBox, Field, inputCls, btnPrimary, btnGhost, btnDanger, fmtDateTime, run, Spin } from '@/components/admin/ui';
import { api } from '@/lib/client';

export default function SettingsPage() {
  const acct = useData<any>('/api/admin/account'); const sess = useData<{ items: any[] }>('/api/admin/account/sessions');
  const [p, setP] = useState({ name: '', email: '', notify_new_inquiry: true, notify_email: false }); const [busy, setBusy] = useState('');
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' });
  useEffect(() => { if (acct.data) setP({ name: acct.data.item.name, email: acct.data.item.email, notify_new_inquiry: acct.data.item.notify_new_inquiry, notify_email: acct.data.item.notify_email }); }, [acct.data]);
  if (acct.loading && !acct.data) return <Loading />; if (acct.error) return <ErrorBox message={acct.error} retry={acct.reload} />;
  const emailOk = acct.data.emailConfigured;

  async function saveProfile(e: React.FormEvent) { e.preventDefault(); setBusy('p'); await run(() => api('/api/admin/account', { method: 'PUT', json: p }), 'Profile saved'); setBusy(''); acct.reload(); }
  async function changePw(e: React.FormEvent) {
    e.preventDefault(); if (pw.next !== pw.confirm) return run(() => Promise.reject(new Error('New passwords do not match.')));
    setBusy('pw'); const r = await run(() => api('/api/admin/account/password', { method: 'POST', json: { current: pw.current, next: pw.next } }), 'Password changed. Other devices were signed out.'); setBusy('');
    if (r) { setPw({ current: '', next: '', confirm: '' }); sess.reload(); }
  }
  async function logout() { await api('/api/admin/auth/logout', { method: 'POST' }).catch(() => {}); window.location.href = '/admin/login'; }

  return (
    <>
      <PageHeader title="Admin Settings" subtitle="Your profile, password, sessions and notifications." />
      <div className="grid gap-6 xl:grid-cols-2">
        <Card className="p-5 sm:p-6">
          <h2 className="font-semibold">Admin profile &amp; notifications</h2>
          <form onSubmit={saveProfile} className="mt-4 space-y-4">
            <Field label="Name"><input required value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} className={inputCls} /></Field>
            <Field label="Login email"><input required type="email" value={p.email} onChange={(e) => setP({ ...p, email: e.target.value })} className={inputCls} /></Field>
            <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={p.notify_new_inquiry} onChange={(e) => setP({ ...p, notify_new_inquiry: e.target.checked })} className="mt-0.5 h-4 w-4 accent-royal" /><span><span className="font-medium">In-dashboard notifications</span><br /><span className="text-navy/50">Show a bell alert when a new inquiry arrives.</span></span></label>
            <label className={`flex items-start gap-2 text-sm ${emailOk ? '' : 'opacity-60'}`}><input type="checkbox" disabled={!emailOk} checked={p.notify_email} onChange={(e) => setP({ ...p, notify_email: e.target.checked })} className="mt-0.5 h-4 w-4 accent-royal" /><span><span className="font-medium">Email me on new inquiries</span><br /><span className="text-navy/50">{emailOk ? 'Sent to your login email.' : 'Unavailable: SMTP is not configured on the server.'}</span></span></label>
            <button disabled={busy === 'p'} className={btnPrimary}>{busy === 'p' ? <Spin /> : 'Save profile'}</button>
          </form>
        </Card>
        <Card className="p-5 sm:p-6">
          <h2 className="font-semibold">Change password</h2>
          <form onSubmit={changePw} className="mt-4 space-y-4">
            <Field label="Current password"><input type="password" autoComplete="current-password" required value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} className={inputCls} /></Field>
            <Field label="New password" hint="10+ characters with upper-case, lower-case and a number."><input type="password" autoComplete="new-password" required value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} className={inputCls} /></Field>
            <Field label="Confirm new password"><input type="password" autoComplete="new-password" required value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} className={inputCls} /></Field>
            <button disabled={busy === 'pw'} className={btnPrimary}>{busy === 'pw' ? <Spin /> : 'Update password'}</button>
          </form>
        </Card>
        <Card className="p-5 sm:p-6 xl:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="font-semibold">Active sessions</h2>{(sess.data?.items.length ?? 0) > 1 && <button className={btnDanger} onClick={async () => { await run(() => api('/api/admin/account/sessions', { method: 'DELETE', json: { all: true } }), 'Other sessions signed out'); sess.reload(); }}>Sign out all other devices</button>}</div>
          <ul className="mt-4 divide-y divide-line/70">{sess.data?.items.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"><div className="min-w-0"><p className="truncate font-medium">{s.user_agent || 'Unknown device'}{s.current && <span className="ml-2 rounded-full bg-royal/10 px-2 py-0.5 text-xs font-semibold text-royal">This device</span>}</p><p className="text-xs text-navy/50">IP {s.ip} · signed in {fmtDateTime(s.created_at)} · expires {fmtDateTime(s.expires_at)}</p></div>
              {!s.current && <button className={`${btnGhost} !min-h-9`} onClick={async () => { await run(() => api('/api/admin/account/sessions', { method: 'DELETE', json: { id: s.id } }), 'Session revoked'); sess.reload(); }}>Revoke</button>}</li>))}</ul>
        </Card>
        <Card className="p-5 sm:p-6 xl:col-span-2">
          <h2 className="font-semibold">Security</h2>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-navy/65"><li>Sessions expire automatically after 7 days and use an HttpOnly cookie.</li><li>Login is rate limited: 8 failed attempts per 15 minutes per IP and per email.</li><li>Passwords are stored as bcrypt hashes. There is no public registration.</li></ul>
          <button onClick={logout} className={`${btnGhost} mt-5`}><LogOut size={16} />Logout</button>
        </Card>
      </div>
    </>
  );
}
