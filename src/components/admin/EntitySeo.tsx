'use client';
import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, ExternalLink, RotateCcw, Search } from 'lucide-react';
import { Card, useData, ErrorBox, Skeleton, Field, inputCls, btnPrimary, btnGhost, run } from '@/components/admin/ui';
import { api } from '@/lib/client';

type Entry = { title?: string; description?: string; canonical?: string; og_title?: string; og_description?: string; og_image_id?: string; noindex?: boolean };
type Item = { type: 'service' | 'team' | 'project' | 'page'; id: string; name: string; path: string; live: boolean; status: string; own_title: string; own_description: string; own_noindex: boolean; entry: Entry };

const TABS: { key: 'all' | Item['type']; label: string }[] = [{ key: 'all', label: 'All' }, { key: 'service', label: 'Services' }, { key: 'team', label: 'Team' }, { key: 'project', label: 'Projects' }, { key: 'page', label: 'Pages' }];
const TYPE_LABEL: Record<Item['type'], string> = { service: 'Service', team: 'Team', project: 'Project', page: 'Page' };

const Count = ({ v = '', max, ideal }: { v?: string; max: number; ideal?: [number, number] }) => {
  const n = v.length; const ok = ideal ? n >= ideal[0] && n <= ideal[1] : n > 0;
  return <span className={`text-xs ${n > max ? 'text-red-500' : ok ? 'text-emerald-600' : 'text-navy/45'}`}>{n}/{max}{ideal && n > 0 && !ok ? ` · aim for ${ideal[0]}–${ideal[1]}` : ''}</span>;
};
const Chip = ({ tone, children }: { tone: 'blue' | 'amber' | 'slate' | 'red'; children: string }) => <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${{ blue: 'bg-royal/10 text-royal', amber: 'bg-amber-50 text-amber-700', slate: 'bg-slate-100 text-slate-600', red: 'bg-red-50 text-red-700' }[tone]}`}>{children}</span>;

function Editor({ item, site, onSaved }: { item: Item; site: string; onSaved: () => void }) {
  const [e, setE] = useState<Entry>(item.entry || {}); const [busy, setBusy] = useState(false);
  const set = (k: keyof Entry, v: any) => setE((s) => ({ ...s, [k]: v }));
  const url = `/api/admin/seo-pages/${item.type}/${encodeURIComponent(item.id)}`;
  const title = e.title || item.own_title || item.name; const desc = e.description || item.own_description || 'No description set: the page builds one automatically from its content.';
  async function save(payload: Entry, msg: string) { setBusy(true); const r = await run(() => api(url, { method: 'PUT', json: payload }), msg); setBusy(false); if (r) { if (payload === RESET) setE({}); onSaved(); } }
  return (
    <div className="border-t border-line bg-mist/40 p-4 sm:p-5">
      <div className="mb-5 rounded-lg border border-line bg-white p-4">
        <p className="text-xs font-medium uppercase tracking-wide text-navy/45">Search preview</p>
        <p className="mt-1 truncate text-sm text-navy/55">{(site || 'https://your-site').replace(/\/$/, '')}{item.path}</p>
        <p className="truncate text-lg text-royal">{title}</p><p className="line-clamp-2 text-sm text-navy/65">{desc}</p>
      </div>
      <p className="mb-4 text-xs text-navy/55">Leave a field empty to keep what this page already uses{item.own_title || item.own_description ? ` (its own SEO fields: ${[item.own_title && 'title', item.own_description && 'description'].filter(Boolean).join(' and ')})` : ' (automatic defaults)'}.</p>
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Meta title"><><input className={inputCls} maxLength={70} value={e.title || ''} onChange={(x) => set('title', x.target.value)} /><Count v={e.title} max={70} ideal={[30, 60]} /></></Field>
        <Field label="Canonical URL" hint="Full URL or a path like /services/web-development"><input className={inputCls} value={e.canonical || ''} onChange={(x) => set('canonical', x.target.value)} /></Field>
        <div className="md:col-span-2"><Field label="Meta description"><><textarea rows={2} className={inputCls} maxLength={180} value={e.description || ''} onChange={(x) => set('description', x.target.value)} /><Count v={e.description} max={180} ideal={[120, 160]} /></></Field></div>
        <Field label="Open Graph title" hint="Shown when the link is shared on WhatsApp, Facebook, LinkedIn"><input className={inputCls} maxLength={90} value={e.og_title || ''} onChange={(x) => set('og_title', x.target.value)} /></Field>
        <Field label="Open Graph image ID" hint="Paste a media ID from the Media Library"><input className={inputCls} value={e.og_image_id || ''} onChange={(x) => set('og_image_id', x.target.value)} placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx" /></Field>
        <div className="md:col-span-2"><Field label="Open Graph description"><textarea rows={2} className={inputCls} maxLength={200} value={e.og_description || ''} onChange={(x) => set('og_description', x.target.value)} /></Field></div>
        <label className="flex items-center gap-2 text-sm md:col-span-2"><input type="checkbox" checked={!!e.noindex} onChange={(x) => set('noindex', x.target.checked)} />Hide from search engines (noindex). The page is also removed from the sitemap.</label>
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <button className={btnPrimary} disabled={busy} onClick={() => save(e, 'SEO saved')}>{busy ? 'Saving…' : 'Save SEO'}</button>
        <button className={btnGhost} disabled={busy} onClick={() => save(RESET, 'SEO reset to defaults')}><RotateCcw size={15} />Reset to defaults</button>
        <a href={item.path} target="_blank" rel="noopener noreferrer" className="ml-auto inline-flex items-center gap-1 text-sm font-medium text-royal hover:text-electric">View page<ExternalLink size={14} /></a>
      </div>
    </div>
  );
}
const RESET: Entry = {};

/** One place to manage SEO for every record that has its own URL: services, team profiles, projects and custom pages. */
export function EntitySeo() {
  const { data, error, reload } = useData<{ items: Item[]; site: string | null }>('/api/admin/seo-pages');
  const [tab, setTab] = useState<(typeof TABS)[number]['key']>('all'); const [q, setQ] = useState(''); const [open, setOpen] = useState<string | null>(null);
  const items = useMemo(() => (data?.items ?? []).filter((i) => (tab === 'all' || i.type === tab) && (!q || `${i.name} ${i.path}`.toLowerCase().includes(q.toLowerCase()))), [data, tab, q]);
  if (error) return <ErrorBox message={error} retry={reload} />;
  if (!data) return <Skeleton className="h-64" />;
  return (
    <section className="mt-10">
      <h2 className="text-xl font-semibold">Services, team, projects &amp; pages</h2>
      <p className="mb-4 mt-1 text-sm text-navy/55">Every page with its own URL appears here automatically, including new ones you create later. Edit the full SEO of any of them in one place.</p>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {TABS.map((t) => <button key={t.key} onClick={() => setTab(t.key)} className={`rounded-full px-3.5 py-1.5 text-sm font-medium ${tab === t.key ? 'bg-royal text-white' : 'border border-line bg-white text-navy/70 hover:border-royal'}`}>{t.label} <span className="opacity-70">{t.key === 'all' ? data.items.length : data.items.filter((i) => i.type === t.key).length}</span></button>)}
        <div className="relative ml-auto w-full sm:w-64"><Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-navy/40" /><input className={`${inputCls} pl-9`} placeholder="Search pages" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      </div>
      <Card className="divide-y divide-line overflow-hidden p-0">
        {items.length === 0 && <p className="p-6 text-sm text-navy/55">No pages match.</p>}
        {items.map((i) => { const k = `${i.type}:${i.id}`; const custom = Object.values(i.entry || {}).some(Boolean); const noindex = i.entry?.noindex || i.own_noindex; const isOpen = open === k; return (
          <div key={k}>
            <button className="flex w-full flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 text-left hover:bg-mist/60 sm:px-5" onClick={() => setOpen(isOpen ? null : k)} aria-expanded={isOpen}>
              <span className="min-w-0 flex-1"><span className="block truncate font-medium">{i.name}</span><span className="block truncate text-xs text-navy/50">{i.path}</span></span>
              <Chip tone="slate">{TYPE_LABEL[i.type]}</Chip>
              {!i.live && <Chip tone="amber">{i.status}</Chip>}
              {custom && <Chip tone="blue">Custom SEO</Chip>}
              {noindex && <Chip tone="red">Noindex</Chip>}
              {isOpen ? <ChevronUp size={18} className="text-navy/45" /> : <ChevronDown size={18} className="text-navy/45" />}
            </button>
            {isOpen && <Editor item={i} site={data.site || ''} onSaved={reload} />}
          </div>); })}
      </Card>
    </section>
  );
}
