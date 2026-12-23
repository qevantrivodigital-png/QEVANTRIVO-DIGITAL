'use client';
import Link from 'next/link';
import { useState } from 'react';
import { api } from '@/lib/client';
import { PageHeader, Card, useData, Loading, ErrorBox, Badge, Empty, Field, inputCls, btnPrimary, btnGhost, btnDanger, run, fmtDateTime } from '@/components/admin/ui';

export default function Deliverables() {
  const [st, setSt] = useState('open'); const { data, loading, error, reload } = useData<any>(`/api/admin/team-hub/deliverables?status=${st}`);
  return (
    <>
      <PageHeader title="Deliverable Reviews" subtitle="Work submitted by team members. Approve to complete the task or request a revision." actions={<select aria-label="Filter" className={inputCls} value={st} onChange={(e) => setSt(e.target.value)}><option value="open">Waiting for review</option><option value="all">All submissions</option></select>} />
      {loading && !data ? <Loading /> : error || !data ? <ErrorBox message={error || 'Failed'} retry={reload} /> : !data.rows.length ? <Card><Empty title="Nothing to review" /></Card> : <div className="grid gap-4">{data.rows.map((d: any) => <Row key={d.id} d={d} done={reload} />)}</div>}
    </>
  );
}
function Row({ d, done }: { d: any; done: () => void }) {
  const [fb, setFb] = useState(''); const [note, setNote] = useState(''); const [busy, setBusy] = useState(false);
  async function go(decision: string) { setBusy(true); await run(() => api(`/api/admin/team-hub/tasks/${d.task_id}/review`, { method: 'POST', json: { decision, feedback: fb || null, internal_note: note || null } }), decision === 'approve' ? 'Approved' : 'Updated'); setBusy(false); done(); }
  const open = ['Submitted', 'Under Review'].includes(d.status);
  return (
    <Card className="p-5"><div className="flex flex-wrap items-center gap-2"><b>{d.task}</b><Badge>{d.status}</Badge><span className="text-xs text-navy/55">v{d.version} · {d.reference} · <Link className="text-royal hover:underline" href={`/admin/team-hub/${d.account_id}`}>{d.member}</Link> · {fmtDateTime(d.submitted_at)}</span></div>
      <p className="mt-2 whitespace-pre-wrap text-sm">{d.description}</p>{d.notes && <p className="mt-1 text-sm text-navy/60">Notes: {d.notes}</p>}
      {d.files?.map((f: any) => <a key={f.id} className="mt-1 block text-sm text-royal hover:underline" href={`/api/admin/team-hub/files/${f.id}`}>{f.name}</a>)}
      {d.admin_feedback && !open && <p className="mt-2 rounded-md bg-amber-50 p-2 text-sm text-amber-900">Feedback: {d.admin_feedback}</p>}
      {open && <div className="mt-4 grid gap-3 sm:grid-cols-2"><Field label="Feedback to member (required for revision)"><textarea rows={2} className={inputCls} value={fb} onChange={(e) => setFb(e.target.value)} /></Field><Field label="Internal note (never shown to member)"><textarea rows={2} className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} /></Field>
        <div className="flex gap-2 sm:col-span-2"><button className={btnPrimary} disabled={busy} onClick={() => go('approve')}>Approve & complete</button><button className={btnDanger} disabled={busy || !fb.trim()} onClick={() => go('revision')}>Request revision</button></div></div>}
    </Card>
  );
}
