import { account } from '@/lib/account-api';
import { fail, intParam, json } from '@/lib/api';
import { query } from '@/lib/db';
import { notifyAdmin } from '@/lib/portal';

// Cancel own upcoming meeting (at least 2 hours before it starts). Rescheduling = cancel and book again.
export const PATCH = account(async (_r, { client, params }) => {
  const id = intParam(params.id);
  const rows = await query(`UPDATE meetings SET status='Cancelled' WHERE id=$1 AND account_id=$2 AND status IN ('Requested','Confirmed') AND starts_at > now() + interval '2 hours' RETURNING id`, [id, client.id]);
  if (!rows.length) return fail('This meeting can no longer be cancelled online (less than 2 hours away, or already closed).', 409);
  await notifyAdmin('Meeting cancelled', `${client.name || client.email} cancelled a meeting.`, '/admin/meetings');
  return json({ ok: true });
});
