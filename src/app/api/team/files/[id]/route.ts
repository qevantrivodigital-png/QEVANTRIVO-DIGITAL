import { NextRequest } from 'next/server';
import { fail } from '@/lib/api';
import { getTeamMember } from '@/lib/team-auth';
import { one } from '@/lib/db';
/** Private file download. Allowed only for files the member uploaded, files attached to their own tasks by an admin, or admin messages to them. */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const me = await getTeamMember(); if (!me || me.status !== 'Approved') return fail('Please sign in.', 401);
  const { id } = await params; if (!/^[0-9a-f-]{36}$/i.test(id)) return fail('Not found', 404);
  const f = await one<any>(`SELECT f.name, f.mime, f.data FROM team_files f WHERE f.id=$1 AND (
      f.account_id=$2 AND f.uploaded_by='member'
      OR (f.uploaded_by='admin' AND (EXISTS (SELECT 1 FROM registration_tasks t WHERE t.id=f.task_id AND t.assignee_id=$3) OR EXISTS (SELECT 1 FROM team_messages m WHERE m.file_id=f.id AND m.account_id=$2 AND m.scope='direct')))
      OR EXISTS (SELECT 1 FROM team_messages m WHERE m.file_id=f.id AND m.account_id=$2))`, [id, me.id, me.profile_id]);
  if (!f) return fail('Not found', 404);
  return new Response(new Uint8Array(f.data), { headers: { 'Content-Type': f.mime, 'Content-Disposition': `attachment; filename="${encodeURIComponent(f.name)}"`, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'private, no-store' } });
}
