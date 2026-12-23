'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Paperclip, Send } from 'lucide-react';
import { clsx } from 'clsx';
import { api } from '@/lib/client';
import { PSkeleton } from './kit';
import { fdt } from './format';

export function Chat({ regId }: { regId: number | null }) {
  const base = regId ? `/api/account/projects/${regId}/messages` : '/api/account/messages';
  const [items, setItems] = useState<any[] | null>(null); const [text, setText] = useState(''); const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  const [fileId, setFileId] = useState<{ id: string; name: string } | null>(null); const end = useRef<HTMLDivElement>(null); const pick = useRef<HTMLInputElement>(null);
  const load = useCallback(async () => { try { setItems((await api<{ items: any[] }>(base)).items); } catch (e: any) { setErr(e.message); } }, [base]);
  useEffect(() => { load(); const t = setInterval(load, 20000); return () => clearInterval(t); }, [load]);
  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest' }); }, [items?.length]);
  async function send(e: React.FormEvent) {
    e.preventDefault(); if (!text.trim() || busy) return; setBusy(true); setErr('');
    try { await api(base, { method: 'POST', json: { body: text, ...(fileId ? { file_id: fileId.id } : {}) } }); setText(''); setFileId(null); await load(); } catch (e: any) { setErr(e.message); } finally { setBusy(false); }
  }
  async function attach(f: File | undefined) {
    if (!f || !regId) return; setErr(''); const fd = new FormData(); fd.append('file', f);
    try { const r = await api<{ id: string }>(`/api/account/projects/${regId}/files`, { method: 'POST', body: fd }); setFileId({ id: r.id, name: f.name }); } catch (e: any) { setErr(e.message); }
    if (pick.current) pick.current.value = '';
  }
  return (
    <div className="flex h-[560px] max-h-[75vh] flex-col overflow-hidden rounded-2xl border border-[#191827]/10 bg-[#fffaf2]">
      <div className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
        {!items ? <><PSkeleton className="h-14 w-2/3" /><PSkeleton className="ml-auto h-14 w-2/3" /></> : items.length === 0 ? <p className="grid h-full place-items-center text-center text-sm text-[#191827]/55">No messages yet. Say hello — our team replies here.</p> :
          items.map((m) => { const mine = m.sender === 'client'; return (
            <div key={m.id} className={clsx('flex', mine && 'justify-end')}><div className={clsx('max-w-[85%] rounded-2xl px-4 py-2.5 text-sm', mine ? 'bg-[#191827] text-white' : 'bg-[#efe1c9] text-[#191827]')}>
              <p className={clsx('text-[11px] font-semibold', mine ? 'text-[#E7A23E]' : 'text-[#8a5a0c]')}>{mine ? 'You' : m.sender_name}</p>
              <p className="whitespace-pre-wrap break-words">{m.body}</p>
              {m.file_id && <a href={`/api/account/files/${m.file_id}`} className="mt-1 inline-flex items-center gap-1 text-xs underline"><Paperclip size={12} />{m.file_name || 'Attachment'}</a>}
              <p className={clsx('mt-1 text-[10px]', mine ? 'text-white/50' : 'text-[#191827]/45')}>{fdt(m.created_at)}{mine ? '' : m.read_by_client ? '' : ' · new'}</p></div></div>); })}
        <div ref={end} />
      </div>
      <form onSubmit={send} className="border-t border-[#191827]/10 p-3">
        {err && <p role="alert" className="mb-2 text-xs text-[#b8323b]">{err}</p>}
        {fileId && <p className="mb-2 text-xs text-[#191827]/70">Attached: {fileId.name} <button type="button" className="underline" onClick={() => setFileId(null)}>remove</button></p>}
        <div className="flex items-end gap-2">
          {regId && <><input ref={pick} type="file" hidden accept="application/pdf,image/png,image/jpeg,image/webp" onChange={(e) => attach(e.target.files?.[0])} /><button type="button" aria-label="Attach a file" onClick={() => pick.current?.click()} className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-[#191827]/20 hover:bg-[#191827]/5"><Paperclip size={18} /></button></>}
          <textarea rows={1} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) send(e as any); }} maxLength={3000} placeholder="Write a message…" aria-label="Message" className="max-h-28 min-h-[44px] flex-1 resize-none" />
          <button disabled={busy || !text.trim()} aria-label="Send" className="p-btn !min-h-[44px] !px-4"><Send size={17} /></button>
        </div>
      </form>
    </div>
  );
}
