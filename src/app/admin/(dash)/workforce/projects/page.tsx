'use client';
import { useState } from 'react';
import { api } from '@/lib/client';
import { PageHeader, Card, useData, Loading, ErrorBox, Empty, Badge, Modal, Field, inputCls, btnPrimary, btnGhost, btnDanger, run, fmtDate, fmtDateTime } from '@/components/admin/ui';
import { HealthBadge } from '@/components/admin/workforce';

const HS = ['', 'On Track', 'Needs Attention', 'At Risk', 'Delayed', 'Completed'];
export default function Projects() {
  const [h, setH] = useState(''); const { data, loading, error, reload } = useData<any>(`/api/admin/workforce/projects${h ? `?health=${encodeURIComponent(h)}` : ''}`); const { data: sums, reload: rs } = useData<any>('/api/admin/workforce/summaries'); const [edit, setEdit] = useState<any>(null); const [text, setText] = useState('');
  async function gen(id: number) { await run(() => api('/api/admin/workforce/summaries', { method: 'POST', json: { registration_id: id } }), 'Draft created. Review it below before publishing.'); rs(); }
  async function act(id: number, action: string, body?: string) { await run(() => api(`/api/admin/workforce/summaries/${id}`, { method: 'PATCH', json: { action, body } }), action === 'publish' ? 'Published to the client' : 'Saved'); setEdit(null); rs(); }
  return (
    <>
      <PageHeader title="Project Intelligence" subtitle="Health is calculated from recorded tasks, milestones and dates. Forecasts are predictions, not facts." actions={<select aria-label="Health filter" className={inputCls} value={h} onChange={(e) => setH(e.target.value)}>{HS.map((x) => <option key={x} value={x}>{x || 'All health states'}</option>)}</select>} />
      {loading && !data ? <Loading /> : error || !data ? <ErrorBox message={error || 'Failed'} retry={reload} /> : !data.rows.length ? <Card><Empty title="No projects" text="Active and completed projects appear here." /></Card> : (
        <div className="grid gap-4">{data.rows.map((p: any) => (
          <Card key={p.id} className="p-5"><div className="flex flex-wrap items-center gap-2"><HealthBadge h={p.health} /><b>{p.title}</b><span className="text-xs text-navy/55">{p.reference} · {p.status}{p.due_date ? ` · due ${fmtDate(p.due_date)}` : ''}</span><button className={`${btnGhost} ml-auto`} onClick={() => gen(p.id)}>Draft client summary</button></div>
            <div className="mt-3 grid gap-3 text-sm sm:grid-cols-4"><div><p className="text-xs text-navy/55">Progress</p><p className="font-semibold">{p.progress === null ? '—' : p.progress + '%'}</p></div><div><p className="text-xs text-navy/55">Completed work</p><p>{p.tasks_done}/{p.tasks_total} tasks · {p.ms_done}/{p.ms_total} milestones</p></div><div><p className="text-xs text-navy/55">Remaining</p><p>{p.tasks_remaining} tasks · {p.ms_remaining} milestones</p></div><div><p className="text-xs text-navy/55">Prediction</p><p>{p.prediction ? `About ${p.prediction.weeks} week(s) at current pace (prediction; ${p.prediction.basis})` : 'Not enough recent completions to forecast'}</p></div></div>
            <div className="mt-3 text-sm">{p.reasons.length ? <ul className="list-disc pl-5 text-navy/75">{p.reasons.map((r: string) => <li key={r}>{r}</li>)}</ul> : <p className="text-navy/55">No issues found in the recorded data.</p>}<p className="mt-2 text-xs text-navy/55"><b>Next actions:</b> {p.health === 'Delayed' || p.health === 'At Risk' ? 'review overdue work with the assignee, rebalance workload or agree a revised date with the client.' : p.health === 'Needs Attention' ? 'follow up on unaccepted or revised tasks.' : p.health === 'Completed' ? 'none.' : 'keep monitoring.'}</p></div></Card>))}</div>)}
      <h2 className="mb-3 mt-8 text-lg font-semibold">Client progress summaries</h2>
      {!sums?.rows.length ? <Card><Empty title="No summaries yet" text="Use “Draft client summary” on a project. Drafts stay private until you publish them." /></Card> : <div className="grid gap-3">{sums.rows.map((s: any) => (
        <Card key={s.id} className="p-4"><div className="flex flex-wrap items-center gap-2"><Badge>{s.status}</Badge><b>{s.title}</b><span className="text-xs text-navy/55">{s.reference} · {s.generated_by === 'ai' ? 'AI-phrased' : 'rule-based'} · {fmtDateTime(s.created_at)}</span></div><p className="mt-2 whitespace-pre-wrap text-sm">{s.body}</p>
          {s.status === 'Draft' && <div className="mt-3 flex gap-2"><button className={btnPrimary} onClick={() => act(s.id, 'publish')}>Approve & publish</button><button className={btnGhost} onClick={() => { setEdit(s); setText(s.body); }}>Edit</button><button className={btnDanger} onClick={() => act(s.id, 'discard')}>Discard</button></div>}</Card>))}</div>}
      {edit && <Modal title="Edit summary" onClose={() => setEdit(null)} wide><Field label="Text shown to the client after you publish"><textarea rows={6} className={inputCls} value={text} onChange={(e) => setText(e.target.value)} /></Field><div className="mt-4 flex justify-end gap-2"><button className={btnGhost} onClick={() => setEdit(null)}>Cancel</button><button className={btnPrimary} disabled={text.trim().length < 10} onClick={() => act(edit.id, 'edit', text)}>Save draft</button></div></Modal>}
    </>
  );
}
