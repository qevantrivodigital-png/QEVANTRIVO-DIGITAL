import { NextRequest } from 'next/server';
import { z } from 'zod';
import { fail, json, handleError } from '@/lib/api';
import { one, query } from '@/lib/db';
import { hashPassword, hashToken, validatePasswordStrength } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const { token, password } = z.object({ token: z.string().min(20).max(200), password: z.string().max(200) }).parse(await req.json().catch(() => ({})));
    const weak = validatePasswordStrength(password);
    if (weak) return fail(weak, 422);
    const row = await one<{ id: number; admin_id: number }>(
      'SELECT id, admin_id FROM password_resets WHERE token_hash=$1 AND NOT used AND expires_at > now()', [hashToken(token)]);
    if (!row) return fail('This reset link is invalid or has expired.', 400);
    await query('UPDATE admins SET password_hash=$1 WHERE id=$2', [await hashPassword(password), row.admin_id]);
    await query('UPDATE password_resets SET used=TRUE WHERE id=$1', [row.id]);
    await query('DELETE FROM sessions WHERE admin_id=$1', [row.admin_id]); // sign out everywhere
    return json({ ok: true });
  } catch (e) { return handleError(e); }
}
