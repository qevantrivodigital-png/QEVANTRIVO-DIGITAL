import { NextRequest } from 'next/server';
import { fail, json } from '@/lib/api';
import { checkOrigin } from '@/lib/account-api';
import { destroyClientSession } from '@/lib/client-auth';
export async function POST(req: NextRequest) { if (!checkOrigin(req)) return fail('Bad origin', 403); await destroyClientSession(); return json({ ok: true }); }
