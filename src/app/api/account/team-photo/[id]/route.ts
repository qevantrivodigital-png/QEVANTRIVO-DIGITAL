import { NextResponse } from 'next/server';
import { account } from '@/lib/account-api';
import { fail, intParam } from '@/lib/api';
import { one } from '@/lib/db';

// A team member's photo is served here only if that person works on one of this client's projects (even if their public profile is unpublished).
export const GET = account(async (_r, { client, params }) => {
  const id = intParam(params.id);
  const m = await one<any>(`SELECT m.mime, m.data FROM team_profiles t JOIN media m ON m.id=t.photo_id WHERE t.id=$1 AND (
      EXISTS (SELECT 1 FROM showcase_registrations r WHERE r.account_id=$2 AND r.assigned_to=t.id)
      OR EXISTS (SELECT 1 FROM registration_tasks k JOIN showcase_registrations r ON r.id=k.registration_id WHERE r.account_id=$2 AND k.assignee_id=t.id))`, [id, client.id]);
  if (!m) return fail('Not found', 404);
  return new NextResponse(new Uint8Array(m.data), { headers: { 'Content-Type': m.mime, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'private, max-age=300' } });
});
