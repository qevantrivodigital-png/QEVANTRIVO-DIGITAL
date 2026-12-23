'use client';
import Link from 'next/link';
import { useState } from 'react';
import { api } from '@/lib/client';
import { PageHeader, Card, useData, Loading, ErrorBox, Empty, Badge, Modal, Field, inputCls, btnPrimary, btnGhost, run, fmtDate } from '@/components/admin/ui';

export default function Employees() {
  const { data, loading, error, reload } = useData<any>('/api/admin/workforce/overview'); const [q, setQ] = useState(''); const [leave, setLeave] = useState<any>(null); const [until, setUntil] = useState('');
  if (loading && !data) return <Loading />; if (error || !data) return <ErrorBox message={error || 'Failed'} retry={reload} />;
  const rows = data.employees.filter((e: any) => e.name.toLowerCase().includes(q.toLowerCase()));
  async function setL(e: any, clear: boolean) { await run(() => api(`/api/admin/team-hub/${e.id}/action`, { method: 'POST', json: clear ? { action: 'clear_leave' } : { action: 'set_leave', until } }), 'Saved'); setLeave(null); reload(); }
  return (
    <>
      <PageHeader title="Employee Analytics" subtitle="Transparent calculations from recorded tasks only. No screen, keystroke or hidden activity monitoring." />
      <input className={`${inputCls} mb-4 max-w-sm`} placeholder="Search employee" aria-label="Search employee" value={q} onChange={(e) => setQ(e.target.value)} />
      {!rows.length ? <Card><Empty title="No employees" text="Approved team members appear here." /></Card> : <Card className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="text-left text-xs text-navy/55"><th className="p-3">Employee</th><th>Skills</th><th>Projects</th><th>Completed</th><th>Pending</th><th>Completion</th><th>On-time</th><th>Avg. duration</th><th>Workload</th><th>Availability</th></tr></thead><tbody>
        {rows.map((e: any) => (<tr key={e.id} className="border-t border-line align-top"><td className="p-3"><Link className="font-semibold text-royal hover:underline" href={`/admin/team-hub/${e.id}`}>{e.name}</Link><p className="text-xs text-navy/55">{e.designation}</p></td><td className="max-w-[10rem] text-xs">{e.skills.join(', ') || '—'}</td><td>{e.projects}</td><td>{e.completed}</td><td>{e.open_tasks}{e.overdue ? <span className="text-red-600"> ({e.overdue} overdue)</span> : null}</td>
          <td>{e.completion_rate === null ? '—' : e.completion_rate + '%'}</td><td>{e.on_time_rate === null ? '—' : e.on_time_rate + '%'}<p className="text-[11px] text-navy/45">{e.rated_tasks} rated</p></td><td>{e.avg_hours === null ? '—' : e.avg_hours + ' h'}</td>
          <td><div className="h-2 w-24 rounded-full bg-mist"><i className={`block h-2 rounded-full ${e.workload_pct > 100 ? 'bg-red-500' : e.workload_pct > 80 ? 'bg-amber-500' : 'bg-emerald-500'}`} style={{ width: Math.min(100, e.workload_pct) + '%' }} /></div><p className="text-xs">{e.workload_pct}% · {e.open_hours}/{e.capacity} h</p></td>
          <td>{e.on_leave ? <><Badge>On leave</Badge><p className="text-[11px]">until {fmtDate(e.on_leave_until)}</p><button className="text-xs text-royal hover:underline" onClick={() => setL(e, true)}>End leave</button></> : <><Badge>{e.working_now ? 'Working now' : 'Available'}</Badge><br /><button className="text-xs text-royal hover:underline" onClick={() => { setLeave(e); setUntil(''); }}>Set leave</button></>}</td></tr>))}</tbody></table></Card>}
      <p className="mt-3 text-xs text-navy/50">Completion = completed / (completed + open). On-time = completed on or before due date, among tasks with a due date (shown only as a rate; judge with the “rated” count). Workload = estimated open hours / weekly capacity.</p>
      {leave && <Modal title={`Leave for ${leave.name}`} onClose={() => setLeave(null)}><Field label="On leave until (inclusive)"><input type="date" className={inputCls} value={until} onChange={(e) => setUntil(e.target.value)} /></Field><div className="mt-4 flex justify-end gap-2"><button className={btnGhost} onClick={() => setLeave(null)}>Cancel</button><button className={btnPrimary} disabled={!until} onClick={() => setL(leave, false)}>Save</button></div></Modal>}
    </>
  );
}
