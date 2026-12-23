'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowDown, ArrowUp, Copy, ExternalLink, GripVertical, Pencil, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { PageHeader, Card, Loading, ErrorBox, Modal, inputCls, btnPrimary, btnGhost, run, Spin, ConfirmDialog } from '@/components/admin/ui';
import { SectionEditor } from '@/components/admin/SectionEditor';
import { api } from '@/lib/client';
import { HOME_BUILTIN, SECTION_TYPES, defaultSection, newId, sectionLabel, type HomeEntry } from '@/lib/cms-shared';

export default function HomepageManager() {
  const [items, setItems] = useState<HomeEntry[] | null>(null); const [err, setErr] = useState(''); const [dirty, setDirty] = useState(false); const [busy, setBusy] = useState(false);
  const [adding, setAdding] = useState(''); const [edit, setEdit] = useState<string | null>(null); const [del, setDel] = useState<string | null>(null); const [reset, setReset] = useState(false); const [drag, setDrag] = useState<string | null>(null);
  const load = () => api<any>('/api/admin/website/homepage').then((r) => { setItems(r.sections); setDirty(false); }).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []);
  useEffect(() => { const h = (e: BeforeUnloadEvent) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } }; window.addEventListener('beforeunload', h); return () => window.removeEventListener('beforeunload', h); }, [dirty]);
  const mut = (fn: (l: HomeEntry[]) => HomeEntry[]) => { setItems((l) => fn(l!)); setDirty(true); };
  const upd = (id: string, p: any) => mut((l) => l.map((e) => (e.id === id ? ({ ...e, ...p } as HomeEntry) : e)));
  const move = (i: number, d: number) => mut((l) => { const c = [...l]; [c[i], c[i + d]] = [c[i + d], c[i]]; return c; });
  const drop = (t: string) => { if (!drag || drag === t) return; mut((l) => { const a = l.findIndex((e) => e.id === drag), b = l.findIndex((e) => e.id === t); const c = [...l]; const [m] = c.splice(a, 1); c.splice(b, 0, m); return c; }); setDrag(null); };
  async function save() { setBusy(true); const r = await run(() => api('/api/admin/website/homepage', { method: 'PUT', json: { sections: items } }), 'Homepage saved — changes are live'); setBusy(false); if (r) { setDirty(false); load(); } }
  if (err) return <ErrorBox message={err} retry={() => { setErr(''); load(); }} />;
  if (!items) return <Loading />;
  const editing = items.find((e) => e.id === edit && e.kind === 'custom') as Extract<HomeEntry, { kind: 'custom' }> | undefined;
  return (
    <>
      <PageHeader title="Homepage sections" subtitle="Turn sections on or off, reorder them, choose where they show, and add new sections without touching code." actions={<><a href="/" target="_blank" className={btnGhost}><ExternalLink size={15} />View site</a><button onClick={() => setReset(true)} className={btnGhost}><RotateCcw size={15} />Reset</button><button onClick={save} disabled={!dirty || busy} className={btnPrimary}>{busy ? <Spin /> : 'Save & publish'}</button></>} />
      {dirty && <p className="mb-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-700">You have unsaved changes.</p>}
      <Card className="mb-4 flex gap-2 p-3"><select aria-label="Section type to add" value={adding} onChange={(e) => setAdding(e.target.value)} className={inputCls}><option value="">Add a new homepage section…</option>{SECTION_TYPES.map((t) => <option key={t.type} value={t.type}>{t.label}</option>)}</select>
        <button disabled={!adding} onClick={() => { const s = defaultSection(adding as any); mut((l) => [...l, { id: newId(), kind: 'custom', enabled: true, section: s }]); setAdding(''); }} className={btnPrimary}><Plus size={16} />Add</button></Card>
      <ul className="space-y-2" aria-label="Homepage sections">
        {items.map((e, i) => {
          const b = e.kind === 'builtin' ? HOME_BUILTIN.find((x) => x.key === e.key)! : null;
          return (
            <li key={e.id} draggable onDragStart={() => setDrag(e.id)} onDragOver={(ev) => ev.preventDefault()} onDrop={() => drop(e.id)} onDragEnd={() => setDrag(null)} className={drag === e.id ? 'opacity-40' : ''}>
              <Card className={`flex flex-wrap items-center gap-3 p-3 ${e.enabled ? '' : 'opacity-60'}`}>
                <span className="cursor-grab text-navy/40" aria-hidden><GripVertical size={18} /></span>
                <div className="min-w-0 flex-1"><p className="font-semibold">{b ? b.label : sectionLabel((e as any).section.type)}{!b && <span className="ml-2 rounded-full bg-royal/10 px-2 py-0.5 text-xs font-semibold text-royal">Custom</span>}</p>
                  <p className="truncate text-xs text-navy/55">{b ? 'Built-in section' : (e as any).section.data.heading || 'No heading'}</p></div>
                <label className="flex items-center gap-1.5 text-xs font-medium"><input type="checkbox" className="h-4 w-4 accent-royal" checked={e.enabled} onChange={(ev) => upd(e.id, { enabled: ev.target.checked })} />Enabled</label>
                <label className="flex items-center gap-1.5 text-xs"><input type="checkbox" className="h-4 w-4 accent-royal" checked={!!e.hideMobile} onChange={(ev) => upd(e.id, { hideMobile: ev.target.checked })} />Hide on mobile</label>
                <label className="flex items-center gap-1.5 text-xs"><input type="checkbox" className="h-4 w-4 accent-royal" checked={!!e.hideDesktop} onChange={(ev) => upd(e.id, { hideDesktop: ev.target.checked })} />Hide on desktop</label>
                {b?.edit && <Link href={b.edit} className={`${btnGhost} !min-h-9`}><Pencil size={14} />Edit content</Link>}
                {!b && <><button onClick={() => setEdit(e.id)} className={`${btnGhost} !min-h-9`}><Pencil size={14} />Edit</button>
                  <button aria-label="Duplicate" onClick={() => mut((l) => { const c = JSON.parse(JSON.stringify(e)); c.id = newId(); c.section.id = newId(); const n = [...l]; n.splice(i + 1, 0, c); return n; })} className={`${btnGhost} !min-h-9 !px-2.5`}><Copy size={14} /></button>
                  <button aria-label="Remove" onClick={() => setDel(e.id)} className="inline-flex min-h-9 items-center rounded-xl border border-red-200 px-2.5 text-red-600 hover:bg-red-50"><Trash2 size={14} /></button></>}
                <button aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)} className={`${btnGhost} !min-h-9 !px-2.5`}><ArrowUp size={14} /></button>
                <button aria-label="Move down" disabled={i === items.length - 1} onClick={() => move(i, 1)} className={`${btnGhost} !min-h-9 !px-2.5`}><ArrowDown size={14} /></button>
              </Card>
            </li>);
        })}
      </ul>
      <p className="mt-4 text-xs text-navy/50">Built-in sections keep their own layout; their text, images and links are edited in the linked page. Custom sections give you full control of heading, images, colours, layout, spacing, animation and buttons.</p>
      {editing && <Modal title={`Edit: ${sectionLabel(editing.section.type)}`} onClose={() => setEdit(null)} wide><SectionEditor s={editing.section} set={(s) => upd(editing.id, { section: s })} /><div className="mt-4 flex justify-end"><button onClick={() => setEdit(null)} className={btnPrimary}>Done</button></div></Modal>}
      {del && <ConfirmDialog title="Remove this section?" text="It is removed from the homepage layout when you save. Nothing else is affected." confirmLabel="Remove" onCancel={() => setDel(null)} onConfirm={() => { mut((l) => l.filter((x) => x.id !== del)); setDel(null); }} />}
      {reset && <ConfirmDialog title="Reset the homepage layout?" text="The original order and all built-in sections are restored. Custom sections you added are removed from the homepage." confirmLabel="Reset" onCancel={() => setReset(false)} onConfirm={async () => { setReset(false); await run(() => api('/api/admin/website/homepage', { method: 'DELETE' }), 'Homepage reset'); load(); }} />}
    </>
  );
}
