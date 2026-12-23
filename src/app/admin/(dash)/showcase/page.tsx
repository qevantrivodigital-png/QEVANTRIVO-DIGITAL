'use client';
import { useServices } from '@/lib/use-services';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Eye, ExternalLink, Pencil, Plus, Search, Star, Trash2 } from 'lucide-react';
import { PageHeader, Card, useData, Loading, ErrorBox, Empty, inputCls, btnPrimary, btnGhost, run } from '@/components/admin/ui';
import {serviceTitle} from '@/lib/constants';
import { api } from '@/lib/client';

const TONE: Record<string, string> = { published: 'bg-emerald-50 text-emerald-700', draft: 'bg-slate-100 text-slate-500', archived: 'bg-amber-50 text-amber-700' };

export default function ShowcaseAdmin() {
  const { services: SERVICES } = useServices();
  const { data, loading, error, reload } = useData<{ items: any[] }>('/api/admin/showcase');
  const [q, setQ] = useState(''); const [status, setStatus] = useState('all');
  const act = async (fn: () => Promise<any>, msg?: string) => { await run(fn, msg); reload(); };
  const shown = useMemo(() => (data?.items ?? []).filter((p) => (status === 'all' || p.status === status) && (!q || p.title.toLowerCase().includes(q.toLowerCase()))), [data, q, status]);
  return (
    <>
      <PageHeader title="Project Showcase" subtitle="Only published projects appear at /projects. Statistics are computed from real registrations and approved reviews." actions={<Link href="/admin/showcase/new" className={btnPrimary}><Plus size={16} />Add project</Link>} />
      {loading && !data ? <Loading /> : error ? <ErrorBox message={error} retry={reload} /> : data!.items.length === 0 ? <Empty title="No showcase projects yet" text="Create your first project and publish it when it is ready." action={<Link href="/admin/showcase/new" className={btnPrimary}>Add project</Link>} /> : (
        <>
          <div className="mb-4 flex flex-wrap gap-2">
            <div className="relative min-w-[200px] flex-1"><Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-navy/40" /><input aria-label="Search projects" placeholder="Search projects" value={q} onChange={(e) => setQ(e.target.value)} className={`${inputCls} pl-9`} /></div>
            <select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)} className={`${inputCls} !w-auto`}><option value="all">All statuses</option><option value="published">Published</option><option value="draft">Draft</option><option value="archived">Archived</option></select>
          </div>
          <div className="space-y-3">{shown.map((p) => (
            <Card key={p.id} className="flex flex-wrap items-center gap-4 p-4">
              <div className="h-16 w-28 shrink-0 overflow-hidden rounded-xl bg-mist">{(p.thumb_image_id || p.cover_image_id) ? <img src={`/api/admin/media/${p.thumb_image_id || p.cover_image_id}`} alt="" className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center text-xs text-navy/30">No image</div>}</div>
              <div className="min-w-[180px] flex-1">
                <p className="font-semibold">{p.title}{p.featured && <span className="ml-2 rounded-full bg-royal/10 px-2 py-0.5 text-xs font-semibold text-royal">Featured</span>}</p>
                <p className="text-sm text-navy/55">{serviceTitle(p.category)} · {p.views} views · {p.registrations} registrations{p.completed ? ` (${p.completed} completed)` : ''}{p.reviews ? <> · <Star size={12} className="inline -mt-0.5" /> {p.rating} ({p.reviews})</> : ''}</p>
              </div>
              <span className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${TONE[p.status]}`}>{p.status}</span>
              <div className="flex flex-wrap items-center gap-1.5">
                {p.status !== 'published' ? <button onClick={() => act(() => api(`/api/admin/showcase/${p.id}`, { method: 'PATCH', json: { status: 'published' } }), 'Published')} className={`${btnGhost} !min-h-9`}>Publish</button>
                  : <button onClick={() => act(() => api(`/api/admin/showcase/${p.id}`, { method: 'PATCH', json: { status: 'draft' } }), 'Unpublished')} className={`${btnGhost} !min-h-9`}>Unpublish</button>}
                {p.status !== 'archived' && <button onClick={() => act(() => api(`/api/admin/showcase/${p.id}`, { method: 'PATCH', json: { status: 'archived' } }), 'Archived')} className={`${btnGhost} !min-h-9`}>Archive</button>}
                <Link href={`/admin/showcase/${p.id}/preview`} aria-label="Preview" className={`${btnGhost} !min-h-9 !px-2.5`}><Eye size={15} /></Link>
                {p.status === 'published' && <a href={`/projects/${p.slug}`} target="_blank" rel="noreferrer" aria-label="Open public page" className={`${btnGhost} !min-h-9 !px-2.5`}><ExternalLink size={15} /></a>}
                <Link href={`/admin/showcase/${p.id}`} aria-label="Edit" className={`${btnGhost} !min-h-9 !px-2.5`}><Pencil size={15} /></Link>
                <button aria-label="Delete" onClick={() => confirm(`Permanently delete "${p.title}"? This cannot be undone.`) && act(() => api(`/api/admin/showcase/${p.id}?confirm=yes`, { method: 'DELETE' }), 'Deleted')} className="inline-flex min-h-9 items-center rounded-xl border border-red-200 px-2.5 text-red-600 hover:bg-red-50"><Trash2 size={15} /></button>
              </div>
            </Card>))}</div>
        </>
      )}
    </>
  );
}
