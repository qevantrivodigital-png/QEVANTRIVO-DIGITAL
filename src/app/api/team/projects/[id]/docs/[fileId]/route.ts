import { NextRequest } from 'next/server';
import { fail } from '@/lib/api';
import { getTeamMember } from '@/lib/team-auth';
import { one } from '@/lib/db';
import { canSeeProject } from '@/lib/team-portal';
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string; fileId: string }> }) {
  const me = await getTeamMember(); if (!me || me.status !== 'Approved') return fail('Please sign in.', 401);
  const { id, fileId } = await params; const rid = Number(id), fid = fileId;
  if (!Number.isInteger(rid) || !/^[0-9a-f-]{36}$/i.test(fid) || !(await canSeeProject(me, rid))) return fail('Not found', 404);
  const f = await one<any>("SELECT name, mime, data FROM registration_files WHERE id=$1 AND registration_id=$2 AND kind <> 'Invoice' AND NOT is_final", [fid, rid]); if (!f) return fail('Not found', 404);
  return new Response(new Uint8Array(f.data), { headers: { 'Content-Type': f.mime, 'Content-Disposition': `attachment; filename="${encodeURIComponent(f.name)}"`, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'private, no-store' } });
}
