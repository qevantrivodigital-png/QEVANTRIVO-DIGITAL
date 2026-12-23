'use client';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, ExternalLink, Pencil, Plus, Search, Trash2, Crown } from 'lucide-react';
import { PageHeader, Card, useData, Loading, ErrorBox, Empty, inputCls, btnPrimary, btnGhost, run } from '@/components/admin/ui';
import { api } from '@/lib/client';

export default function TeamAdminPage() {
  const { data, loading, error, reload } = useData<{ items: any[] }>('/api/admin/team');
  const [q, setQ] = useState(''); const [status, setStatus] = useState('all'); const [role, setRole] = useState('all');
  const act = async (fn: () => Promise<any>, msg?: string) => { await run(fn, msg); reload(); };
  const items = data?.items ?? [];
  const shown = useMemo(() => items.filter((m) =>
    (status === 'all' || (status === 'published') === m.published) &&
    (role === 'all' || (role === 'leader') === m.is_leader) &&
    (!q || `${m.full_name} ${m.job_title} ${m.department ?? ''}`.toLowerCase().includes(q.toLowerCase()))), [items, q, status, role]);
  const filtered = q !== '' || status !== 'all' || role !== 'all';

  return (
    <>
      <PageHeader title="Team" subtitle="Only published members appear on the website. Drafts stay private." actions={<Link href="/admin/team/new" className={btnPrimary}><Plus size={16} />Add team member</Link>} />
      {loading && !data ? <Loading /> : error ? <ErrorBox message={error} retry={reload} /> : items.length === 0 ? (
        <Empty title="No team members yet" text="The website hides the Our Team section until you publish a real member." action={<Link href="/admin/team/new" className={btnPrimary}>Add team member</Link>} />
      ) : (
        <>
          <div className="mb-4 flex flex-wrap gap-2">
            <div className="relative min-w-[200px] flex-1"><Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-navy/40" /><input aria-label="Search team" placeholder="Search name, title or department" value={q} onChange={(e) => setQ(e.target.value)} className={`${inputCls} pl-9`} /></div>
            <select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)} className={`${inputCls} !w-auto`}><option value="all">All statuses</option><option value="published">Published</option><option value="draft">Draft</option></select>
            <select aria-label="Role" value={role} onChange={(e) => setRole(e.target.value)} className={`${inputCls} !w-auto`}><option value="all">Leaders & members</option><option value="leader">Leaders</option><option value="member">Members</option></select>
          </div>
          {shown.length === 0 ? <Empty title="No matches" text="Try a different search or filter." /> : (
            <div className="space-y-3">{shown.map((m) => { const i = items.findIndex((x) => x.id === m.id); return (
              <Card key={m.id} className="flex flex-wrap items-center gap-4 p-4">
                <div className="h-16 w-14 shrink-0 overflow-hidden rounded-xl bg-mist">{m.photo_id ? <img src={`/api/admin/media/${m.photo_id}`} alt="" className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center text-lg font-bold text-navy/30">{m.full_name.slice(0, 1)}</div>}</div>
                <div className="min-w-[160px] flex-1">
                  <p className="flex items-center gap-2 font-semibold">{m.full_name}{m.is_leader && <span className="inline-flex items-center gap-1 rounded-full bg-royal/10 px-2 py-0.5 text-xs font-semibold text-royal"><Crown size={12} />Leader</span>}</p>
                  <p className="text-sm text-navy/55">{m.job_title}{m.department ? ` · ${m.department}` : ''}</p>
                </div>
                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${m.published ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>{m.published ? 'Published' : 'Draft'}</span>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button onClick={() => act(() => api(`/api/admin/team/${m.id}`, { method: 'PATCH', json: { published: !m.published } }), m.published ? 'Unpublished' : 'Published')} className={`${btnGhost} !min-h-9`}>{m.published ? 'Unpublish' : 'Publish'}</button>
                  {!filtered && <>
                    <button aria-label="Move up" disabled={i === 0} onClick={() => act(() => api(`/api/admin/team/${m.id}`, { method: 'PATCH', json: { move: 'up' } }))} className={`${btnGhost} !min-h-9 !px-2.5`}><ArrowUp size={15} /></button>
                    <button aria-label="Move down" disabled={i === items.length - 1} onClick={() => act(() => api(`/api/admin/team/${m.id}`, { method: 'PATCH', json: { move: 'down' } }))} className={`${btnGhost} !min-h-9 !px-2.5`}><ArrowDown size={15} /></button>
                  </>}
                  {m.published && <a href={`/team/${m.slug}`} target="_blank" rel="noreferrer" aria-label="View public profile" className={`${btnGhost} !min-h-9 !px-2.5`}><ExternalLink size={15} /></a>}
                  <Link href={`/admin/team/${m.id}`} aria-label="Edit" className={`${btnGhost} !min-h-9 !px-2.5`}><Pencil size={15} /></Link>
                  <button aria-label="Delete" onClick={() => confirm(`Delete ${m.full_name}? This also removes their profile details.`) && act(() => api(`/api/admin/team/${m.id}`, { method: 'DELETE' }), 'Deleted')} className="inline-flex min-h-9 items-center rounded-xl border border-red-200 px-2.5 text-red-600 hover:bg-red-50"><Trash2 size={15} /></button>
                </div>
              </Card>); })}</div>
          )}
          {!filtered && <p className="mt-3 text-xs text-navy/45">Order here is the order on the website (leaders are always shown first).</p>}
        </>
      )}
    </>
  );
}
