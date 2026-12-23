'use client';
import { useEffect, useRef, useState } from 'react';
import { tapi, useLoad, fmtTime, Empty, useToast } from './kit';

export function Thread({ scope, taskId, registrationId, tall }: { scope: 'direct' | 'task' | 'project'; taskId?: number; registrationId?: number; tall?: boolean }) {
  const q = new URLSearchParams({ scope, ...(taskId && { task_id: String(taskId) }), ...(registrationId && { registration_id: String(registrationId) }) }).toString();
  const { data, reload } = useLoad<{ rows: any[] }>(`/api/team/messages?${q}`); const [text, setText] = useState(''); const [file, setFile] = useState<File | null>(null); const [busy, setBusy] = useState(false); const end = useRef<HTMLDivElement>(null); const toast = useToast(); const fileRef = useRef<HTMLInputElement>(null);
  useEffect(() => { const t = setInterval(reload, 15000); return () => clearInterval(t); }, [reload]);
  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest' }); }, [data?.rows.length]);
  async function send(e: React.FormEvent) {
    e.preventDefault(); if (!text.trim() && !file) return; setBusy(true);
    const fd = new FormData(); fd.set('body', text); fd.set('scope', scope); if (taskId) fd.set('task_id', String(taskId)); if (registrationId) fd.set('registration_id', String(registrationId)); if (file) fd.set('file', file);
    const r = await tapi('/api/team/messages', { form: fd }); setBusy(false);
    if (r.ok) { setText(''); setFile(null); if (fileRef.current) fileRef.current.value = ''; reload(); } else toast.err(r.data.error || 'Could not send');
  }
  return (
    <div>
      <div className="grid gap-2 overflow-auto pr-1" style={{ maxHeight: tall ? '55vh' : 320, minHeight: 120 }} aria-live="polite">
        {!data?.rows.length ? <Empty title="No messages yet" hint="Start the conversation below." /> : data.rows.map((m) => (
          <div key={m.id} className={`tp-bubble max-w-[85%] rounded-2xl px-4 py-2.5 text-sm ${m.mine ? 'ml-auto' : ''}`} data-mine={m.mine ? '1' : '0'}>
            {!m.mine && <p className="text-[11px] font-semibold opacity-80">{m.sender === 'admin' ? 'Admin' : m.sender_name}</p>}
            <p className="whitespace-pre-wrap break-words">{m.body}</p>{m.file_id && <a className="mt-1 block text-xs underline" href={`/api/team/files/${m.file_id}`}>{m.file_name || 'Attachment'}</a>}<p className="mt-0.5 text-[10px] opacity-70">{fmtTime(m.created_at)}</p></div>))}
        <div ref={end} />
      </div>
      <form onSubmit={send} className="mt-3 flex flex-wrap items-center gap-2"><input className="min-w-0 flex-1" placeholder="Write a message" aria-label="Message" value={text} onChange={(e) => setText(e.target.value)} maxLength={4000} />
        <input ref={fileRef} type="file" aria-label="Attach file" className="!w-44 text-xs" onChange={(e) => setFile(e.target.files?.[0] ?? null)} /><button className="tp-btn" disabled={busy}>Send</button></form>
      {toast.node}
    </div>
  );
}
