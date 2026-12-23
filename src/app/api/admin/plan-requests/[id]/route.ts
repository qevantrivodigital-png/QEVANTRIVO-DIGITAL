import { z } from 'zod';
import { admin, body, fail, intParam, json } from '@/lib/api';
import { one, logActivity } from '@/lib/db';
import { notifyClient } from '@/lib/portal';

export const PATCH = admin(async (req, { params }) => {
  const id = intParam(params.id);
  const d = await body(req, z.object({ status: z.enum(['New', 'Contacted', 'In Discussion', 'Converted', 'Closed']), admin_note: z.string().trim().max(2000).optional().transform((v) => v || null) }));
  const r = await one<any>('UPDATE plan_registrations SET status=$1, admin_note=$2, updated_at=now() WHERE id=$3 RETURNING account_id, reference, item_title, (SELECT status FROM plan_registrations WHERE id=$3) AS prev', [d.status, d.admin_note, id]);
  if (!r) return fail('Not found', 404);
  if (r.prev !== d.status) await notifyClient(r.account_id, 'Request updated', `${r.item_title} (${r.reference}) is now "${d.status}".`, '/account/projects');
  await logActivity(`Plan request ${r.reference} → ${d.status}`);
  return json({ ok: true });
});
