'use client';
import { api } from '@/lib/client';
import { PageHeader, Card, useData, Loading, ErrorBox, Empty, run } from '@/components/admin/ui';
import Link from 'next/link';

export default function Roles() {
  const { data, loading, error, reload } = useData<any>('/api/admin/team-hub?tab=active&page=1');
  async function save(m: any, patch: any): Promise<void> { await run(() => api(`/api/admin/team-hub/${m.id}`, { method: 'PUT', json: patch }), 'Saved'); }
  return (
    <>
      <PageHeader title="Roles & Permissions" subtitle="Roles control what a member can see. Status, approvals and pay-related data are never editable by members." />
      <div className="mb-5 grid gap-4 sm:grid-cols-2"><Card className="p-5"><h2 className="font-semibold">Member</h2><p className="mt-1 text-sm text-navy/65">Sees only their own tasks, the projects they are assigned to, their own deliverables, attendance and messages.</p></Card>
        <Card className="p-5"><h2 className="font-semibold">Team Lead</h2><p className="mt-1 text-sm text-navy/65">Everything a Member has, plus read-only task status of teammates inside the projects they work on.</p></Card></div>
      {loading && !data ? <Loading /> : error || !data ? <ErrorBox message={error || 'Failed'} retry={reload} /> : !data.rows.length ? <Card><Empty title="No active members yet" /></Card> : (
        <Card className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="text-left text-xs text-navy/55"><th className="p-3">Member</th><th>Role</th><th>See client name</th><th>Project discussions</th></tr></thead><tbody>{data.rows.map((m: any) => <Perm key={m.id} m={m} save={save} />)}</tbody></table></Card>)}
    </>
  );
}
function Perm({ m, save }: { m: any; save: (m: any, p: any) => Promise<void> }) {
  const { data, reload } = useData<any>(`/api/admin/team-hub/${m.id}`); const p = data?.member?.permissions || {};
  return <tr className="border-t border-line"><td className="p-3"><Link href={`/admin/team-hub/${m.id}`} className="font-semibold text-royal hover:underline">{m.full_name}</Link></td>
    <td><select aria-label={`Role for ${m.full_name}`} className="rounded-lg border border-line px-2 py-1" value={m.role} onChange={(e) => save(m, { role: e.target.value })}><option>Member</option><option>Team Lead</option></select></td>
    <td><input type="checkbox" aria-label="See client name" checked={!!p.view_client_name} disabled={!data} onChange={async (e) => { await save(m, { permissions: { view_client_name: e.target.checked, project_discussions: p.project_discussions !== false } }); reload(); }} /></td>
    <td><input type="checkbox" aria-label="Project discussions" checked={p.project_discussions !== false} disabled={!data} onChange={async (e) => { await save(m, { permissions: { view_client_name: !!p.view_client_name, project_discussions: e.target.checked } }); reload(); }} /></td></tr>;
}
