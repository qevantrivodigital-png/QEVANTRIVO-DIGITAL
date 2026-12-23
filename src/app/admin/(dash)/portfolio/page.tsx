'use client';
import { useServices } from '@/lib/use-services';
import { useState } from 'react';
import { ArrowDown, ArrowUp, ImagePlus, Pencil, Plus, Trash2 } from 'lucide-react';
import { PageHeader, Card, useData, Loading, ErrorBox, Empty, Modal, Field, inputCls, btnPrimary, btnGhost, run, Spin, toast } from '@/components/admin/ui';
import {serviceTitle} from '@/lib/constants';
import { api } from '@/lib/client';

function Editor({ item, onClose, onSaved }: { item: any | 'new'; onClose: () => void; onSaved: () => void }) {
  const { services: SERVICES } = useServices();
  const init = item === 'new' ? { title: '', service_slug: 'web-development', description: '', image_id: null as string | null, link_url: '', published: false } : { title: item.title, service_slug: item.service_slug, description: item.description, image_id: item.image_id, link_url: item.link_url ?? '', published: item.published };
  const [f, setF] = useState(init); const [busy, setBusy] = useState(false); const [up, setUp] = useState(false);
  async function upload(file?: File) {
    if (!file) return; setUp(true);
    try { const fd = new FormData(); fd.append('file', file); const r = await api<{ id: string }>('/api/admin/upload', { method: 'POST', body: fd }); setF((o) => ({ ...o, image_id: r.id })); toast('Image uploaded'); } catch (e: any) { toast(e.message, 'err'); } finally { setUp(false); }
  }
  async function save(e: React.FormEvent) {
    e.preventDefault(); setBusy(true);
    const json = { ...f, link_url: f.link_url || null };
    const r = await run(() => item === 'new' ? api('/api/admin/portfolio', { method: 'POST', json }) : api(`/api/admin/portfolio/${item.id}`, { method: 'PUT', json }), 'Project saved');
    setBusy(false); if (r) { onSaved(); onClose(); }
  }
  return (
    <Modal title={item === 'new' ? 'Add portfolio project' : 'Edit portfolio project'} onClose={onClose} wide>
      <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2"><Field label="Project title *"><input required value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} className={inputCls} /></Field></div>
        <Field label="Category (service)"><select value={f.service_slug} onChange={(e) => setF({ ...f, service_slug: e.target.value })} className={inputCls}>{SERVICES.map((s) => <option key={s.slug} value={s.slug}>{s.title}</option>)}</select></Field>
        <Field label="Project link (optional)"><input type="url" placeholder="https://…" value={f.link_url} onChange={(e) => setF({ ...f, link_url: e.target.value })} className={inputCls} /></Field>
        <div className="sm:col-span-2"><Field label="Description"><textarea rows={4} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} className={inputCls} /></Field></div>
        <div className="sm:col-span-2">
          <span className="mb-1.5 block text-sm font-medium text-navy/80">Thumbnail image</span>
          <div className="flex items-center gap-4">
            <div className="grid h-24 w-40 shrink-0 place-items-center overflow-hidden rounded-xl border border-dashed border-line bg-mist">{f.image_id ? <img src={`/api/admin/media/${f.image_id}`} alt="Thumbnail preview" className="h-full w-full object-cover" /> : <ImagePlus className="text-navy/30" />}</div>
            <div><label className={`${btnGhost} cursor-pointer`}>{up ? <Spin /> : <ImagePlus size={16} />}{f.image_id ? 'Replace image' : 'Upload image'}<input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(e) => upload(e.target.files?.[0])} /></label><p className="mt-1.5 text-xs text-navy/45">PNG, JPEG or WebP · max 4 MB</p></div>
          </div>
        </div>
        <label className="flex items-center gap-2 text-sm font-medium sm:col-span-2"><input type="checkbox" checked={f.published} onChange={(e) => setF({ ...f, published: e.target.checked })} className="h-4 w-4 accent-royal" />Published on website</label>
        <div className="flex justify-end gap-2 sm:col-span-2"><button type="button" onClick={onClose} className={btnGhost}>Cancel</button><button disabled={busy || up} className={btnPrimary}>{busy ? <Spin /> : 'Save project'}</button></div>
      </form>
    </Modal>
  );
}

export default function PortfolioPage() {
  const { services: SERVICES } = useServices();
  const { data, loading, error, reload } = useData<{ items: any[] }>('/api/admin/portfolio');
  const [edit, setEdit] = useState<any>(null);
  const act = async (fn: () => Promise<any>, msg?: string) => { await run(fn, msg); reload(); };
  return (
    <>
      <PageHeader title="Portfolio" subtitle="Only published projects appear on the public website." actions={<button className={btnPrimary} onClick={() => setEdit('new')}><Plus size={16} />Add project</button>} />
      {loading && !data ? <Loading /> : error ? <ErrorBox message={error} retry={reload} /> : data!.items.length === 0 ? <Empty title="No portfolio projects yet" text="The website shows an elegant empty state until you publish a real project." action={<button className={btnPrimary} onClick={() => setEdit('new')}>Add project</button>} /> : (
        <div className="space-y-3">{data!.items.map((p, i, arr) => (
          <Card key={p.id} className="flex flex-wrap items-center gap-4 p-4">
            <div className="h-16 w-28 shrink-0 overflow-hidden rounded-xl bg-mist">{p.image_id ? <img src={`/api/admin/media/${p.image_id}`} alt="" className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center text-xs text-navy/30">No image</div>}</div>
            <div className="min-w-[160px] flex-1"><p className="font-semibold">{p.title}</p><p className="text-sm text-navy/55">{serviceTitle(p.service_slug)}</p></div>
            <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${p.published ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>{p.published ? 'Published' : 'Draft'}</span>
            <div className="flex flex-wrap items-center gap-1.5">
              <button onClick={() => act(() => api(`/api/admin/portfolio/${p.id}`, { method: 'PATCH', json: { published: !p.published } }), p.published ? 'Unpublished' : 'Published')} className={`${btnGhost} !min-h-9`}>{p.published ? 'Unpublish' : 'Publish'}</button>
              <button aria-label="Move up" disabled={i === 0} onClick={() => act(() => api(`/api/admin/portfolio/${p.id}`, { method: 'PATCH', json: { move: 'up' } }))} className={`${btnGhost} !min-h-9 !px-2.5`}><ArrowUp size={15} /></button>
              <button aria-label="Move down" disabled={i === arr.length - 1} onClick={() => act(() => api(`/api/admin/portfolio/${p.id}`, { method: 'PATCH', json: { move: 'down' } }))} className={`${btnGhost} !min-h-9 !px-2.5`}><ArrowDown size={15} /></button>
              <button aria-label="Edit" onClick={() => setEdit(p)} className={`${btnGhost} !min-h-9 !px-2.5`}><Pencil size={15} /></button>
              <button aria-label="Delete" onClick={() => confirm('Delete this portfolio project?') && act(() => api(`/api/admin/portfolio/${p.id}`, { method: 'DELETE' }), 'Deleted')} className="inline-flex min-h-9 items-center rounded-xl border border-red-200 px-2.5 text-red-600 hover:bg-red-50"><Trash2 size={15} /></button>
            </div>
          </Card>))}</div>
      )}
      {edit && <Editor item={edit} onClose={() => setEdit(null)} onSaved={reload} />}
    </>
  );
}
