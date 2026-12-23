'use client';
import { useState } from 'react';
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from 'lucide-react';
import { PageHeader, Card, useData, Loading, ErrorBox, Empty, Modal, Field, inputCls, btnPrimary, btnGhost, run, Spin } from '@/components/admin/ui';
import { api } from '@/lib/client';

function Editor({ item, onClose, onSaved }: { item: any | 'new'; onClose: () => void; onSaved: () => void }) {
  const [f, setF] = useState(item === 'new' ? { question: '', answer: '', published: true } : { question: item.question, answer: item.answer, published: item.published }); const [busy, setBusy] = useState(false);
  async function save(e: React.FormEvent) { e.preventDefault(); setBusy(true); const r = await run(() => item === 'new' ? api('/api/admin/faqs', { method: 'POST', json: f }) : api(`/api/admin/faqs/${item.id}`, { method: 'PUT', json: f }), 'FAQ saved'); setBusy(false); if (r) { onSaved(); onClose(); } }
  return (
    <Modal title={item === 'new' ? 'Add question' : 'Edit question'} onClose={onClose}>
      <form onSubmit={save} className="space-y-4">
        <Field label="Question *"><input required value={f.question} onChange={(e) => setF({ ...f, question: e.target.value })} className={inputCls} /></Field>
        <Field label="Answer *"><textarea required rows={5} value={f.answer} onChange={(e) => setF({ ...f, answer: e.target.value })} className={inputCls} /></Field>
        <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={f.published} onChange={(e) => setF({ ...f, published: e.target.checked })} className="h-4 w-4 accent-royal" />Published on website</label>
        <div className="flex justify-end gap-2"><button type="button" onClick={onClose} className={btnGhost}>Cancel</button><button disabled={busy} className={btnPrimary}>{busy ? <Spin /> : 'Save'}</button></div>
      </form>
    </Modal>
  );
}
export default function FaqPage() {
  const { data, loading, error, reload } = useData<{ items: any[] }>('/api/admin/faqs');
  const [edit, setEdit] = useState<any>(null);
  const act = async (fn: () => Promise<any>, msg?: string) => { await run(fn, msg); reload(); };
  return (
    <>
      <PageHeader title="FAQ Management" subtitle="Questions shown in the website's FAQ accordion." actions={<button className={btnPrimary} onClick={() => setEdit('new')}><Plus size={16} />Add question</button>} />
      {loading && !data ? <Loading /> : error ? <ErrorBox message={error} retry={reload} /> : data!.items.length === 0 ? <Empty title="No FAQs yet" text="Add your first question." /> : (
        <div className="space-y-3">{data!.items.map((f, i, arr) => (
          <Card key={f.id} className="flex flex-wrap items-start gap-3 p-4 sm:p-5">
            <div className="min-w-0 flex-1"><p className="font-semibold">{f.question}</p><p className="mt-1 line-clamp-2 text-sm text-navy/60">{f.answer}</p></div>
            <div className="flex flex-wrap items-center gap-1.5">
              <label className="mr-2 flex items-center gap-1.5 text-xs font-semibold"><input type="checkbox" checked={f.published} onChange={(e) => act(() => api(`/api/admin/faqs/${f.id}`, { method: 'PATCH', json: { published: e.target.checked } }))} className="h-4 w-4 accent-royal" />Published</label>
              <button aria-label="Move up" disabled={i === 0} onClick={() => act(() => api(`/api/admin/faqs/${f.id}`, { method: 'PATCH', json: { move: 'up' } }))} className={`${btnGhost} !min-h-9 !px-2.5`}><ArrowUp size={15} /></button>
              <button aria-label="Move down" disabled={i === arr.length - 1} onClick={() => act(() => api(`/api/admin/faqs/${f.id}`, { method: 'PATCH', json: { move: 'down' } }))} className={`${btnGhost} !min-h-9 !px-2.5`}><ArrowDown size={15} /></button>
              <button aria-label="Edit" onClick={() => setEdit(f)} className={`${btnGhost} !min-h-9 !px-2.5`}><Pencil size={15} /></button>
              <button aria-label="Delete" onClick={() => confirm('Delete this FAQ?') && act(() => api(`/api/admin/faqs/${f.id}`, { method: 'DELETE' }), 'FAQ deleted')} className="inline-flex min-h-9 items-center rounded-xl border border-red-200 px-2.5 text-red-600 hover:bg-red-50"><Trash2 size={15} /></button>
            </div>
          </Card>))}</div>
      )}
      {edit && <Editor item={edit} onClose={() => setEdit(null)} onSaved={reload} />}
    </>
  );
}
