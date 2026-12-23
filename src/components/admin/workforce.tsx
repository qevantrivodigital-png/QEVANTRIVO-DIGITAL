'use client';
import { useState } from 'react';
import { Sparkles, Send } from 'lucide-react';
import clsx from 'clsx';
import { api } from '@/lib/client';
import { Card, Badge, inputCls, btnPrimary, toast } from './ui';

export const KPI = ({ label, value, sub, tone }: { label: string; value: string | number; sub?: string; tone?: 'bad' | 'ok' }) => (
  <Card className="p-4"><p className="text-xs text-navy/55">{label}</p><p className={clsx('mt-1 text-2xl font-semibold', tone === 'bad' && 'text-red-600', tone === 'ok' && 'text-emerald-600')}>{value}</p>{sub && <p className="mt-0.5 text-xs text-navy/45">{sub}</p>}</Card>
);
export const HealthBadge = ({ h }: { h: string }) => <Badge>{h}</Badge>;
export function AskPanel({ endpoint, hints, title = 'Ask the AI assistant' }: { endpoint: string; hints: string[]; title?: string }) {
  const [q, setQ] = useState(''); const [busy, setBusy] = useState(false); const [msgs, setMsgs] = useState<{ q: string; a: string; src: string; note?: string }[]>([]);
  async function ask(text: string) {
    if (!text.trim()) return; setBusy(true);
    try { const r: any = await api(endpoint, { method: 'POST', json: { question: text } }); setMsgs((m) => [...m, { q: text, a: r.answer, src: r.source, note: r.note }]); setQ(''); } catch (e: any) { toast(e.message, 'err'); } finally { setBusy(false); }
  }
  return (
    <Card className="p-5"><h2 className="flex items-center gap-2 font-semibold"><Sparkles size={17} className="text-royal" /> {title}</h2>
      <p className="mt-1 text-xs text-navy/50">Answers come only from recorded data. Estimates are labelled as predictions.</p>
      <div className="mt-3 flex flex-wrap gap-2">{hints.map((h) => <button key={h} onClick={() => ask(h)} disabled={busy} className="rounded-full border border-line px-3 py-1 text-xs hover:border-royal hover:text-royal">{h}</button>)}</div>
      <div className="mt-4 grid max-h-96 gap-3 overflow-auto" aria-live="polite">{msgs.map((m, i) => (
        <div key={i}><p className="ml-auto w-fit max-w-[85%] rounded-xl bg-royal px-3 py-2 text-sm text-white">{m.q}</p>
          <div className="mt-2 max-w-[92%] whitespace-pre-wrap rounded-xl bg-mist px-3 py-2 text-sm">{m.a}<p className="mt-1 text-[11px] text-navy/45">{m.src === 'ai' ? 'AI-phrased from records' : 'From records'}{m.note ? ` · ${m.note}` : ''}</p></div></div>))}
        {busy && <p className="text-sm text-navy/50">Thinking…</p>}</div>
      <form onSubmit={(e) => { e.preventDefault(); ask(q); }} className="mt-3 flex gap-2"><input className={inputCls} value={q} onChange={(e) => setQ(e.target.value)} maxLength={500} placeholder="Ask a question…" aria-label="Question" /><button className={btnPrimary} disabled={busy || !q.trim()} aria-label="Send"><Send size={16} /></button></form>
    </Card>
  );
}
