'use client';
import { useEffect, useState } from 'react';
import { CheckCircle2, ExternalLink } from 'lucide-react';
import { PageHeader, Card, useData, ErrorBox, Skeleton, Field, inputCls, btnPrimary, run } from '@/components/admin/ui';
import { api } from '@/lib/client';
import { EntitySeo } from '@/components/admin/EntitySeo';

const Count = ({ v = '', max, ideal }: { v?: string; max: number; ideal?: [number, number] }) => {
  const n = v.length; const ok = ideal ? n >= ideal[0] && n <= ideal[1] : n > 0;
  return <span className={`text-xs ${n > max ? 'text-red-400' : ok ? 'text-emerald-400' : 'text-[#71717a]'}`}>{n}/{max}{ideal && n > 0 && !ok ? ` · aim for ${ideal[0]}–${ideal[1]}` : ''}</span>;
};

export default function Seo() {
  const { data, error, reload } = useData<any>('/api/admin/seo'); const [f, setF] = useState<Record<string, any>>({}); const [saving, setSaving] = useState(false);
  useEffect(() => { if (data) setF(data.seo || {}); }, [data]);
  if (error) return <ErrorBox message={error} retry={reload} />;
  if (!data) return <Skeleton className="h-96" />;
  const set = (k: string, field: string, v: any) => setF((s) => ({ ...s, [k]: { ...(s[k] || {}), [field]: v } }));
  async function save() { setSaving(true); await run(() => api('/api/admin/seo', { method: 'PUT', json: f }), 'SEO settings saved'); setSaving(false); reload(); }
  return (
    <>
      <PageHeader title="SEO Management" subtitle="Leave a field empty to keep the page's built-in default. Changes apply to the public page metadata." actions={<button className={btnPrimary} disabled={saving} onClick={save}>{saving ? 'Saving…' : 'Save changes'}</button>} />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Card className="p-5"><p className="text-sm text-[#a1a1aa]">Sitemap URLs</p><p className="mt-1 text-2xl font-semibold">{data.sitemap.urls}</p><a href="/sitemap.xml" target="_blank" className="mt-1 inline-flex items-center gap-1 text-xs text-royal">/sitemap.xml <ExternalLink size={12} /></a></Card>
        <Card className="p-5"><p className="text-sm text-[#a1a1aa]">Published projects / team</p><p className="mt-1 text-2xl font-semibold">{data.sitemap.projects} / {data.sitemap.team}</p><p className="text-xs text-[#71717a]">Included automatically</p></Card>
        <Card className="p-5"><p className="text-sm text-[#a1a1aa]">robots.txt</p><p className="mt-1 flex items-center gap-1.5 text-sm font-medium text-emerald-400"><CheckCircle2 size={16} />Active</p><a href="/robots.txt" target="_blank" className="mt-1 inline-flex items-center gap-1 text-xs text-royal">/robots.txt <ExternalLink size={12} /></a></Card>
      </div>
      <div className="space-y-6">
        {data.pages.map((p: any) => { const e = f[p.key] || {}; return (
          <Card key={p.key} className="p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between"><h2 className="font-semibold">{p.label} <span className="ml-2 text-xs font-normal text-[#71717a]">{p.path}</span></h2></div>
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Meta title"><><input className={inputCls} maxLength={70} value={e.title || ''} onChange={(x) => set(p.key, 'title', x.target.value)} /><Count v={e.title} max={70} ideal={[30, 60]} /></></Field>
              <Field label="Canonical URL" hint="Full URL or a path like /projects"><input className={inputCls} value={e.canonical || ''} onChange={(x) => set(p.key, 'canonical', x.target.value)} /></Field>
              <div className="md:col-span-2"><Field label="Meta description"><><textarea rows={2} className={inputCls} maxLength={180} value={e.description || ''} onChange={(x) => set(p.key, 'description', x.target.value)} /><Count v={e.description} max={180} ideal={[70, 160]} /></></Field></div>
              <Field label="Open Graph title"><input className={inputCls} maxLength={90} value={e.og_title || ''} onChange={(x) => set(p.key, 'og_title', x.target.value)} /></Field>
              <Field label="Open Graph image ID" hint="Paste a media ID from the Media Library (published images only)"><input className={inputCls} value={e.og_image_id || ''} onChange={(x) => set(p.key, 'og_image_id', x.target.value)} /></Field>
              <div className="md:col-span-2"><Field label="Open Graph description"><textarea rows={2} className={inputCls} maxLength={200} value={e.og_description || ''} onChange={(x) => set(p.key, 'og_description', x.target.value)} /></Field></div>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!e.noindex} onChange={(x) => set(p.key, 'noindex', x.target.checked)} />Hide from search engines (noindex)</label>
            </div>
          </Card>); })}
      </div>
      <EntitySeo />
    </>
  );
}
