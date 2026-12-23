import { NextRequest } from 'next/server';
import { json, fail } from '@/lib/api';
import { destroyTeamSession } from '@/lib/team-auth';
import { originOk } from '@/lib/team-api';
export async function POST(req: NextRequest) {
  if (!originOk(req)) return fail('Bad origin', 403);
  await destroyTeamSession(); return json({ ok: true });
}
