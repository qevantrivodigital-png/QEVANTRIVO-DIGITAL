import { z } from 'zod';
import { admin, body, fail, intParam, json } from '@/lib/api';
import { one, logActivity } from '@/lib/db';
import { notifyClient } from '@/lib/portal';

export const PATCH = admin(async (req, { params }) => {
  const id = intParam(params.id);
  const d = await body(req, z.object({ status: z.enum(['Requested', 'Confirmed', 'Cancelled', 'Completed']), meeting_link: z.string().trim().max(300).optional().transform((v) => v || null).refine((v) => !v || /^https:\/\//.test(v), 'Meeting link must start with https://'), admin_note: z.string().trim().max(500).optional().transform((v) => v || null) }));
  const m = await one<any>('UPDATE meetings SET status=$1, meeting_link=$2, admin_note=$3 WHERE id=$4 RETURNING account_id, meeting_type, starts_at', [d.status, d.meeting_link, d.admin_note, id]);
  if (!m) return fail('Not found', 404);
  if (d.status === 'Confirmed') await notifyClient(m.account_id, 'Meeting scheduled', `Your ${m.meeting_type} on ${new Date(m.starts_at).toUTCString()} is confirmed.`, '/account/book-a-call');
  if (d.status === 'Cancelled') await notifyClient(m.account_id, 'Meeting cancelled', `Your ${m.meeting_type} was cancelled by the team.`, '/account/book-a-call');
  await logActivity(`Meeting #${id} set to ${d.status}`);
  return json({ ok: true });
});
