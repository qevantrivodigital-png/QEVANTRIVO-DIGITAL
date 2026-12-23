'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Archive, ArchiveRestore, Copy, ExternalLink, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { PageHeader, Card, useData, Loading, ErrorBox, Empty, Modal, Field, inputCls, btnPrimary, btnGhost, run, Spin, ConfirmDialog, fmtDate } from '@/components/admin/ui';
import { api } from '@/lib/client';
import { slugify, TEMPLATES } from '@/lib/cms-shared';

const badge = (s: string) => ({ published: 'bg-emerald-100 text-emerald-700', draft: 'bg-amber-100 text-amber-700', archived: 'bg-slate-200 text-slate-600' } as any)[s];

function NewPage({ onClose }: { onClose: () => void }) {
  const r = useRouter(); const [f, setF] = useState({ title: '', slug: '', category: 'General', template: 'default', description: '' }); const [touched, setTouched] = useState(false); const [busy, setBusy] = useState(false);
  async function save(e: React.FormEvent) { e.preventDefault(); setBusy(true); const res = await run(() => api<{ item: { id: number } }>('/api/admin/website/pages', { method: 'POST', json: f }), 'Page created'); setBusy(false); if (res) r.push(`/admin/website/pages/${res.item.id}`); }
  return (
    <Modal title="Create page" onClose={onClose}>
      <form onSubmit={save} className="space-y-4">
        <Field label="Page title *"><input required autoFocus value={f.title} onChange={(e) => setF({ ...f, title: e.target.value, slug: touched ? f.slug : slugify(e.target.value) })} className={inputCls} /></Field>
        <Field label="URL *" hint={`Public address: /${f.slug || 'your-page'}`}><input required value={f.slug} onChange={(e) => { setTouched(true); setF({ ...f, slug: e.target.value.toLowerCase() }); }} className={inputCls} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Category"><input value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })} className={inputCls} /></Field>
          <Field label="Template"><select value={f.template} onChange={(e) => setF({ ...f, template: e.target.value })} className={inputCls}>{TEMPLATES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
        </div>
        <Field label="Description"><textarea rows={3} maxLength={500} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} className={inputCls} /></Field>
        <div className="flex justify-end gap-2"><button type="button" onClick={onClose} className={btnGhost}>Cancel</button><button disabled={busy} className={btnPrimary}>{busy ? <Spin /> : 'Create & open builder'}</button></div>
      </form>
    </Modal>
  );
}

export default function PagesList() {
  const [q, setQ] = useState(''); const [dq, setDq] = useState(''); const [status, setStatus] = useState(''); const [page, setPage] = useState(1); const [creating, setCreating] = useState(false); const [del, setDel] = useState<any>(null);
  useEffect(() => { const t = setTimeout(() => { setDq(q); setPage(1); }, 300); return () => clearTimeout(t); }, [q]);
  useEffect(() => { if (new URLSearchParams(window.location.search).get('new')) setCreating(true); }, []);
  const { data, loading, error, reload } = useData<any>(`/api/admin/website/pages?page=${page}&q=${encodeURIComponent(dq)}${status ? `&status=${status}` : ''}`);
  const act = async (id: number, action: string, msg: string) => { await run(() => api(`/api/admin/website/pages/${id}/action`, { method: 'POST', json: { action } }), msg); reload(); };
  const pages = data ? Math.max(1, Math.ceil(data.total / data.size)) : 1;
  return (
    <>
      <PageHeader title="Pages & Builder" subtitle="Create unlimited pages from reusable sections. Drafts stay private until you publish." actions={<button className={btnPrimary} onClick={() => setCreating(true)}><Plus size={16} />Create page</button>} />
      <Card className="mb-4 flex flex-wrap items-center gap-3 p-3">
        <div className="relative min-w-[200px] flex-1"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-navy/40" /><input aria-label="Search pages" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by title or URL" className={`${inputCls} !pl-9`} /></div>
        <select aria-label="Filter by status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className={`${inputCls} !w-auto`}><option value="">All statuses</option><option value="published">Published</option><option value="draft">Draft</option><option value="archived">Archived</option></select>
      </Card>
      {loading && !data ? <Loading /> : error ? <ErrorBox message={error} retry={reload} /> : data!.items.length === 0 ? <Empty title="No pages found" text="Create your first page to get started." action={<button className={btnPrimary} onClick={() => setCreating(true)}>Create page</button>} /> : (
        <div className="space-y-3">
          {data!.items.map((p: any) => (
            <Card key={p.id} className="flex flex-wrap items-center gap-3 p-4">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2"><Link href={`/admin/website/pages/${p.id}`} className="font-semibold hover:text-royal">{p.title}</Link>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${badge(p.status)}`}>{p.status}</span>{p.unpublished_changes && p.status === 'published' && <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-semibold text-blue-700">Unpublished changes</span>}</div>
                <p className="mt-0.5 text-xs text-navy/55">/{p.slug} · {p.section_count} sections · {p.category} · updated {fmtDate(p.updated_at)}{p.updated_by ? ` by ${p.updated_by}` : ''}</p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {p.status === 'published' && <a aria-label="View live page" href={`/${p.slug}`} target="_blank" className={`${btnGhost} !min-h-9 !px-2.5`}><ExternalLink size={15} /></a>}
                <Link aria-label="Edit page" href={`/admin/website/pages/${p.id}`} className={`${btnGhost} !min-h-9 !px-2.5`}><Pencil size={15} /></Link>
                <button aria-label="Duplicate page" onClick={() => act(p.id, 'duplicate', 'Page duplicated')} className={`${btnGhost} !min-h-9 !px-2.5`}><Copy size={15} /></button>
                {p.status === 'archived' ? (<>
                  <button aria-label="Restore page" onClick={() => act(p.id, 'restore', 'Page restored as draft')} className={`${btnGhost} !min-h-9 !px-2.5`}><ArchiveRestore size={15} /></button>
                  <button aria-label="Delete page" onClick={() => setDel(p)} className="inline-flex min-h-9 items-center rounded-xl border border-red-200 px-2.5 text-red-600 hover:bg-red-50"><Trash2 size={15} /></button></>
                ) : <button aria-label="Archive page" onClick={() => act(p.id, 'archive', 'Page archived')} className={`${btnGhost} !min-h-9 !px-2.5`}><Archive size={15} /></button>}
              </div>
            </Card>
          ))}
          {pages > 1 && <div className="flex items-center justify-between pt-2 text-sm"><button disabled={page <= 1} onClick={() => setPage(page - 1)} className={btnGhost}>Previous</button><span>Page {page} of {pages}</span><button disabled={page >= pages} onClick={() => setPage(page + 1)} className={btnGhost}>Next</button></div>}
        </div>
      )}
      {creating && <NewPage onClose={() => setCreating(false)} />}
      {del && <ConfirmDialog title="Delete page permanently?" text={`"${del.title}" and its revision history will be removed, along with menu links to it. This cannot be undone.`} confirmLabel="Delete page" onCancel={() => setDel(null)} onConfirm={async () => { const id = del.id; setDel(null); await run(() => api(`/api/admin/website/pages/${id}`, { method: 'DELETE' }), 'Page deleted'); reload(); }} />}
    </>
  );
}
