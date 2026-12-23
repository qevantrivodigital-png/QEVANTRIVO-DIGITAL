'use client';
import Link from 'next/link';
import { useState } from 'react';
import { api } from '@/lib/client';
import { PageHeader, Card, useData, Field, inputCls, btnPrimary, btnGhost, Modal, run, toast, Spin } from '@/components/admin/ui';

export default function Assign() {
  const { data: pj } = useData<any>('/api/admin/team-hub/projects'); const { data: all } = useData<any>('/api/admin/team-hub?tab=active&page=1');
  const [f, setF] = useState({ registration_id: '', title: '', description: '', required_skills: '', priority: 'Medium', estimated_hours: '', start_date: '', due_date: '', completion_requirements: '', depends_on: '', admin_instructions: '' });
  const [rec, setRec] = useState<any>(null); const [busy, setBusy] = useState(false); const [confirm, setConfirm] = useState<any>(null); const [files, setFiles] = useState<FileList | null>(null); const [fields, setFields] = useState<Record<string, string>>({}); const [done, setDone] = useState<any>(null);
  const set = (k: string) => (e: any) => setF({ ...f, [k]: e.target.value });
  async function recommend(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setRec(null);
    const r = await run(() => api<any>('/api/admin/workforce/recommend', { method: 'POST', json: { registration_id: f.registration_id ? Number(f.registration_id) : undefined, title: f.title, description: f.description || null, required_skills: f.required_skills.split(',').map((s) => s.trim()).filter(Boolean), priority: f.priority, estimated_hours: f.estimated_hours ? Number(f.estimated_hours) : null } }));
    setBusy(false); if (r) setRec(r);
  }
  async function assign(accountId: number, viaAi: boolean) {
    setBusy(true); setFields({}); const fd = new FormData(); Object.entries(f).forEach(([k, v]) => v !== '' && fd.set(k, v as string)); fd.set('ai_recommended', String(viaAi)); Array.from(files || []).forEach((x) => fd.append('files', x));
    try { const r: any = await api(`/api/admin/team-hub/${accountId}/tasks`, { method: 'POST', body: fd }); setDone({ id: accountId, task: r.id }); setConfirm(null); toast('Task assigned. The member was notified.'); } catch (err: any) { setFields(err.fields || {}); setConfirm(null); toast(err.message, 'err'); } finally { setBusy(false); }
  }
  const E = ({ k }: { k: string }) => (fields[k] ? <span className="text-xs text-red-600">{fields[k]}</span> : null);
  const valid = f.registration_id && f.title.trim().length > 1;
  return (
    <>
      <PageHeader title="AI Task Assignment" subtitle="Describe the task, review the ranked recommendation, then approve the assignment yourself. Nothing is assigned automatically." />
      <div className="grid gap-5 xl:grid-cols-2">
        <Card className="p-5"><form onSubmit={recommend} className="grid gap-3 sm:grid-cols-2" noValidate>
          <div className="sm:col-span-2"><Field label="Project"><select className={inputCls} value={f.registration_id} onChange={set('registration_id')}><option value="">Select a project…</option>{pj?.rows.map((p: any) => <option key={p.id} value={p.id}>{p.title} · {p.reference}</option>)}</select><E k="registration_id" /></Field></div>
          <div className="sm:col-span-2"><Field label="Task title"><input className={inputCls} value={f.title} onChange={set('title')} /><E k="title" /></Field></div>
          <div className="sm:col-span-2"><Field label="Description"><textarea rows={2} className={inputCls} value={f.description} onChange={set('description')} /></Field></div>
          <Field label="Required skills (comma separated)"><input className={inputCls} value={f.required_skills} onChange={set('required_skills')} placeholder="React, Node" /></Field>
          <Field label="Priority"><select className={inputCls} value={f.priority} onChange={set('priority')}>{['Low', 'Medium', 'High', 'Urgent'].map((x) => <option key={x}>{x}</option>)}</select></Field>
          <Field label="Estimated hours"><input type="number" min={0} className={inputCls} value={f.estimated_hours} onChange={set('estimated_hours')} /></Field>
          <Field label="Start date"><input type="date" className={inputCls} value={f.start_date} onChange={set('start_date')} /><E k="start_date" /></Field>
          <Field label="Deadline"><input type="date" className={inputCls} value={f.due_date} onChange={set('due_date')} /><E k="due_date" /></Field>
          <Field label="Depends on task IDs (comma separated)" hint="Must be tasks of the same project; the member cannot start until they are completed."><input className={inputCls} value={f.depends_on} onChange={set('depends_on')} /><E k="depends_on" /></Field>
          <div className="sm:col-span-2"><Field label="Completion requirements"><textarea rows={2} className={inputCls} value={f.completion_requirements} onChange={set('completion_requirements')} /></Field></div>
          <div className="sm:col-span-2"><Field label="Instructions"><textarea rows={2} className={inputCls} value={f.admin_instructions} onChange={set('admin_instructions')} /></Field></div>
          <div className="sm:col-span-2"><Field label="Attachments (max 5)"><input type="file" multiple className={inputCls} onChange={(e) => setFiles(e.target.files)} /></Field></div>
          <div className="sm:col-span-2"><button className={btnPrimary} disabled={!valid || busy}>{busy ? <Spin /> : 'Get AI recommendation'}</button></div></form></Card>
        <div className="grid content-start gap-3">
          {done && <Card className="border-emerald-300 p-4 text-sm">Task #{done.task} assigned. <Link className="font-semibold text-royal hover:underline" href={`/admin/team-hub/${done.id}`}>Open member</Link></Card>}
          {!rec ? <Card className="p-8 text-center text-sm text-navy/55">Recommendations appear here. Scores use skill fit (45), workload (30), experience (10), on-time history (10) and project familiarity (5), all from recorded data.</Card> : (<>
            <p className="text-xs text-navy/50">{rec.considered} approved member(s) considered{rec.excluded_on_leave ? `, ${rec.excluded_on_leave} on leave excluded` : ''}. {rec.disclaimer}</p>
            {!rec.candidates.length && <Card className="p-6 text-sm">No available member could be scored.</Card>}
            {rec.candidates.map((c: any, i: number) => (
              <Card key={c.account_id} className={`p-4 ${i === 0 ? 'ring-2 ring-royal/40' : ''}`}><div className="flex flex-wrap items-center justify-between gap-2"><div><p className="font-semibold">{i === 0 && <span className="mr-2 rounded-full bg-royal px-2 py-0.5 text-[11px] text-white">Recommended</span>}{c.name}</p><p className="text-xs text-navy/55">{c.designation}</p></div><p className="text-2xl font-semibold">{c.score}<span className="text-sm text-navy/50">/100</span></p></div>
                <div className="mt-2 grid grid-cols-3 gap-2 text-center text-xs"><div className="rounded-lg bg-mist p-2">Skill fit<br /><b className="text-sm">{c.skill_match}%</b></div><div className="rounded-lg bg-mist p-2">Workload<br /><b className="text-sm">{c.workload_pct}%</b></div><div className="rounded-lg bg-mist p-2">After task<br /><b className="text-sm">{c.workload_after_pct}%</b></div></div>
                <ul className="mt-3 list-disc pl-5 text-sm text-navy/75">{c.reasons.map((r: string) => <li key={r}>{r}</li>)}</ul>{c.estimate && <p className="mt-2 text-xs text-navy/55">Estimated duration: about {c.estimate.working_days} working day(s). {c.estimate.note}</p>}
                <div className="mt-3"><button className={i === 0 ? btnPrimary : btnGhost} disabled={busy || !valid} onClick={() => setConfirm(c)}>Approve & assign</button></div></Card>))}</>)}
          <Card className="p-4"><p className="text-sm font-semibold">Prefer a different member?</p><div className="mt-2 flex gap-2"><select id="manual" className={inputCls} defaultValue="">{<option value="">Choose a member…</option>}{all?.rows.map((m: any) => <option key={m.id} value={m.id}>{m.full_name}</option>)}</select><button className={btnGhost} disabled={!valid || busy} onClick={() => { const v = (document.getElementById('manual') as HTMLSelectElement).value; if (v) setConfirm({ account_id: Number(v), name: all.rows.find((m: any) => String(m.id) === v).full_name, manual: true }); }}>Assign manually</button></div></Card>
        </div>
      </div>
      {confirm && <Modal title="Approve assignment" onClose={() => setConfirm(null)}><p className="text-sm">Assign <b>{f.title}</b> to <b>{confirm.name}</b>? {confirm.over_capacity && <span className="font-semibold text-red-600">This would exceed their weekly capacity. </span>}They will be notified.</p><div className="mt-5 flex justify-end gap-2"><button className={btnGhost} onClick={() => setConfirm(null)}>Cancel</button><button className={btnPrimary} disabled={busy} onClick={() => assign(confirm.account_id, !confirm.manual)}>{busy ? <Spin /> : 'Approve'}</button></div></Modal>}
    </>
  );
}
