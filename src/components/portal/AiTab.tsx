'use client';
import { useEffect, useRef, useState } from 'react';
import { api } from '@/lib/client';
import { fdt } from './format';

type Msg = { who: 'me' | 'ai'; text: string; note?: string };
const IDEAS = ['What is the status of my project?', 'What has been completed?', 'What is the next milestone?', 'When will it be delivered?', 'What is pending?', 'How do I request a revision?'];

export function AiTab({ regId }: { regId: number }) {
  const [sums, setSums] = useState<{ id: number; body: string; published_at: string }[] | null>(null); const [msgs, setMsgs] = useState<Msg[]>([]); const [q, setQ] = useState(''); const [busy, setBusy] = useState(false); const end = useRef<HTMLDivElement>(null);
  useEffect(() => { api(`/api/account/ai/${regId}/summary`).then((d) => setSums(d.rows)).catch(() => setSums([])); }, [regId]);
  useEffect(() => { end.current?.scrollIntoView?.({ block: 'nearest' }); }, [msgs]);
  async function send(text: string) {
    const t = text.trim(); if (!t || busy) return; setMsgs((m) => [...m, { who: 'me', text: t }]); setQ(''); setBusy(true);
    try { const r = await api(`/api/account/ai/${regId}/ask`, { method: 'POST', json: { question: t } }); setMsgs((m) => [...m, { who: 'ai', text: r.answer, note: r.note }]); }
    catch (e: any) { setMsgs((m) => [...m, { who: 'ai', text: e?.message || 'Something went wrong.' }]); }
    setBusy(false);
  }
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <section className="min-w-0 rounded-2xl border border-[#191827]/10 bg-white p-5"><h3 className="font-semibold text-[#191827]">Progress intelligence</h3><p className="mt-1 text-xs text-[#191827]/60">Progress updates written from recorded project data and approved by our team before you see them.</p>
        {sums === null ? <p className="mt-4 text-sm text-[#191827]/60">Loading…</p> : !sums.length ? <p className="mt-4 text-sm text-[#191827]/70">No progress update has been published yet. Your team publishes one after reviewing it.</p> :
          <ul className="mt-4 grid gap-3">{sums.map((s) => <li key={s.id} className="rounded-xl bg-[#191827]/[0.04] p-3 text-sm"><p className="whitespace-pre-wrap text-[#191827]">{s.body}</p><p className="mt-2 text-xs text-[#191827]/55">Published {fdt(s.published_at)}</p></li>)}</ul>}</section>
      <section className="min-w-0 rounded-2xl border border-[#191827]/10 bg-white p-5"><h3 className="font-semibold text-[#191827]">AI project assistant</h3><p className="mt-1 text-xs text-[#191827]/60">Answers only about this project, using its recorded status. Dates are plans, not guarantees.</p>
        <div className="mt-3 flex flex-wrap gap-2">{IDEAS.map((i) => <button key={i} className="rounded-full border border-[#191827]/15 px-3 py-1 text-xs text-[#191827]/80 hover:bg-[#191827]/5" onClick={() => send(i)}>{i}</button>)}</div>
        <div className="mt-3 grid max-h-[340px] min-h-[120px] gap-2 overflow-y-auto" aria-live="polite">{!msgs.length && <p className="text-sm text-[#191827]/60">Ask a question about your project.</p>}
          {msgs.map((m, i) => <div key={i} className={`max-w-[92%] whitespace-pre-wrap rounded-2xl px-4 py-2 text-sm ${m.who === 'me' ? 'justify-self-end bg-[#191827] text-white' : 'justify-self-start bg-[#191827]/[0.06] text-[#191827]'}`}>{m.text}{m.note && <p className="mt-1 text-xs opacity-70">{m.note}</p>}</div>)}{busy && <p className="text-xs text-[#191827]/50">Thinking…</p>}<div ref={end} /></div>
        <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); send(q); }}><input aria-label="Ask about your project" className="min-w-0 flex-1 rounded-xl border border-[#191827]/20 px-3 py-2 text-sm" maxLength={2000} placeholder="Ask about your project" value={q} onChange={(e) => setQ(e.target.value)} /><button className="rounded-xl bg-[#191827] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50" disabled={busy || !q.trim()}>Ask</button></form></section>
    </div>
  );
}
