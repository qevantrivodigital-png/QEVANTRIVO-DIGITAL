'use client';
import { useState } from 'react';
import { api } from '@/lib/client';

export function NewsletterForm({ source, dark }: { source: string; dark?: boolean }) {
  const [email, setEmail] = useState(''); const [state, setState] = useState<'idle' | 'busy' | 'ok' | 'err'>('idle'); const [msg, setMsg] = useState('');
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setState('busy');
    try { await api('/api/public/newsletter', { method: 'POST', json: { email, source } }); setState('ok'); setMsg('Thank you. Your email address has been saved.'); setEmail(''); }
    catch (x: any) { setState('err'); setMsg(x.message || 'Something went wrong.'); }
  }
  return (
    <form onSubmit={submit} className="mx-auto mt-6 flex max-w-md flex-col gap-3 sm:flex-row" noValidate>
      <label className="sr-only" htmlFor={`nl-${source}`}>Email address</label>
      <input id={`nl-${source}`} type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email"
        className={`min-w-0 flex-1 rounded-full border px-5 py-3 text-sm outline-none focus:border-royal ${dark ? 'border-white/20 bg-white/10 text-white placeholder:text-white/50' : 'border-line bg-white text-navy'}`} />
      <button disabled={state === 'busy'} className="rounded-full bg-royal px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-electric disabled:opacity-60">{state === 'busy' ? 'Saving…' : 'Subscribe'}</button>
      {state !== 'idle' && state !== 'busy' && <p role="status" className={`basis-full text-center text-sm ${state === 'ok' ? 'text-emerald-500' : 'text-red-500'}`}>{msg}</p>}
    </form>
  );
}
