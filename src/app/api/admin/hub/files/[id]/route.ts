import { NextResponse } from 'next/server';
import { admin, fail } from '@/lib/api';
import { one } from '@/lib/db';

export const GET = admin(async (_r, { params }) => {
  if (!/^[0-9a-f-]{36}$/i.test(params.id)) return fail('Not found', 404);
  const f = await one<any>('SELECT name, mime, data FROM registration_files WHERE id=$1', [params.id]);
  if (!f) return fail('Not found', 404);
  return new NextResponse(new Uint8Array(f.data), { headers: { 'Content-Type': f.mime, 'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(f.name)}`, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'private, no-store' } });
});
