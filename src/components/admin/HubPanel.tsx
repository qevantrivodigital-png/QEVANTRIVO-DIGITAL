'use client';
import { useRef, useState } from 'react';
import { Card, useData, Loading, ErrorBox, Badge, Field, inputCls, btnPrimary, btnGhost, btnDanger, run, fmtDateTime } from './ui';
import { api } from '@/lib/client';

const REV: Record<string, string> = { None: 'Not submitted', 'Awaiting Review': 'Awaiting client', 'Revision Requested': 'Revision requested', Approved: 'Approved' };
const FileRow = ({ f, onDelete }: { f: any; onDelete?: () => void }) => (
  <li className="flex items-center gap-2 text-sm"><a className="min-w-0 flex-1 truncate text-royal underline-offset-2 hover:underline" href={`/api/admin/hub/files/${f.id}`}>{f.name}</a><span className="text-xs text-[#71717a]">{Math.max(1, Math.round(f.size / 1024))} KB</span>{onDelete && <button className="text-xs text-red-500 underline" onClick={onDelete}>Remove</button>}</li>
);

/** Admin side of the Collaboration Hub for one project: submit deliverables, see reviews and revisions, add final files, complete the project. */
export function HubPanel({ regId }: { regId: string }) {
  const { data, loading, error, reload } = useData<any>(`/api/admin/hub/${regId}`); const form = useRef<HTMLFormElement>(null); const fin = useRef<HTMLInputElement>(null); const [busy, setBusy] = useState(false);
  if (loading && !data) return <Loading />; if (error || !data) return <ErrorBox message={error || 'Not found'} retry={reload} />;
  const done = data.status === 'Completed'; const open = data.milestones.filter((m: any) => m.review_status !== 'Approved' && m.review_status !== 'Awaiting Review');
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); const fd = new FormData(e.currentTarget);
    const ok = await run(() => api(`/api/admin/hub/${regId}/deliverables`, { method: 'POST', body: fd }), 'Deliverable sent to the client'); setBusy(false);
    if (ok) { form.current?.reset(); reload(); }
  }
  const pr = data.progress;
  return (
    <div className="space-y-5">
      <Card className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><h3 className="font-semibold">Approval progress</h3><p className="text-sm text-[#71717a]">{pr.approved} of {pr.total} milestones approved · {pr.awaiting} awaiting client · {pr.revisions} revision{pr.revisions === 1 ? '' : 's'} requested</p></div>
          {done ? <Badge>Completed</Badge> : <button className={btnPrimary} disabled={!data.ready_to_complete} title={data.ready_to_complete ? '' : 'Every milestone must be approved by the client first'} onClick={async () => { if (!confirm('Mark this project as completed? Final files become visible to the client.')) return; await run(() => api(`/api/admin/hub/${regId}/complete`, { method: 'POST', json: {} }), 'Project completed'); reload(); }}>Complete project</button>}
        </div>
        <ul className="mt-4 grid gap-2 sm:grid-cols-2">{data.milestones.map((m: any) => <li key={m.id} className="flex items-center justify-between gap-2 rounded-lg border border-line p-2.5 text-sm"><span className="truncate">{m.title}</span><Badge>{REV[m.review_status] ?? m.review_status}</Badge></li>)}</ul>
        {data.milestones.length === 0 && <p className="mt-3 text-sm text-[#71717a]">Add milestones in the Milestones tab first.</p>}
      </Card>

      {!done && open.length > 0 && (
        <Card className="p-5 sm:p-6">
          <h3 className="font-semibold">Submit a deliverable</h3><p className="mb-4 text-sm text-[#71717a]">The client is notified and can approve it or request changes. Up to 5 files (PDF, PNG, JPEG, WebP, 5 MB each).</p>
          <form ref={form} onSubmit={submit} className="grid gap-4 md:grid-cols-2">
            <Field label="Milestone"><select name="milestone_id" required className={inputCls}>{open.map((m: any) => <option key={m.id} value={m.id}>{m.title}{m.review_status === 'Revision Requested' ? ' (revision requested)' : ''}</option>)}</select></Field>
            <Field label="Deliverable title"><input name="title" required minLength={2} maxLength={160} className={inputCls} placeholder="e.g. Homepage design v1" /></Field>
            <div className="md:col-span-2"><Field label="Note for the client"><textarea name="note" rows={3} maxLength={3000} className={inputCls} /></Field></div>
            <div className="md:col-span-2"><Field label="Files"><input name="files" type="file" multiple accept="application/pdf,image/png,image/jpeg,image/webp" className={inputCls} /></Field></div>
            <div className="md:col-span-2"><button className={btnPrimary} disabled={busy}>{busy ? 'Sending…' : 'Send for review'}</button></div>
          </form>
        </Card>
      )}

      <Card className="p-5 sm:p-6">
        <h3 className="font-semibold">Deliverables and reviews</h3>
        {data.deliverables.length === 0 ? <p className="mt-2 text-sm text-[#71717a]">Nothing submitted yet.</p> :
          <ul className="mt-3 space-y-3">{data.deliverables.map((d: any) => (
            <li key={d.id} className="rounded-lg border border-line p-3">
              <div className="flex flex-wrap items-center justify-between gap-2"><b className="text-sm">{d.milestone_title} · v{d.version} · {d.title}</b><Badge>{d.status}</Badge></div>
              <p className="text-xs text-[#71717a]">Sent {fmtDateTime(d.submitted_at)} by {d.submitted_by}{d.reviewed_at ? ` · reviewed ${fmtDateTime(d.reviewed_at)}` : ''}</p>
              {d.note && <p className="mt-2 whitespace-pre-wrap text-sm">{d.note}</p>}
              {d.files.length > 0 && <ul className="mt-2 space-y-1">{d.files.map((f: any) => <FileRow key={f.id} f={f} />)}</ul>}
              {d.review_comment && <p className="mt-2 rounded-md bg-amber-50 p-2 text-sm text-amber-900"><b>Client feedback:</b> {d.review_comment}</p>}
            </li>))}</ul>}
      </Card>

      <Card className="p-5 sm:p-6">
        <h3 className="font-semibold">Final files</h3><p className="mb-3 text-sm text-[#71717a]">Hidden from the client until the project is completed.</p>
        {data.final_files.length > 0 && <ul className="mb-3 space-y-1">{data.final_files.map((f: any) => <FileRow key={f.id} f={f} onDelete={done ? undefined : async () => { await run(() => api(`/api/admin/hub/${regId}/final-files?file=${f.id}`, { method: 'DELETE' }), 'Removed'); reload(); }} />)}</ul>}
        <input ref={fin} type="file" hidden accept="application/pdf,image/png,image/jpeg,image/webp" onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; const fd = new FormData(); fd.append('file', f); await run(() => api(`/api/admin/hub/${regId}/final-files`, { method: 'POST', body: fd }), 'Final file added'); e.target.value = ''; reload(); }} />
        <button className={btnGhost} onClick={() => fin.current?.click()}>Add final file</button>
      </Card>

      <Card className="p-5 sm:p-6"><h3 className="font-semibold">Client-visible timeline</h3>
        {data.activity.length === 0 ? <p className="mt-2 text-sm text-[#71717a]">No activity yet.</p> : <ul className="mt-3 space-y-2">{data.activity.map((a: any) => <li key={a.id} className="text-sm"><b>{a.title}</b> <span className="text-xs text-[#71717a]">· {fmtDateTime(a.created_at)} · {a.actor}</span>{a.detail && <p className="text-[#71717a]">{a.detail}</p>}</li>)}</ul>}
      </Card>
      <span hidden className={btnDanger} />
    </div>
  );
}
