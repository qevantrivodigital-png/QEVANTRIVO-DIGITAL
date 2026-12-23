'use client';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Field, tapi, Skel } from './kit';

type Exp = { role: string; company: string; start: string; end: string; description: string };
export function Onboarding() {
  const token = useSearchParams().get('token');
  const [step, setStep] = useState<'loading' | 'invalid' | 'password' | 'profile' | 'done'>('loading');
  const [inv, setInv] = useState<{ name: string; email: string; designation: string } | null>(null); const [err, setErr] = useState(''); const [fields, setFields] = useState<Record<string, string>>({}); const [busy, setBusy] = useState(false);
  const [pw, setPw] = useState(''); const [pw2, setPw2] = useState('');
  const [f, setF] = useState({ phone: '', location: '', bio: '', skills: '', links: '', linkedin: '', github: '' }); const [exp, setExp] = useState<Exp[]>([]); const [photo, setPhoto] = useState<File | null>(null); const [hasPhoto, setHasPhoto] = useState(false);

  useEffect(() => { (async () => {
    if (token) { const r = await tapi<any>(`/api/team/onboarding?token=${encodeURIComponent(token)}`); if (r.ok) { setInv(r.data); setStep('password'); } else { setErr(r.data.error || 'Invalid link.'); setStep('invalid'); } return; }
    const r = await tapi<any>('/api/team/onboarding', { method: 'PATCH' });
    if (r.ok) { const p = r.data.profile; setInv({ name: r.data.name, email: r.data.email, designation: p.designation }); setHasPhoto(!!p.photo_id);
      setF({ phone: p.phone || '', location: p.location || '', bio: p.bio || '', skills: (p.skills || []).join(', '), links: (p.portfolio_links || []).join('\n'), linkedin: p.social_links?.linkedin || '', github: p.social_links?.github || '' }); setStep('profile'); }
    else { setErr('Open your invitation link to start, or sign in.'); setStep('invalid'); }
  })(); }, [token]);

  async function start(e: React.FormEvent) {
    e.preventDefault(); setErr(''); if (pw !== pw2) return setErr('Passwords do not match.'); setBusy(true);
    const r = await tapi('/api/team/onboarding', { json: { token, password: pw } }); setBusy(false);
    if (r.ok) { window.history.replaceState(null, '', '/team/onboarding'); setStep('profile'); } else setErr(r.data.error || 'Failed.');
  }
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr(''); setFields({}); setBusy(true);
    const data = { phone: f.phone, location: f.location, bio: f.bio, skills: f.skills.split(',').map((s) => s.trim()).filter(Boolean), experience: exp.filter((x) => x.role.trim()).map((x) => ({ role: x.role, company: x.company, start: x.start, end: x.end, description: x.description })),
      portfolio_links: f.links.split('\n').map((s) => s.trim()).filter(Boolean), social_links: { linkedin: f.linkedin.trim(), github: f.github.trim() } };
    const fd = new FormData(); fd.set('data', JSON.stringify(data)); if (photo) fd.set('photo', photo);
    const r = await tapi('/api/team/onboarding', { method: 'PUT', form: fd }); setBusy(false);
    if (r.ok) setStep('done'); else { setErr(r.data.error || 'Please check the form.'); setFields(r.data.fields || {}); }
  }
  const shell = (c: React.ReactNode, wide = false) => <div className={`tp-card w-full p-7 ${wide ? 'max-w-3xl' : 'max-w-md'}`}>{c}</div>;
  if (step === 'loading') return shell(<Skel h={120} n={2} />);
  if (step === 'invalid') return shell(<><h1 className="text-xl font-bold">Invitation unavailable</h1><p className="mt-2 text-sm" role="alert" style={{ color: 'var(--tp-mute)' }}>{err}</p><Link href="/team/login" className="tp-btn mt-5">Go to sign in</Link></>);
  if (step === 'done') return shell(<><h1 className="text-xl font-bold">Profile submitted</h1><p className="mt-2 text-sm" style={{ color: 'var(--tp-mute)' }}>Thank you. An administrator will review your profile. You can sign in once it is approved.</p><Link href="/team/login" className="tp-btn mt-5">Back to sign in</Link></>);
  if (step === 'password') return shell(<>
    <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: 'var(--tp-mute)' }}>Welcome</p><h1 className="mt-1 text-2xl font-bold">Hi {inv?.name}</h1><p className="mb-5 mt-1 text-sm" style={{ color: 'var(--tp-mute)' }}>Create a password for {inv?.email}. At least 10 characters with upper-case, lower-case and a number.</p>
    <form onSubmit={start} className="grid gap-4"><Field label="Password"><input type="password" autoComplete="new-password" required value={pw} onChange={(e) => setPw(e.target.value)} /></Field><Field label="Confirm password"><input type="password" autoComplete="new-password" required value={pw2} onChange={(e) => setPw2(e.target.value)} /></Field>
      {err && <p className="tp-err" role="alert">{err}</p>}<button className="tp-btn" disabled={busy}>{busy ? 'Saving…' : 'Continue'}</button></form></>);
  return shell(<>
    <h1 className="text-2xl font-bold">Complete your profile</h1><p className="mb-5 mt-1 text-sm" style={{ color: 'var(--tp-mute)' }}>{inv?.name} · {inv?.designation}. An admin approves your profile before you can use the portal.</p>
    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2" noValidate>
      <Field label="Phone" error={fields.phone}><input value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} autoComplete="tel" /></Field>
      <Field label="Location" error={fields.location}><input value={f.location} onChange={(e) => setF({ ...f, location: e.target.value })} /></Field>
      <div className="sm:col-span-2"><Field label="Short bio" error={fields.bio}><textarea rows={3} value={f.bio} onChange={(e) => setF({ ...f, bio: e.target.value })} /></Field></div>
      <div className="sm:col-span-2"><Field label="Skills (comma separated)" error={fields.skills}><input value={f.skills} onChange={(e) => setF({ ...f, skills: e.target.value })} /></Field></div>
      <div className="sm:col-span-2"><Field label={`Profile photo (PNG, JPEG or WebP, max 2 MB)${hasPhoto ? ' — already uploaded' : ''}`}><input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => setPhoto(e.target.files?.[0] ?? null)} /></Field></div>
      <div className="sm:col-span-2"><p className="tp-l mb-2 text-xs" style={{ color: 'var(--tp-mute)' }}>Experience (optional)</p>
        {exp.map((x, i) => (<div key={i} className="tp-glass mb-2 grid gap-2 p-3 sm:grid-cols-2">
          <input placeholder="Role" aria-label="Role" value={x.role} onChange={(e) => setExp(exp.map((y, j) => (j === i ? { ...y, role: e.target.value } : y)))} /><input placeholder="Company" aria-label="Company" value={x.company} onChange={(e) => setExp(exp.map((y, j) => (j === i ? { ...y, company: e.target.value } : y)))} />
          <input placeholder="Start (e.g. 2021)" aria-label="Start" value={x.start} onChange={(e) => setExp(exp.map((y, j) => (j === i ? { ...y, start: e.target.value } : y)))} /><input placeholder="End (or Present)" aria-label="End" value={x.end} onChange={(e) => setExp(exp.map((y, j) => (j === i ? { ...y, end: e.target.value } : y)))} />
          <textarea className="sm:col-span-2" rows={2} placeholder="What did you do?" aria-label="Description" value={x.description} onChange={(e) => setExp(exp.map((y, j) => (j === i ? { ...y, description: e.target.value } : y)))} />
          <button type="button" className="tp-btn tp-btn-ghost sm:col-span-2" onClick={() => setExp(exp.filter((_, j) => j !== i))}>Remove</button></div>))}
        {exp.length < 15 && <button type="button" className="tp-btn tp-btn-ghost" onClick={() => setExp([...exp, { role: '', company: '', start: '', end: '', description: '' }])}>+ Add experience</button>}</div>
      <div className="sm:col-span-2"><Field label="Portfolio links (one per line, https://…)" error={fields.portfolio_links}><textarea rows={2} value={f.links} onChange={(e) => setF({ ...f, links: e.target.value })} /></Field></div>
      <Field label="LinkedIn (optional)"><input value={f.linkedin} onChange={(e) => setF({ ...f, linkedin: e.target.value })} placeholder="https://" /></Field><Field label="GitHub (optional)"><input value={f.github} onChange={(e) => setF({ ...f, github: e.target.value })} placeholder="https://" /></Field>
      {err && <p className="tp-err sm:col-span-2" role="alert">{err}</p>}
      <div className="sm:col-span-2"><button className="tp-btn w-full" disabled={busy}>{busy ? 'Submitting…' : 'Submit for approval'}</button></div>
    </form></>, true);
}
