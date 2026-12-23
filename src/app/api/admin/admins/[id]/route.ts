import { z } from 'zod';
import { body, fail, intParam, json, primaryAdmin } from '@/lib/api';
import { one, query } from '@/lib/db';
import { auditAdmin } from '@/lib/google-login';

async function target(id: number) { return one<{ id: number; email: string; is_primary: boolean; status: string }>('SELECT id, email, is_primary, status FROM admins WHERE id=$1', [id]); }

export const PATCH = primaryAdmin(async (req, { admin, params }) => {
  const id = intParam(params.id); const t = await target(id); if (!t) return fail('Not found', 404);
  if (t.is_primary) return fail('The Primary Admin cannot be changed.', 403);
  const { action } = await body(req, z.object({ action: z.enum(['revoke', 'reactivate']) }));
  if (action === 'revoke') {
    if (t.status === 'Revoked') return fail('Already revoked.', 409);
    await query("UPDATE admins SET status='Revoked', revoked_at=now() WHERE id=$1", [id]);
    await query('DELETE FROM sessions WHERE admin_id=$1', [id]); // signed out immediately
    await auditAdmin(admin, 'admin_revoked', t.email, 'Admin access revoked; sessions ended');
  } else {
    if (t.status === 'Active') return fail('Already active.', 409);
    await query("UPDATE admins SET status='Active', revoked_at=NULL WHERE id=$1", [id]);
    await auditAdmin(admin, 'admin_reactivated', t.email, 'Admin access restored');
  }
  return json({ ok: true });
});

export const DELETE = primaryAdmin(async (_req, { admin, params }) => {
  const id = intParam(params.id); const t = await target(id); if (!t) return fail('Not found', 404);
  if (t.is_primary) return fail('The Primary Admin cannot be removed.', 403);
  await query('DELETE FROM admins WHERE id=$1', [id]);
  await auditAdmin(admin, 'admin_removed', t.email, 'Admin permissions removed');
  return json({ ok: true });
});
