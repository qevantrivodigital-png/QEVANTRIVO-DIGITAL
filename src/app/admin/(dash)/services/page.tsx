'use client';
import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Bot, EyeOff, GripVertical, Home, Menu, Pencil, Plus, Trash2, X } from 'lucide-react';
import { PageHeader, Card, useData, Loading, ErrorBox, Empty, Modal, Field, inputCls, btnPrimary, btnGhost, run, Spin, ConfirmDialog, toast } from '@/components/admin/ui';
import { ImageField } from '@/components/admin/ImageField';
import { api } from '@/lib/client';
import { slugify } from '@/lib/cms-shared';

type F = any;
const lines = (v: string[]) => (v ?? []).join('\n');
const toList = (v: string) => v.split('\n').map((x) => x.trim()).filter(Boolean);
const blank = (): F => ({ slug: '', title: '', description: '', category: 'General', long_description: '', features: '', benefits: '', technologies: '', pricing_note: '', delivery_timeline: '', image_id: null, faq: [], cta_label: '', cta_href: '', visible: false, show_on_home: true, in_navigation: true, ai_enabled: true, ai_requirements: '', ai_questions: '', sort_order: 100, seo_title: '', seo_description: '', seo_keywords: '', seo_noindex: false, related_projects: [] });
const fromRow = (s: any): F => ({ ...s, features: lines(s.features), benefits: lines(s.benefits), technologies: lines(s.technologies), ai_questions: lines(s.ai_questions), seo_title: s.seo_title ?? '', seo_description: s.seo_description ?? '', seo_keywords: s.seo_keywords ?? '', related_projects: s.related_projects ?? [], faq: s.faq ?? [] });

function Check({ label, v, on }: { label: string; v: boolean; on: (b: boolean) => void }) {
  return <label className="flex min-h-[40px] items-center gap-2 text-sm font-medium"><input type="checkbox" className="h-4 w-4 accent-royal" checked={v} onChange={(e) => on(e.target.checked)} />{label}</label>;
}

function Editor({ svc, categories, projects, onClose, onSaved }: { svc: any | null; categories: string[]; projects: any[]; onClose: () => void; onSaved: () => void }) {
  const isNew = !svc; const [f, setF] = useState<F>(svc ? fromRow(svc) : blank()); const [touched, setTouched] = useState(false); const [busy, setBusy] = useState(false); const [tab, setTab] = useState<'basic' | 'content' | 'ai' | 'seo'>('basic');
  const set = (p: Partial<F>) => setF((x: F) => ({ ...x, ...p }));
  async function save(e: React.FormEvent) {
    e.preventDefault(); setBusy(true);
    const payload = { ...f, features: toList(f.features), benefits: toList(f.benefits), technologies: toList(f.technologies), ai_questions: toList(f.ai_questions), sort_order: Number(f.sort_order) || 0, faq: f.faq.filter((q: any) => q.q.trim() && q.a.trim()) };
    delete payload.builtin; delete payload.created_at; delete payload.updated_at; delete payload.inquiries; if (!isNew) delete payload.slug;
    const r = await run(() => api(isNew ? '/api/admin/services' : `/api/admin/services/${svc.slug}`, { method: isNew ? 'POST' : 'PATCH', json: payload }), isNew ? 'Service created' : 'Service saved');
    setBusy(false); if (r) { onSaved(); onClose(); }
  }
  return (
    <Modal title={isNew ? 'Add service' : `Edit: ${svc.title}`} onClose={onClose} wide>
      <form onSubmit={save} className="space-y-4">
        <div role="tablist" className="flex flex-wrap gap-1 rounded-lg bg-mist p-1">{([['basic', 'Basics'], ['content', 'Page content'], ['ai', 'AI assistant'], ['seo', 'SEO']] as const).map(([k, l]) => <button type="button" key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`rounded-md px-3 py-2 text-sm font-semibold ${tab === k ? 'bg-white text-royal shadow-sm' : 'text-navy/60'}`}>{l}</button>)}</div>
        {tab === 'basic' && (<div className="grid gap-4 sm:grid-cols-2">
          <Field label="Service name *"><input required maxLength={80} value={f.title} onChange={(e) => set({ title: e.target.value, ...(isNew && !touched ? { slug: slugify(e.target.value) } : {}) })} className={inputCls} /></Field>
          <Field label="URL slug *" hint={isNew ? `Public address: /services/${f.slug || '…'}` : 'The URL cannot be changed after creation.'}><input required disabled={!isNew} value={f.slug} onChange={(e) => { setTouched(true); set({ slug: e.target.value.toLowerCase() }); }} className={inputCls} /></Field>
          <Field label="Category" hint="Type a new category to create it."><input list="svc-cats" maxLength={60} value={f.category} onChange={(e) => set({ category: e.target.value })} className={inputCls} /><datalist id="svc-cats">{categories.map((c) => <option key={c} value={c} />)}</datalist></Field>
          <Field label="Display order" hint="Lower numbers appear first."><input type="number" min={0} max={1000} value={f.sort_order} onChange={(e) => set({ sort_order: e.target.value })} className={inputCls} /></Field>
          <div className="sm:col-span-2"><Field label="Short description *" hint="10–600 characters. Shown on cards and in search results."><textarea required rows={2} maxLength={600} value={f.description} onChange={(e) => set({ description: e.target.value })} className={inputCls} /></Field></div>
          <div className="sm:col-span-2"><ImageField label="Service image" value={f.image_id} onChange={(id) => set({ image_id: id ?? null })} /></div>
          <fieldset className="rounded-lg border border-line p-3 sm:col-span-2"><legend className="px-1 text-sm font-medium">Where it appears</legend>
            <div className="grid gap-1 sm:grid-cols-3"><Check label="Published (public)" v={f.visible} on={(v) => set({ visible: v })} /><Check label="Show on homepage" v={f.show_on_home} on={(v) => set({ show_on_home: v })} /><Check label="Show in navigation" v={f.in_navigation} on={(v) => set({ in_navigation: v })} /></div></fieldset>
        </div>)}
        {tab === 'content' && (<div className="space-y-4">
          <Field label="Complete description" hint="Separate paragraphs with a blank line."><textarea rows={6} maxLength={8000} value={f.long_description} onChange={(e) => set({ long_description: e.target.value })} className={inputCls} /></Field>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Features" hint="One per line. Use “Title: details”."><textarea rows={6} value={f.features} onChange={(e) => set({ features: e.target.value })} className={inputCls} /></Field>
            <Field label="Benefits" hint="One per line."><textarea rows={6} value={f.benefits} onChange={(e) => set({ benefits: e.target.value })} className={inputCls} /></Field>
            <Field label="Technologies" hint="One per line."><textarea rows={6} value={f.technologies} onChange={(e) => set({ technologies: e.target.value })} className={inputCls} /></Field></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Pricing" hint="Free text, e.g. “Custom quote after discovery”. Real plans are managed in Pricing Plans."><input maxLength={300} value={f.pricing_note} onChange={(e) => set({ pricing_note: e.target.value })} className={inputCls} /></Field>
            <Field label="Delivery timeline"><input maxLength={120} value={f.delivery_timeline} onChange={(e) => set({ delivery_timeline: e.target.value })} className={inputCls} placeholder="e.g. 4–8 weeks" /></Field>
            <Field label="Call-to-action label"><input maxLength={40} value={f.cta_label} onChange={(e) => set({ cta_label: e.target.value })} className={inputCls} /></Field>
            <Field label="Call-to-action link"><input maxLength={300} value={f.cta_href} onChange={(e) => set({ cta_href: e.target.value })} className={inputCls} placeholder="/#contact" /></Field></div>
          <div><p className="mb-2 text-sm font-medium">FAQ</p>{f.faq.map((q: any, i: number) => (
            <div key={i} className="mb-2 grid gap-2 rounded-lg border border-line p-3"><div className="flex gap-2"><input aria-label="Question" placeholder="Question" maxLength={200} value={q.q} onChange={(e) => set({ faq: f.faq.map((x: any, j: number) => (j === i ? { ...x, q: e.target.value } : x)) })} className={inputCls} /><button type="button" aria-label="Remove FAQ" onClick={() => set({ faq: f.faq.filter((_: any, j: number) => j !== i) })} className={`${btnGhost} !min-h-9 !px-2.5`}><X size={15} /></button></div>
              <textarea aria-label="Answer" placeholder="Answer" rows={2} maxLength={1000} value={q.a} onChange={(e) => set({ faq: f.faq.map((x: any, j: number) => (j === i ? { ...x, a: e.target.value } : x)) })} className={inputCls} /></div>))}
            <button type="button" disabled={f.faq.length >= 20} onClick={() => set({ faq: [...f.faq, { q: '', a: '' }] })} className={`${btnGhost} !min-h-9`}><Plus size={15} />Add question</button></div>
          <Field label="Related projects" hint="Showcase projects shown on this service page (up to 12). If none are chosen, projects in this category are shown."><select multiple size={5} value={f.related_projects.map(String)} onChange={(e) => set({ related_projects: Array.from(e.target.selectedOptions).map((o) => Number(o.value)).slice(0, 12) })} className={inputCls}>{projects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}</select></Field>
        </div>)}
        {tab === 'ai' && (<div className="space-y-4">
          <p className="rounded-lg bg-royal/5 p-3 text-xs text-navy/70">The assistant only uses information you enter for this service. It never invents prices, delivery dates or offers.</p>
          <Check label="AI assistant may recommend this service" v={f.ai_enabled} on={(v) => set({ ai_enabled: v })} />
          <Field label="Client requirements this service matches" hint="Plain language, e.g. “needs an online store or booking website”."><textarea rows={3} maxLength={600} value={f.ai_requirements} onChange={(e) => set({ ai_requirements: e.target.value })} className={inputCls} /></Field>
          <Field label="Related questions" hint="One per line. Used as suggested prompts for this service."><textarea rows={4} value={f.ai_questions} onChange={(e) => set({ ai_questions: e.target.value })} className={inputCls} /></Field>
          <p className="text-xs text-navy/55">Pricing packages and offers for this service come from Pricing Plans and Offers (choose this service there). Registration goes to the standard project inquiry form.</p>
        </div>)}
        {tab === 'seo' && (<div className="grid gap-4 sm:grid-cols-2">
          <Field label="SEO title" hint={`${f.seo_title.length}/70`}><input maxLength={70} value={f.seo_title} onChange={(e) => set({ seo_title: e.target.value })} className={inputCls} /></Field>
          <Field label="SEO keywords" hint="Comma separated."><input maxLength={300} value={f.seo_keywords} onChange={(e) => set({ seo_keywords: e.target.value })} className={inputCls} /></Field>
          <div className="sm:col-span-2"><Field label="SEO description" hint={`${f.seo_description.length}/180`}><textarea rows={2} maxLength={180} value={f.seo_description} onChange={(e) => set({ seo_description: e.target.value })} className={inputCls} /></Field></div>
          <Check label="Hide from search engines (noindex)" v={f.seo_noindex} on={(v) => set({ seo_noindex: v })} />
        </div>)}
        <div className="flex justify-end gap-2 border-t border-line pt-4"><button type="button" onClick={onClose} className={btnGhost}>Cancel</button><button disabled={busy} className={btnPrimary}>{busy ? <Spin /> : isNew ? 'Create service' : 'Save changes'}</button></div>
      </form>
    </Modal>
  );
}

export default function ServicesPage() {
  const { data, loading, error, reload } = useData<any>('/api/admin/services');
  const [edit, setEdit] = useState<any>(undefined); const [del, setDel] = useState<any>(null); const [projects, setProjects] = useState<any[]>([]); const [drag, setDrag] = useState<string | null>(null);
  useEffect(() => { api<any>('/api/admin/showcase').then((r) => setProjects(r.items ?? [])).catch(() => {}); }, []);
  async function reorder(order: string[]) { await run(() => api('/api/admin/services/reorder', { method: 'POST', json: { order } }), 'Order saved'); reload(); }
  const move = (i: number, d: number) => { const o = data.items.map((s: any) => s.slug); [o[i], o[i + d]] = [o[i + d], o[i]]; reorder(o); };
  const dropOn = (t: string) => { if (!drag || drag === t) return; const o = data.items.map((s: any) => s.slug); const a = o.indexOf(drag); o.splice(a, 1); o.splice(o.indexOf(t), 0, drag); setDrag(null); reorder(o); };
  return (
    <>
      <PageHeader title="Services" subtitle="Create and manage every service you offer. Published services appear on the website, in navigation, the contact form, pricing and the AI assistant." actions={<button className={btnPrimary} onClick={() => setEdit(null)}><Plus size={16} />Add service</button>} />
      {loading && !data ? <Loading /> : error ? <ErrorBox message={error} retry={reload} /> : data.items.length === 0 ? <Empty title="No services" text="Add your first service." /> : (
        <ul className="space-y-3">{data.items.map((s: any, i: number) => (
          <li key={s.slug} draggable onDragStart={() => setDrag(s.slug)} onDragOver={(e) => e.preventDefault()} onDrop={() => dropOn(s.slug)} onDragEnd={() => setDrag(null)} className={drag === s.slug ? 'opacity-40' : ''}>
            <Card className="flex flex-wrap items-center gap-3 p-4">
              <span className="cursor-grab text-navy/40" aria-hidden title="Drag to reorder"><GripVertical size={18} /></span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2"><span className="font-semibold">{s.title}</span>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${s.visible ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>{s.visible ? 'Published' : 'Unpublished'}</span>
                  {s.builtin && <span className="rounded-full bg-royal/10 px-2.5 py-0.5 text-xs font-semibold text-royal">Built-in</span>}<span className="rounded-full bg-mist px-2.5 py-0.5 text-xs text-navy/60">{s.category}</span></div>
                <p className="mt-0.5 line-clamp-1 text-xs text-navy/55">/services/{s.slug} · {s.inquiries} inquiries</p>
                <p className="mt-1 flex flex-wrap gap-3 text-xs text-navy/55">{s.show_on_home && <span className="inline-flex items-center gap-1"><Home size={12} />Homepage</span>}{s.in_navigation && <span className="inline-flex items-center gap-1"><Menu size={12} />Navigation</span>}{s.ai_enabled && <span className="inline-flex items-center gap-1"><Bot size={12} />AI</span>}{!s.visible && <span className="inline-flex items-center gap-1"><EyeOff size={12} />Hidden</span>}</p>
              </div>
              <div className="flex items-center gap-1.5">
                <button aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)} className={`${btnGhost} !min-h-9 !px-2.5`}><ArrowUp size={15} /></button>
                <button aria-label="Move down" disabled={i === data.items.length - 1} onClick={() => move(i, 1)} className={`${btnGhost} !min-h-9 !px-2.5`}><ArrowDown size={15} /></button>
                <button aria-label={`Edit ${s.title}`} onClick={() => setEdit(s)} className={`${btnGhost} !min-h-9`}><Pencil size={15} />Edit</button>
                {!s.builtin && <button aria-label={`Delete ${s.title}`} onClick={() => setDel(s)} className="inline-flex min-h-9 items-center rounded-xl border border-red-200 px-2.5 text-red-600 hover:bg-red-50"><Trash2 size={15} /></button>}
              </div>
            </Card>
          </li>))}</ul>)}
      {edit !== undefined && data && <Editor svc={edit} categories={data.categories} projects={projects} onClose={() => setEdit(undefined)} onSaved={reload} />}
      {del && <ConfirmDialog title="Delete this service?" text={`"${del.title}" will be removed permanently along with its menu links. If it is used by inquiries, pricing, offers, projects or team profiles, deletion is blocked and you should unpublish it instead.`} confirmLabel="Delete service" onCancel={() => setDel(null)} onConfirm={async () => { const x = del; setDel(null); const r = await run(() => api(`/api/admin/services/${x.slug}`, { method: 'DELETE' }), 'Service deleted'); if (r !== undefined) reload(); }} />}
    </>
  );
}
