import { z } from 'zod';
import crypto from 'node:crypto';
import { body, fail, json, primaryAdmin } from '@/lib/api';
import { one, query } from '@/lib/db';
import { hashPassword } from '@/lib/auth';
import { auditAdmin } from '@/lib/google-login';

export const GET = primaryAdmin(async () => json({
  rows: await query(`SELECT a.id, a.email, a.name, a.is_primary, a.status, a.google_sub IS NOT NULL AS google_linked, a.last_login_at, a.created_at, a.revoked_at, b.email AS added_by FROM admins a LEFT JOIN admins b ON b.id=a.added_by ORDER BY a.is_primary DESC, a.created_at`),
  audit: await query('SELECT id, actor_email, action, target_email, detail, created_at FROM admin_audit ORDER BY id DESC LIMIT 100'),
}));

/** Primary Admin grants admin access to a specific Google email. The person is NOT created as a primary and gets no password (Google sign-in only). */
export const POST = primaryAdmin(async (req, { admin }) => {
  const d = await body(req, z.object({ email: z.string().trim().toLowerCase().email().max(200), name: z.string().trim().max(120).optional() }));
  if (await one('SELECT 1 AS x FROM admins WHERE lower(email)=$1', [d.email])) return fail('This email already has an admin record. Reactivate it from the list if it was revoked.', 409);
  const unusable = await hashPassword(crypto.randomBytes(32).toString('base64url')); // random: password login is impossible until they use "Forgot password"
  const row = await one<{ id: number }>("INSERT INTO admins(email, name, password_hash, is_primary, status, added_by) VALUES ($1,$2,$3,FALSE,'Active',$4) RETURNING id", [d.email, d.name || d.email.split('@')[0], unusable, admin.id]);
  await auditAdmin(admin, 'admin_added', d.email, 'Admin access granted');
  return json({ ok: true, id: row!.id }, 201);
});
