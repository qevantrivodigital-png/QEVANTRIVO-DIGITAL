'use client';
import { Plus, X } from 'lucide-react';
import { Field, inputCls, btnGhost } from './ui';
import { ImageField } from './ImageField';
import { ANIMATIONS, BG_OPTIONS, LAYOUTS, SECTION_TYPES, SPACING, type CmsSection } from '@/lib/cms-shared';

export function SectionEditor({ s, set }: { s: CmsSection; set: (s: CmsSection) => void }) {
  const d = s.data; const meta = SECTION_TYPES.find((t) => t.type === s.type)!;
  const upd = (patch: Partial<CmsSection['data']>) => set({ ...s, data: { ...d, ...patch } });
  const sel = (label: string, key: 'bg' | 'layout' | 'spacing' | 'animation', opts: readonly (readonly [string, string])[]) => (
    <Field label={label}><select value={(d as any)[key] ?? opts[0][0]} onChange={(e) => upd({ [key]: e.target.value } as any)} className={inputCls}>{opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
  );
  const buttons = d.buttons ?? []; const items = d.items ?? [];
  return (
    <div className="space-y-4">
      {'note' in meta && meta.note && <p className="rounded-lg bg-royal/5 p-3 text-xs text-navy/70">{meta.note}</p>}
      <Field label="Heading"><input maxLength={200} value={d.heading ?? ''} onChange={(e) => upd({ heading: e.target.value })} className={inputCls} /></Field>
      <Field label="Subtitle"><input maxLength={300} value={d.subtitle ?? ''} onChange={(e) => upd({ subtitle: e.target.value })} className={inputCls} /></Field>
      {s.type !== 'html' && <Field label="Description"><textarea rows={4} maxLength={4000} value={d.description ?? ''} onChange={(e) => upd({ description: e.target.value })} className={inputCls} /></Field>}
      {['hero', 'about'].includes(s.type) && <ImageField value={d.image_id} onChange={(id) => upd({ image_id: id })} />}
      {s.type === 'html' && <Field label="HTML content" hint="Scripts, styles, iframes, forms and event handlers are removed automatically when you save and again when the page is shown."><textarea rows={10} value={d.html ?? ''} onChange={(e) => upd({ html: e.target.value })} className={`${inputCls} font-mono text-xs`} /></Field>}
      {s.type === 'video' && <Field label="Video URL" hint="YouTube, Vimeo, or a direct https .mp4/.webm file."><input value={d.video_url ?? ''} onChange={(e) => upd({ video_url: e.target.value })} className={inputCls} placeholder="https://www.youtube.com/watch?v=…" /></Field>}
      {meta.bound && s.type !== 'contact' && <Field label="Maximum items to show"><input type="number" min={1} max={24} value={d.limit ?? 6} onChange={(e) => upd({ limit: Math.min(24, Math.max(1, Number(e.target.value) || 6)) })} className={inputCls} /></Field>}
      {'items' in meta && meta.items && (
        <div><p className="mb-2 text-sm font-medium text-navy/80">{s.type === 'gallery' ? 'Images' : 'Items'}</p>
          <div className="space-y-3">{items.map((it, i) => (
            <div key={i} className="rounded-lg border border-line p-3">
              <div className="flex gap-2"><input aria-label="Item title" placeholder={s.type === 'stats' ? 'e.g. 120+' : 'Title'} maxLength={120} value={it.title} onChange={(e) => upd({ items: items.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)) })} className={inputCls} />
                <button type="button" aria-label="Remove item" onClick={() => upd({ items: items.filter((_, j) => j !== i) })} className={`${btnGhost} !min-h-9 !px-2.5`}><X size={15} /></button></div>
              <input aria-label="Item text" placeholder={s.type === 'stats' ? 'Label' : 'Text'} maxLength={600} value={it.text ?? ''} onChange={(e) => upd({ items: items.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)) })} className={`${inputCls} mt-2`} />
              {(s.type === 'gallery' || s.type === 'features' || s.type === 'tech') && <div className="mt-2"><ImageField label={s.type === 'gallery' ? 'Image' : 'Icon / image (optional)'} value={it.image_id} onChange={(id) => upd({ items: items.map((x, j) => (j === i ? { ...x, image_id: id } : x)) })} /></div>}
            </div>))}</div>
          <button type="button" disabled={items.length >= 24} onClick={() => upd({ items: [...items, { title: s.type === 'gallery' ? 'Image' : '' }] })} className={`${btnGhost} mt-2 !min-h-9`}><Plus size={15} />Add {s.type === 'gallery' ? 'image' : 'item'}</button>
        </div>)}
      {['hero', 'about', 'cta', 'features', 'services', 'pricing'].includes(s.type) && (
        <div><p className="mb-2 text-sm font-medium text-navy/80">Buttons & links</p>
          <div className="space-y-2">{buttons.map((b, i) => (
            <div key={i} className="flex gap-2"><input aria-label="Button label" placeholder="Label" maxLength={60} value={b.label} onChange={(e) => upd({ buttons: buttons.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)) })} className={inputCls} />
              <input aria-label="Button link" placeholder="/page or https://…" value={b.href} onChange={(e) => upd({ buttons: buttons.map((x, j) => (j === i ? { ...x, href: e.target.value } : x)) })} className={inputCls} />
              <button type="button" aria-label="Remove button" onClick={() => upd({ buttons: buttons.filter((_, j) => j !== i) })} className={`${btnGhost} !min-h-9 !px-2.5`}><X size={15} /></button></div>))}</div>
          <button type="button" disabled={buttons.length >= 4} onClick={() => upd({ buttons: [...buttons, { label: '', href: '' }] })} className={`${btnGhost} mt-2 !min-h-9`}><Plus size={15} />Add button</button>
        </div>)}
      <div className="grid gap-3 sm:grid-cols-2">{sel('Background', 'bg', BG_OPTIONS)}{sel('Layout', 'layout', LAYOUTS)}{sel('Spacing', 'spacing', SPACING)}{sel('Animation', 'animation', ANIMATIONS)}</div>
      <fieldset className="space-y-2 rounded-lg border border-line p-3"><legend className="px-1 text-sm font-medium text-navy/80">Visibility</legend>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-royal" checked={s.visible} onChange={(e) => set({ ...s, visible: e.target.checked })} />Show this section</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-royal" checked={!!s.hideMobile} onChange={(e) => set({ ...s, hideMobile: e.target.checked })} />Hide on mobile</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-royal" checked={!!s.hideDesktop} onChange={(e) => set({ ...s, hideDesktop: e.target.checked })} />Hide on tablet and desktop</label>
      </fieldset>
    </div>
  );
}
