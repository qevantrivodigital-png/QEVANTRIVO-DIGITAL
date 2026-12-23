'use client';
import { useState } from 'react';
import { Card, inputCls, btnPrimary, run, fmtDateTime } from './ui';
import { api } from '@/lib/client';

export function Messages({ base, items, reload, postUrl }: any) {
  const [t, setT] = useState('');
  return (
    <Card className="p-5 sm:p-6"><div className="mb-4 max-h-[420px] space-y-2 overflow-y-auto">{items.length === 0 ? <p className="text-sm text-[#71717a]">No messages yet.</p> : items.map((m: any) => <div key={m.id} className={`max-w-[80%] rounded-lg px-3 py-2 text-sm ${m.sender === 'team' ? 'ml-auto bg-royal/20' : 'bg-[#27272a]'}`}><p className="text-[11px] font-semibold text-[#a1a1aa]">{m.sender_name} · {fmtDateTime(m.created_at)}</p><p className="whitespace-pre-wrap">{m.body}</p></div>)}</div>
      <form className="flex gap-2" onSubmit={async (e) => { e.preventDefault(); if (!t.trim()) return; await run(() => api(postUrl ?? `${base}/messages`, { method: 'POST', json: { body: t } }), 'Sent'); setT(''); reload(); }}><textarea rows={2} className={inputCls} value={t} onChange={(e) => setT(e.target.value)} placeholder="Reply to the client…" /><button className={btnPrimary}>Send</button></form></Card>
  );
}
