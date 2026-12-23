'use client';
import { useEffect, useState } from 'react';
import { PageHeader, Card, useData, Loading, ErrorBox, Empty, Badge, inputCls, btnPrimary, btnGhost, run, fmtDateTime, Modal, Field } from '@/components/admin/ui';
import { Pager } from '@/components/admin/Pager';
import { api } from '@/lib/client';
import { AI_SERVICES } from '@/lib/assistant-config';

const STATUS = ['active', 'completed', 'escalated', 'resolved', 'abandoned'];
export default function Conversations() {
  const [q, setQ] = useState(''); const [service, setService] = useState(''); const [status, setStatus] = useState(''); const [page, setPage] = useState(1); const [open, setOpen] = useState<number | null>(null);
  useEffect(() => { const id = Number(new URLSearchParams(location.search).get('id')); if (id) setOpen(id); }, []);
  const [dq, setDq] = useState(''); useEffect(() => { const t = setTimeout(() => { setDq(q); setPage(1); }, 300); return () => clearTimeout(t); }, [q]);
  const { data, loading, error, reload } = useData<any>(`/api/admin/ai/conversations?q=${encodeURIComponent(dq)}&service=${service}&status=${status}&page=${page}`);
  return (
    <>
      <PageHeader title="AI Conversations" subtitle="Review every assistant chat, take over when a client needs a person, and approve custom offers." />
      <div className="mb-4 grid gap-2 sm:grid-cols-[1fr_180px_160px]"><input className={inputCls} placeholder="Search client, message or requirement…" aria-label="Search" value={q} onChange={(e) => setQ(e.target.value)} />
        <select aria-label="Service" className={inputCls} value={service} onChange={(e) => { setService(e.target.value); setPage(1); }}><option value="">All services</option>{AI_SERVICES.map((s) => <option key={s.key} value={s.key}>{s.title}</option>)}</select>
        <select aria-label="Status" className={inputCls} value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}><option value="">All statuses</option>{STATUS.map((s) => <option key={s} value={s}>{s}</option>)}</select></div>
      {loading && !data ? <Loading /> : error ? <ErrorBox message={error} retry={reload} /> : !data.items.length ? <Empty title="No conversations" text="Conversations appear here once visitors use the assistant." /> : (
        <><div className="space-y-2">{data.items.map((c: any) => (
          <Card key={c.id} className="p-3"><button onClick={() => setOpen(c.id)} className="flex w-full min-w-0 flex-wrap items-center justify-between gap-2 text-left"><div className="min-w-0"><p className="truncate font-medium">#{c.id} · {AI_SERVICES.find((s) => s.key === c.service)?.title ?? 'No service chosen'}</p><p className="truncate text-xs text-[#a1a1aa]">{c.client_name ? `${c.client_name} · ${c.client_email}` : 'Anonymous visitor'} · {c.messages} messages · {fmtDateTime(c.updated_at)}</p></div>
            <div className="flex flex-wrap gap-1.5">{c.escalation && c.escalation !== 'Resolved' && <Badge>Discussion</Badge>}{c.mode === 'admin' && <Badge>In Progress</Badge>}{c.reference && <Badge>Completed</Badge>}<span className="rounded-full bg-[#27272a] px-2.5 py-1 text-xs">{c.status}</span></div></button></Card>))}</div>
          <Pager page={page} total={data.total} size={15} set={setPage} /></>)}
      {open && <Detail id={open} onClose={() => { setOpen(null); reload(); }} />}
    </>
  );
}

function Detail({ id, onClose }: { id: number; onClose: () => void }) {
  const { data, loading, error, reload } = useData<any>(`/api/admin/ai/conversations/${id}`); const [text, setText] = useState(''); const [offer, setOffer] = useState<any>(null); const [resp, setResp] = useState('');
  const post = (body: any, msg?: string) => run(() => api(`/api/admin/ai/conversations/${id}`, { method: 'POST', json: body }), msg).then(() => reload());
  const closed = data && ['resolved', 'completed'].includes(data.conversation.status);
  return (
    <Modal title={`Conversation #${id}`} onClose={onClose} wide>
      {loading && !data ? <Loading /> : error ? <ErrorBox message={error} retry={reload} /> : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-sm"><span className="rounded-full bg-[#27272a] px-2.5 py-1 text-xs">{data.conversation.status}</span><span className="rounded-full bg-[#27272a] px-2.5 py-1 text-xs">{data.conversation.mode === 'admin' ? 'Human handling' : 'AI handling'}</span>
            {data.client ? <span>{data.client.name} · <a className="text-royal" href={`mailto:${data.client.email}`}>Contact client ({data.client.email})</a></span> : <span className="text-[#a1a1aa]">Anonymous visitor</span>}</div>
          <div className="grid gap-3 md:grid-cols-2"><Card className="p-3"><h4 className="mb-2 text-sm font-semibold">Client requirements</h4><dl className="space-y-1 text-xs">{data.conversation.summary.map(([k, v]: [string, string]) => <div key={k}><dt className="inline text-[#a1a1aa]">{k}: </dt><dd className="inline">{v}</dd></div>)}</dl></Card>
            <Card className="p-3"><h4 className="mb-2 text-sm font-semibold">AI recommendation & registration</h4><p className="text-xs">Recommended: {data.conversation.recommended ?? '—'}<br />Selected: {data.conversation.selected ?? '—'}<br />Offer: {data.conversation.offer ?? '—'}<br />Registration: {data.registration ? `${data.registration.reference} (${data.registration.status})` : 'Not registered'}</p>{data.escalations.map((e: any) => <p key={e.id} className="mt-2 rounded-lg bg-[#1c1c20] p-2 text-xs"><b>Handover ({e.status}):</b> {e.reason}{e.admin_response && <><br />Response: {e.admin_response}</>}</p>)}</Card></div>
          <Card className="p-3"><h4 className="mb-2 text-sm font-semibold">Chat history</h4><div className="max-h-72 space-y-2 overflow-y-auto pr-1 text-sm">{data.messages.map((m: any) => <div key={m.id} className={`rounded-lg px-3 py-2 ${m.sender === 'client' ? 'bg-royal/15' : m.sender === 'admin' ? 'bg-amber-500/10' : m.sender === 'system' ? 'bg-[#1c1c20] text-xs italic' : 'bg-[#1c1c20]'}`}><span className="mr-2 text-[11px] font-semibold uppercase text-[#a1a1aa]">{m.sender}</span>{m.content}</div>)}</div></Card>
          {!closed && <div className="grid gap-2 md:grid-cols-[1fr_auto]"><textarea className={inputCls} rows={2} placeholder="Reply to the client (sent as the QEVANTRIVO team)…" aria-label="Reply" value={text} onChange={(e) => setText(e.target.value)} /><button className={btnPrimary} disabled={!text.trim()} onClick={async () => { await post({ action: 'reply', text }, 'Sent'); setText(''); }}>Send reply</button></div>}
          <div className="flex flex-wrap gap-2">
            {!closed && data.conversation.mode !== 'admin' && <button className={btnGhost} onClick={() => post({ action: 'takeover' }, 'You are now handling this conversation')}>Take Over Conversation</button>}
            {!closed && data.conversation.mode === 'admin' && data.conversation.status !== 'escalated' && <button className={btnGhost} onClick={() => post({ action: 'release' }, 'Returned to AI')}>Return to AI</button>}
            {!closed && <button className={btnGhost} onClick={() => setOffer({ title: '', description: '', price: '', currency: 'USD', delivery_days: '', valid_until: '', status: 'Approved' })}>Send Custom Quote / Offer</button>}
          </div>
          {data.offers.length > 0 && <Card className="p-3"><h4 className="mb-2 text-sm font-semibold">Custom offers</h4><div className="space-y-2">{data.offers.map((o: any) => <div key={o.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#1c1c20] p-2 text-sm"><span><b>{o.title}</b> · {o.price != null ? `${o.price} ${o.currency}` : 'no price'} · {o.status}</span><span className="flex gap-2">{o.status !== 'Approved' && <button className="text-xs text-emerald-400" onClick={() => run(() => api(`/api/admin/ai/offers/${o.id}`, { method: 'PATCH', json: { status: 'Approved' } }), 'Offer approved and client notified').then(reload)}>Approve Custom Offer</button>}{o.status !== 'Rejected' && <button className="text-xs text-red-400" onClick={() => run(() => api(`/api/admin/ai/offers/${o.id}`, { method: 'PATCH', json: { status: 'Rejected', admin_response: resp || undefined } }), 'Offer rejected').then(reload)}>Reject Custom Offer</button>}</span></div>)}<input className={inputCls} placeholder="Optional message to the client when rejecting" aria-label="Rejection message" value={resp} onChange={(e) => setResp(e.target.value)} /></div></Card>}
          {!closed && <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3"><input className={`${inputCls} max-w-sm`} placeholder="Closing note to the client (optional)" aria-label="Closing note" value={resp} onChange={(e) => setResp(e.target.value)} /><button className={btnPrimary} onClick={() => post({ action: 'resolve', response: resp || undefined }, 'Marked as resolved')}>Mark as Resolved</button></div>}
        </div>)}
      {offer && <Modal title="Send custom quote" onClose={() => setOffer(null)}><form className="space-y-3" onSubmit={async (e) => { e.preventDefault(); await run(() => api(`/api/admin/ai/conversations/${id}/offers`, { method: 'POST', json: { ...offer, price: offer.price === '' ? null : Number(offer.price), delivery_days: offer.delivery_days === '' ? null : Number(offer.delivery_days), valid_until: offer.valid_until || null } }), offer.status === 'Approved' ? 'Offer sent to the client' : 'Draft saved'); setOffer(null); reload(); }}>
        <Field label="Title"><input required className={inputCls} value={offer.title} onChange={(e) => setOffer({ ...offer, title: e.target.value })} /></Field><Field label="Description"><textarea className={inputCls} rows={3} value={offer.description} onChange={(e) => setOffer({ ...offer, description: e.target.value })} /></Field>
        <div className="grid gap-3 sm:grid-cols-2"><Field label="Price"><input className={inputCls} inputMode="decimal" value={offer.price} onChange={(e) => setOffer({ ...offer, price: e.target.value })} /></Field><Field label="Currency"><input className={inputCls} maxLength={3} value={offer.currency} onChange={(e) => setOffer({ ...offer, currency: e.target.value.toUpperCase() })} /></Field><Field label="Delivery days"><input className={inputCls} inputMode="numeric" value={offer.delivery_days} onChange={(e) => setOffer({ ...offer, delivery_days: e.target.value })} /></Field><Field label="Valid until"><input type="date" className={inputCls} value={offer.valid_until} onChange={(e) => setOffer({ ...offer, valid_until: e.target.value })} /></Field></div>
        <Field label="After saving"><select className={inputCls} value={offer.status} onChange={(e) => setOffer({ ...offer, status: e.target.value })}><option value="Approved">Approve and send to the client now</option><option value="Draft">Save as draft (client cannot see it)</option></select></Field>
        <button className={btnPrimary}>Save</button></form></Modal>}
    </Modal>
  );
}
