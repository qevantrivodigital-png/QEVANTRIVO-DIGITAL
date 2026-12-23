'use client';
import { useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { api } from '@/lib/client';
import { PEmpty, Pill, PSkeleton } from './kit';


const TYPES = ['Discovery call', 'Project review', 'Support call'];
const localDate = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export function BookCall() {
  const [meetings, setMeetings] = useState<any[] | null>(null); const [date, setDate] = useState(''); const [slots, setSlots] = useState<string[] | null>(null); const [info, setInfo] = useState<any>(null);
  const [slot, setSlot] = useState(''); const [type, setType] = useState(TYPES[0]); const [notes, setNotes] = useState(''); const [busy, setBusy] = useState(false); const [err, setErr] = useState(''); const [done, setDone] = useState('');
  const loadM = async () => { try { setMeetings((await api<{ items: any[] }>('/api/account/meetings')).items); } catch (e: any) { setErr(e.message); } };
  useEffect(() => { loadM(); }, []);
  useEffect(() => { if (!date) { setSlots(null); return; } setSlot(''); setSlots(null);
    api<any>(`/api/account/meetings/slots?date=${date}`).then((r) => { setSlots(r.slots); setInfo(r); }).catch((e) => setErr(e.message)); }, [date]);
  async function book(e: React.FormEvent) {
    e.preventDefault(); if (!slot) return; setBusy(true); setErr(''); setDone('');
    try { await api('/api/account/meetings', { method: 'POST', json: { meeting_type: type, starts_at: slot, notes } }); setDone(`Request saved for ${new Date(slot).toLocaleString()}. We'll confirm it shortly.`); setSlot(''); setNotes(''); setDate(''); loadM(); }
    catch (e: any) { setErr(e.message); if (date) api<any>(`/api/account/meetings/slots?date=${date}`).then((r) => setSlots(r.slots)).catch(() => {}); } finally { setBusy(false); }
  }
  async function cancel(id: number) { if (!confirm('Cancel this meeting?')) return; try { await api(`/api/account/meetings/${id}`, { method: 'PATCH' }); loadM(); } catch (e: any) { setErr(e.message); } }
  const min = localDate(new Date()); const max = localDate(new Date(Date.now() + (info?.horizon ?? 30) * 86400000));
  const upcoming = meetings?.filter((m) => ['Requested', 'Confirmed'].includes(m.status) && new Date(m.starts_at) > new Date()) ?? [];
  const past = meetings?.filter((m) => !upcoming.includes(m)) ?? [];
  return (
    <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
      <form onSubmit={book} className="p-light space-y-4 p-6">
        <h2 className="text-xl font-bold">Schedule a meeting</h2>
        {done && <p role="status" className="flex gap-2 rounded-xl bg-[#36C779]/15 p-3 text-sm text-[#1c6e43]"><CheckCircle2 size={18} className="shrink-0" />{done}</p>}
        {err && <p role="alert" className="rounded-xl bg-[#E35B63]/12 p-3 text-sm text-[#b8323b]">{err}</p>}
        <label className="block text-sm font-medium">Meeting type<select value={type} onChange={(e) => setType(e.target.value)} className="mt-1">{TYPES.map((t) => <option key={t}>{t}</option>)}</select></label>
        <label className="block text-sm font-medium">Date<input type="date" min={min} max={max} value={date} onChange={(e) => { setDate(e.target.value); setErr(''); }} className="mt-1" required /></label>
        {date && <div><p className="mb-2 text-sm font-medium">Available times <span className="font-normal text-[#191827]/50">(your local time{info ? `, ${info.duration} min` : ''})</span></p>
          {!slots ? <PSkeleton className="h-10" /> : slots.length === 0 ? <p className="text-sm text-[#191827]/60">No times available on this day. Try another date.</p> : <div className="flex flex-wrap gap-2">{slots.map((s) => <button type="button" key={s} onClick={() => setSlot(s)} aria-pressed={slot === s} className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${slot === s ? 'bg-[#191827] text-white' : 'bg-[#191827]/8 hover:bg-[#191827]/15'}`}>{new Date(s).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</button>)}</div>}</div>}
        <label className="block text-sm font-medium">Notes (optional)<textarea rows={3} maxLength={1000} value={notes} onChange={(e) => setNotes(e.target.value)} className="mt-1" placeholder="What would you like to discuss?" /></label>
        <button disabled={!slot || busy} className="p-btn p-btn-ink">{busy ? 'Saving…' : 'Request this time'}</button>
      </form>
      <div className="space-y-6">
        <section><h2 className="mb-3 text-xl font-bold">Upcoming meetings</h2>
          {!meetings ? <PSkeleton className="h-24" /> : upcoming.length === 0 ? <PEmpty title="No upcoming meetings" text="Pick a date and time to book your first call." /> :
            <ul className="space-y-3">{upcoming.map((m) => <li key={m.id} className="p-light p-4"><div className="flex items-start justify-between gap-2"><b>{m.meeting_type}</b><Pill>{m.status}</Pill></div><p className="text-sm text-[#191827]/70">{new Date(m.starts_at).toLocaleString([], { dateStyle: 'full', timeStyle: 'short' })} · {m.duration_min} min</p>
              {m.status === 'Confirmed' && m.meeting_link && <a href={m.meeting_link} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block text-sm font-semibold text-[#8a5a0c] underline">Join meeting</a>}{m.admin_note && <p className="mt-1 text-sm">{m.admin_note}</p>}
              <button onClick={() => cancel(m.id)} className="mt-2 text-sm font-semibold text-[#b8323b] hover:underline">Cancel</button><span className="ml-3 text-xs text-[#191827]/45">To reschedule, cancel and book a new time.</span></li>)}</ul>}</section>
        {past.length > 0 && <section><h3 className="mb-2 font-semibold">Past & cancelled</h3><ul className="space-y-2">{past.slice(0, 8).map((m) => <li key={m.id} className="flex items-center justify-between rounded-xl bg-[#191827]/5 px-4 py-2 text-sm"><span>{m.meeting_type} · {new Date(m.starts_at).toLocaleDateString()}</span><Pill>{m.status}</Pill></li>)}</ul></section>}
      </div>
    </div>
  );
}
