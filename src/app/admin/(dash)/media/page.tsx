'use client';
import { useEffect, useRef, useState } from 'react';
import { LayoutGrid, List, Search, Trash2, Upload } from 'lucide-react';
import { clsx } from 'clsx';
import { PageHeader, Card, useData, Empty, ErrorBox, Skeleton, Modal, ConfirmDialog, Field, inputCls, btnPrimary, btnGhost, btnDanger, fmtDateTime, run, toast } from '@/components/admin/ui';
import { Pager } from '@/components/admin/Pager';
import { api } from '@/lib/client';

const kb = (n: number) => (n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
const TYPES = [['', 'All types'], ['image/png', 'PNG'], ['image/jpeg', 'JPEG'], ['image/webp', 'WebP']];

function uploadOne(file: File, onProgress: (p: number) => void) {
  return new Promise<void>((resolve, reject) => {
    const x = new XMLHttpRequest(); x.open('POST', '/api/admin/upload');
    x.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    x.onload = () => { if (x.status < 300) resolve(); else { let m = `Upload failed (${x.status})`; try { m = JSON.parse(x.responseText).error || m; } catch {} reject(new Error(m)); } };
    x.onerror = () => reject(new Error('Network error'));
    const f = new FormData(); f.append('file', file); x.send(f);
  });
}

export default function MediaLibrary() {
  const [view, setView] = useState<'grid' | 'list'>('grid'); const [q, setQ] = useState(''); const [dq, setDq] = useState(''); const [type, setType] = useState(''); const [unused, setUnused] = useState(false); const [page, setPage] = useState(1);
  const [sel, setSel] = useState<any>(null); const [alt, setAlt] = useState(''); const [nm, setNm] = useState(''); const rep = useRef<HTMLInputElement>(null); const [del, setDel] = useState<any>(null); const [up, setUp] = useState<{ name: string; p: number; err?: string }[]>([]);
  const file = useRef<HTMLInputElement>(null);
  useEffect(() => { const t = setTimeout(() => { setDq(q); setPage(1); }, 300); return () => clearTimeout(t); }, [q]);
  const { data, error, reload } = useData<any>(`/api/admin/media-library?page=${page}&q=${encodeURIComponent(dq)}&type=${encodeURIComponent(type)}${unused ? '&unused=1' : ''}`);

  async function upload(files: FileList | null) {
    if (!files?.length) return; const list = Array.from(files);
    setUp(list.map((f) => ({ name: f.name, p: 0 })));
    for (let i = 0; i < list.length; i++) {
      try { await uploadOne(list[i], (p) => setUp((u) => u.map((x, j) => (j === i ? { ...x, p } : x)))); setUp((u) => u.map((x, j) => (j === i ? { ...x, p: 100 } : x))); }
      catch (e: any) { setUp((u) => u.map((x, j) => (j === i ? { ...x, err: e.message } : x))); toast(`${list[i].name}: ${e.message}`, 'err'); }
    }
    if (file.current) file.current.value = '';
    setPage(1); reload(); setTimeout(() => setUp((u) => (u.some((x) => x.err) ? u : [])), 1500);
  }
  const open = (m: any) => { setSel(m); setAlt(m.alt || ''); setNm(m.name || ''); };
  async function replaceFile(f: File | undefined) { if (!f || !sel) return; const fd = new FormData(); fd.append('file', f); const ok = await run(() => api(`/api/admin/media-library/${sel.id}/replace`, { method: 'POST', body: fd }), 'Image replaced everywhere it is used'); if (rep.current) rep.current.value = ''; if (ok) { setSel(null); reload(); } }

  return (
    <>
      <PageHeader title="Media Library" subtitle="Images uploaded across the site. Files in use can't be deleted." actions={<><input ref={file} type="file" multiple accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => upload(e.target.files)} /><button className={btnPrimary} onClick={() => file.current?.click()}><Upload size={16} />Upload images</button></>} />
      {up.length > 0 && <Card className="mb-4 space-y-2 p-4">{up.map((u, i) => <div key={i} className="text-xs"><div className="mb-1 flex justify-between"><span className="truncate">{u.name}</span><span className={u.err ? 'text-red-400' : 'text-[#a1a1aa]'}>{u.err || `${u.p}%`}</span></div><div className="h-1.5 overflow-hidden rounded-full bg-[#27272a]"><div className={clsx('h-full transition-all', u.err ? 'bg-red-500' : 'bg-royal')} style={{ width: `${u.p}%` }} /></div></div>)}</Card>}
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="relative min-w-[220px] flex-1"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#71717a]" /><input className={`${inputCls} !pl-9`} placeholder="Search by ID or alt text…" aria-label="Search media" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <select className={`${inputCls} !w-auto`} aria-label="File type" value={type} onChange={(e) => { setType(e.target.value); setPage(1); }}>{TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
        <label className="flex items-center gap-2 text-sm text-[#a1a1aa]"><input type="checkbox" checked={unused} onChange={(e) => { setUnused(e.target.checked); setPage(1); }} />Unused only</label>
        <div className="flex rounded-lg border border-line p-0.5">{([['grid', LayoutGrid], ['list', List]] as const).map(([v, I]) => <button key={v} aria-label={`${v} view`} aria-pressed={view === v} onClick={() => setView(v)} className={clsx('grid h-8 w-8 place-items-center rounded-md', view === v ? 'bg-[#27272a] text-white' : 'text-[#a1a1aa]')}><I size={16} /></button>)}</div>
      </div>
      {error ? <ErrorBox message={error} retry={reload} /> : !data ? <Skeleton className="h-64" /> : data.items.length === 0 ? <Empty title="No media found" text="Upload images or adjust the filters." /> : view === 'grid' ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">{data.items.map((m: any) => (
          <button key={m.id} onClick={() => open(m)} className="group overflow-hidden rounded-xl border border-line bg-white text-left transition-colors hover:border-[#3f3f46]">
            <div className="aspect-square bg-[#0f0f12]"><img src={`/api/admin/media/${m.id}`} alt={m.alt || ''} loading="lazy" className="h-full w-full object-cover" /></div>
            <div className="p-2.5 text-xs"><p className="truncate text-[#d4d4d8]">{m.name || m.alt || 'No alt text'}</p><p className="text-[#71717a]">{kb(m.size)}{m.width ? ` · ${m.width}×${m.height}` : ''}</p><p className="mt-1 text-[11px] text-[#a78bfa]">{m.usage.length ? m.usage.join(', ') : 'Unused'}</p></div>
          </button>))}</div>
      ) : (
        <Card className="overflow-x-auto"><table className="w-full text-sm"><thead className="text-left text-xs uppercase tracking-wide text-[#71717a]"><tr><th className="px-4 py-3">Preview</th><th className="px-3 py-3">Alt text</th><th className="px-3 py-3">Type</th><th className="px-3 py-3">Size</th><th className="px-3 py-3">Dimensions</th><th className="px-3 py-3">Used in</th></tr></thead>
          <tbody>{data.items.map((m: any) => <tr key={m.id} onClick={() => open(m)} className="cursor-pointer border-t border-line/70 hover:bg-white/[0.03]"><td className="px-4 py-2"><img src={`/api/admin/media/${m.id}`} alt="" loading="lazy" className="h-10 w-10 rounded-md object-cover" /></td><td className="px-3 py-2">{m.alt || <span className="text-[#71717a]">—</span>}</td><td className="px-3 py-2">{m.mime.replace('image/', '')}</td><td className="px-3 py-2">{kb(m.size)}</td><td className="px-3 py-2">{m.width ? `${m.width}×${m.height}` : '—'}</td><td className="px-3 py-2">{m.usage.length ? m.usage.join(', ') : 'Unused'}</td></tr>)}</tbody></table></Card>
      )}
      {data && <Pager page={page} total={data.total} size={data.pageSize} set={setPage} />}

      {sel && (
        <Modal title="Media details" onClose={() => setSel(null)} wide>
          <div className="grid gap-5 md:grid-cols-2">
            <div className="overflow-hidden rounded-xl bg-[#0f0f12]"><img src={`/api/admin/media/${sel.id}`} alt={sel.alt || ''} className="max-h-[360px] w-full object-contain" /></div>
            <div className="space-y-4">
              <dl className="grid grid-cols-2 gap-2 text-sm"><dt className="text-[#71717a]">Type</dt><dd>{sel.mime}</dd><dt className="text-[#71717a]">Size</dt><dd>{kb(sel.size)}</dd><dt className="text-[#71717a]">Dimensions</dt><dd>{sel.width ? `${sel.width}×${sel.height}` : '—'}</dd><dt className="text-[#71717a]">Uploaded</dt><dd>{fmtDateTime(sel.created_at)}</dd><dt className="text-[#71717a]">Used in</dt><dd>{sel.usage.length ? sel.usage.join(', ') : 'Not used'}</dd></dl>
              <p className="break-all text-[11px] text-[#71717a]">ID: {sel.id}</p>
              <Field label="File name" hint="A friendly label for finding this image. Visitors never see it."><input className={inputCls} maxLength={120} value={nm} onChange={(e) => setNm(e.target.value)} /></Field>
              <Field label="Alt text" hint="Describe the image for screen readers. Saved to site settings."><input className={inputCls} maxLength={200} value={alt} onChange={(e) => setAlt(e.target.value)} /></Field>
              <div className="flex flex-wrap gap-2">
                <button className={btnPrimary} onClick={async () => { if (await run(() => api(`/api/admin/media-library/${sel.id}`, { method: 'PATCH', json: { alt, name: nm } }), 'Details saved')) { setSel(null); reload(); } }}>Save details</button>
                <input ref={rep} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => replaceFile(e.target.files?.[0])} /><button className={btnGhost} onClick={() => rep.current?.click()}><Upload size={15} />Replace image</button>
                <button className={btnDanger} disabled={sel.usage.length > 0} title={sel.usage.length ? 'In use — cannot delete' : ''} onClick={() => setDel(sel)}><Trash2 size={15} />Delete</button>
                <button className={btnGhost} onClick={() => setSel(null)}>Close</button>
              </div>
            </div>
          </div>
        </Modal>
      )}
      {del && <ConfirmDialog title="Delete this file?" text="This permanently removes the image. It is not used anywhere on the site." onCancel={() => setDel(null)} onConfirm={async () => { if (await run(() => api(`/api/admin/media-library/${del.id}`, { method: 'DELETE' }), 'File deleted')) { setDel(null); setSel(null); reload(); } else setDel(null); }} />}
    </>
  );
}
