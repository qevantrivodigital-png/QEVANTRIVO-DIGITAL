'use client';
import { track } from '@/lib/track';
import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import { api } from '@/lib/client';

export function PlanRegister({ planId, offerId, title, price, label = 'Register now', next, className = '' }: { planId?: number; offerId?: number; title: string; price?: string; label?: string; next: string; className?: string }) {
  const [open, setOpen] = useState(false); const [user, setUser] = useState<any>(undefined); const [f, setF] = useState({ name: '', phone: '', requirements: '', consent: false });
  const [busy, setBusy] = useState(false); const [err, setErr] = useState(''); const [fields, setFields] = useState<Record<string, string>>({}); const [ref, setRef] = useState(''); const first = useRef<HTMLInputElement>(null);
  useEffect(() => { if (!open || user !== undefined) return; api<{ user: any }>('/api/account/session').then((r) => { setUser(r.user); if (r.user) setF((x) => ({ ...x, name: r.user.name || '' })); }).catch(() => setUser(null)); }, [open, user]);
  useEffect(() => { if (open) setTimeout(() => first.current?.focus(), 60); const h = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false); document.addEventListener('keydown', h); return () => document.removeEventListener('keydown', h); }, [open, user]);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr(''); setFields({});
    try { const r = await api<{ reference: string }>('/api/pricing/register', { method: 'POST', json: { plan_id: planId, offer_id: offerId, name: f.name, phone: f.phone || undefined, requirements: f.requirements || undefined, consent: f.consent } }); setRef(r.reference); track('plan_register'); }
    catch (x: any) { setErr(x.message); setFields(x.fields ?? {}); } finally { setBusy(false); }
  }
  const fe = (k: string) => fields[k] && <span role="alert" className="mt-1 block text-xs text-red-600">{fields[k]}</span>;
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className || 'inline-flex min-h-[44px] w-full items-center justify-center rounded-full bg-royal px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-electric'}>{label}</button>
      {open && (
        <div className="fixed inset-0 z-[120] grid place-items-center p-4" role="dialog" aria-modal="true" aria-label={`Register for ${title}`}>
          <div className="absolute inset-0 bg-navy/70" onClick={() => setOpen(false)} />
          <div className="relative max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-6 text-navy shadow-2xl">
            <button onClick={() => setOpen(false)} aria-label="Close" className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full hover:bg-mist"><X size={18} /></button>
            {ref ? (
              <div className="py-4 text-center"><CheckCircle2 className="mx-auto text-emerald-600" size={44} /><h3 className="mt-3 text-xl font-semibold">Request received</h3><p className="mt-2 text-sm text-navy/70">Reference <b>{ref}</b>. Our team will contact you shortly. You'll also see updates in your client portal.</p><button onClick={() => setOpen(false)} className="mt-5 rounded-full bg-navy px-6 py-2.5 text-sm font-semibold text-white">Done</button></div>
            ) : user === undefined ? <p className="py-8 text-center text-sm text-navy/60">Loading…</p> : user === null ? (
              <div className="py-2 text-center"><h3 className="text-xl font-semibold">Sign in to register</h3><p className="mt-2 text-sm text-navy/70">Registering for <b>{title}</b> needs a verified Google sign-in so our team can reach you and you can track your request.</p><a href={`/login?next=${encodeURIComponent(next)}`} className="mt-5 inline-flex rounded-full bg-royal px-6 py-3 text-sm font-semibold text-white hover:bg-electric">Continue with Google</a></div>
            ) : (
              <form onSubmit={submit} className="space-y-3">
                <h3 className="pr-8 text-xl font-semibold">Register</h3><p className="text-sm text-navy/70">{title}{price ? ` · ${price}` : ''}</p>
                <label className="block text-sm font-medium">Full name<input ref={first} required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} className="mt-1 w-full rounded-lg border border-line px-3 py-2.5" />{fe('name')}</label>
                <label className="block text-sm font-medium">Email<input readOnly value={user.email} className="mt-1 w-full rounded-lg border border-line bg-mist px-3 py-2.5 text-navy/60" /></label>
                <label className="block text-sm font-medium">Phone (optional)<input value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} inputMode="tel" className="mt-1 w-full rounded-lg border border-line px-3 py-2.5" />{fe('phone')}</label>
                <label className="block text-sm font-medium">What do you need? (optional)<textarea rows={3} maxLength={2000} value={f.requirements} onChange={(e) => setF({ ...f, requirements: e.target.value })} className="mt-1 w-full rounded-lg border border-line px-3 py-2.5" /></label>
                <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={f.consent} onChange={(e) => setF({ ...f, consent: e.target.checked })} className="mt-1" />I agree to be contacted about this request.</label>{fe('consent')}
                {err && !Object.keys(fields).length && <p role="alert" className="text-sm text-red-600">{err}</p>}
                <button disabled={busy} className="w-full rounded-full bg-royal px-6 py-3 text-sm font-semibold text-white hover:bg-electric disabled:opacity-60">{busy ? 'Sending…' : 'Submit request'}</button>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
