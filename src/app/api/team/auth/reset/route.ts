import { NextRequest } from 'next/server';
import { z } from 'zod';
import { fail, json, handleError } from '@/lib/api';
import { hashToken, hashPassword, validatePasswordStrength } from '@/lib/auth';
import { one, query } from '@/lib/db';
import { originOk } from '@/lib/team-api';
import { revokeSessions, logTeam } from '@/lib/team-auth';

const schema = z.object({ token: z.string().min(20).max(200), password: z.string().min(1).max(200) });
export async function POST(req: NextRequest) {
  try {
    if (!originOk(req)) return fail('Bad origin', 403);
    const p = schema.safeParse(await req.json().catch(() => null)); if (!p.success) return fail('Invalid request.', 422);
    const weak = validatePasswordStrength(p.data.password); if (weak) return fail(weak, 422);
    const r = await one<any>('SELECT id, account_id FROM team_password_resets WHERE token_hash=$1 AND used_at IS NULL AND expires_at > now()', [hashToken(p.data.token)]);
    if (!r) return fail('This reset link is invalid or has expired.', 400);
    await query('UPDATE team_accounts SET password_hash=$1, updated_at=now() WHERE id=$2', [await hashPassword(p.data.password), r.account_id]);
    await query('UPDATE team_password_resets SET used_at=now() WHERE id=$1', [r.id]);
    await revokeSessions(r.account_id); await logTeam(r.account_id, 'member', 'password_reset');
    return json({ ok: true });
  } catch (e) { return handleError(e); }
}
