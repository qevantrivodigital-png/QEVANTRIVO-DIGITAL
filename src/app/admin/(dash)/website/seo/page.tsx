'use client';
import { useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, CheckCircle2, Pencil, Plus, Trash2 } from 'lucide-react';
import { PageHeader, Card, useData, Loading, ErrorBox, Modal, Field, inputCls, btnPrimary, btnGhost, run, Spin, ConfirmDialog } from '@/components/admin/ui';
import { api } from '@/lib/client';

const TABS = ['Health report', 'Redirects', 'Robots & sitemap', 'Structured data'] as const;
export default function SeoCenter() {
  const [tab, setTab] = useState<(typeof TABS)[number]>('Health report');
  return (
    <>
      <PageHeader title="SEO Management Center" subtitle="Check metadata quality across every page and service, manage redirects, robots.txt and the sitemap. SEO tools help search engines understand the site; they cannot guarantee any ranking." actions={<Link href="/admin/seo" className={btnGhost}>Core pages SEO</Link>} />
      <div role="tablist" className="mb-4 flex flex-wrap gap-1">{TABS.map((t) => <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`rounded-lg px-3 py-1.5 text-sm font-medium ${tab === t ? 'bg-royal text-white' : 'bg-navy/10'}`}>{t}</button>)}</div>
      {tab === 'Health report' && <Report />}{tab === 'Redirects' && <Redirects />}{tab === 'Robots & sitemap' && <Tools />}{tab === 'Structured data' && <Structured />}
    </>
  );
}
function Report() {
  const { data, loading, error, reload } = useData<any>('/api/admin/seo-center/report');
  if (error) return <ErrorBox message={error} retry={reload} />; if (loading && !data) return <Loading />;
  const s = data.summary;
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">{[['Health score', data.score + '/100'], ['URLs checked', s.urls], ['With issues', s.with_issues], ['Duplicates', s.duplicates], ['Broken links', s.broken_links]].map(([k, v]) => <Card key={String(k)} className="p-3"><p className="text-xs text-navy/55">{k}</p><p className="text-2xl font-semibold">{v}</p></Card>)}</div>
      <p className="text-xs text-navy/55">{s.internal_links_checked} internal links checked. {s.external_links_not_checked} external links are listed but not fetched from the server, so they are not verified.</p>
      <Card className="overflow-x-auto p-0"><table className="w-full min-w-[640px] text-left text-sm"><thead className="border-b border-line text-xs text-navy/55"><tr><th className="p-3">Page</th><th className="p-3">Title / description</th><th className="p-3">Issues</th><th className="p-3" /></tr></thead>
        <tbody>{data.pages.map((p: any) => <tr key={p.path} className="border-b border-line/60 align-top"><td className="p-3"><p className="font-medium">{p.label}</p><p className="text-xs text-navy/55">{p.path}{p.noindex && ' · noindex'}</p></td>
          <td className="max-w-xs p-3 text-xs"><p className="truncate">{p.builtin ? 'Built-in metadata (customise in Core pages SEO)' : p.title || '—'}</p><p className="truncate text-navy/55">{p.builtin ? '' : p.description || '—'}</p></td>
          <td className="p-3">{p.issues.length ? <ul className="space-y-0.5 text-xs text-amber-600">{p.issues.map((i: string) => <li key={i} className="flex gap-1"><AlertTriangle size={12} className="mt-0.5 shrink-0" />{i}</li>)}</ul> : <span className="flex items-center gap-1 text-xs text-emerald-600"><CheckCircle2 size={13} />Good</span>}</td>
          <td className="p-3"><Link href={p.edit} className="text-xs font-semibold text-royal">Edit</Link></td></tr>)}</tbody></table></Card>
      <Card className="p-4"><h2 className="mb-2 font-semibold">Broken internal links</h2>{data.broken.length === 0 ? <p className="flex items-center gap-1 text-sm text-emerald-600"><CheckCircle2 size={15} />No broken internal links found in published pages, menus and service buttons.</p> : <ul className="space-y-1 text-sm">{data.broken.map((b: any, i: number) => <li key={i} className="flex flex-wrap items-center gap-2"><code className="rounded bg-red-500/10 px-1.5 text-red-600">{b.href}</code><span className="text-navy/60">in {b.from} — {b.label}</span><Link href={b.edit} className="text-xs font-semibold text-royal">Fix</Link></li>)}</ul>}</Card>
    </div>
  );
}
function Redirects() {
  const { data, loading, error, reload } = useData<any>('/api/admin/seo-center/redirects'); const [edit, setEdit] = useState<any>(null); const [del, setDel] = useState<any>(null);
  if (error) return <ErrorBox message={error} retry={reload} />; if (loading && !data) return <Loading />;
  return (
    <div className="space-y-3">
      <Card className="flex flex-wrap items-center justify-between gap-2 p-3"><p className="text-sm text-navy/70">Send visitors from an old address (<code>/old-page</code> or <code>/services/old-name</code>) to a new one. Redirects apply only when no live page uses the old address.</p><button className={btnPrimary} onClick={() => setEdit({ from_path: '', to_path: '', status: 301, enabled: true })}><Plus size={16} />Add redirect</button></Card>
      {data.items.length === 0 ? <Card className="p-6 text-center text-sm text-navy/60">No redirects yet.</Card> : <Card className="overflow-x-auto p-0"><table className="w-full min-w-[560px] text-left text-sm"><thead className="border-b border-line text-xs text-navy/55"><tr><th className="p-3">From</th><th className="p-3">To</th><th className="p-3">Type</th><th className="p-3">Hits</th><th className="p-3">On</th><th className="p-3" /></tr></thead>
        <tbody>{data.items.map((r: any) => <tr key={r.id} className="border-b border-line/60"><td className="p-3 font-mono text-xs">{r.from_path}</td><td className="p-3 font-mono text-xs">{r.to_path}</td><td className="p-3">{r.status === 301 ? 'Permanent' : 'Temporary'}</td><td className="p-3">{r.hits}</td><td className="p-3">{r.enabled ? 'Yes' : 'No'}</td>
          <td className="flex gap-1 p-3"><button aria-label="Edit redirect" className={btnGhost} onClick={() => setEdit(r)}><Pencil size={14} /></button><button aria-label="Delete redirect" className={btnGhost} onClick={() => setDel(r)}><Trash2 size={14} /></button></td></tr>)}</tbody></table></Card>}
      {edit && <Modal title={edit.id ? 'Edit redirect' : 'Add redirect'} onClose={() => setEdit(null)}><form className="space-y-3" onSubmit={async (e) => { e.preventDefault(); const ok = await run(() => api(edit.id ? `/api/admin/seo-center/redirects/${edit.id}` : '/api/admin/seo-center/redirects', { method: edit.id ? 'PATCH' : 'POST', json: { from_path: edit.from_path, to_path: edit.to_path, status: Number(edit.status), enabled: edit.enabled } }), 'Redirect saved'); if (ok) { setEdit(null); reload(); } }}>
        <Field label="Old address"><input required className={inputCls} placeholder="/old-page" value={edit.from_path} onChange={(e) => setEdit({ ...edit, from_path: e.target.value })} /></Field>
        <Field label="New address"><input required className={inputCls} placeholder="/new-page or https://…" value={edit.to_path} onChange={(e) => setEdit({ ...edit, to_path: e.target.value })} /></Field>
        <Field label="Type"><select className={inputCls} value={edit.status} onChange={(e) => setEdit({ ...edit, status: e.target.value })}><option value={301}>Permanent (moved for good)</option><option value={302}>Temporary</option></select></Field>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={edit.enabled} onChange={(e) => setEdit({ ...edit, enabled: e.target.checked })} />Active</label>
        <div className="flex justify-end gap-2"><button type="button" className={btnGhost} onClick={() => setEdit(null)}>Cancel</button><button className={btnPrimary}>Save</button></div></form></Modal>}
      {del && <ConfirmDialog title="Delete this redirect?" text={`${del.from_path} will show a 404 again.`} confirmLabel="Delete" onCancel={() => setDel(null)} onConfirm={async () => { const d = del; setDel(null); await run(() => api(`/api/admin/seo-center/redirects/${d.id}`, { method: 'DELETE' }), 'Deleted'); reload(); }} />}
    </div>
  );
}
function Tools() {
  const { data, loading, error, reload } = useData<any>('/api/admin/seo-center/tools'); const [dis, setDis] = useState<string | null>(null); const [ex, setEx] = useState<string | null>(null); const [busy, setBusy] = useState(false);
  if (error) return <ErrorBox message={error} retry={reload} />; if (loading && !data) return <Loading />;
  const dv = dis ?? data.robots_disallow.join('\n'), ev = ex ?? data.sitemap_exclude.join('\n'); const lines = (s: string) => s.split('\n').map((x) => x.trim()).filter(Boolean);
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="space-y-3 p-4"><Field label="Extra robots.txt Disallow paths (one per line)"><textarea className={inputCls} rows={5} value={dv} onChange={(e) => setDis(e.target.value)} placeholder="/private-area" /></Field>
        <Field label="Exclude from sitemap (exact paths, one per line)"><textarea className={inputCls} rows={5} value={ev} onChange={(e) => setEx(e.target.value)} placeholder="/offers" /></Field>
        <p className="text-xs text-navy/55">Admin, portals and private APIs stay blocked no matter what you enter. The sitemap updates automatically with published pages and services.</p>
        <button className={btnPrimary} disabled={busy} onClick={async () => { setBusy(true); const r = await run(() => api('/api/admin/seo-center/tools', { method: 'PUT', json: { robots_disallow: lines(dv), sitemap_exclude: lines(ev) } }), 'Saved — live now'); setBusy(false); if (r) { setDis(null); setEx(null); reload(); } }}>{busy ? <Spin /> : 'Save'}</button></Card>
      <Card className="min-w-0 p-4"><h2 className="mb-2 font-semibold">Current robots.txt</h2><pre className="max-h-[420px] overflow-auto whitespace-pre-wrap break-all rounded-lg bg-navy/10 p-3 text-xs">{data.robots_preview.text}</pre><a href="/sitemap.xml" target="_blank" className="mt-2 inline-block text-sm font-semibold text-royal">Open sitemap.xml</a></Card>
    </div>
  );
}
function Structured() {
  const { data, loading, error, reload } = useData<any>('/api/admin/seo-center/report');
  if (error) return <ErrorBox message={error} retry={reload} />; if (loading && !data) return <Loading />;
  return <Card className="overflow-x-auto p-0"><table className="w-full min-w-[520px] text-left text-sm"><thead className="border-b border-line text-xs text-navy/55"><tr><th className="p-3">Schema type</th><th className="p-3">Where</th><th className="p-3">Status</th></tr></thead><tbody>{data.structured.map((r: any) => <tr key={r.type} className="border-b border-line/60"><td className="p-3 font-medium">{r.type}</td><td className="p-3 text-xs">{r.where}</td><td className="p-3 text-xs">{r.status}</td></tr>)}</tbody></table></Card>;
}
