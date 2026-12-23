'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Download, FileText, Loader2, Lock, MessageSquareWarning } from 'lucide-react';
import { api } from '@/lib/client';
import { Bar, PEmpty, Pill } from './kit';
import { fdt, fsize } from './format';

type Del = { id: number; milestone_id: number; milestone_title: string; version: number; title: string; note: string | null; status: string; submitted_at: string; reviewed_at: string | null; review_comment: string | null; files: { id: string; name: string; size: number }[] };
const FileLink = ({ f }: { f: { id: string; name: string; size: number } }) => (
  <a href={`/api/account/files/${f.id}`} className="flex min-h-11 items-center gap-2 rounded-xl border border-[#191827]/12 bg-white px-3 text-sm hover:border-[#E7A23E]">
    <FileText size={16} className="shrink-0 text-[#E7A23E]" aria-hidden /><span className="min-w-0 flex-1 truncate">{f.name}</span><span className="shrink-0 text-xs text-[#191827]/50">{fsize(f.size)}</span><Download size={15} aria-hidden /><span className="sr-only">Download</span>
  </a>
);

function Review({ regId, d }: { regId: number; d: Del }) {
  const router = useRouter(); const [mode, setMode] = useState<'idle' | 'revise'>('idle'); const [comment, setComment] = useState(''); const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  async function send(decision: 'approve' | 'revise') {
    setBusy(true); setErr('');
    try { await api(`/api/account/hub/${regId}/review`, { method: 'POST', json: { deliverable_id: d.id, decision, comment: comment.trim() || undefined } }); router.refresh(); }
    catch (e: any) { setErr(e.message || 'Something went wrong.'); setBusy(false); }
  }
  return (
    <div className="mt-4 border-t border-[#191827]/10 pt-4">
      {mode === 'idle' ? (
        <div className="flex flex-wrap gap-2">
          <button className="p-btn p-btn-ink" disabled={busy} onClick={() => send('approve')}>{busy ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <CheckCircle2 size={16} aria-hidden />} Approve this work</button>
          <button className="p-btn p-btn-line" disabled={busy} onClick={() => setMode('revise')}><MessageSquareWarning size={16} aria-hidden /> Request changes</button>
        </div>
      ) : (
        <div>
          <label htmlFor={`rv-${d.id}`} className="text-sm font-semibold">What should the team change?</label>
          <textarea id={`rv-${d.id}`} rows={4} maxLength={2000} value={comment} onChange={(e) => setComment(e.target.value)} className="mt-2 w-full rounded-xl border border-[#191827]/20 bg-white p-3 text-sm outline-none focus:border-[#E7A23E]" placeholder="Be as specific as you can, for example which screen or section and what you would like instead." />
          <div className="mt-3 flex flex-wrap gap-2">
            <button className="p-btn p-btn-ink" disabled={busy || comment.trim().length < 5} onClick={() => send('revise')}>{busy && <Loader2 size={16} className="animate-spin" aria-hidden />} Send revision request</button>
            <button className="p-btn p-btn-line" disabled={busy} onClick={() => { setMode('idle'); setErr(''); }}>Cancel</button>
          </div>
        </div>
      )}
      {err && <p role="alert" className="mt-2 text-sm text-[#b8323b]">{err}</p>}
    </div>
  );
}

function Card({ d, regId, current }: { d: Del; regId: number; current: boolean }) {
  return (
    <div className="p-light p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2"><b>{d.title} <span className="font-normal text-[#191827]/50">· v{d.version}</span></b><Pill>{d.status === 'Submitted' ? 'Awaiting your review' : d.status}</Pill></div>
      <p className="mt-1 text-xs text-[#191827]/50">Sent {fdt(d.submitted_at)}{d.reviewed_at ? ` · reviewed ${fdt(d.reviewed_at)}` : ''}</p>
      {d.note && <p className="mt-3 whitespace-pre-wrap text-sm text-[#191827]/80">{d.note}</p>}
      {d.files.length > 0 && <div className="mt-3 grid gap-2 sm:grid-cols-2">{d.files.map((f) => <FileLink key={f.id} f={f} />)}</div>}
      {d.review_comment && <p className="mt-3 rounded-xl bg-[#191827]/5 p-3 text-sm"><b>Your feedback:</b> {d.review_comment}</p>}
      {current && d.status === 'Submitted' && <Review regId={regId} d={d} />}
    </div>
  );
}

export function Deliverables({ p, hub }: { p: any; hub: any }) {
  const groups: { id: number; title: string; items: Del[] }[] = [];
  for (const d of hub.deliverables as Del[]) { let g = groups.find((x) => x.id === d.milestone_id); if (!g) { g = { id: d.milestone_id, title: d.milestone_title, items: [] }; groups.push(g); } g.items.push(d); }
  const pr = hub.progress; const pct = pr.total ? Math.round((pr.approved / pr.total) * 100) : 0;
  return (
    <div className="space-y-6">
      <div className="p-light p-5">
        <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold">Project progress</h3><span className="text-sm text-[#191827]/60">{pr.approved} of {pr.total} milestones approved</span></div>
        <div className="mt-3"><Bar percent={pct} /></div>
        {pr.awaiting > 0 && <p role="status" className="mt-3 rounded-xl bg-[#E7A23E]/20 p-3 text-sm font-semibold">{pr.awaiting} deliverable{pr.awaiting > 1 ? 's are' : ' is'} waiting for your review.</p>}
        {pr.revisions > 0 && <p className="mt-2 text-sm text-[#191827]/65">{pr.revisions} milestone{pr.revisions > 1 ? 's are' : ' is'} being revised by the team.</p>}
      </div>
      {!groups.length ? <PEmpty title="No deliverables yet" text="When your team finishes a milestone they will send the work here for you to review. You can approve it or ask for changes." /> :
        groups.map((g) => (
          <section key={g.id} aria-label={g.title}>
            <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-[#191827]/55">{g.title}</h3>
            <Card d={g.items[0]} regId={p.id} current />
            {g.items.length > 1 && <details className="mt-2"><summary className="cursor-pointer py-2 text-sm font-semibold text-[#191827]/65">Previous versions ({g.items.length - 1})</summary><div className="mt-2 space-y-3">{g.items.slice(1).map((d) => <Card key={d.id} d={d} regId={p.id} current={false} />)}</div></details>}
          </section>))}
      <section aria-label="Final files">
        <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-[#191827]/55">Final files</h3>
        {hub.completed && hub.final_files.length > 0 ? <div className="grid gap-2 sm:grid-cols-2">{hub.final_files.map((f: any) => <FileLink key={f.id} f={f} />)}</div>
          : hub.completed ? <p className="p-light p-4 text-sm text-[#191827]/65">Your project is complete. No separate final files were added; everything shared is under Files.</p>
          : <p className="p-light flex items-start gap-2 p-4 text-sm text-[#191827]/65"><Lock size={16} className="mt-0.5 shrink-0" aria-hidden />Your final files unlock here after you approve every milestone and the team marks the project complete.</p>}
      </section>
    </div>
  );
}
