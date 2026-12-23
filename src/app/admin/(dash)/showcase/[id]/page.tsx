'use client';
import { useServices } from '@/lib/use-services';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ImagePlus, Plus, Trash2 } from 'lucide-react';
import { Card, Field, Loading, ErrorBox, inputCls, btnPrimary, btnGhost, Spin, toast } from '@/components/admin/ui';

import { slugify } from '@/lib/social';
import { FEATURE_ICONS } from '@/lib/showcase-icons';
import { api } from '@/lib/client';

const LISTS = ['languages', 'frontend', 'backend', 'databases', 'frameworks', 'integrations', 'dev_tools', 'security_measures', 'stages', 'milestones', 'benefits'] as const;
const LIST_LABEL: Record<string, string> = { languages: 'Programming languages', frontend: 'Frontend technologies', backend: 'Backend technologies', databases: 'Database technologies', frameworks: 'Frameworks & libraries', integrations: 'Third-party integrations', dev_tools: 'Development tools', security_measures: 'Security measures', stages: 'Development stages', milestones: 'Expected milestones', benefits: 'What the client receives (only what is really included)' };
const blank: any = {
  slug: '', title: '', short_description: '', description: '', category: 'web-development', project_type: '', featured: false, status: 'draft',
  cover_image_id: null, thumb_image_id: null, logo_image_id: null, video_url: '', demo_url: '', case_study_url: '', hosting: '',
  delivery_days: '', complexity: '', testing_process: '', deployment_process: '', support_details: '', maintenance_available: false, support_days: '', responsive: false,
  starting_price: '', currency: 'USD', seo_title: '', seo_description: '', seo_keywords: '', seo_canonical: '', seo_og_image_id: null as string | null, seo_noindex: false, features: [], gallery: [],
  ...Object.fromEntries(LISTS.map((k) => [k, ''])),
};
const lines = (s: string) => s.split('\n').map((x) => x.trim()).filter(Boolean);
const num = (v: any) => (v === '' || v == null || isNaN(Number(v)) ? null : Number(v));
const nn = (v: any) => (typeof v === 'string' && v.trim() ? v.trim() : null);

function fromServer(m: any) {
  const o: any = { ...blank };
  for (const k of Object.keys(blank)) if (m[k] != null) o[k] = m[k];
  for (const k of LISTS) o[k] = (m[k] ?? []).join('\n');
  o.features = m.features ?? []; o.gallery = m.gallery ?? [];
  return o;
}
function toServer(f: any) {
  const o: any = { ...f };
  for (const k of ['project_type', 'video_url', 'demo_url', 'case_study_url', 'hosting', 'testing_process', 'deployment_process', 'support_details', 'seo_title', 'seo_description', 'seo_keywords', 'seo_canonical']) o[k] = nn(f[k]);
  for (const k of LISTS) o[k] = lines(f[k]);
  o.delivery_days = num(f.delivery_days); o.support_days = num(f.support_days); o.starting_price = num(f.starting_price); o.complexity = f.complexity || null;
  o.features = f.features.map((x: any) => ({ title: x.title, description: nn(x.description), benefit: nn(x.benefit), icon: x.icon || null, category: nn(x.category) }));
  o.gallery = f.gallery.map((g: any) => ({ image_id: g.image_id, kind: g.kind, alt: nn(g.alt) }));
  return o;
}
const Section = ({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) => (
  <Card className="p-5"><h2 className="font-display text-lg font-semibold">{title}</h2>{hint ? <p className="mb-4 mt-0.5 text-sm text-navy/55">{hint}</p> : <div className="mb-4" />}{children}</Card>
);

function ImageField({ label, value, onChange, onBusy }: { label: string; value: string | null; onChange: (v: string | null) => void; onBusy: (b: boolean) => void }) {
  async function up(file?: File) {
    if (!file) return; onBusy(true);
    try { const fd = new FormData(); fd.append('file', file); const r = await api<{ id: string }>('/api/admin/upload', { method: 'POST', body: fd }); onChange(r.id); } catch (e: any) { toast(e.message, 'err'); } finally { onBusy(false); }
  }
  return (
    <div><span className="mb-1.5 block text-sm font-medium text-navy/80">{label}</span>
      <div className="flex items-center gap-3"><div className="grid h-20 w-32 shrink-0 place-items-center overflow-hidden rounded-xl border border-dashed border-line bg-mist">{value ? <img src={`/api/admin/media/${value}`} alt="" className="h-full w-full object-cover" /> : <ImagePlus className="text-navy/30" />}</div>
        <div className="flex flex-col gap-1.5"><label className={`${btnGhost} cursor-pointer !min-h-9`}>{value ? 'Replace' : 'Upload'}<input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(e) => up(e.target.files?.[0])} /></label>{value && <button type="button" onClick={() => onChange(null)} className="text-left text-sm font-medium text-red-600 hover:underline">Remove</button>}</div></div></div>
  );
}

export default function ShowcaseEditor() {
  const { services: SERVICES } = useServices();
  const { id } = useParams<{ id: string }>(); const router = useRouter(); const isNew = id === 'new';
  const [f, setF] = useState<any>(blank); const snap = useRef(JSON.stringify(blank));
  const [loading, setLoading] = useState(!isNew); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false); const [up, setUp] = useState(false);
  const [errors, setErrors] = useState<string[]>([]); const [slugTouched, setSlugTouched] = useState(!isNew); const [slugState, setSlugState] = useState('');
  const set = (k: string, v: any) => setF((o: any) => ({ ...o, [k]: v }));
  const updRow = (k: 'features' | 'gallery', i: number, patch: any) => setF((o: any) => ({ ...o, [k]: o[k].map((r: any, j: number) => (j === i ? { ...r, ...patch } : r)) }));
  const delRow = (k: 'features' | 'gallery', i: number) => setF((o: any) => ({ ...o, [k]: o[k].filter((_: any, j: number) => j !== i) }));

  useEffect(() => { if (!isNew) api<{ item: any }>(`/api/admin/showcase/${id}`).then((r) => { const v = fromServer(r.item); setF(v); snap.current = JSON.stringify(v); }).catch((e) => setErr(e.message)).finally(() => setLoading(false)); }, [id, isNew]);
  const dirty = useMemo(() => JSON.stringify(f) !== snap.current, [f]);
  useEffect(() => { const h = (e: BeforeUnloadEvent) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } }; window.addEventListener('beforeunload', h); return () => window.removeEventListener('beforeunload', h); }, [dirty]);
  useEffect(() => { if (!slugTouched) set('slug', slugify(f.title)); }, [f.title, slugTouched]); // eslint-disable-line
  useEffect(() => {
    if (!f.slug) { setSlugState(''); return; }
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(f.slug)) { setSlugState('invalid'); return; }
    const t = setTimeout(() => api<{ available: boolean }>(`/api/admin/showcase/slug-check?slug=${encodeURIComponent(f.slug)}&exclude=${isNew ? 0 : id}`).then((r) => setSlugState(r.available ? 'ok' : 'taken')).catch(() => setSlugState('')), 350);
    return () => clearTimeout(t);
  }, [f.slug, id, isNew]);

  async function addGallery(files: FileList | null) {
    if (!files) return; setUp(true);
    try { for (const file of Array.from(files)) { const fd = new FormData(); fd.append('file', file); const r = await api<{ id: string }>('/api/admin/upload', { method: 'POST', body: fd }); setF((o: any) => ({ ...o, gallery: [...o.gallery, { image_id: r.id, kind: 'Screenshot', alt: '' }] })); } } catch (e: any) { toast(e.message, 'err'); } finally { setUp(false); }
  }
  async function save(status?: string) {
    setBusy(true); setErrors([]);
    const next = status ? { ...f, status } : f; const payload = toServer(next);
    try {
      if (isNew) { const r = await api<{ id: number }>('/api/admin/showcase', { method: 'POST', json: payload }); snap.current = JSON.stringify(next); toast('Project created'); router.replace(`/admin/showcase/${r.id}`); }
      else { await api(`/api/admin/showcase/${id}`, { method: 'PUT', json: payload }); setF(next); snap.current = JSON.stringify(next); toast('Saved'); }
    } catch (e: any) { const list = e.fields ? Object.entries(e.fields).map(([k, v]) => `${k}: ${v}`) : [e.message]; setErrors(list); toast(list[0], 'err'); window.scrollTo({ top: 0, behavior: 'smooth' }); } finally { setBusy(false); }
  }
  if (loading) return <Loading />; if (err) return <ErrorBox message={err} />;

  return (
    <form onSubmit={(e) => { e.preventDefault(); save(); }} className="pb-28">
      <Link href="/admin/showcase" onClick={(e) => { if (dirty && !confirm('Discard unsaved changes?')) e.preventDefault(); }} className="mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-navy/60 hover:text-royal"><ArrowLeft size={16} />All projects</Link>
      <h1 className="font-display text-2xl font-bold">{isNew ? 'Add showcase project' : f.title || 'Edit project'}</h1>
      {errors.length > 0 && <div role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"><p className="font-semibold">Please fix the following:</p><ul className="mt-1 list-disc pl-5">{errors.map((x) => <li key={x}>{x}</li>)}</ul></div>}
      <div className="mt-5 space-y-5">
        <Section title="Basic information">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Project title *"><input required value={f.title} onChange={(e) => set('title', e.target.value)} className={inputCls} /></Field>
            <Field label="URL slug *" hint={slugState === 'taken' ? 'Already used.' : slugState === 'invalid' ? 'Lowercase letters, numbers and hyphens only.' : slugState === 'ok' ? 'Available.' : undefined}>
              <div className="flex items-center rounded-xl border border-line bg-white focus-within:border-royal focus-within:ring-2 focus-within:ring-royal/15"><span className="pl-3.5 text-sm text-navy/40">/projects/</span><input required value={f.slug} onChange={(e) => { setSlugTouched(true); set('slug', e.target.value.toLowerCase()); }} className="w-full rounded-xl bg-transparent px-1.5 py-2.5 text-sm outline-none" /></div></Field>
            <Field label="Category (service) *"><select value={f.category} onChange={(e) => set('category', e.target.value)} className={inputCls}>{SERVICES.map((s) => <option key={s.slug} value={s.slug}>{s.title}</option>)}</select></Field>
            <Field label="Project type" hint="e.g. E-commerce website, Mobile app, Dashboard"><input value={f.project_type} onChange={(e) => set('project_type', e.target.value)} className={inputCls} /></Field>
            <div className="sm:col-span-2"><Field label="Short description" hint="Shown on cards (max 280 characters)."><textarea rows={2} maxLength={280} value={f.short_description} onChange={(e) => set('short_description', e.target.value)} className={inputCls} /></Field></div>
            <div className="sm:col-span-2"><Field label="Full description"><textarea rows={7} value={f.description} onChange={(e) => set('description', e.target.value)} className={inputCls} /></Field></div>
            <Field label="Publication status"><select value={f.status} onChange={(e) => set('status', e.target.value)} className={inputCls}><option value="draft">Draft (private)</option><option value="published">Published</option><option value="archived">Archived</option></select></Field>
            <label className="flex items-center gap-2 self-end pb-3 text-sm font-medium"><input type="checkbox" checked={f.featured} onChange={(e) => set('featured', e.target.checked)} className="h-4 w-4 accent-royal" />Featured project</label>
          </div>
        </Section>
        <Section title="Branding & media" hint="PNG, JPEG or WebP, max 4 MB each.">
          <div className="grid gap-5 sm:grid-cols-3">
            <ImageField label="Cover image" value={f.cover_image_id} onChange={(v) => set('cover_image_id', v)} onBusy={setUp} />
            <ImageField label="Thumbnail (card)" value={f.thumb_image_id} onChange={(v) => set('thumb_image_id', v)} onBusy={setUp} />
            <ImageField label="Logo (optional)" value={f.logo_image_id} onChange={(v) => set('logo_image_id', v)} onBusy={setUp} />
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            <Field label="Video demo URL"><input type="url" placeholder="https://…" value={f.video_url} onChange={(e) => set('video_url', e.target.value)} className={inputCls} /></Field>
            <Field label="Live demo URL"><input type="url" placeholder="https://…" value={f.demo_url} onChange={(e) => set('demo_url', e.target.value)} className={inputCls} /></Field>
            <Field label="Case study URL"><input type="url" placeholder="https://…" value={f.case_study_url} onChange={(e) => set('case_study_url', e.target.value)} className={inputCls} /></Field>
          </div>
          <div className="mt-6"><div className="mb-2 flex items-center justify-between"><h3 className="text-sm font-semibold">Gallery ({f.gallery.length})</h3><label className={`${btnGhost} cursor-pointer !min-h-9`}>{up ? <Spin /> : <ImagePlus size={15} />}Add images<input type="file" multiple accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(e) => { addGallery(e.target.files); e.target.value = ''; }} /></label></div>
            <div className="grid gap-3 sm:grid-cols-2">{f.gallery.map((g: any, i: number) => (
              <div key={g.image_id + i} className="flex gap-3 rounded-xl border border-line bg-mist/50 p-3"><img src={`/api/admin/media/${g.image_id}`} alt="" className="h-20 w-28 shrink-0 rounded-lg object-cover" />
                <div className="min-w-0 flex-1 space-y-2"><select value={g.kind} onChange={(e) => updRow('gallery', i, { kind: e.target.value })} className={inputCls}>{['Screenshot', 'Desktop', 'Mobile', 'Dashboard', 'Other'].map((k) => <option key={k}>{k}</option>)}</select><input placeholder="Alt text (describe the image)" value={g.alt ?? ''} onChange={(e) => updRow('gallery', i, { alt: e.target.value })} className={inputCls} /></div>
                <button type="button" aria-label="Remove image" onClick={() => delRow('gallery', i)} className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-red-600 hover:bg-red-50"><Trash2 size={15} /></button></div>))}</div></div>
        </Section>
        <Section title="Technical specifications" hint="One item per line.">
          <div className="grid gap-4 sm:grid-cols-2">{(['languages', 'frontend', 'backend', 'databases', 'frameworks', 'integrations', 'dev_tools', 'security_measures'] as const).map((k) => <Field key={k} label={LIST_LABEL[k]}><textarea rows={3} value={f[k]} onChange={(e) => set(k, e.target.value)} className={inputCls} /></Field>)}
            <Field label="Hosting / deployment platform"><input value={f.hosting} onChange={(e) => set('hosting', e.target.value)} className={inputCls} placeholder="e.g. Vercel, AWS" /></Field></div>
        </Section>
        <Section title="Delivery" hint="Delivery time is an estimate, not a guarantee. The public page says so.">
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Estimated delivery (days)"><input type="number" min={1} value={f.delivery_days} onChange={(e) => set('delivery_days', e.target.value)} className={inputCls} /></Field>
            <Field label="Complexity"><select value={f.complexity} onChange={(e) => set('complexity', e.target.value)} className={inputCls}><option value="">Not shown</option>{['Basic', 'Standard', 'Advanced', 'Enterprise'].map((c) => <option key={c}>{c}</option>)}</select></Field>
            <Field label="Support duration (days)"><input type="number" min={0} value={f.support_days} onChange={(e) => set('support_days', e.target.value)} className={inputCls} /></Field>
            <Field label="Starting price (optional)"><input type="number" min={0} step="0.01" value={f.starting_price} onChange={(e) => set('starting_price', e.target.value)} className={inputCls} /></Field>
            <Field label="Currency"><input maxLength={3} value={f.currency} onChange={(e) => set('currency', e.target.value.toUpperCase())} className={inputCls} /></Field>
            <div className="flex flex-col justify-end gap-2 pb-2 text-sm font-medium"><label className="flex items-center gap-2"><input type="checkbox" checked={f.maintenance_available} onChange={(e) => set('maintenance_available', e.target.checked)} className="h-4 w-4 accent-royal" />Maintenance available</label><label className="flex items-center gap-2"><input type="checkbox" checked={f.responsive} onChange={(e) => set('responsive', e.target.checked)} className="h-4 w-4 accent-royal" />Responsive design</label></div>
            {(['stages', 'milestones', 'benefits'] as const).map((k) => <Field key={k} label={LIST_LABEL[k]}><textarea rows={4} value={f[k]} onChange={(e) => set(k, e.target.value)} className={inputCls} /></Field>)}
            <Field label="Testing procedure"><textarea rows={4} value={f.testing_process} onChange={(e) => set('testing_process', e.target.value)} className={inputCls} /></Field>
            <Field label="Deployment process"><textarea rows={4} value={f.deployment_process} onChange={(e) => set('deployment_process', e.target.value)} className={inputCls} /></Field>
            <div className="sm:col-span-3"><Field label="Maintenance & support details"><textarea rows={3} value={f.support_details} onChange={(e) => set('support_details', e.target.value)} className={inputCls} /></Field></div>
          </div>
        </Section>
        <Section title="Features" hint="Add as many as needed.">
          <div className="space-y-3">{f.features.map((x: any, i: number) => (
            <div key={i} className="relative grid gap-3 rounded-xl border border-line bg-mist/50 p-4 pr-12 sm:grid-cols-3">
              <button type="button" aria-label="Remove feature" onClick={() => delRow('features', i)} className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-lg text-red-600 hover:bg-red-50"><Trash2 size={15} /></button>
              <Field label="Title *"><input required value={x.title} onChange={(e) => updRow('features', i, { title: e.target.value })} className={inputCls} /></Field>
              <Field label="Icon"><select value={x.icon ?? ''} onChange={(e) => updRow('features', i, { icon: e.target.value })} className={inputCls}><option value="">Default</option>{FEATURE_ICONS.map((n) => <option key={n}>{n}</option>)}</select></Field>
              <Field label="Category"><input value={x.category ?? ''} onChange={(e) => updRow('features', i, { category: e.target.value })} className={inputCls} /></Field>
              <div className="sm:col-span-3"><Field label="Description"><textarea rows={2} value={x.description ?? ''} onChange={(e) => updRow('features', i, { description: e.target.value })} className={inputCls} /></Field></div>
              <div className="sm:col-span-3"><Field label="Benefit for the client"><input value={x.benefit ?? ''} onChange={(e) => updRow('features', i, { benefit: e.target.value })} className={inputCls} /></Field></div>
            </div>))}</div>
          <button type="button" onClick={() => set('features', [...f.features, { title: '', description: '', benefit: '', icon: '', category: '' }])} className={`${btnGhost} mt-3`}><Plus size={16} />Add feature</button>
        </Section>
        <Section title="Client statistics" hint="Client counts, completed deliveries, active projects and ratings are calculated automatically from real registrations and approved reviews. They cannot be typed in by hand."><p className="text-sm text-navy/60">Manage registrations under <b>Registrations</b> and reviews under <b>Reviews</b> in the sidebar.</p></Section>
        <Section title="SEO (optional)"><div className="grid gap-4"><Field label="SEO title" hint="Defaults to the project title."><input value={f.seo_title} maxLength={70} onChange={(e) => set('seo_title', e.target.value)} className={inputCls} /></Field><Field label="SEO description" hint="Defaults to the short description."><textarea rows={2} maxLength={180} value={f.seo_description} onChange={(e) => set('seo_description', e.target.value)} className={inputCls} /></Field><Field label="SEO keywords" hint="Comma separated. Optional; defaults to category and technologies."><input value={f.seo_keywords} maxLength={300} onChange={(e) => set('seo_keywords', e.target.value)} className={inputCls} /></Field><Field label="Canonical URL" hint="Leave empty to use this project's own page. Only set it if the same content lives elsewhere."><input value={f.seo_canonical} maxLength={300} placeholder="https://" onChange={(e) => set('seo_canonical', e.target.value)} className={inputCls} /></Field><label className="flex min-h-[42px] items-center gap-2 text-sm font-medium"><input type="checkbox" checked={!!f.seo_noindex} onChange={(e) => set('seo_noindex', e.target.checked)} className="h-4 w-4 accent-royal" />Hide this project from search engines (noindex)</label></div></Section>
      </div>
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-white/95 px-4 py-3 backdrop-blur lg:left-64"><div className="mx-auto flex max-w-5xl flex-wrap items-center justify-end gap-2">
        <span className="mr-auto text-sm text-navy/55">{dirty ? 'Unsaved changes' : 'All changes saved'}</span>
        <Link href="/admin/showcase" className={btnGhost}>Cancel</Link>
        {f.status !== 'published' && <button type="button" disabled={busy || up || slugState === 'taken'} onClick={() => save('published')} className={btnGhost}>Save & publish</button>}
        <button disabled={busy || up || slugState === 'taken' || slugState === 'invalid'} className={btnPrimary}>{busy ? <Spin /> : isNew ? 'Create project' : f.status === 'published' ? 'Save changes' : 'Save draft'}</button>
      </div></div>
    </form>
  );
}
