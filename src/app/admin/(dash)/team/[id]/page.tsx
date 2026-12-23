'use client';
import { useServices } from '@/lib/use-services';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ImagePlus, Plus, Trash2 } from 'lucide-react';
import { Card, Field, Loading, ErrorBox, inputCls, btnPrimary, btnGhost, Spin, toast } from '@/components/admin/ui';

import { SOCIALS, slugify } from '@/lib/social';
import { api } from '@/lib/client';

const blank = {
  slug: '', full_name: '', job_title: '', department: '', is_leader: false, photo_id: null as string | null,
  short_bio: '', seo_title: '', seo_description: '', photo_alt: '', seo_noindex: false, summary: '', quote: '', location: '', career_start_year: '', availability: '', languages: '', expertise: '', responsibilities: '', experience_summary: '',
  public_email: '', public_phone: '', linkedin_url: '', github_url: '', x_url: '', facebook_url: '', instagram_url: '', youtube_url: '', website_url: '', behance_url: '', dribbble_url: '',
  published: false, internal_notes: '',
  services: [] as string[],
  skills: [] as any[], experience: [] as any[], education: [] as any[], certifications: [] as any[], projects: [] as any[], milestones: [] as any[],
};
type Form = typeof blank;
const lines = (s: string) => s.split('\n').map((x) => x.trim()).filter(Boolean);
const csv = (s: string) => s.split(/[,\n]/).map((x) => x.trim()).filter(Boolean);
const num = (v: any) => (v === '' || v == null || isNaN(Number(v)) ? null : Number(v));
const str = (v: any) => (v ?? '') as string;

function fromServer(m: any): Form {
  return {
    ...blank, ...Object.fromEntries(Object.keys(blank).map((k) => [k, m[k] ?? (blank as any)[k]])),
    career_start_year: m.career_start_year ?? '', availability: m.availability ?? '',
    languages: (m.languages ?? []).join(', '), expertise: (m.expertise ?? []).join('\n'), responsibilities: (m.responsibilities ?? []).join('\n'),
    services: m.services ?? [], skills: m.skills ?? [], experience: m.experience ?? [], education: m.education ?? [], certifications: m.certifications ?? [], projects: m.projects ?? [], milestones: m.milestones ?? [],
  } as Form;
}
function toServer(f: Form) {
  const n = (v: string) => (v?.trim() ? v.trim() : null);
  const out: any = { ...f };
  for (const k of ['department', 'short_bio', 'seo_title', 'seo_description', 'photo_alt', 'summary', 'quote', 'location', 'experience_summary', 'public_email', 'public_phone', 'internal_notes', ...SOCIALS.map((s) => s.key)]) out[k] = n((f as any)[k]);
  out.career_start_year = num(f.career_start_year); out.availability = f.availability || null;
  out.languages = csv(f.languages); out.expertise = lines(f.expertise); out.responsibilities = lines(f.responsibilities);
  out.skills = f.skills.map((s) => ({ name: s.name, level: num(s.level), category: n(str(s.category)) }));
  out.experience = f.experience.map((x) => ({ role: x.role, company: n(str(x.company)), start_date: n(str(x.start_date)), end_date: n(str(x.end_date)), description: n(str(x.description)) }));
  out.education = f.education.map((x) => ({ degree: x.degree, institution: n(str(x.institution)), start_year: num(x.start_year), end_year: num(x.end_year), description: n(str(x.description)) }));
  out.certifications = f.certifications.map((x) => ({ title: x.title, issuer: n(str(x.issuer)), year: num(x.year), credential_url: n(str(x.credential_url)) }));
  out.projects = f.projects.map((x) => ({ title: x.title, description: n(str(x.description)), role_in_project: n(str(x.role_in_project)), service_slug: x.service_slug || null, project_url: n(str(x.project_url)), image_id: x.image_id || null, portfolio_id: x.portfolio_id ?? null, published: x.published !== false }));
  out.milestones = f.milestones.map((x) => ({ title: x.title, description: n(str(x.description)), date: n(str(x.date)) }));
  return out;
}

const Section = ({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) => (
  <Card className="p-5"><h2 className="font-display text-lg font-semibold">{title}</h2>{hint && <p className="mb-4 mt-0.5 text-sm text-navy/55">{hint}</p>}{!hint && <div className="mb-4" />}{children}</Card>
);
const Row = ({ onRemove, children }: { onRemove: () => void; children: React.ReactNode }) => (
  <div className="relative rounded-xl border border-line bg-mist/50 p-4 pr-12"><button type="button" aria-label="Remove" onClick={onRemove} className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-lg text-red-600 hover:bg-red-50"><Trash2 size={15} /></button><div className="grid gap-3 sm:grid-cols-2">{children}</div></div>
);
const AddBtn = ({ label, onClick }: { label: string; onClick: () => void }) => <button type="button" onClick={onClick} className={`${btnGhost} mt-3`}><Plus size={16} />{label}</button>;

export default function TeamEditor() {
  const { services: SERVICES } = useServices();
  const { id } = useParams<{ id: string }>(); const router = useRouter();
  const isNew = id === 'new';
  const [f, setF] = useState<Form>(blank); const snap = useRef(JSON.stringify(blank));
  const [loading, setLoading] = useState(!isNew); const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false); const [up, setUp] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [slugTouched, setSlugTouched] = useState(!isNew); const [slugState, setSlugState] = useState<'' | 'ok' | 'taken' | 'invalid'>('');
  const [portfolio, setPortfolio] = useState<any[]>([]);
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((o) => ({ ...o, [k]: v }));
  const upd = (k: 'skills' | 'experience' | 'education' | 'certifications' | 'projects' | 'milestones', i: number, patch: any) => setF((o) => ({ ...o, [k]: (o[k] as any[]).map((r, j) => (j === i ? { ...r, ...patch } : r)) }));
  const add = (k: 'skills' | 'experience' | 'education' | 'certifications' | 'projects' | 'milestones', row: any) => setF((o) => ({ ...o, [k]: [...(o[k] as any[]), row] }));
  const del = (k: 'skills' | 'experience' | 'education' | 'certifications' | 'projects' | 'milestones', i: number) => setF((o) => ({ ...o, [k]: (o[k] as any[]).filter((_, j) => j !== i) }));

  useEffect(() => {
    if (!isNew) api<{ item: any }>(`/api/admin/team/${id}`).then((r) => { const v = fromServer(r.item); setF(v); snap.current = JSON.stringify(v); }).catch((e) => setErr(e.message)).finally(() => setLoading(false));
    api<{ items: any[] }>('/api/admin/portfolio').then((r) => setPortfolio(r.items.filter((p) => p.published))).catch(() => {});
  }, [id, isNew]);

  const dirty = useMemo(() => JSON.stringify(f) !== snap.current, [f]);
  useEffect(() => { const h = (e: BeforeUnloadEvent) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } }; window.addEventListener('beforeunload', h); return () => window.removeEventListener('beforeunload', h); }, [dirty]);

  useEffect(() => { if (!slugTouched) set('slug', slugify(f.full_name)); }, [f.full_name, slugTouched]); // eslint-disable-line
  useEffect(() => {
    if (!f.slug) { setSlugState(''); return; }
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(f.slug)) { setSlugState('invalid'); return; }
    const t = setTimeout(() => api<{ available: boolean }>(`/api/admin/team/slug-check?slug=${encodeURIComponent(f.slug)}&exclude=${isNew ? 0 : id}`).then((r) => setSlugState(r.available ? 'ok' : 'taken')).catch(() => setSlugState('')), 350);
    return () => clearTimeout(t);
  }, [f.slug, id, isNew]);

  async function uploadImg(file: File | undefined, done: (id: string) => void) {
    if (!file) return; setUp(true);
    try { const fd = new FormData(); fd.append('file', file); const r = await api<{ id: string }>('/api/admin/upload', { method: 'POST', body: fd }); done(r.id); toast('Image uploaded'); } catch (e: any) { toast(e.message, 'err'); } finally { setUp(false); }
  }

  async function save(publish?: boolean) {
    setBusy(true); setErrors([]);
    const payload = toServer(publish === undefined ? f : { ...f, published: publish });
    try {
      if (isNew) { const r = await api<{ id: number }>('/api/admin/team', { method: 'POST', json: payload }); snap.current = JSON.stringify(f); toast('Team member created'); router.replace(`/admin/team/${r.id}`); }
      else { await api(`/api/admin/team/${id}`, { method: 'PUT', json: payload }); const v = publish === undefined ? f : { ...f, published: publish }; setF(v); snap.current = JSON.stringify(v); toast('Saved'); }
    } catch (e: any) {
      const list = e.fields ? Object.entries(e.fields).map(([k, v]) => `${k}: ${v}`) : [e.message]; setErrors(list); toast(list[0], 'err'); window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally { setBusy(false); }
  }

  if (loading) return <Loading />;
  if (err) return <ErrorBox message={err} />;
  const toggleService = (s: string) => set('services', f.services.includes(s) ? f.services.filter((x) => x !== s) : [...f.services, s]);

  return (
    <form onSubmit={(e) => { e.preventDefault(); save(); }} className="pb-28">
      <Link href="/admin/team" onClick={(e) => { if (dirty && !confirm('Discard unsaved changes?')) e.preventDefault(); }} className="mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-navy/60 hover:text-royal"><ArrowLeft size={16} />All team members</Link>
      <h1 className="font-display text-2xl font-bold">{isNew ? 'Add team member' : f.full_name || 'Edit team member'}</h1>
      {errors.length > 0 && <div role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"><p className="font-semibold">Please fix the following:</p><ul className="mt-1 list-disc pl-5">{errors.map((x) => <li key={x}>{x}</li>)}</ul></div>}

      <div className="mt-5 space-y-5">
        <Section title="Basic information">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name *"><input required value={f.full_name} onChange={(e) => set('full_name', e.target.value)} className={inputCls} /></Field>
            <Field label="Job title *"><input required value={f.job_title} onChange={(e) => set('job_title', e.target.value)} className={inputCls} placeholder="e.g. Senior Web Developer" /></Field>
            <Field label="Department"><input value={f.department} onChange={(e) => set('department', e.target.value)} className={inputCls} placeholder="e.g. Engineering" /></Field>
            <Field label="Location"><input value={f.location} onChange={(e) => set('location', e.target.value)} className={inputCls} placeholder="City, Country" /></Field>
            <Field label="Profile URL slug *" hint={slugState === 'taken' ? 'This slug is already taken.' : slugState === 'invalid' ? 'Lowercase letters, numbers and hyphens only.' : slugState === 'ok' ? 'Available.' : undefined}>
              <div className="flex items-center rounded-xl border border-line bg-white focus-within:border-royal focus-within:ring-2 focus-within:ring-royal/15"><span className="pl-3.5 text-sm text-navy/40">/team/</span><input required value={f.slug} onChange={(e) => { setSlugTouched(true); set('slug', e.target.value.toLowerCase()); }} className="w-full rounded-xl bg-transparent px-1.5 py-2.5 text-sm outline-none" /></div>
            </Field>
            <Field label="Availability"><select value={f.availability} onChange={(e) => set('availability', e.target.value)} className={inputCls}><option value="">Not shown</option><option>Available</option><option>Busy</option><option>On leave</option></select></Field>
            <Field label="Career start year" hint="Used to compute years of experience. Leave empty to hide."><input type="number" min={1960} max={2100} value={f.career_start_year} onChange={(e) => set('career_start_year', e.target.value)} className={inputCls} placeholder="e.g. 2018" /></Field>
            <Field label="Languages" hint="Comma separated"><input value={f.languages} onChange={(e) => set('languages', e.target.value)} className={inputCls} placeholder="English, Urdu" /></Field>
          </div>
          <label className="mt-4 flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={f.is_leader} onChange={(e) => set('is_leader', e.target.checked)} className="h-4 w-4 accent-royal" />Show as a leader (listed first on the website)</label>
        </Section>

        <Section title="Profile photo" hint="Shown as a 4:5 portrait card and a round avatar. PNG, JPEG or WebP, max 4 MB.">
          <div className="flex flex-wrap items-center gap-5">
            <div className="grid aspect-[4/5] w-32 place-items-center overflow-hidden rounded-2xl border border-dashed border-line bg-mist">{f.photo_id ? <img src={`/api/admin/media/${f.photo_id}`} alt="Card preview" className="h-full w-full object-cover" /> : <ImagePlus className="text-navy/30" />}</div>
            <div className="grid h-20 w-20 place-items-center overflow-hidden rounded-full border border-dashed border-line bg-mist">{f.photo_id ? <img src={`/api/admin/media/${f.photo_id}`} alt="Avatar preview" className="h-full w-full object-cover" /> : <span className="text-xl font-bold text-navy/30">{f.full_name.slice(0, 1)}</span>}</div>
            <div className="flex flex-col gap-2">
              <label className={`${btnGhost} cursor-pointer`}>{up ? <Spin /> : <ImagePlus size={16} />}{f.photo_id ? 'Replace photo' : 'Upload photo'}<input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(e) => uploadImg(e.target.files?.[0], (i) => set('photo_id', i))} /></label>
              {f.photo_id && <button type="button" onClick={() => set('photo_id', null)} className="text-left text-sm font-medium text-red-600 hover:underline">Remove photo</button>}
            </div>
          </div>
        </Section>

        <Section title="SEO (optional)" hint="Controls how this profile appears in search results and when shared.">
          <div className="grid gap-4">
            <Field label="Photo alt text" hint="Describe the photo for screen readers and search. Defaults to the member's name."><input value={f.photo_alt} maxLength={160} onChange={(e) => set('photo_alt', e.target.value)} className={inputCls} /></Field>
            <Field label="SEO title" hint="Defaults to name and job title."><input value={f.seo_title} maxLength={70} onChange={(e) => set('seo_title', e.target.value)} className={inputCls} /></Field>
            <Field label="SEO description" hint="Defaults to the short bio."><textarea rows={2} maxLength={180} value={f.seo_description} onChange={(e) => set('seo_description', e.target.value)} className={inputCls} /></Field>
            <label className="flex min-h-[42px] items-center gap-2 text-sm font-medium"><input type="checkbox" checked={!!f.seo_noindex} onChange={(e) => set('seo_noindex', e.target.checked)} className="h-4 w-4 accent-royal" />Hide this profile from search engines (noindex)</label>
          </div>
        </Section>

        <Section title="About">
          <div className="grid gap-4">
            <Field label="Short bio" hint="Shown on the team card (max 240 characters)."><textarea rows={2} maxLength={240} value={f.short_bio} onChange={(e) => set('short_bio', e.target.value)} className={inputCls} /></Field>
            <Field label="Professional summary"><textarea rows={6} value={f.summary} onChange={(e) => set('summary', e.target.value)} className={inputCls} /></Field>
            <Field label="Quote / philosophy"><input value={f.quote} onChange={(e) => set('quote', e.target.value)} className={inputCls} /></Field>
            <Field label="Experience summary" hint="One line shown in the profile quick facts, e.g. “Full-stack delivery for SaaS products”."><input value={f.experience_summary} onChange={(e) => set('experience_summary', e.target.value)} className={inputCls} /></Field>
          </div>
        </Section>

        <Section title="Services & expertise" hint="Pick the services this person works on, and list their areas of expertise.">
          <div className="flex flex-wrap gap-2">{SERVICES.map((s) => { const on = f.services.includes(s.slug); return <button type="button" key={s.slug} aria-pressed={on} onClick={() => toggleService(s.slug)} className={`rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ${on ? 'border-royal bg-royal text-white' : 'border-line bg-white text-navy hover:border-royal'}`}>{s.title}</button>; })}</div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="Areas of expertise" hint="One per line"><textarea rows={5} value={f.expertise} onChange={(e) => set('expertise', e.target.value)} className={inputCls} /></Field>
            <Field label="Responsibilities" hint="One per line"><textarea rows={5} value={f.responsibilities} onChange={(e) => set('responsibilities', e.target.value)} className={inputCls} /></Field>
          </div>
        </Section>

        <Section title="Skills" hint="Add a proficiency % only if you can stand behind it. Without a level, the skill shows as a simple tag.">
          <div className="space-y-3">{f.skills.map((s, i) => (
            <Row key={i} onRemove={() => del('skills', i)}>
              <Field label="Skill *"><input required value={s.name} onChange={(e) => upd('skills', i, { name: e.target.value })} className={inputCls} /></Field>
              <Field label="Level (0–100, optional)"><input type="number" min={0} max={100} value={s.level ?? ''} onChange={(e) => upd('skills', i, { level: e.target.value })} className={inputCls} /></Field>
              <Field label="Category (optional)"><input value={s.category ?? ''} onChange={(e) => upd('skills', i, { category: e.target.value })} className={inputCls} placeholder="e.g. Frontend" /></Field>
            </Row>))}</div>
          <AddBtn label="Add skill" onClick={() => add('skills', { name: '', level: '', category: '' })} />
        </Section>

        <Section title="Experience">
          <div className="space-y-3">{f.experience.map((x, i) => (
            <Row key={i} onRemove={() => del('experience', i)}>
              <Field label="Role *"><input required value={x.role} onChange={(e) => upd('experience', i, { role: e.target.value })} className={inputCls} /></Field>
              <Field label="Company"><input value={x.company ?? ''} onChange={(e) => upd('experience', i, { company: e.target.value })} className={inputCls} /></Field>
              <Field label="Start date"><input type="date" value={x.start_date ?? ''} onChange={(e) => upd('experience', i, { start_date: e.target.value })} className={inputCls} /></Field>
              <Field label="End date" hint="Leave empty if this is the current role."><input type="date" value={x.end_date ?? ''} onChange={(e) => upd('experience', i, { end_date: e.target.value })} className={inputCls} /></Field>
              <div className="sm:col-span-2"><Field label="Description"><textarea rows={3} value={x.description ?? ''} onChange={(e) => upd('experience', i, { description: e.target.value })} className={inputCls} /></Field></div>
            </Row>))}</div>
          <AddBtn label="Add experience" onClick={() => add('experience', { role: '', company: '', start_date: '', end_date: '', description: '' })} />
        </Section>

        <Section title="Education">
          <div className="space-y-3">{f.education.map((x, i) => (
            <Row key={i} onRemove={() => del('education', i)}>
              <Field label="Degree *"><input required value={x.degree} onChange={(e) => upd('education', i, { degree: e.target.value })} className={inputCls} /></Field>
              <Field label="Institution"><input value={x.institution ?? ''} onChange={(e) => upd('education', i, { institution: e.target.value })} className={inputCls} /></Field>
              <Field label="Start year"><input type="number" value={x.start_year ?? ''} onChange={(e) => upd('education', i, { start_year: e.target.value })} className={inputCls} /></Field>
              <Field label="End year"><input type="number" value={x.end_year ?? ''} onChange={(e) => upd('education', i, { end_year: e.target.value })} className={inputCls} /></Field>
            </Row>))}</div>
          <AddBtn label="Add education" onClick={() => add('education', { degree: '', institution: '', start_year: '', end_year: '', description: '' })} />
        </Section>

        <Section title="Certifications">
          <div className="space-y-3">{f.certifications.map((x, i) => (
            <Row key={i} onRemove={() => del('certifications', i)}>
              <Field label="Title *"><input required value={x.title} onChange={(e) => upd('certifications', i, { title: e.target.value })} className={inputCls} /></Field>
              <Field label="Issuer"><input value={x.issuer ?? ''} onChange={(e) => upd('certifications', i, { issuer: e.target.value })} className={inputCls} /></Field>
              <Field label="Year"><input type="number" value={x.year ?? ''} onChange={(e) => upd('certifications', i, { year: e.target.value })} className={inputCls} /></Field>
              <Field label="Credential URL"><input type="url" placeholder="https://…" value={x.credential_url ?? ''} onChange={(e) => upd('certifications', i, { credential_url: e.target.value })} className={inputCls} /></Field>
            </Row>))}</div>
          <AddBtn label="Add certification" onClick={() => add('certifications', { title: '', issuer: '', year: '', credential_url: '' })} />
        </Section>

        <Section title="Projects" hint="Real work this person contributed to. Link a published portfolio project to prefill it.">
          <div className="space-y-3">{f.projects.map((x, i) => (
            <Row key={i} onRemove={() => del('projects', i)}>
              {portfolio.length > 0 && <div className="sm:col-span-2"><Field label="Link to portfolio project (optional)"><select value={x.portfolio_id ?? ''} onChange={(e) => { const p = portfolio.find((q) => String(q.id) === e.target.value); upd('projects', i, p ? { portfolio_id: p.id, title: p.title, description: p.description, service_slug: p.service_slug, project_url: p.link_url ?? '', image_id: p.image_id } : { portfolio_id: null }); }} className={inputCls}><option value="">— None —</option>{portfolio.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}</select></Field></div>}
              <Field label="Project title *"><input required value={x.title} onChange={(e) => upd('projects', i, { title: e.target.value })} className={inputCls} /></Field>
              <Field label="Their role"><input value={x.role_in_project ?? ''} onChange={(e) => upd('projects', i, { role_in_project: e.target.value })} className={inputCls} placeholder="e.g. Lead developer" /></Field>
              <Field label="Service"><select value={x.service_slug ?? ''} onChange={(e) => upd('projects', i, { service_slug: e.target.value })} className={inputCls}><option value="">—</option>{SERVICES.map((s) => <option key={s.slug} value={s.slug}>{s.title}</option>)}</select></Field>
              <Field label="Project link"><input type="url" placeholder="https://…" value={x.project_url ?? ''} onChange={(e) => upd('projects', i, { project_url: e.target.value })} className={inputCls} /></Field>
              <div className="sm:col-span-2"><Field label="Description"><textarea rows={3} value={x.description ?? ''} onChange={(e) => upd('projects', i, { description: e.target.value })} className={inputCls} /></Field></div>
              <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
                <div className="h-14 w-24 overflow-hidden rounded-lg bg-white">{x.image_id ? <img src={`/api/admin/media/${x.image_id}`} alt="" className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center text-xs text-navy/30">No image</div>}</div>
                <label className={`${btnGhost} cursor-pointer !min-h-9`}><ImagePlus size={15} />Image<input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(e) => uploadImg(e.target.files?.[0], (iid) => upd('projects', i, { image_id: iid }))} /></label>
                {x.image_id && <button type="button" onClick={() => upd('projects', i, { image_id: null })} className="text-sm font-medium text-red-600 hover:underline">Remove image</button>}
                <label className="ml-auto flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={x.published !== false} onChange={(e) => upd('projects', i, { published: e.target.checked })} className="h-4 w-4 accent-royal" />Show publicly</label>
              </div>
            </Row>))}</div>
          <AddBtn label="Add project" onClick={() => add('projects', { title: '', description: '', role_in_project: '', service_slug: '', project_url: '', image_id: null, portfolio_id: null, published: true })} />
        </Section>

        <Section title="Milestones & achievements">
          <div className="space-y-3">{f.milestones.map((x, i) => (
            <Row key={i} onRemove={() => del('milestones', i)}>
              <Field label="Title *"><input required value={x.title} onChange={(e) => upd('milestones', i, { title: e.target.value })} className={inputCls} /></Field>
              <Field label="Date"><input type="date" value={x.date ?? ''} onChange={(e) => upd('milestones', i, { date: e.target.value })} className={inputCls} /></Field>
              <div className="sm:col-span-2"><Field label="Description"><textarea rows={2} value={x.description ?? ''} onChange={(e) => upd('milestones', i, { description: e.target.value })} className={inputCls} /></Field></div>
            </Row>))}</div>
          <AddBtn label="Add milestone" onClick={() => add('milestones', { title: '', description: '', date: '' })} />
        </Section>

        <Section title="Contact & social links" hint="Only filled links appear publicly. Links must start with http:// or https://.">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Public email"><input type="email" value={f.public_email} onChange={(e) => set('public_email', e.target.value)} className={inputCls} /></Field>
            <Field label="Public phone"><input value={f.public_phone} onChange={(e) => set('public_phone', e.target.value)} className={inputCls} /></Field>
            {SOCIALS.map((s) => <Field key={s.key} label={s.label}><input type="url" placeholder="https://…" value={(f as any)[s.key]} onChange={(e) => set(s.key as any, e.target.value)} className={inputCls} /></Field>)}
          </div>
        </Section>

        <Section title="Visibility & internal notes">
          <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={f.published} onChange={(e) => set('published', e.target.checked)} className="h-4 w-4 accent-royal" />Published (visible on the website)</label>
          <div className="mt-4"><Field label="Internal notes" hint="Private. Never shown on the website."><textarea rows={3} value={f.internal_notes} onChange={(e) => set('internal_notes', e.target.value)} className={inputCls} /></Field></div>
        </Section>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-white/95 px-4 py-3 backdrop-blur lg:left-64">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-end gap-2">
          <span className="mr-auto text-sm text-navy/55">{dirty ? 'Unsaved changes' : 'All changes saved'}</span>
          <Link href="/admin/team" className={btnGhost}>Cancel</Link>
          {!f.published && <button type="button" disabled={busy || up || slugState === 'taken'} onClick={() => save(true)} className={btnGhost}>Save & publish</button>}
          <button disabled={busy || up || slugState === 'taken' || slugState === 'invalid'} className={btnPrimary}>{busy ? <Spin /> : isNew ? 'Create member' : 'Save changes'}</button>
        </div>
      </div>
    </form>
  );
}
