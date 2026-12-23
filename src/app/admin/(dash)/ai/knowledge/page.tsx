'use client';
import { useState } from 'react';
import { Database, FlaskConical, History, Pencil, Plus, RefreshCw, Trash2, Wrench } from 'lucide-react';
import { PageHeader, Card, useData, Loading, ErrorBox, Empty, Modal, Field, inputCls, btnPrimary, btnGhost, run, Spin, ConfirmDialog, fmtDateTime } from '@/components/admin/ui';
import { api } from '@/lib/client';

const KIND_LABEL: Record<string, string> = { service: 'Services', pricing: 'Pricing', offer: 'Offers', portfolio: 'Portfolio', review: 'Reviews', faq: 'FAQs', company: 'Company', policy: 'Policies', custom: 'Custom', qa: 'Q&A' };
const MANUAL = ['qa', 'policy', 'custom'];

export default function KnowledgeCenter() {
  const [kind, setKind] = useState(''); const [q, setQ] = useState('');
  const { data, loading, error, reload } = useData<any>(`/api/admin/ai-knowledge?kind=${kind}&q=${encodeURIComponent(q)}`);
  const [edit, setEdit] = useState<any>(null); const [del, setDel] = useState<any>(null); const [busy, setBusy] = useState(''); const [rebuild, setRebuild] = useState(false);
  const [hist, setHist] = useState<any[] | null>(null); const [question, setQuestion] = useState(''); const [prev, setPrev] = useState<any>(null);
  if (error) return <ErrorBox message={error} retry={reload} />;
  const act = async (name: string, fn: () => Promise<any>, msg: string) => { setBusy(name); const r = await run(fn, msg); setBusy(''); if (r) reload(); return r; };
  const last = data?.last;
  return (
    <>
      <PageHeader title="AI Knowledge Center" subtitle="What the chatbot is allowed to know. Published website content syncs automatically; you can add policies, Q&A and notes. Disabled records are never used." actions={<>
        <button className={btnGhost} onClick={async () => { const r = await api<any>('/api/admin/ai-knowledge/history'); setHist(r.items); }}><History size={15} />Sync history</button>
        <button className={btnGhost} onClick={() => setRebuild(true)} disabled={!!busy}><Wrench size={15} />Rebuild index</button>
        <button className={btnGhost} onClick={() => act('sync', () => api('/api/admin/ai-knowledge/sync', { method: 'POST' }), 'Sync finished')} disabled={!!busy}>{busy === 'sync' ? <Spin /> : <RefreshCw size={15} />}Sync now</button>
        <button className={btnPrimary} onClick={() => setEdit({ kind: 'qa', title: '', content: '', enabled: true })}><Plus size={16} />Add knowledge</button></>} />
      {last && <p className={`mb-3 rounded-lg p-3 text-sm ${last.status === 'ok' ? 'bg-emerald-500/10 text-emerald-600' : 'bg-amber-500/10 text-amber-600'}`}>Last sync: {fmtDateTime(last.started_at)} · {last.status} · +{last.added} added, {last.updated} updated, {last.removed} removed{last.failed ? `, ${last.failed} failed (see history)` : ''}</p>}
      {!last && !loading && <p className="mb-3 rounded-lg bg-amber-500/10 p-3 text-sm text-amber-600">Nothing synced yet. Press “Sync now” to load your published services, packages, offers, FAQs, portfolio and reviews.</p>}
      <Card className="mb-4 p-4"><h2 className="mb-2 flex items-center gap-2 font-semibold"><FlaskConical size={16} />Preview an answer</h2>
        <form className="flex gap-2" onSubmit={async (e) => { e.preventDefault(); if (question.trim().length < 2) return; setBusy('prev'); const r = await run(() => api('/api/admin/ai-knowledge/preview', { method: 'POST', json: { question } })); setBusy(''); if (r) setPrev(r); }}>
          <input className={inputCls} value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Ask a question a visitor might ask…" aria-label="Preview question" /><button className={btnPrimary} disabled={busy === 'prev'}>{busy === 'prev' ? <Spin /> : 'Preview'}</button></form>
        {prev && <div className="mt-3 space-y-2 text-sm">{prev.unavailable ? <p className="rounded-lg bg-amber-500/10 p-3 text-amber-600">{prev.message}</p> : <p className="rounded-lg bg-emerald-500/10 p-3">{prev.answer}</p>}
          {prev.matches.length > 0 && <ul className="space-y-1 text-xs text-navy/60">{prev.matches.map((m: any) => <li key={m.id}><b>{m.title}</b> · {KIND_LABEL[m.kind]} · relevance {m.rank}</li>)}</ul>}</div>}</Card>
      <Card className="mb-3 flex flex-wrap items-center gap-2 p-3">
        <button onClick={() => setKind('')} className={`rounded-full px-3 py-1 text-xs font-semibold ${kind === '' ? 'bg-royal text-white' : 'bg-navy/10'}`}>All</button>
        {(data?.counts ?? []).map((c: any) => <button key={c.kind} onClick={() => setKind(c.kind)} className={`rounded-full px-3 py-1 text-xs font-semibold ${kind === c.kind ? 'bg-royal text-white' : 'bg-navy/10'}`}>{KIND_LABEL[c.kind]} {c.enabled}/{c.total}</button>)}
        <input className={inputCls + ' ml-auto max-w-[240px]'} placeholder="Search knowledge…" aria-label="Search knowledge" value={q} onChange={(e) => setQ(e.target.value)} /></Card>
      {loading && !data ? <Loading /> : !data?.items.length ? <Empty title="No knowledge records" text="Sync published content or add your own policy, Q&A or notes." /> : (
        <ul className="space-y-2">{data.items.map((it: any) => (
          <li key={it.id}><Card className={`flex flex-wrap items-start gap-3 p-3 ${it.enabled ? '' : 'opacity-60'}`}>
            <div className="min-w-0 flex-1"><p className="font-semibold">{it.title}<span className="ml-2 rounded-full bg-royal/10 px-2 py-0.5 text-xs font-semibold text-royal">{KIND_LABEL[it.kind]}</span>{it.auto && <span className="ml-1 rounded-full bg-navy/10 px-2 py-0.5 text-xs">Synced</span>}</p>
              <p className="mt-1 line-clamp-2 text-xs text-navy/60">{it.content}</p></div>
            <label className="flex items-center gap-1.5 text-xs font-medium"><input type="checkbox" className="h-4 w-4 accent-royal" checked={it.enabled} onChange={(e) => act('t' + it.id, () => api(`/api/admin/ai-knowledge/${it.id}`, { method: 'PATCH', json: it.auto ? { enabled: e.target.checked } : { kind: it.kind, title: it.title, content: it.content, enabled: e.target.checked } }), e.target.checked ? 'Enabled' : 'Disabled')} />Enabled</label>
            {!it.auto && <><button aria-label={`Edit ${it.title}`} className={btnGhost} onClick={() => setEdit(it)}><Pencil size={15} /></button><button aria-label={`Delete ${it.title}`} className={btnGhost} onClick={() => setDel(it)}><Trash2 size={15} /></button></>}
          </Card></li>))}</ul>)}
      {edit && <Modal title={edit.id ? 'Edit knowledge' : 'Add knowledge'} onClose={() => setEdit(null)}>
        <form className="space-y-3" onSubmit={async (e) => { e.preventDefault(); const ok = await run(() => api(edit.id ? `/api/admin/ai-knowledge/${edit.id}` : '/api/admin/ai-knowledge', { method: edit.id ? 'PATCH' : 'POST', json: { kind: edit.kind, title: edit.title, content: edit.content, enabled: edit.enabled } }), 'Saved'); if (ok) { setEdit(null); reload(); } }}>
          <Field label="Type"><select className={inputCls} value={edit.kind} onChange={(e) => setEdit({ ...edit, kind: e.target.value })}>{MANUAL.map((k) => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}</select></Field>
          <Field label={edit.kind === 'qa' ? 'Question' : 'Title'}><input required minLength={2} maxLength={200} className={inputCls} value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} /></Field>
          <Field label={edit.kind === 'qa' ? 'Answer' : 'Content'}><textarea required minLength={2} maxLength={6000} rows={6} className={inputCls} value={edit.content} onChange={(e) => setEdit({ ...edit, content: e.target.value })} /></Field>
          <p className="text-xs text-navy/55">Only state facts you want the assistant to repeat. For prices and offers, use the Pricing and Offers pages so figures stay accurate.</p>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={edit.enabled} onChange={(e) => setEdit({ ...edit, enabled: e.target.checked })} />Enabled</label>
          <div className="flex justify-end gap-2"><button type="button" className={btnGhost} onClick={() => setEdit(null)}>Cancel</button><button className={btnPrimary}>Save</button></div></form></Modal>}
      {del && <ConfirmDialog title="Delete this knowledge record?" text={`“${del.title}” will no longer be available to the assistant.`} confirmLabel="Delete" onCancel={() => setDel(null)} onConfirm={async () => { const d = del; setDel(null); await act('d', () => api(`/api/admin/ai-knowledge/${d.id}`, { method: 'DELETE' }), 'Deleted'); }} />}
      {rebuild && <ConfirmDialog title="Rebuild the synced index?" text="All synced records are removed and recreated from the website. Manual entries are not touched. Enable/disable choices on synced records reset." confirmLabel="Rebuild" onCancel={() => setRebuild(false)} onConfirm={async () => { setRebuild(false); await act('rb', () => api('/api/admin/ai-knowledge/rebuild', { method: 'POST' }), 'Index rebuilt'); }} />}
      {hist && <Modal title="Sync history" wide onClose={() => setHist(null)}>{hist.length === 0 ? <p className="text-sm">No syncs yet.</p> : <ul className="space-y-2 text-sm">{hist.map((h) => <li key={h.id} className="rounded-lg border border-line p-3"><p><b>{fmtDateTime(h.started_at)}</b> · {h.trigger} · <span className={h.status === 'ok' ? 'text-emerald-600' : 'text-amber-600'}>{h.status}</span> · +{h.added} / ~{h.updated} / −{h.removed}{h.failed ? ` / ${h.failed} failed` : ''}</p>
          {h.details.filter((d: any) => d.error).map((d: any, i: number) => <p key={i} className="mt-1 text-xs text-red-600">Failed {d.source ?? ''} {d.key ?? ''}: {d.error}</p>)}</li>)}</ul>}</Modal>}
    </>
  );
}
