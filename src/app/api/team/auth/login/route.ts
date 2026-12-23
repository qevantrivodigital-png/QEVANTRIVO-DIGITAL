import { NextRequest } from 'next/server';
import { z } from 'zod';
import { fail, json, handleError } from '@/lib/api';
import { verifyPassword, clientMeta } from '@/lib/auth';
import { count, record, clear } from '@/lib/ratelimit';
import { one } from '@/lib/db';
import { createTeamSession, logTeam } from '@/lib/team-auth';
import { originOk } from '@/lib/team-api';

const schema = z.object({ email: z.string().trim().email().max(200), password: z.string().min(1).max(200), remember: z.boolean().optional() });
import bcrypt from 'bcryptjs';
let DUMMY: string | null = null;

export async function POST(req: NextRequest) {
  try {
    if (!originOk(req)) return fail('Bad origin', 403);
    const p = schema.safeParse(await req.json().catch(() => null));
    if (!p.success) return fail('Enter a valid email and password.', 422);
    const { ip } = await clientMeta(); const email = p.data.email.toLowerCase();
    const kIp = `tlogin:ip:${ip}`; const kEm = `tlogin:email:${email}`;
    const [a, b] = await Promise.all([count(kIp, 900), count(kEm, 900)]);
    if (a >= 8 || b >= 8) return fail('Too many failed attempts. Please wait 15 minutes and try again.', 429);
    const acc = await one<any>('SELECT id, password_hash, status, archived, rejection_reason FROM team_accounts WHERE lower(email)=$1', [email]);
    const ok = await verifyPassword(p.data.password, acc?.password_hash || (DUMMY ??= bcrypt.hashSync('timing-equalizer', 12)));
    if (!acc || !acc.password_hash || !ok) { await Promise.all([record(kIp), record(kEm)]); return fail('Incorrect email or password.', 401); }
    if (acc.archived) return fail('This account is no longer active.', 403);
    if (acc.status === 'Pending Approval') return fail('Your profile is waiting for admin approval. You will be able to sign in once it is approved.', 403, { status: acc.status });
    if (acc.status === 'Rejected') return fail(`Your application was not approved.${acc.rejection_reason ? ' Reason: ' + acc.rejection_reason : ''}`, 403, { status: acc.status });
    if (acc.status === 'Suspended') return fail('Your account is suspended. Please contact the administrator.', 403, { status: acc.status });
    if (!['Approved', 'Profile Incomplete'].includes(acc.status)) return fail('Please use your invitation link to finish setting up your account.', 403);
    await clear(kEm);
    await createTeamSession(acc.id, !!p.data.remember);
    await logTeam(acc.id, 'member', 'login');
    return json({ ok: true, next: acc.status === 'Approved' ? '/team/dashboard' : '/team/onboarding' });
  } catch (e) { return handleError(e); }
}
