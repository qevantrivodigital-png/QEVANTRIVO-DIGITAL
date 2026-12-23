import { NextResponse } from 'next/server';
import { account } from '@/lib/account-api';
import { fail } from '@/lib/api';
import { one } from '@/lib/db';

// Download only if the file belongs to a registration owned by the signed-in client.
export const GET = account(async (_r, { client, params }) => {
  if (!/^[0-9a-f-]{36}$/i.test(params.id)) return fail('Not found', 404);
  const f = await one<any>(`SELECT f.name, f.mime, f.data FROM registration_files f JOIN showcase_registrations r ON r.id=f.registration_id WHERE f.id=$1 AND r.account_id=$2 AND (NOT f.is_final OR r.status='Completed')`, [params.id, client.id]);
  if (!f) return fail('Not found', 404);
  const safe = encodeURIComponent(f.name);
  return new NextResponse(new Uint8Array(f.data), { headers: { 'Content-Type': f.mime, 'Content-Disposition': `attachment; filename*=UTF-8''${safe}`, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'private, no-store' } });
});
