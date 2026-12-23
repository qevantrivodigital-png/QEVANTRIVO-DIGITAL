'use client';
import { useEffect, useState } from 'react';
import { PageHeader, Card, useData, Loading, ErrorBox, Empty, Badge, Field, inputCls, btnPrimary, btnGhost, run, fmtDateTime } from '@/components/admin/ui';
import { api } from '@/lib/client';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export default function Meetings() {
  const { data, loading, error, reload } = useData<any>('/api/admin/meetings');
  return (
    <>
      <PageHeader title="Meetings" subtitle="Call requests from clients. Confirm a request to notify the client; add a meeting link (https) if you have one." />
      <Availability />
      <h2 className="mb-3 mt-8 font-semibold">Requests</h2>
      {loading && !data ? <Loading /> : error ? <ErrorBox message={error} retry={reload} /> : !data.items.length ? <Empty title="No meetings yet" text="Client bookings will appear here." /> :
        <div className="space-y-3">{data.items.map((m: any) => <Row key={m.id} m={m} reload={reload} />)}</div>}
    </>
  );
}
function Row({ m, reload }: any) {
  const [link, setLink] = useState(m.meeting_link ?? ''); const [note, setNote] = useState(m.admin_note ?? '');
  const set = async (status: string) => { await run(() => api(`/api/admin/meetings/${m.id}`, { method: 'PATCH', json: { status, meeting_link: link, admin_note: note } }), `Meeting ${status.toLowerCase()}`); reload(); };
  const open = m.status === 'Requested' || m.status === 'Confirmed';
  return (
    <Card className="p-4"><div className="flex flex-wrap items-center justify-between gap-2"><div><b>{m.meeting_type}</b> · {m.name || m.email} <span className="text-xs text-[#71717a]">({m.email})</span><p className="text-sm text-[#a1a1aa]">{fmtDateTime(m.starts_at)} · {m.duration_min} min</p>{m.notes && <p className="mt-1 text-sm">“{m.notes}”</p>}</div><Badge>{m.status}</Badge></div>
      {open && <div className="mt-3 grid gap-2 md:grid-cols-[1fr_1fr_auto]"><input className={inputCls} placeholder="Meeting link (https://…)" value={link} onChange={(e) => setLink(e.target.value)} /><input className={inputCls} placeholder="Note to client" value={note} onChange={(e) => setNote(e.target.value)} />
        <div className="flex gap-2">{m.status === 'Requested' && <button className={btnPrimary} onClick={() => set('Confirmed')}>Confirm</button>}{m.status === 'Confirmed' && <button className={btnGhost} onClick={() => set('Completed')}>Completed</button>}<button className={btnGhost} onClick={() => set('Cancelled')}>Cancel</button></div></div>}</Card>
  );
}
function Availability() {
  const { data, reload } = useData<any>('/api/admin/meetings/availability'); const [f, setF] = useState<any>(null);
  useEffect(() => { if (data) setF(data.item); }, [data]);
  if (!f) return null;
  return (
    <Card className="p-5"><h2 className="mb-3 font-semibold">Booking availability</h2>
      <div className="mb-3 flex flex-wrap gap-2">{DAYS.map((d, i) => <label key={d} className="flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-sm"><input type="checkbox" checked={f.days.includes(i)} onChange={(e) => setF({ ...f, days: e.target.checked ? [...f.days, i] : f.days.filter((x: number) => x !== i) })} />{d}</label>)}</div>
      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6"><Field label="From"><input type="time" className={inputCls} value={f.start} onChange={(e) => setF({ ...f, start: e.target.value })} /></Field><Field label="Until"><input type="time" className={inputCls} value={f.end} onChange={(e) => setF({ ...f, end: e.target.value })} /></Field>
        <Field label="Slot (min)"><input type="number" className={inputCls} value={f.duration} onChange={(e) => setF({ ...f, duration: Number(e.target.value) })} /></Field><Field label="UTC offset (min)" hint="Karachi = 300"><input type="number" className={inputCls} value={f.tzOffsetMin} onChange={(e) => setF({ ...f, tzOffsetMin: Number(e.target.value) })} /></Field>
        <Field label="Notice (hours)"><input type="number" className={inputCls} value={f.notice_hours} onChange={(e) => setF({ ...f, notice_hours: Number(e.target.value) })} /></Field><Field label="Days ahead"><input type="number" className={inputCls} value={f.horizon_days} onChange={(e) => setF({ ...f, horizon_days: Number(e.target.value) })} /></Field></div>
      <button className={`${btnPrimary} mt-3`} onClick={async () => { await run(() => api('/api/admin/meetings/availability', { method: 'PUT', json: f }), 'Availability saved'); reload(); }}>Save availability</button></Card>
  );
}
