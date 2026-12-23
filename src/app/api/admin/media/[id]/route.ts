import { admin, fail } from '@/lib/api';
import { one } from '@/lib/db';

export const GET = admin(async (_r, { params }) => {
  if (!/^[0-9a-f-]{36}$/i.test(params.id)) return fail('Not found', 404);
  const row = await one<{ mime: string; data: Buffer }>('SELECT mime, data FROM media WHERE id=$1', [params.id]);
  if (!row) return fail('Not found', 404);
  return new Response(new Uint8Array(row.data), { headers: { 'Content-Type': row.mime, 'Cache-Control': 'private, max-age=300', 'X-Content-Type-Options': 'nosniff' } });
});
