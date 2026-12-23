'use client';
import { useCallback, useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, CornerDownRight, GripVertical, Plus, Trash2 } from 'lucide-react';
import { PageHeader, Card, Loading, ErrorBox, inputCls, btnPrimary, btnGhost, run, Spin } from '@/components/admin/ui';
import { api } from '@/lib/client';

type N = { key: string; label: string; kind: string; ref: string; visible: boolean; new_tab: boolean; children: N[] };
const MENUS = [['header', 'Header'], ['footer', 'Footer'], ['mobile', 'Mobile navigation'], ['sidebar', 'Sidebar (on pages)']] as const;
const KINDS = [['page', 'Website page'], ['service', 'Service'], ['internal', 'Internal link'], ['external', 'External link'], ['dropdown', 'Dropdown group']] as const;
const k = () => Math.random().toString(36).slice(2, 9);
const fromApi = (r: any): N => ({ key: k(), label: r.label, kind: r.kind, ref: r.ref ?? '', visible: r.visible, new_tab: r.new_tab, children: (r.children ?? []).map(fromApi) });
const toApi = (n: N): any => ({ label: n.label, kind: n.kind, ref: n.kind === 'dropdown' ? null : n.ref, visible: n.visible, new_tab: n.new_tab, children: n.children.map(toApi) });

function Row({ n, depth, upd, del, mv, opts, first, last, dnd }: any) {
  const set = (p: Partial<N>) => upd({ ...n, ...p });
  return (
    <li className="rounded-lg border border-line bg-white p-3" draggable onDragStart={(e) => { e.stopPropagation(); dnd.start(n.key); }} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.stopPropagation(); dnd.drop(n.key); }}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="cursor-grab text-navy/40" aria-hidden><GripVertical size={16} /></span>
        <input aria-label="Menu label" placeholder="Label" maxLength={60} value={n.label} onChange={(e) => set({ label: e.target.value })} className={`${inputCls} !w-40 flex-1`} />
        <select aria-label="Link type" value={n.kind} onChange={(e) => set({ kind: e.target.value, ref: '' })} className={`${inputCls} !w-44`}>{KINDS.filter(([v]) => v !== 'dropdown' || depth < 3).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
        {n.kind === 'page' && <select aria-label="Page" value={n.ref} onChange={(e) => set({ ref: e.target.value })} className={`${inputCls} !w-48`}><option value="">Choose page…</option>{opts.pages.map((p: any) => <option key={p.slug} value={p.slug}>{p.title}{p.status !== 'published' ? ` (${p.status})` : ''}</option>)}</select>}
        {n.kind === 'service' && <select aria-label="Service" value={n.ref} onChange={(e) => set({ ref: e.target.value })} className={`${inputCls} !w-48`}><option value="">Choose service…</option>{opts.services.map((p: any) => <option key={p.slug} value={p.slug}>{p.title}</option>)}</select>}
        {(n.kind === 'internal' || n.kind === 'external') && <input aria-label="Link address" placeholder={n.kind === 'internal' ? '/path' : 'https://…'} value={n.ref} onChange={(e) => set({ ref: e.target.value })} className={`${inputCls} !w-56`} />}
        <label className="flex items-center gap-1.5 text-xs"><input type="checkbox" className="accent-royal" checked={n.visible} onChange={(e) => set({ visible: e.target.checked })} />Visible</label>
        <label className="flex items-center gap-1.5 text-xs"><input type="checkbox" className="accent-royal" checked={n.new_tab} onChange={(e) => set({ new_tab: e.target.checked })} />New tab</label>
        <button aria-label="Move up" disabled={first} onClick={() => mv(-1)} className="rounded p-1.5 hover:bg-mist disabled:opacity-30"><ArrowUp size={14} /></button>
        <button aria-label="Move down" disabled={last} onClick={() => mv(1)} className="rounded p-1.5 hover:bg-mist disabled:opacity-30"><ArrowDown size={14} /></button>
        <button aria-label="Remove item" onClick={del} className="rounded p-1.5 text-red-500 hover:bg-red-50"><Trash2 size={14} /></button>
      </div>
      {n.kind === 'dropdown' && (
        <div className="mt-3 border-l-2 border-line pl-4">
          <Tree items={n.children} depth={depth + 1} onChange={(children: N[]) => set({ children })} opts={opts} />
        </div>)}
    </li>
  );
}
function Tree({ items, depth, onChange, opts }: { items: N[]; depth: number; onChange: (i: N[]) => void; opts: any }) {
  const [drag, setDrag] = useState<string | null>(null);
  const dnd = { start: setDrag, drop: (t: string) => { if (!drag || drag === t) return; const a = items.findIndex((x) => x.key === drag), b = items.findIndex((x) => x.key === t); if (a < 0 || b < 0) return; const c = [...items]; const [m] = c.splice(a, 1); c.splice(b, 0, m); onChange(c); setDrag(null); } };
  const mv = (i: number, d: number) => { const c = [...items]; [c[i], c[i + d]] = [c[i + d], c[i]]; onChange(c); };
  return (
    <div>
      <ul className="space-y-2">{items.map((n, i) => <Row key={n.key} n={n} depth={depth} opts={opts} first={i === 0} last={i === items.length - 1} dnd={dnd} upd={(x: N) => onChange(items.map((y) => (y.key === n.key ? x : y)))} del={() => onChange(items.filter((y) => y.key !== n.key))} mv={(d: number) => mv(i, d)} />)}</ul>
      <button onClick={() => onChange([...items, { key: k(), label: '', kind: 'page', ref: '', visible: true, new_tab: false, children: [] }])} className={`${btnGhost} mt-2 !min-h-9`}>{depth > 1 ? <CornerDownRight size={15} /> : <Plus size={15} />}Add {depth > 1 ? 'sub-item' : 'menu item'}</button>
    </div>
  );
}

export default function Navigation() {
  const [menu, setMenu] = useState<string>('header'); const [items, setItems] = useState<N[] | null>(null); const [opts, setOpts] = useState<any>({ pages: [], services: [] }); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false); const [dirty, setDirty] = useState(false);
  const load = useCallback(async (m: string) => { setItems(null); setErr(''); try { const r = await api<any>(`/api/admin/website/nav?menu=${m}`); setItems(r.items.map(fromApi)); setDirty(false); } catch (e: any) { setErr(e.message); } }, []);
  useEffect(() => { load(menu); }, [menu, load]);
  useEffect(() => { api<any>('/api/admin/website/nav/options').then(setOpts).catch(() => {}); }, []);
  async function save() { setBusy(true); const r = await run(() => api('/api/admin/website/nav', { method: 'PUT', json: { menu, items: (items ?? []).map(toApi) } }), 'Navigation saved'); setBusy(false); if (r) { setDirty(false); load(menu); } }
  const change = (i: N[]) => { setItems(i); setDirty(true); };
  const go = (m: string) => { if (dirty && !confirm('Discard unsaved navigation changes?')) return; setMenu(m); };
  return (
    <>
      <PageHeader title="Navigation" subtitle="Control the links in your header, footer, mobile menu and page sidebar. The built-in header links (Home, Services, About, …) stay, and yours are added after them." actions={<button onClick={save} disabled={busy || !dirty} className={btnPrimary}>{busy ? <Spin /> : 'Save menu'}</button>} />
      <div role="tablist" className="mb-4 flex flex-wrap gap-1 rounded-lg bg-mist p-1">{MENUS.map(([v, l]) => <button key={v} role="tab" aria-selected={menu === v} onClick={() => go(v)} className={`rounded-md px-4 py-2 text-sm font-semibold ${menu === v ? 'bg-white text-royal shadow-sm' : 'text-navy/60'}`}>{l}</button>)}</div>
      <Card className="p-4">
        {err ? <ErrorBox message={err} retry={() => load(menu)} /> : !items ? <Loading /> : (<>
          {items.length === 0 && <p className="mb-3 text-sm text-navy/55">This menu has no custom items yet.{menu === 'mobile' ? ' While empty, the mobile menu shows your header items.' : ''}</p>}
          <Tree items={items} depth={1} onChange={change} opts={opts} />
          <p className="mt-4 text-xs text-navy/50">Page links disappear from the public menu automatically if the page is unpublished or archived. Drag the handle or use the arrows to reorder. Dropdowns can be nested up to three levels.</p>
        </>)}
      </Card>
    </>
  );
}
