'use client';
import { track } from '@/lib/track';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { CheckCircle2, ImagePlus, Loader2, X } from 'lucide-react';
import { api } from '@/lib/client';

const f = 'w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-navy focus:border-royal focus:outline-none focus:ring-2 focus:ring-royal/15';
type Me = { name: string; email: string; picture: string | null };

export function RegistrationPanel({ slug, title }: { slug: string; title: string }) {
  const [me, setMe] = useState<Me | null | undefined>(undefined);
  const [v, setV] = useState({ name: '', phone: '', business_name: '', requirements: '', extra_features: '', timeline: '', budget: '', message: '', consent: false });
  const [files, setFiles] = useState<string[]>([]); const [up, setUp] = useState(false);
  const [busy, setBusy] = useState(false); const [err, setErr] = useState<Record<string, string>>({}); const [done, setDone] = useState(''); const [fatal, setFatal] = useState('');

  useEffect(() => { api<{ user: Me | null }>('/api/account/session').then(({ user }) => { setMe(user); if (user) setV((o) => ({ ...o, name: user.name })); }).catch(() => setMe(null)); }, []);
  const set = (k: string) => (e: React.ChangeEvent<any>) => setV((o) => ({ ...o, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  async function upload(fl: FileList | null) {
    if (!fl) return; setUp(true); setFatal('');
    try { for (const file of Array.from(fl).slice(0, 3 - files.length)) { const fd = new FormData(); fd.append('file', file); const r = await api<{ id: string }>('/api/account/upload', { method: 'POST', body: fd }); setFiles((o) => [...o, r.id]); } } catch (e: any) { setFatal(e.message); } finally { setUp(false); }
  }
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr({}); setFatal(''); setBusy(true);
    try { const r = await api<{ reference: string }>(`/api/projects/${slug}/register`, { method: 'POST', json: { ...v, file_ids: files } }); setDone(r.reference); track('project_register', { project: slug }); }
    catch (x: any) { if (x.fields) setErr(x.fields); else setFatal(x.message); } finally { setBusy(false); }
  }

  if (me === undefined) return <div className="h-40 animate-pulse rounded-3xl bg-mist" aria-busy="true" />;
  if (done) return <div className="rounded-3xl border border-emerald-200 bg-emerald-50 p-8" role="status"><CheckCircle2 className="text-emerald-600" size={32} /><h3 className="mt-3 text-xl font-semibold text-navy">Registration received</h3><p className="mt-2 text-navy/70">Your reference number is <b className="font-mono">{done}</b>. We will review your requirements and get back to you. You can track the status and our replies in your dashboard.</p><Link href="/account" className="mt-5 inline-flex min-h-11 items-center rounded-full bg-royal px-6 font-semibold text-white hover:bg-electric">Open my dashboard</Link></div>;
  if (!me) return (
    <div className="rounded-3xl bg-navy p-8 text-white sm:p-10"><h3 className="text-xl font-semibold">Sign in to register for “{title}”</h3><p className="mt-2 max-w-xl text-white/65">Registration requires a Google account so we can verify who you are and show you the status of your request.</p>
      <Link href={`/login?next=${encodeURIComponent(`/projects/${slug}#register`)}`} className="mt-6 inline-flex min-h-11 items-center rounded-full bg-royal px-6 font-semibold hover:bg-electric">Sign in with Google</Link></div>);
  const E = ({ k }: { k: string }) => err[k] ? <p role="alert" className="mt-1 text-xs text-red-600">{err[k]}</p> : null;
  return (
    <form onSubmit={submit} noValidate className="rounded-3xl border border-line bg-white p-6 sm:p-8">
      <p className="mb-6 flex items-center gap-3 rounded-xl bg-mist p-3 text-sm text-navy/70">{me.picture && <img src={me.picture} alt="" width={32} height={32} referrerPolicy="no-referrer" className="h-8 w-8 rounded-full" />}<span>Signed in as <b>{me.email}</b></span></p>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label htmlFor="r-name" className="mb-1.5 block text-sm font-medium">Full name *</label><input id="r-name" value={v.name} onChange={set('name')} className={f} autoComplete="name" /><E k="name" /></div>
        <div><label htmlFor="r-email" className="mb-1.5 block text-sm font-medium">Email (verified)</label><input id="r-email" value={me.email} readOnly className={`${f} bg-mist text-navy/60`} /></div>
        <div><label htmlFor="r-phone" className="mb-1.5 block text-sm font-medium">Phone number *</label><input id="r-phone" value={v.phone} onChange={set('phone')} inputMode="tel" autoComplete="tel" className={f} /><E k="phone" /></div>
        <div><label htmlFor="r-biz" className="mb-1.5 block text-sm font-medium">Business name</label><input id="r-biz" value={v.business_name} onChange={set('business_name')} className={f} /></div>
        <div className="sm:col-span-2"><label className="mb-1.5 block text-sm font-medium">Selected project</label><input readOnly value={title} className={`${f} bg-mist text-navy/60`} /></div>
        <div className="sm:col-span-2"><label htmlFor="r-req" className="mb-1.5 block text-sm font-medium">Project requirements *</label><textarea id="r-req" rows={5} value={v.requirements} onChange={set('requirements')} className={f} /><E k="requirements" /></div>
        <div className="sm:col-span-2"><label htmlFor="r-extra" className="mb-1.5 block text-sm font-medium">Additional features required</label><textarea id="r-extra" rows={3} value={v.extra_features} onChange={set('extra_features')} className={f} /></div>
        <div><label htmlFor="r-time" className="mb-1.5 block text-sm font-medium">Preferred delivery timeline</label><input id="r-time" value={v.timeline} onChange={set('timeline')} placeholder="e.g. within 2 months" className={f} /></div>
        <div><label htmlFor="r-budget" className="mb-1.5 block text-sm font-medium">Estimated budget</label><input id="r-budget" value={v.budget} onChange={set('budget')} placeholder="e.g. 3,000 USD" className={f} /></div>
        <div className="sm:col-span-2"><label htmlFor="r-msg" className="mb-1.5 block text-sm font-medium">Additional message</label><textarea id="r-msg" rows={3} value={v.message} onChange={set('message')} className={f} /></div>
        <div className="sm:col-span-2"><span className="mb-1.5 block text-sm font-medium">Reference images (optional, up to 3)</span>
          <div className="flex flex-wrap items-center gap-3">{files.map((id) => <span key={id} className="relative"><span className="grid h-16 w-16 place-items-center rounded-lg border border-line bg-mist text-xs text-navy/50">Image</span><button type="button" aria-label="Remove file" onClick={() => setFiles((o) => o.filter((x) => x !== id))} className="absolute -right-2 -top-2 grid h-5 w-5 place-items-center rounded-full bg-navy text-white"><X size={12} /></button></span>)}
            {files.length < 3 && <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full border border-line px-4 text-sm font-medium hover:border-royal">{up ? <Loader2 size={15} className="animate-spin" /> : <ImagePlus size={15} />}Add image<input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(e) => { upload(e.target.files); e.target.value = ''; }} /></label>}</div><p className="mt-1.5 text-xs text-navy/45">PNG, JPEG or WebP, max 4 MB each. Files stay private.</p></div>
        <div className="sm:col-span-2"><label className="flex items-start gap-3 text-sm text-navy/75"><input type="checkbox" checked={v.consent} onChange={set('consent')} className="mt-0.5 h-4 w-4 shrink-0 accent-royal" /><span>I have read the <Link href="/privacy" target="_blank" className="font-semibold text-royal underline">Privacy Policy</Link> and <Link href="/terms" target="_blank" className="font-semibold text-royal underline">Terms</Link>, and agree that QEVANTRIVO may contact me about this project.</span></label><E k="consent" /></div>
      </div>
      {fatal && <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{fatal}</p>}
      <button disabled={busy || up} className="mt-6 inline-flex min-h-12 items-center gap-2 rounded-full bg-royal px-8 font-semibold text-white hover:bg-electric disabled:opacity-60">{busy && <Loader2 size={16} className="animate-spin" />}Submit registration</button>
    </form>
  );
}
