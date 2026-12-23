'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Circle, Download, FileText, Loader2, Upload } from 'lucide-react';
import { clsx } from 'clsx';
import { api } from '@/lib/client';
import { Avatar, Bar, PEmpty, Pill } from './kit';
import { fd, fdt, fsize } from './format';
import { Chat } from './Chat';
import { AiTab } from './AiTab';
import { Deliverables } from './Deliverables';
import { useRouter } from 'next/navigation';

const TABS = ['Overview', 'Milestones', 'Deliverables', 'Tasks', 'Activity', 'Files', 'Messages', 'AI Assistant'] as const;

export function Workspace({ p, hub }: { p: any; hub: any }) {
  const [tab, setTab] = useState<(typeof TABS)[number]>('Overview');
  // Read ?tab= after hydration so server and client render the same first markup.
  useEffect(() => { const t = new URLSearchParams(location.search).get('tab'); if (t === 'messages') setTab('Messages'); else if (t === 'deliverables') setTab('Deliverables'); }, []);
  return (
    <div className="min-w-0">
      <div role="tablist" aria-label="Project workspace" className="mb-5 flex gap-1.5 overflow-x-auto rounded-full bg-[#191827]/6 p-1.5">
        {TABS.map((t) => <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={clsx('whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition-colors', tab === t ? 'bg-[#191827] text-white' : 'text-[#191827]/70 hover:text-[#191827]')}>{t}</button>)}
      </div>
      {tab === 'Overview' && <Overview p={p} />}
      {tab === 'Milestones' && <Milestones p={p} />}
      {tab === 'Deliverables' && <Deliverables p={p} hub={hub} />}
      {tab === 'Tasks' && <Tasks p={p} />}
      {tab === 'Activity' && <Activity p={p} hub={hub} />}
      {tab === 'Files' && <Files p={p} />}
      {tab === 'Messages' && <Chat regId={p.id} />}
      {tab === 'AI Assistant' && <AiTab regId={p.id} />}
    </div>
  );
}

const Block = ({ title, children }: { title: string; children: React.ReactNode }) => <div className="p-light p-5"><h3 className="text-xs font-semibold uppercase tracking-wide text-[#191827]/50">{title}</h3><div className="mt-2 whitespace-pre-wrap text-sm">{children}</div></div>;
function Overview({ p }: { p: any }) {
  const stack = p.tech_stack || [...(p.frontend || []), ...(p.backend || []), ...(p.databases || []), ...(p.frameworks || [])].join(', ');
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Block title="Project description">{p.project_description || p.short_description || '—'}</Block>
      <Block title="Project objectives">{p.objectives || <span className="text-[#191827]/50">Your team will add objectives here.</span>}</Block>
      <Block title="Your requirements">{p.requirements}{p.extra_features ? `\n\nExtra features: ${p.extra_features}` : ''}</Block>
      <Block title="Technology stack">{stack || <span className="text-[#191827]/50">Not specified yet.</span>}</Block>
      <Block title="Deployment platform">{p.deployment || p.hosting || <span className="text-[#191827]/50">Not specified yet.</span>}</Block>
      <Block title="Delivery timeline">{`Start: ${fd(p.start_date || p.created_at)}\nDue: ${p.due_date ? fd(p.due_date) : 'not set yet'}${p.timeline ? `\nYour requested timeline: ${p.timeline}` : ''}`}</Block>
      <Block title="Budget">{[p.budget && `Your budget: ${p.budget}`, p.budget_note].filter(Boolean).join('\n') || <span className="text-[#191827]/50">Not specified.</span>}</Block>
      <Block title="Team">{p.collaborators.length ? <ul className="space-y-2">{p.collaborators.map((c: any) => <li key={c.id} className="flex items-center gap-3"><Avatar id={c.id} name={c.full_name} has={c.has_photo} /><span><b>{c.full_name}</b><br /><span className="text-xs text-[#191827]/60">{c.job_title}</span></span></li>)}</ul> : <span className="text-[#191827]/50">No one is assigned yet.</span>}</Block>
    </div>
  );
}

function Milestones({ p }: { p: any }) {
  if (!p.milestones.length) return <PEmpty title="No milestones yet" text="Your team will add the project milestones here — discovery, design, development, testing, review and delivery." />;
  return (
    <ol className="relative space-y-1 pl-2">
      {p.milestones.map((m: any, i: number) => (
        <li key={m.id} className="relative flex gap-4 pb-6">
          {i < p.milestones.length - 1 && <span className="absolute left-[15px] top-8 h-full w-0.5 bg-[#191827]/15" />}
          <span className={clsx('z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full', m.status === 'Done' ? 'bg-[#36C779] text-white' : m.status === 'In Progress' ? 'bg-[#E7A23E] text-[#191827]' : 'bg-[#191827]/12 text-[#191827]/50')}>{m.status === 'Done' ? <Check size={17} /> : <Circle size={11} />}</span>
          <div className="p-light flex-1 p-4"><div className="flex flex-wrap items-center justify-between gap-2"><b>{m.title}</b><span className="flex flex-wrap gap-1.5"><Pill>{m.status}</Pill>{m.review_status && m.review_status !== 'None' && <Pill>{m.review_status === 'Awaiting Review' ? 'Awaiting your review' : m.review_status}</Pill>}</span></div>{m.description && <p className="mt-1 text-sm text-[#191827]/65">{m.description}</p>}<p className="mt-1 text-xs text-[#191827]/50">{m.status === 'Done' && m.completed_at ? `Completed ${fd(m.completed_at)}` : m.due_date ? `Due ${fd(m.due_date)}` : ''}</p></div>
        </li>))}
    </ol>
  );
}

function Tasks({ p }: { p: any }) {
  if (!p.tasks.length) return <PEmpty title="No tasks yet" text="Tasks your team is working on for this project will show up here with their progress." />;
  return <ul className="grid gap-3 md:grid-cols-2">{p.tasks.map((t: any) => <li key={t.id} className="p-light p-4"><div className="flex items-start justify-between gap-2"><b>{t.title}</b><Pill>{t.status === 'Ongoing' ? 'In Progress' : t.status}</Pill></div>{t.description && <p className="mt-1 text-sm text-[#191827]/65">{t.description}</p>}
    <div className="mt-3"><div className="mb-1 flex justify-between text-xs text-[#191827]/55"><span>{t.assignee || 'Unassigned'}</span><span>{t.percent}%</span></div><Bar percent={t.percent} /></div><p className="mt-2 text-xs text-[#191827]/50">{t.due_date ? `Due ${fd(t.due_date)}` : 'No due date'}</p></li>)}</ul>;
}

function Activity({ p, hub }: { p: any; hub: any }) {
  const rows = useMemo(() => {
    const a: { k: string; t: string; d: string; sub?: string }[] = [];
    p.history.forEach((h: any) => a.push({ k: h.id + 'h', t: h.kind === 'status' ? `Status changed to ${h.status}` : h.kind === 'admin_message' ? 'Message from the team' : 'You added an update', d: h.created_at, sub: h.message }));
    p.milestones.filter((m: any) => m.status === 'Done' && m.completed_at).forEach((m: any) => a.push({ k: m.id + 'm', t: `Milestone completed: ${m.title}`, d: m.completed_at }));
    hub.activity.forEach((h: any) => a.push({ k: h.id + 'p', t: h.title, d: h.created_at, sub: h.detail ?? undefined }));
    p.files.forEach((f: any) => a.push({ k: f.id, t: `${f.uploaded_by === 'client' ? 'You uploaded' : 'Team uploaded'} ${f.name}`, d: f.created_at }));
    return a.sort((x, y) => +new Date(y.d) - +new Date(x.d));
  }, [p, hub]);
  if (!rows.length) return <PEmpty title="No activity yet" text="Updates, status changes, milestones and files will appear here." />;
  return <ul className="space-y-3">{rows.map((r) => <li key={r.k} className="p-light flex gap-3 p-4"><span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-[#E7A23E]" /><div><p className="text-sm font-semibold">{r.t}</p>{r.sub && <p className="whitespace-pre-wrap text-sm text-[#191827]/70">{r.sub}</p>}<p className="text-xs text-[#191827]/45">{fdt(r.d)}</p></div></li>)}</ul>;
}

export function Files({ p }: { p: any }) {
  const router = useRouter(); const pick = useRef<HTMLInputElement>(null); const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  async function up(f?: File) { if (!f) return; setBusy(true); setErr(''); const fd = new FormData(); fd.append('file', f); try { await api(`/api/account/projects/${p.id}/files`, { method: 'POST', body: fd }); router.refresh(); } catch (e: any) { setErr(e.message); } finally { setBusy(false); if (pick.current) pick.current.value = ''; } }
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><p className="text-sm text-[#191827]/65">Documents, design previews and deliverables for this project. PDF, PNG, JPEG or WebP up to 5 MB.</p>
        <><input ref={pick} type="file" hidden accept="application/pdf,image/png,image/jpeg,image/webp" onChange={(e) => up(e.target.files?.[0])} /><button className="p-btn p-btn-ink" disabled={busy} onClick={() => pick.current?.click()}>{busy ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}Upload a file</button></></div>
      {err && <p role="alert" className="mb-3 text-sm text-[#b8323b]">{err}</p>}
      {!p.files.length ? <PEmpty title="No files yet" text="Files shared by your team, and files you upload, will be listed here." /> : (
        <ul className="grid gap-3 md:grid-cols-2">{p.files.map((f: any) => <li key={f.id} className="p-light flex items-center gap-3 p-4"><FileText className="shrink-0 text-[#E7A23E]" /><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{f.name}</p><p className="text-xs text-[#191827]/55">{f.kind} · {fsize(f.size)} · {fd(f.created_at)} · {f.uploaded_by === 'client' ? 'by you' : 'by team'}</p></div><a href={`/api/account/files/${f.id}`} aria-label={`Download ${f.name}`} className="grid h-9 w-9 place-items-center rounded-full bg-[#191827] text-white"><Download size={16} /></a></li>)}</ul>)}
    </div>
  );
}
