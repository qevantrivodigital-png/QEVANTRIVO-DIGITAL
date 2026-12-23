'use client';
import { useState } from 'react';
import { Star } from 'lucide-react';
import { PageHeader, Card, useData, Loading, ErrorBox, Empty, Modal, Field, inputCls, btnPrimary, btnGhost, run, fmtDate } from '@/components/admin/ui';
import { api } from '@/lib/client';

const Stars = ({ n }: { n: number }) => <span className="inline-flex text-amber-500" aria-label={`${n} out of 5`}>{[1, 2, 3, 4, 5].map((i) => <Star key={i} size={14} fill={i <= n ? 'currentColor' : 'none'} />)}</span>;

export default function ReviewsAdmin() {
  const [status, setStatus] = useState('');
  const { data, loading, error, reload } = useData<{ items: any[] }>(`/api/admin/reviews${status ? `?status=${status}` : ''}`);
  const [edit, setEdit] = useState<any>(null);
  const act = async (id: number, json: any, msg: string) => { await run(() => api(`/api/admin/reviews/${id}`, { method: 'PATCH', json }), msg); reload(); };
  return (
    <>
      <PageHeader title="Client Reviews" subtitle="Reviews come only from clients whose registration was completed. Only approved and published reviews appear on the website and in ratings." />
      <div className="mb-4"><select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)} className={`${inputCls} !w-auto`}><option value="">All reviews</option><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option></select></div>
      {loading && !data ? <Loading /> : error ? <ErrorBox message={error} retry={reload} /> : data!.items.length === 0 ? <Empty title="No reviews yet" text="Clients can review after their project is marked Completed." /> : (
        <div className="space-y-3">{data!.items.map((v) => (
          <Card key={v.id} className="p-5">
            <div className="flex flex-wrap items-center gap-3"><Stars n={v.rating} /><span className="font-semibold">{v.title}</span>
              <span className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${v.status === 'approved' ? 'bg-emerald-50 text-emerald-700' : v.status === 'rejected' ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-700'}`}>{v.status}{v.status === 'approved' && !v.published ? ' · hidden' : ''}</span></div>
            <p className="mt-1 text-sm text-navy/55">{v.display_name} · {v.project_title} · {v.reference} · {fmtDate(v.created_at)}</p>
            <p className="mt-3 whitespace-pre-wrap text-sm">{v.body}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {v.status !== 'approved' && <button className={`${btnPrimary} !min-h-9`} onClick={() => act(v.id, { status: 'approved', published: true }, 'Approved and published')}>Approve & publish</button>}
              {v.status === 'approved' && <button className={`${btnGhost} !min-h-9`} onClick={() => act(v.id, { published: !v.published }, v.published ? 'Unpublished' : 'Published')}>{v.published ? 'Unpublish' : 'Publish'}</button>}
              {v.status !== 'rejected' && <button className={`${btnGhost} !min-h-9`} onClick={() => act(v.id, { status: 'rejected' }, 'Rejected')}>Reject</button>}
              <button className={`${btnGhost} !min-h-9`} onClick={() => setEdit(v)}>Edit text</button>
              <button className="inline-flex min-h-9 items-center rounded-xl border border-red-200 px-3 text-sm font-semibold text-red-600 hover:bg-red-50" onClick={() => confirm('Delete this review?') && run(() => api(`/api/admin/reviews/${v.id}`, { method: 'DELETE' }), 'Deleted').then(reload)}>Delete</button>
            </div>
          </Card>))}</div>
      )}
      {edit && <Modal title="Edit review text" onClose={() => setEdit(null)}><form className="space-y-3" onSubmit={async (e) => { e.preventDefault(); const x = await run(() => api(`/api/admin/reviews/${edit.id}`, { method: 'PATCH', json: { title: edit.title, body: edit.body, display_name: edit.display_name } }), 'Saved'); if (x) { setEdit(null); reload(); } }}>
        <Field label="Display name"><input value={edit.display_name} onChange={(e) => setEdit({ ...edit, display_name: e.target.value })} className={inputCls} /></Field>
        <Field label="Title"><input value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} className={inputCls} /></Field>
        <Field label="Review" hint="The rating itself cannot be changed."><textarea rows={5} value={edit.body} onChange={(e) => setEdit({ ...edit, body: e.target.value })} className={inputCls} /></Field>
        <div className="flex justify-end gap-2"><button type="button" onClick={() => setEdit(null)} className={btnGhost}>Cancel</button><button className={btnPrimary}>Save</button></div></form></Modal>}
    </>
  );
}
