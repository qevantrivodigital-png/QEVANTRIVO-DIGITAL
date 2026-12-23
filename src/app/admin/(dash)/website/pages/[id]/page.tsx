'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { Archive, ArrowDown, ArrowLeft, ArrowUp, Copy, Eye, EyeOff, GripVertical, History, Monitor, Plus, Smartphone, Tablet, Trash2, Upload, X } from 'lucide-react';
import { Card, Loading, ErrorBox, Modal, Field, inputCls, btnPrimary, btnGhost, run, Spin, ConfirmDialog, toast, fmtDateTime } from '@/components/admin/ui';
import { api } from '@/lib/client';
import { ImageField } from '@/components/admin/ImageField';
import { SectionEditor } from '@/components/admin/SectionEditor';
import { ANIMATIONS, BG_OPTIONS, LAYOUTS, SECTION_TYPES, SPACING, TEMPLATES, defaultSection, newId, sectionLabel, type CmsSection } from '@/lib/cms-shared';

type PageT = { id: number; title: string; slug: string; description: string; featured_image_id: string | null; category: string; template: string; status: string; sections: CmsSection[]; seo: any; style: any; published_at: string | null; updated_at: string; published_sections: any };

function Revisions({ id, onClose, onRestored }: { id: number; onClose: () => void; onRestored: () => void }) {
  const [items, setItems] = useState<any[] | null>(null); const [err, setErr] = useState('');
  useEffect(() => { api<{ items: any[] }>(`/api/admin/website/pages/${id}/revisions`).then((r) => setItems(r.items)).catch((e) => setErr(e.message)); }, [id]);
  const [pick, setPick] = useState<any>(null);
  return (
    <Modal title="Revision history" onClose={onClose}>
      {err ? <p className="text-sm text-red-600">{err}</p> : !items ? <Loading /> : items.length === 0 ? <p className="text-sm text-navy/60">No revisions yet. A revision is stored every time you save a change or publish.</p> : (
        <ul className="divide-y divide-line">{items.map((r) => <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"><span><b>{r.label}</b> · {r.section_count} sections<br /><span className="text-xs text-navy/55">{fmtDateTime(r.created_at)} · {r.admin_email}</span></span><button className={`${btnGhost} !min-h-9`} onClick={() => setPick(r)}>Restore</button></li>)}</ul>)}
      {pick && <ConfirmDialog title="Restore this revision?" text="The editor content is replaced by this version (saved as a draft). The current version is kept in history. The live page changes only when you publish." confirmLabel="Restore" onCancel={() => setPick(null)}
        onConfirm={async () => { const r = pick; setPick(null); const ok = await run(() => api(`/api/admin/website/pages/${id}/action`, { method: 'POST', json: { action: 'revert', revision_id: r.id } }), 'Revision restored as draft'); if (ok) { onRestored(); onClose(); } }} />}
    </Modal>
  );
}

export default function Builder() {
  const { id: rawId } = useParams<{ id: string }>(); const id = Number(rawId); const router = useRouter();
  const [page, setPage] = useState<PageT | null>(null); const [err, setErr] = useState('');
  const [sections, setSections] = useState<CmsSection[]>([]); const [meta, setMeta] = useState<any>(null);
  const [sel, setSel] = useState<string | null>(null); const [tab, setTab] = useState<'sections' | 'settings'>('sections');
  const [dirty, setDirty] = useState(false); const [busy, setBusy] = useState(''); const [device, setDevice] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [pv, setPv] = useState(0); const [hist, setHist] = useState(false); const [delSec, setDelSec] = useState<string | null>(null); const [dragId, setDragId] = useState<string | null>(null); const [adding, setAdding] = useState('');

  const load = useCallback(async () => {
    try { const r = await api<{ item: PageT }>(`/api/admin/website/pages/${id}`); setPage(r.item); setSections(r.item.sections); setMeta({ title: r.item.title, slug: r.item.slug, description: r.item.description, featured_image_id: r.item.featured_image_id, category: r.item.category, template: r.item.template, seo: r.item.seo ?? {}, style: r.item.style ?? {} }); setDirty(false); setPv((v) => v + 1); }
    catch (e: any) { setErr(e.message); }
  }, [id]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { const h = (e: BeforeUnloadEvent) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } }; window.addEventListener('beforeunload', h); return () => window.removeEventListener('beforeunload', h); }, [dirty]);

  const mutate = (fn: (s: CmsSection[]) => CmsSection[]) => { setSections(fn); setDirty(true); };
  const setM = (patch: any) => { setMeta((m: any) => ({ ...m, ...patch })); setDirty(true); };
  const move = (i: number, j: number) => mutate((s) => { if (j < 0 || j >= s.length) return s; const c = [...s]; [c[i], c[j]] = [c[j], c[i]]; return c; });
  const drop = (target: string) => { if (!dragId || dragId === target) return; mutate((s) => { const from = s.findIndex((x) => x.id === dragId), to = s.findIndex((x) => x.id === target); const c = [...s]; const [m] = c.splice(from, 1); c.splice(to, 0, m); return c; }); setDragId(null); };

  async function save(quiet = false) {
    setBusy('save');
    const r = await run(() => api<{ item: PageT }>(`/api/admin/website/pages/${id}`, { method: 'PUT', json: { ...meta, sections } }), quiet ? undefined : 'Draft saved');
    setBusy(''); if (r) { setPage(r.item); setDirty(false); setPv((v) => v + 1); } return !!r;
  }
  async function act(action: string, msg: string) {
    if (dirty && action === 'publish' && !(await save(true))) return;
    if (dirty && action !== 'publish' && !(await save(true))) return;
    setBusy(action); const r = await run(() => api<{ item: any }>(`/api/admin/website/pages/${id}/action`, { method: 'POST', json: { action } }), msg); setBusy('');
    if (r) { if (action === 'duplicate') router.push(`/admin/website/pages/${r.item.id}`); else await load(); }
  }

  if (err) return <ErrorBox message={err} retry={() => { setErr(''); load(); }} />;
  if (!page || !meta) return <Loading />;
  const cur = sections.find((s) => s.id === sel) ?? null; const archived = page.status === 'archived'; const live = page.status === 'published';
  const width = device === 'desktop' ? '100%' : device === 'tablet' ? '820px' : '390px';

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Link href="/admin/website/pages" aria-label="Back to pages" className={`${btnGhost} !min-h-9 !px-2.5`}><ArrowLeft size={16} /></Link>
        <div className="min-w-0 flex-1"><h1 className="truncate text-xl font-semibold">{meta.title || 'Untitled page'}</h1>
          <p className="text-xs text-navy/55">/{meta.slug} · <span className="font-semibold">{page.status}</span>{dirty && <span className="ml-2 font-semibold text-amber-600">Unsaved changes</span>}</p></div>
        <button onClick={() => setHist(true)} className={`${btnGhost} !min-h-9`}><History size={15} />History</button>
        <button onClick={() => act('duplicate', 'Page duplicated')} className={`${btnGhost} !min-h-9`}><Copy size={15} />Duplicate</button>
        {!archived && <button onClick={() => act('archive', 'Page archived')} className={`${btnGhost} !min-h-9`}><Archive size={15} />Archive</button>}
        {archived && <button onClick={() => act('restore', 'Page restored as draft')} className={`${btnGhost} !min-h-9`}>Restore</button>}
        {live && <button onClick={() => act('unpublish', 'Page unpublished')} disabled={!!busy} className={`${btnGhost} !min-h-9`}>Unpublish</button>}
        {!archived && <><button onClick={() => save()} disabled={!dirty || !!busy} className={`${btnGhost} !min-h-9`}>{busy === 'save' ? <Spin /> : 'Save draft'}</button>
          <button onClick={() => act('publish', live ? 'Changes published' : 'Page published')} disabled={!!busy} className={`${btnPrimary} !min-h-9`}>{busy === 'publish' ? <Spin /> : live ? 'Publish changes' : 'Publish'}</button></>}
        {live && <a href={`/${page.slug}`} target="_blank" className={`${btnGhost} !min-h-9`}>View live</a>}
      </div>
      {archived && <p className="mb-3 rounded-lg bg-slate-100 p-3 text-sm">This page is archived. Restore it to edit.</p>}

      <div className="grid min-w-0 gap-4 xl:grid-cols-[430px_minmax(0,1fr)]">
        <div className={`min-w-0 space-y-4 ${archived ? 'pointer-events-none opacity-60' : ''}`}>
          <div role="tablist" className="flex gap-1 rounded-lg bg-mist p-1">{(['sections', 'settings'] as const).map((t) => <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`flex-1 rounded-md px-3 py-2 text-sm font-semibold ${tab === t ? 'bg-white text-royal shadow-sm' : 'text-navy/60'}`}>{t === 'sections' ? 'Sections' : 'Page settings & SEO'}</button>)}</div>

          {tab === 'sections' ? (<>
            <Card className="p-3">
              <div className="flex gap-2"><select aria-label="Section type to add" value={adding} onChange={(e) => setAdding(e.target.value)} className={inputCls}><option value="">Add a section…</option>{SECTION_TYPES.map((t) => <option key={t.type} value={t.type}>{t.label}</option>)}</select>
                <button disabled={!adding} onClick={() => { const n = defaultSection(adding as any); mutate((s) => [...s, n]); setSel(n.id); setAdding(''); }} className={btnPrimary}><Plus size={16} />Add</button></div>
              <ul className="mt-3 space-y-2" aria-label="Page sections">
                {sections.length === 0 && <li className="rounded-lg border border-dashed border-line p-4 text-center text-sm text-navy/55">No sections yet. Choose a type above.</li>}
                {sections.map((s, i) => (
                  <li key={s.id} draggable onDragStart={() => setDragId(s.id)} onDragOver={(e) => e.preventDefault()} onDrop={() => drop(s.id)} onDragEnd={() => setDragId(null)}
                    className={`flex items-center gap-1.5 rounded-lg border p-2 ${sel === s.id ? 'border-royal bg-royal/5' : 'border-line'} ${dragId === s.id ? 'opacity-40' : ''}`}>
                    <span className="cursor-grab text-navy/40" aria-hidden title="Drag to reorder"><GripVertical size={16} /></span>
                    <button onClick={() => setSel(s.id === sel ? null : s.id)} className="min-w-0 flex-1 text-left"><span className={`block truncate text-sm font-semibold ${s.visible ? '' : 'text-navy/40 line-through'}`}>{sectionLabel(s.type)}</span><span className="block truncate text-xs text-navy/50">{s.data.heading || 'No heading'}</span></button>
                    <button aria-label="Move up" disabled={i === 0} onClick={() => move(i, i - 1)} className="rounded p-1.5 text-navy/60 hover:bg-mist disabled:opacity-30"><ArrowUp size={14} /></button>
                    <button aria-label="Move down" disabled={i === sections.length - 1} onClick={() => move(i, i + 1)} className="rounded p-1.5 text-navy/60 hover:bg-mist disabled:opacity-30"><ArrowDown size={14} /></button>
                    <button aria-label={s.visible ? 'Hide section' : 'Show section'} onClick={() => mutate((x) => x.map((y) => (y.id === s.id ? { ...y, visible: !y.visible } : y)))} className="rounded p-1.5 text-navy/60 hover:bg-mist">{s.visible ? <Eye size={14} /> : <EyeOff size={14} />}</button>
                    <button aria-label="Duplicate section" onClick={() => mutate((x) => { const c = JSON.parse(JSON.stringify(s)); c.id = newId(); const n = [...x]; n.splice(i + 1, 0, c); return n; })} className="rounded p-1.5 text-navy/60 hover:bg-mist"><Copy size={14} /></button>
                    <button aria-label="Delete section" onClick={() => setDelSec(s.id)} className="rounded p-1.5 text-red-500 hover:bg-red-50"><Trash2 size={14} /></button>
                  </li>))}
              </ul>
            </Card>
            {cur && <Card className="p-4"><h2 className="mb-3 font-semibold">Edit: {sectionLabel(cur.type)}</h2><SectionEditor s={cur} set={(n) => mutate((x) => x.map((y) => (y.id === n.id ? n : y)))} /></Card>}
          </>) : (
            <Card className="space-y-4 p-4">
              <Field label="Page title"><input maxLength={160} value={meta.title} onChange={(e) => setM({ title: e.target.value })} className={inputCls} /></Field>
              <Field label="URL" hint={live ? 'Unpublish the page before changing its URL.' : `Public address: /${meta.slug}`}><input disabled={live} value={meta.slug} onChange={(e) => setM({ slug: e.target.value.toLowerCase() })} className={inputCls} /></Field>
              <Field label="Description"><textarea rows={3} maxLength={500} value={meta.description} onChange={(e) => setM({ description: e.target.value })} className={inputCls} /></Field>
              <ImageField label="Featured image" value={meta.featured_image_id} onChange={(v) => setM({ featured_image_id: v ?? null })} />
              <div className="grid gap-3 sm:grid-cols-2"><Field label="Category"><input value={meta.category} onChange={(e) => setM({ category: e.target.value })} className={inputCls} /></Field>
                <Field label="Template"><select value={meta.template} onChange={(e) => setM({ template: e.target.value })} className={inputCls}>{TEMPLATES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
                <Field label="Page background"><select value={meta.style.bg ?? 'white'} onChange={(e) => setM({ style: { ...meta.style, bg: e.target.value } })} className={inputCls}><option value="white">White</option><option value="mist">Mist</option><option value="navy">Navy</option></select></Field>
                <Field label="Content width"><select value={meta.style.width ?? 'normal'} onChange={(e) => setM({ style: { ...meta.style, width: e.target.value } })} className={inputCls}><option value="normal">Normal</option><option value="wide">Wide</option></select></Field></div>
              <h3 className="border-t border-line pt-4 font-semibold">SEO</h3>
              <Field label="SEO title" hint={`${(meta.seo.title ?? '').length}/60 recommended`}><input maxLength={120} value={meta.seo.title ?? ''} onChange={(e) => setM({ seo: { ...meta.seo, title: e.target.value } })} className={inputCls} /></Field>
              <Field label="Meta description" hint={`${(meta.seo.description ?? '').length}/160 recommended`}><textarea rows={3} maxLength={300} value={meta.seo.description ?? ''} onChange={(e) => setM({ seo: { ...meta.seo, description: e.target.value } })} className={inputCls} /></Field>
              <Field label="Focus keywords (comma separated)"><input maxLength={300} value={meta.seo.keywords ?? ''} onChange={(e) => setM({ seo: { ...meta.seo, keywords: e.target.value } })} className={inputCls} /></Field>
              <Field label="Canonical URL (optional)"><input value={meta.seo.canonical ?? ''} onChange={(e) => setM({ seo: { ...meta.seo, canonical: e.target.value } })} className={inputCls} placeholder="https://…" /></Field>
              <ImageField label="Social sharing image" value={meta.seo.og_image_id} onChange={(v) => setM({ seo: { ...meta.seo, og_image_id: v } })} />
              <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" className="h-4 w-4 accent-royal" checked={!!meta.seo.noindex} onChange={(e) => setM({ seo: { ...meta.seo, noindex: e.target.checked } })} />Hide from search engines (noindex, also removed from sitemap)</label>
            </Card>)}
        </div>

        <Card className="min-w-0 p-3">
          <div className="mb-3 flex items-center justify-between gap-2"><p className="text-sm font-semibold">Live preview <span className="font-normal text-navy/50">(saved draft)</span></p>
            <div className="flex gap-1">{([['desktop', Monitor], ['tablet', Tablet], ['mobile', Smartphone]] as const).map(([d, Icon]) => <button key={d} aria-label={`${d} preview`} aria-pressed={device === d} onClick={() => setDevice(d)} className={`rounded-md p-2 ${device === d ? 'bg-royal text-white' : 'bg-mist text-navy/60'}`}><Icon size={16} /></button>)}</div></div>
          {dirty && <p className="mb-2 rounded bg-amber-50 p-2 text-xs text-amber-700">You have unsaved changes. Save draft to refresh the preview.</p>}
          <div className="overflow-auto rounded-lg border border-line bg-mist"><iframe key={pv} title="Page preview" src={`/admin/preview/${id}`} style={{ width, maxWidth: '100%', height: 720 }} className="mx-auto block border-0 bg-white" /></div>
        </Card>
      </div>
      {hist && <Revisions id={id} onClose={() => setHist(false)} onRestored={load} />}
      {delSec && <ConfirmDialog title="Delete this section?" text="The section is removed from the working copy. Nothing changes on the live page until you publish, and earlier versions stay in history." confirmLabel="Delete section" onCancel={() => setDelSec(null)} onConfirm={() => { mutate((s) => s.filter((x) => x.id !== delSec)); if (sel === delSec) setSel(null); setDelSec(null); }} />}
    </>
  );
}
