'use client';
import { GoogleSignIn } from '@/components/site/GoogleSignIn';
import { useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Field, tapi } from './kit';

const Box = ({ title, sub, children }: { title: string; sub: string; children: React.ReactNode }) => (
  <div className="tp-card w-full max-w-md p-7">
    <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: 'var(--tp-mute)' }}>QEVANTRIVO Team</p>
    <h1 className="mt-1 text-2xl font-bold">{title}</h1><p className="mb-5 mt-1 text-sm" style={{ color: 'var(--tp-mute)' }}>{sub}</p>{children}
  </div>
);
export function LoginForm() {
  const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [remember, setRemember] = useState(false); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const next = useSearchParams().get('next');
  async function go(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr('');
    const r = await tapi<{ next?: string }>('/api/team/auth/login', { json: { email, password, remember } });
    if (r.ok) { const n = next && next.startsWith('/team/') && !next.startsWith('//') ? next : r.data.next || '/team/dashboard'; window.location.href = r.data.next === '/team/onboarding' ? r.data.next : n; return; }
    setErr(r.data.error || 'Sign in failed.'); setBusy(false);
  }
  return (
    <Box title="Team sign in" sub="Use the account created from your invitation.">
      <form onSubmit={go} className="grid gap-4" noValidate>
        <Field label="Email"><input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
        <Field label="Password"><input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} /> Keep me signed in for 14 days</label>
        {err && <p className="tp-err" role="alert">{err}</p>}
        <button className="tp-btn" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        <Link href="/team/forgot" className="text-center text-sm underline" style={{ color: 'var(--tp-mute)' }}>Forgot password?</Link>
      </form>
      <div className="my-4 flex items-center gap-3 text-xs" style={{ color: 'var(--tp-mute)' }}><span className="h-px flex-1 bg-white/10" />or<span className="h-px flex-1 bg-white/10" /></div>
      <GoogleSignIn intent="team" theme="filled_black" />
    </Box>
  );
}
export function ForgotForm() {
  const [email, setEmail] = useState(''); const [msg, setMsg] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  async function go(e: React.FormEvent) { e.preventDefault(); setBusy(true); setErr(''); const r = await tapi('/api/team/auth/forgot', { json: { email } }); setBusy(false); if (r.ok) setMsg((r.data as any).message); else setErr(r.data.error || 'Failed.'); }
  return (
    <Box title="Forgot password" sub="Enter your team email. If email delivery is not set up, your administrator can give you a reset link.">
      {msg ? <p role="status" className="text-sm">{msg}</p> : (
        <form onSubmit={go} className="grid gap-4"><Field label="Email"><input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></Field>{err && <p className="tp-err">{err}</p>}<button className="tp-btn" disabled={busy}>{busy ? 'Please wait…' : 'Send reset link'}</button></form>
      )}
      <Link href="/team/login" className="mt-4 block text-center text-sm underline" style={{ color: 'var(--tp-mute)' }}>Back to sign in</Link>
    </Box>
  );
}
export function ResetForm() {
  const token = useSearchParams().get('token') || ''; const [pw, setPw] = useState(''); const [pw2, setPw2] = useState(''); const [err, setErr] = useState(''); const [done, setDone] = useState(false); const [busy, setBusy] = useState(false);
  async function go(e: React.FormEvent) { e.preventDefault(); if (pw !== pw2) return setErr('Passwords do not match.'); setBusy(true); setErr(''); const r = await tapi('/api/team/auth/reset', { json: { token, password: pw } }); setBusy(false); if (r.ok) setDone(true); else setErr(r.data.error || 'Failed.'); }
  return (
    <Box title="Set a new password" sub="At least 10 characters with upper-case, lower-case and a number.">
      {done ? <p role="status">Password updated. <Link className="underline" href="/team/login">Sign in</Link></p> : (
        <form onSubmit={go} className="grid gap-4"><Field label="New password"><input type="password" autoComplete="new-password" required value={pw} onChange={(e) => setPw(e.target.value)} /></Field>
          <Field label="Confirm password"><input type="password" autoComplete="new-password" required value={pw2} onChange={(e) => setPw2(e.target.value)} /></Field>{err && <p className="tp-err" role="alert">{err}</p>}<button className="tp-btn" disabled={busy || !token}>{busy ? 'Saving…' : 'Update password'}</button></form>
      )}
    </Box>
  );
}
