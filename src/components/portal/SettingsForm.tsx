'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/client';
import { PSkeleton } from './kit';
import { fdt } from './format';

export function SettingsForm() {
  const [d, setD] = useState<any>(null); const [f, setF] = useState<any>({}); const [sess, setSess] = useState<any[]>([]); const [msg, setMsg] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false); const [fields, setFields] = useState<Record<string, string>>({});
  const loadS = () => api<{ items: any[] }>('/api/account/sessions').then((r) => setSess(r.items)).catch(() => {});
  useEffect(() => { api<any>('/api/account/profile').then((r) => { setD(r); setF({ display_name: r.profile.display_name ?? '', phone: r.profile.phone ?? '', company: r.profile.company ?? '', business_info: r.profile.business_info ?? '', notify_email: r.profile.notify_email, notify_messages: r.profile.notify_messages }); }); loadS(); }, []);
  if (!d) return <PSkeleton className="h-64" />;
  const set = (k: string) => (e: any) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  async function save(e: React.FormEvent) { e.preventDefault(); setBusy(true); setErr(''); setMsg(''); setFields({}); try { await api('/api/account/profile', { method: 'PUT', json: f }); setMsg('Settings saved.'); } catch (x: any) { setErr(x.message); setFields(x.fields ?? {}); } finally { setBusy(false); } }
  const fe = (k: string) => fields[k] && <span role="alert" className="mt-1 block text-xs text-[#b8323b]">{fields[k]}</span>;
  return (
    <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
      <form onSubmit={save} className="p-light space-y-4 p-6">
        <div className="flex items-center gap-4">{d.account.picture ? <img src={d.account.picture} alt="" referrerPolicy="no-referrer" className="h-16 w-16 rounded-full object-cover" /> : <span className="grid h-16 w-16 place-items-center rounded-full bg-[#E7A23E] text-2xl font-bold">{(d.account.name || d.account.email).slice(0, 1).toUpperCase()}</span>}<div><p className="font-semibold">{d.account.name || '—'}</p><p className="text-sm text-[#191827]/60">{d.account.email}</p><p className="text-xs text-[#191827]/45">Photo, name and email come from your Google account.</p></div></div>
        <label className="block text-sm font-medium">Display name<input value={f.display_name} onChange={set('display_name')} maxLength={120} className="mt-1" placeholder={d.account.name} />{fe('display_name')}</label>
        <label className="block text-sm font-medium">Phone number<input value={f.phone} onChange={set('phone')} maxLength={30} className="mt-1" inputMode="tel" />{fe('phone')}</label>
        <label className="block text-sm font-medium">Company name<input value={f.company} onChange={set('company')} maxLength={160} className="mt-1" /></label>
        <label className="block text-sm font-medium">Business information<textarea rows={3} value={f.business_info} onChange={set('business_info')} maxLength={1000} className="mt-1" /></label>
        <fieldset className="space-y-2"><legend className="text-sm font-medium">Notification preferences</legend>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.notify_email} onChange={set('notify_email')} />Email me about project updates</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.notify_messages} onChange={set('notify_messages')} />Notify me about new team messages</label>
          <p className="text-xs text-[#191827]/50">In-portal notifications are always on. These preferences are saved for when email delivery is configured.</p></fieldset>
        {msg && <p role="status" className="text-sm font-semibold text-[#1c6e43]">{msg}</p>}{err && !Object.keys(fields).length && <p role="alert" className="text-sm text-[#b8323b]">{err}</p>}
        <button disabled={busy} className="p-btn p-btn-ink">{busy ? 'Saving…' : 'Save changes'}</button>
      </form>
      <div className="space-y-6">
        <div className="p-light p-6"><h2 className="font-bold">Password & security</h2><p className="mt-2 text-sm text-[#191827]/70">You sign in with Google, so there is no QEVANTRIVO password. Manage your password and two-step verification in your Google account.</p><a href="https://myaccount.google.com/security" target="_blank" rel="noopener noreferrer" className="p-btn p-btn-line mt-3">Google account security</a></div>
        <div className="p-light p-6"><div className="flex items-center justify-between gap-2"><h2 className="font-bold">Active sessions</h2>{sess.length > 1 && <button className="text-sm font-semibold text-[#b8323b]" onClick={async () => { await api('/api/account/sessions', { method: 'DELETE', json: { all: true } }); loadS(); }}>Sign out other devices</button>}</div>
          <ul className="mt-3 space-y-2 text-sm">{sess.map((s) => <li key={s.id} className="rounded-xl bg-[#191827]/5 px-3 py-2">{s.current ? <b>This device</b> : 'Another device'}<span className="block text-xs text-[#191827]/55">Signed in {fdt(s.created_at)} · expires {fdt(s.expires_at)}</span></li>)}</ul></div>
      </div>
    </div>
  );
}
