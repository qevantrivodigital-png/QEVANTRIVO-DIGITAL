'use client';
import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { AuthShell } from '@/components/admin/AuthShell';
import { Field, inputCls, btnPrimary, Spin } from '@/components/admin/ui';
import { api } from '@/lib/client';

function Form() {
  const token = useSearchParams().get('token') || '';
  const [pw, setPw] = useState(''); const [pw2, setPw2] = useState(''); const [err, setErr] = useState(''); const [done, setDone] = useState(false); const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr('');
    if (pw !== pw2) return setErr('Passwords do not match.');
    setBusy(true);
    try { await api('/api/admin/auth/reset', { method: 'POST', json: { token, password: pw } }); setDone(true); } catch (e: any) { setErr(e.message); } finally { setBusy(false); }
  }
  if (done) return <p role="status" className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">Password updated. <Link href="/admin/login" className="font-semibold underline">Sign in</Link></p>;
  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <Field label="New password" hint="At least 10 characters with upper-case, lower-case and a number."><input type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} className={inputCls} /></Field>
      <Field label="Confirm password"><input type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} className={inputCls} /></Field>
      {err && <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-700">{err}</p>}
      <button disabled={busy || !token} className={`${btnPrimary} w-full`}>{busy ? <Spin /> : 'Set new password'}</button>
    </form>
  );
}
export default function Reset() {
  return <AuthShell title="Choose a new password" subtitle="You will be signed out on all devices."><Suspense><Form /></Suspense></AuthShell>;
}
