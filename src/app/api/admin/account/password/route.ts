import { z } from 'zod';
import { admin, body, fail, json } from '@/lib/api';
import { one, query } from '@/lib/db';
import { hashPassword, validatePasswordStrength, verifyPassword } from '@/lib/auth';
import { hit } from '@/lib/ratelimit';

export const POST = admin(async (req, { admin: me }) => {
  const d = await body(req, z.object({ current: z.string().max(200), next: z.string().max(200) }));
  if (!(await hit(`pwchange:${me.id}`, 5, 900)).allowed) return fail('Too many attempts. Try again later.', 429);
  const row = await one<{ password_hash: string }>('SELECT password_hash FROM admins WHERE id=$1', [me.id]);
  if (!row || !(await verifyPassword(d.current, row.password_hash))) return fail('Current password is incorrect.', 403);
  const weak = validatePasswordStrength(d.next); if (weak) return fail(weak, 422);
  await query('UPDATE admins SET password_hash=$1 WHERE id=$2', [await hashPassword(d.next), me.id]);
  await query('DELETE FROM sessions WHERE admin_id=$1 AND id<>$2', [me.id, me.sessionId]); // keep this device, sign out others
  return json({ ok: true });
});
