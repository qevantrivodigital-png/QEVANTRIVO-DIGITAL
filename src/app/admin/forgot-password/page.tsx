'use client';
import { useState } from 'react';
import Link from 'next/link';
import { AuthShell } from '@/components/admin/AuthShell';
import { Field, inputCls, btnPrimary, Spin } from '@/components/admin/ui';
import { api } from '@/lib/client';

export default function Forgot() {
  const [email, setEmail] = useState(''); const [msg, setMsg] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr(''); setBusy(true);
    try { const r = await api<{ message: string }>('/api/admin/auth/forgot', { method: 'POST', json: { email } }); setMsg(r.message); }
    catch (e: any) { setErr(e.message); } finally { setBusy(false); }
  }
  return (
    <AuthShell title="Reset password" subtitle="Enter the administrator email. A reset link valid for 30 minutes will be issued.">
      {msg ? <p role="status" className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{msg}</p> : (
        <form onSubmit={submit} className="space-y-4" noValidate>
          <Field label="Email address"><input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} /></Field>
          {err && <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-700">{err}</p>}
          <button disabled={busy} className={`${btnPrimary} w-full`}>{busy ? <Spin /> : 'Send reset link'}</button>
        </form>
      )}
      <div className="mt-5 text-center"><Link href="/admin/login" className="text-sm font-medium text-royal hover:underline">Back to sign in</Link></div>
    </AuthShell>
  );
}
