import { z } from 'zod';
import { body, fail, json, primaryAdmin } from '@/lib/api';
import { one, query } from '@/lib/db';
import { verifyPassword } from '@/lib/auth';
import { auditAdmin } from '@/lib/google-login';
import { hit } from '@/lib/ratelimit';

/** The Primary Admin sets which Google account is the Primary identity. Requires the current password; the new Google account is bound on its first sign-in. */
export const POST = primaryAdmin(async (req, { admin }) => {
  if (!(await hit(`primary-email:${admin.id}`, 5, 3600)).allowed) return fail('Too many attempts. Try again later.', 429);
  const d = await body(req, z.object({ email: z.string().trim().toLowerCase().email().max(200), password: z.string().min(1).max(200) }));
  const row = await one<{ password_hash: string }>('SELECT password_hash FROM admins WHERE id=$1', [admin.id]);
  if (!row || !(await verifyPassword(d.password, row.password_hash))) return fail('Current password is incorrect.', 401);
  if (await one('SELECT 1 AS x FROM admins WHERE lower(email)=$1 AND id<>$2', [d.email, admin.id])) return fail('That email is already used by another admin record.', 409);
  await query('UPDATE admins SET email=$1, google_sub=NULL WHERE id=$2', [d.email, admin.id]);
  await auditAdmin({ id: admin.id, email: d.email }, 'primary_email_changed', d.email, `Primary Admin Google email changed from ${admin.email}`);
  return json({ ok: true });
});
