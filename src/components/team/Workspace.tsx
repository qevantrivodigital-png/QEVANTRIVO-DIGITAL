'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { Empty, Err, Pill, Skel, fmtDate, tapi, useLoad, useToast } from './kit';
import { Card } from './Dashboard';
import { Bars } from './charts';

const TABS = [['workspace', 'My Workspace'], ['assistant', 'AI Assistant'], ['planner', 'Daily Planner'], ['productivity', 'My Productivity'], ['intel', 'Task Intelligence'], ['comm', 'Communication']] as const;
type Tab = (typeof TABS)[number][0];
const Stat = ({ l, v, bad }: { l: string; v: string | number; bad?: boolean }) => <div className="tp-card p-4"><p className="text-xs" style={{ color: 'var(--tp-mute)' }}>{l}</p><p className="mt-1 text-2xl font-bold" style={bad ? { color: '#FCA5A5' } : undefined}>{v}</p></div>;

export function Workspace() {
  const [tab, setTab] = useState<Tab>('workspace');
  useEffect(() => { const t = new URLSearchParams(location.search).get('tab'); if (TABS.some(([k]) => k === t)) setTab(t as Tab); }, []);
  const { data, err, loading, reload } = useLoad<any>('/api/team/ai/insights');
  return (
    <div className="grid gap-5">
      <div role="tablist" aria-label="AI workspace sections" className="flex flex-wrap gap-2">{TABS.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} className={`tp-btn ${tab === k ? '' : 'tp-btn-ghost'}`} onClick={() => setTab(k)}>{l}</button>)}</div>
      {tab === 'assistant' ? <Assistant /> : tab === 'planner' ? <Planner onSaved={reload} /> : tab === 'comm' ? <Comm /> : loading && !data ? <Skel n={3} h={100} /> : err || !data ? <Err msg={err || 'Failed'} /> :
        tab === 'workspace' ? <Overview d={data} /> : tab === 'productivity' ? <Productivity d={data} /> : <Intel d={data} />}
    </div>
  );
}

function Overview({ d }: { d: any }) {
  const o = d.overview;
  return (<>
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5"><Stat l="Active projects" v={o.projects} /><Stat l="Pending tasks" v={o.pending} /><Stat l="Completed tasks" v={o.completed} /><Stat l="Overdue" v={o.overdue} bad={o.overdue > 0} /><Stat l="Upcoming deadlines" v={o.upcoming?.length ?? 0} /></div>
    <div className="grid gap-5 lg:grid-cols-2">
      <Card title="Upcoming deadlines">{!o.upcoming?.length ? <Empty title="No deadlines coming up" /> : <ul className="grid gap-2 text-sm">{o.upcoming.map((t: any) => <li key={t.id} className="tp-glass flex gap-3 p-3"><Link className="min-w-0 flex-1 truncate underline" href={`/team/tasks/${t.id}`}>{t.title}</Link><span style={{ color: 'var(--tp-mute)' }}>{fmtDate(t.due_date)}</span></li>)}</ul>}</Card>
      <Card title="Completed this week" sub="Tasks you completed, last 7 days"><Bars data={o.weekly} color="#A78BFA" /></Card></div>
  </>);
}

function Productivity({ d }: { d: any }) {
  const p = d.performance;
  return (<>
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><Stat l="Tasks completed" v={p.completed} /><Stat l="In progress" v={p.in_progress} /><Stat l="On-time rate" v={p.on_time_rate === null ? '—' : p.on_time_rate + '%'} /><Stat l="Avg. completion time" v={p.avg_hours === null ? '—' : p.avg_hours + ' h'} /></div>
    <p className="text-xs" style={{ color: 'var(--tp-mute)' }}>Calculated only from your recorded tasks and deliverables. Nothing about your screen or keystrokes is monitored. Your own numbers are visible to you and to administrators.</p>
    <Card title="Monthly productivity" sub="Tasks completed, last 6 months"><Bars data={p.monthly} color="#A78BFA" /></Card>
  </>);
}

function Intel({ d }: { d: any }) {
  return (<Card title="Task intelligence" sub="What is blocking each open task, and what remains">{!d.intelligence.length ? <Empty title="No open tasks" hint="When you are assigned work, dependencies and remaining hours show here." /> :
    <div className="overflow-x-auto"><table className="tp-t"><thead><tr><th>Task</th><th>Project</th><th>Status</th><th>Priority</th><th>Due</th><th>Remaining</th><th>Notes</th></tr></thead><tbody>{d.intelligence.map((t: any) => (
      <tr key={t.id}><td><Link className="underline" href={`/team/tasks/${t.id}`}>{t.title}</Link></td><td>{t.project}</td><td><Pill s={t.status} /></td><td>{t.priority}</td><td>{fmtDate(t.due_date)}{t.overdue && <b style={{ color: '#FCA5A5' }}> overdue</b>}</td><td>{t.remaining_hours == null ? 'No estimate' : t.remaining_hours + ' h'}</td>
        <td className="text-xs">{t.blocked_by?.length ? <span style={{ color: '#FCD34D' }}>Blocked by: {t.blocked_by.map((b: any) => b.title).join(', ')}</span> : t.start_date && new Date(t.start_date) > new Date() ? `Starts ${fmtDate(t.start_date)}` : 'Ready'}{t.requirements && <><br />Requirements: {t.requirements}</>}</td></tr>))}</tbody></table></div>}</Card>);
}

type Msg = { who: 'me' | 'ai'; text: string; note?: string; src?: string };
function Assistant() {
  const [msgs, setMsgs] = useState<Msg[]>([]); const [q, setQ] = useState(''); const [busy, setBusy] = useState(false); const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView?.({ block: 'nearest' }); }, [msgs]);
  async function send(text: string) {
    const t = text.trim(); if (!t || busy) return; setMsgs((m) => [...m, { who: 'me', text: t }]); setQ(''); setBusy(true);
    const r = await tapi('/api/team/ai/ask', { json: { question: t } }); setBusy(false);
    setMsgs((m) => [...m, r.ok ? { who: 'ai', text: r.data.answer, note: r.data.note, src: r.data.source } : { who: 'ai', text: r.data.error || 'Something went wrong.' }]);
  }
  const ideas = ['What should I work on first?', 'Which of my tasks are overdue?', 'What is blocking me?', 'How many hours of work do I have left?', 'Summarize my tasks'];
  return (
    <Card title="AI Personal Assistant" sub="Answers come only from your own tasks, projects and messages. It cannot change deadlines or assignments.">
      <div className="mb-3 flex flex-wrap gap-2">{ideas.map((i) => <button key={i} className="tp-btn tp-btn-ghost !text-xs" onClick={() => send(i)}>{i}</button>)}</div>
      <div className="grid max-h-[420px] min-h-[160px] gap-3 overflow-y-auto" aria-live="polite">{!msgs.length && <p className="text-sm" style={{ color: 'var(--tp-mute)' }}>Ask a question about your work.</p>}
        {msgs.map((m, i) => <div key={i} data-mine={m.who === 'me' ? '1' : '0'} className={`tp-bubble max-w-[92%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm ${m.who === 'me' ? 'justify-self-end' : 'justify-self-start'}`}>{m.text}{m.note && <p className="mt-1 text-xs" style={{ color: 'var(--tp-mute)' }}>{m.note}</p>}{m.who === 'ai' && m.src && <p className="mt-1 text-[11px]" style={{ color: 'var(--tp-mute)' }}>{m.src === 'ai' ? 'AI-phrased from your records' : 'From your records'}</p>}</div>)}
        {busy && <div className="tp-skel" style={{ height: 40, width: 160 }} />}<div ref={end} /></div>
      <form className="mt-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); send(q); }}><input aria-label="Ask the assistant" className="min-w-0 flex-1" maxLength={2000} placeholder="Ask about your tasks, deadlines or workload" value={q} onChange={(e) => setQ(e.target.value)} /><button className="tp-btn" disabled={busy || !q.trim()}>Ask</button></form>
    </Card>
  );
}

function Planner({ onSaved }: { onSaved: () => void }) {
  const { data, err, loading, reload } = useLoad<any>('/api/team/ai/plan'); const toast = useToast(); const [items, setItems] = useState<any[] | null>(null); const [busy, setBusy] = useState(false);
  useEffect(() => { if (data && !items) setItems((data.saved?.items ?? data.suggested.items).map((i: any) => ({ ...i }))); }, [data, items]);
  if (loading && !data) return <Skel n={3} h={80} />; if (err || !data || !items) return <Err msg={err || 'Failed'} />;
  const total = Math.round(items.reduce((s, i) => s + Number(i.hours || 0), 0) * 10) / 10;
  const move = (i: number, d: number) => setItems((a) => { const b = [...a!]; const j = i + d; if (j < 0 || j >= b.length) return b; [b[i], b[j]] = [b[j], b[i]]; return b; });
  async function save() { setBusy(true); const r = await tapi('/api/team/ai/plan', { json: { items: items!.map((i) => ({ task_id: i.task_id, hours: Number(i.hours) })) } }); setBusy(false); if (r.ok) { toast.ok(`Plan ${r.data.status.toLowerCase()}`); reload(); onSaved(); } else toast.err(r.data.error || 'Failed'); }
  return (
    <Card title="Daily planner" sub={`Suggested for an ${data.suggested.capacity}-hour day, ordered by overdue, priority and due date. ${data.saved ? `Your saved plan: ${data.saved.status}.` : 'Not accepted yet.'}`}>
      {!items.length ? <Empty title="Nothing to plan today" hint="Tasks that are blocked, in review, or not yet started are left out." /> : <ul className="grid gap-2">{items.map((i, idx) => (
        <li key={i.task_id} className="tp-glass flex flex-wrap items-center gap-3 p-3 text-sm"><span className="min-w-0 flex-1"><b className="block truncate">{i.title}</b><span className="text-xs" style={{ color: 'var(--tp-mute)' }}>{i.project}{i.reason ? ` · ${i.reason}` : ''}{i.assumed ? ' · hours assumed (no estimate)' : ''}</span></span>
          <label className="flex items-center gap-1 text-xs">Hours<input type="number" min={0.25} max={12} step={0.25} className="!w-20" value={i.hours} onChange={(e) => setItems((a) => a!.map((x, k) => (k === idx ? { ...x, hours: e.target.value } : x)))} /></label>
          <button className="tp-btn tp-btn-ghost" aria-label="Move up" onClick={() => move(idx, -1)}>↑</button><button className="tp-btn tp-btn-ghost" aria-label="Move down" onClick={() => move(idx, 1)}>↓</button><button className="tp-btn tp-btn-ghost" aria-label={`Remove ${i.title}`} onClick={() => setItems((a) => a!.filter((_, k) => k !== idx))}>Remove</button></li>))}</ul>}
      {data.suggested.skipped.length > 0 && <p className="mt-3 text-xs" style={{ color: 'var(--tp-mute)' }}>Not fitting today: {data.suggested.skipped.map((s: any) => s.title).join(', ')}</p>}
      <p className="mt-3 text-xs" style={{ color: total > 12 ? '#FCA5A5' : 'var(--tp-mute)' }}>Total planned: {total} h. {data.suggested.note}</p>
      <div className="mt-4 flex flex-wrap gap-2"><button className="tp-btn" disabled={busy || !items.length || total > 12} onClick={save}>{busy ? 'Saving…' : 'Accept plan'}</button><button className="tp-btn tp-btn-ghost" onClick={() => setItems(data.suggested.items.map((i: any) => ({ ...i })))}>Reset to suggestion</button></div>
      {toast.node}
    </Card>
  );
}

function Comm() {
  const { data: d, err, loading } = useLoad<any>('/api/team/ai/communication'); if (loading && !d) return <Skel n={3} h={80} />; if (err || !d) return <Err msg={err || 'Failed'} />;
  return (<div className="grid gap-5"><p className="text-xs" style={{ color: 'var(--tp-mute)' }}>{d.method}</p>
    <div className="grid gap-4 sm:grid-cols-3"><Stat l="Messages (14 days)" v={d.total} /><Stat l="Unread" v={d.unread} bad={d.unread > 0} /><Stat l="Action items" v={d.action_items.length} /></div>
    <div className="grid gap-5 lg:grid-cols-2"><Card title="Important messages">{!d.important.length ? <Empty title="None detected" /> : <ul className="grid gap-2 text-sm">{d.important.map((m: any, i: number) => <li key={i} className="tp-glass p-3"><b>{m.sender}</b> · {m.thread}<br />{m.text}</li>)}</ul>}</Card>
      <Card title="Action items">{!d.action_items.length ? <Empty title="None detected" /> : <ul className="grid gap-2 text-sm">{d.action_items.map((m: any, i: number) => <li key={i} className="tp-glass p-3">{m.text}<br /><span className="text-xs" style={{ color: 'var(--tp-mute)' }}>{m.from} · {m.thread}</span></li>)}</ul>}</Card></div>
    <Card title="Thread summaries">{!d.threads.length ? <Empty title="No recent messages" /> : <ul className="grid gap-2 text-sm">{d.threads.map((t: any) => <li key={t.thread} className="tp-glass p-3"><b>{t.thread}</b> · {t.count} message(s){t.unread ? `, ${t.unread} unread` : ''}<br /><span style={{ color: 'var(--tp-mute)' }}>{t.last}</span></li>)}</ul>}</Card></div>);
}
