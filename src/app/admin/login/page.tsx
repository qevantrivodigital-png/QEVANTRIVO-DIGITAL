'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Eye, EyeOff } from 'lucide-react';
import { AuthShell } from '@/components/admin/AuthShell';
import { Field, inputCls, btnPrimary, Spin } from '@/components/admin/ui';
import { api } from '@/lib/client';
import { GoogleSignIn } from '@/components/site/GoogleSignIn';

export default function Login() {
  const [email, setEmail] = useState(''); const [password, setPassword] = useState('');
  const [show, setShow] = useState(false); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr(''); setBusy(true);
    try { await api('/api/admin/auth/login', { method: 'POST', json: { email, password } }); window.location.href = '/admin'; }
    catch (e: any) { setErr(e.message); setBusy(false); }
  }
  return (
    <AuthShell title="Admin sign in" subtitle="Sign in to manage inquiries, clients and website content.">
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label="Email address"><input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} /></Field>
        <Field label="Password">
          <div className="relative">
            <input type={show ? 'text' : 'password'} autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} className={`${inputCls} pr-11`} />
            <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'} className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-navy/50 hover:bg-mist">{show ? <EyeOff size={17} /> : <Eye size={17} />}</button>
          </div>
        </Field>
        {err && <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-700">{err}</p>}
        <button disabled={busy} className={`${btnPrimary} w-full`}>{busy ? <Spin /> : 'Login'}</button>
        <div className="text-center"><Link href="/admin/forgot-password" className="text-sm font-medium text-royal hover:underline">Forgot password?</Link></div>
      </form>
      <div className="my-5 flex items-center gap-3 text-xs text-navy/40"><span className="h-px flex-1 bg-line" />or<span className="h-px flex-1 bg-line" /></div>
      <GoogleSignIn intent="admin" theme="outline" />
      <p className="mt-3 text-center text-xs text-navy/50">Only Google accounts authorized by the Primary Admin can open the dashboard.</p>
    </AuthShell>
  );
}
