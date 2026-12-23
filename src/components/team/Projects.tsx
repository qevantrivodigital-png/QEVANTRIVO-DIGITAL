'use client';
import Link from 'next/link';
import { useState } from 'react';
import { Pill, useLoad, Skel, Err, Empty, fmtDate, fmtSize, tapi, useToast } from './kit';
import { Card } from './Dashboard';
import { Thread } from './Thread';

export function ProjectList() {
  const { data, err, loading } = useLoad<{ rows: any[] }>('/api/team/projects');
  if (loading && !data) return <Skel n={3} h={120} />; if (err) return <Err msg={err} />;
  if (!data?.rows.length) return <div className="tp-card"><Empty title="No projects assigned" hint="You will see a project here once an admin assigns you work on it." /></div>;
  return <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{data.rows.map((p) => { const pct = p.ms_total ? Math.round((p.ms_done / p.ms_total) * 100) : 0; return (
    <Link key={p.id} href={`/team/projects/${p.id}`} className="tp-card p-5 transition hover:-translate-y-0.5"><div className="flex items-start justify-between gap-2"><h3 className="font-bold">{p.title}</h3><span className="tp-pill pill-Medium">{p.status}</span></div>
      <p className="mt-1 text-xs" style={{ color: 'var(--tp-mute)' }}>{p.reference}{p.client ? ` · ${p.client}` : ''}</p>
      <div className="tp-bar mt-4"><i style={{ width: pct + '%' }} /></div><p className="mt-1 text-xs" style={{ color: 'var(--tp-mute)' }}>{p.ms_total ? `${p.ms_done}/${p.ms_total} milestones` : 'No milestones yet'}</p>
      <p className="mt-3 text-sm">{p.my_tasks} task{p.my_tasks === 1 ? '' : 's'} for you{p.next_due ? ` · next due ${fmtDate(p.next_due)}` : ''}</p></Link>); })}</div>;
}
export function ProjectDetail({ id }: { id: string }) {
  const { data: d, err, loading } = useLoad<any>(`/api/team/projects/${id}`);
  if (loading && !d) return <Skel n={3} h={120} />; if (err || !d) return <Err msg={err || 'Not found'} />;
  const p = d.project;
  return (
    <div className="grid gap-5">
      <Link href="/team/projects" className="text-sm underline" style={{ color: 'var(--tp-mute)' }}>← All projects</Link>
      <section className="tp-card p-6"><div className="flex flex-wrap items-center gap-3"><h2 className="text-xl font-bold">{p.title}</h2><span className="tp-pill pill-Medium">{p.status}</span></div>
        <p className="mt-1 text-sm" style={{ color: 'var(--tp-mute)' }}>{p.reference}{p.client ? ` · Client: ${p.client}` : ''}{p.category ? ` · ${p.category}` : ''}</p>{p.short_description && <p className="mt-3 text-sm">{p.short_description}</p>}</section>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Milestones">{!d.milestones.length ? <Empty title="No milestones yet" /> : <ul className="grid gap-2">{d.milestones.map((m: any) => <li key={m.id} className="tp-glass flex items-center gap-3 p-3 text-sm"><span className="flex-1">{m.name}</span><span className="text-xs" style={{ color: 'var(--tp-mute)' }}>{fmtDate(m.due_date)}</span><Pill s={m.status === 'Done' ? 'Completed' : m.status === 'In Progress' ? 'Ongoing' : 'Pending'} /></li>)}</ul>}</Card>
        <Card title="Your tasks here">{!d.my_tasks.length ? <Empty title="No tasks for you in this project" /> : <ul className="grid gap-2">{d.my_tasks.map((t: any) => <li key={t.id}><Link href={`/team/tasks/${t.id}`} className="tp-glass flex items-center gap-3 p-3 text-sm"><span className="flex-1 truncate">{t.title}</span><Pill s={t.status} /></Link></li>)}</ul>}</Card>
        {d.team_tasks.length > 0 && <Card title="Team status" sub="Visible to team leads (read only)"><ul className="grid gap-2">{d.team_tasks.map((t: any) => <li key={t.id} className="tp-glass flex items-center gap-3 p-3 text-sm"><span className="flex-1 truncate">{t.title}</span><span className="text-xs" style={{ color: 'var(--tp-mute)' }}>{t.assignee}</span><Pill s={t.status} /></li>)}</ul></Card>}
        <Card title="Documents">{!d.documents.length ? <Empty title="No shared documents" /> : <ul className="grid gap-2">{d.documents.map((f: any) => <li key={f.id} className="tp-glass flex items-center gap-3 p-3 text-sm"><a className="flex-1 truncate underline" href={`/api/team/projects/${id}/docs/${f.id}`}>{f.name}</a><span className="text-xs" style={{ color: 'var(--tp-mute)' }}>{fmtSize(f.size)}</span></li>)}</ul>}</Card>
      </div>
      {d.can_discuss && <Card title="Project discussion"><Thread scope="project" registrationId={Number(id)} /></Card>}
    </div>
  );
}
