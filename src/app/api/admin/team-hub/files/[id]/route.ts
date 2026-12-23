import { NextRequest } from 'next/server';
import { getAdmin } from '@/lib/auth';
import { one } from '@/lib/db';
import { fail } from '@/lib/api';
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await getAdmin())) return fail('Unauthorized', 401);
  const { id } = await params; if (!/^[0-9a-f-]{36}$/i.test(id)) return fail('Not found', 404);
  const f = await one<any>('SELECT name, mime, data FROM team_files WHERE id=$1', [id]); if (!f) return fail('Not found', 404);
  return new Response(new Uint8Array(f.data), { headers: { 'Content-Type': f.mime, 'Content-Disposition': `attachment; filename="${encodeURIComponent(f.name)}"`, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'private, no-store' } });
}
