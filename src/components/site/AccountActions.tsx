'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Star } from 'lucide-react';
import { api } from '@/lib/client';

const f = 'w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm focus:border-royal focus:outline-none focus:ring-2 focus:ring-royal/15';
const btn = 'inline-flex min-h-10 items-center rounded-full px-5 text-sm font-semibold disabled:opacity-60';

export function LogoutButton() {
  return <button className="rounded-full border border-white/20 px-4 py-2 text-sm font-medium text-white hover:bg-white/10" onClick={async () => { await api('/api/account/auth/logout', { method: 'POST' }).catch(() => {}); window.location.href = '/'; }}>Sign out</button>;
}

export function RegistrationActions({ id, status, reviewStatus }: { id: number; status: string; reviewStatus: string | null }) {
  const router = useRouter(); const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false); const [note, setNote] = useState(''); const [error, setError] = useState('');
  const [rating, setRating] = useState(0); const [title, setTitle] = useState(''); const [text, setText] = useState('');
  const run = async (fn: () => Promise<any>, ok: string) => { setBusy(true); setError(''); setNote(''); try { await fn(); setNote(ok); router.refresh(); } catch (e: any) { setError(e.message); } finally { setBusy(false); } };
  const closed = ['Cancelled', 'Rejected', 'Completed'].includes(status);
  return (
    <div className="space-y-6">
      {!closed && <form className="rounded-2xl border border-line bg-white p-5" onSubmit={(e) => { e.preventDefault(); run(async () => { await api(`/api/account/registrations/${id}`, { method: 'POST', json: { action: 'update', message: msg } }); setMsg(''); }, 'Your update was sent.'); }}>
        <label htmlFor="upd" className="mb-1.5 block text-sm font-semibold">Add more requirements or a message</label><textarea id="upd" rows={3} value={msg} onChange={(e) => setMsg(e.target.value)} className={f} />
        <button disabled={busy || msg.trim().length < 5} className={`${btn} mt-3 bg-royal text-white hover:bg-electric`}>Send update</button></form>}
      {status === 'Pending' && <button disabled={busy} onClick={() => confirm('Cancel this registration?') && run(() => api(`/api/account/registrations/${id}`, { method: 'POST', json: { action: 'cancel' } }), 'Registration cancelled.')} className={`${btn} border border-red-200 text-red-600 hover:bg-red-50`}>Cancel registration</button>}
      {status === 'Completed' && !reviewStatus && <form className="rounded-2xl border border-line bg-white p-5" onSubmit={(e) => { e.preventDefault(); run(() => api('/api/account/reviews', { method: 'POST', json: { registration_id: id, rating, title, body: text } }), 'Thank you! Your review will appear after approval.'); }}>
        <h3 className="font-semibold">Review this project</h3>
        <div className="mt-3 flex gap-1" role="radiogroup" aria-label="Rating">{[1, 2, 3, 4, 5].map((i) => <button type="button" key={i} role="radio" aria-checked={rating === i} aria-label={`${i} star${i > 1 ? 's' : ''}`} onClick={() => setRating(i)} className="text-amber-500"><Star size={26} fill={i <= rating ? 'currentColor' : 'none'} /></button>)}</div>
        <input aria-label="Review title" placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} className={`${f} mt-3`} /><textarea aria-label="Your review" rows={4} placeholder="Share your experience" value={text} onChange={(e) => setText(e.target.value)} className={`${f} mt-3`} />
        <button disabled={busy || !rating} className={`${btn} mt-3 bg-royal text-white hover:bg-electric`}>Submit review</button></form>}
      {reviewStatus && <p className="rounded-xl bg-mist p-4 text-sm text-navy/70">Your review is <b>{reviewStatus}</b>.</p>}
      {note && <p role="status" className="text-sm font-medium text-emerald-700">{note}</p>}{error && <p role="alert" className="text-sm font-medium text-red-600">{error}</p>}
    </div>
  );
}
