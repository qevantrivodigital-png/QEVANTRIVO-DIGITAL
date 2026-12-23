import { z } from 'zod';
import { account } from '@/lib/account-api';
import { body, fail, json } from '@/lib/api';
import { one, query } from '@/lib/db';
import { hit } from '@/lib/ratelimit';
import { getBooking, slotsFor } from '@/lib/booking';
import { notifyAdmin, notifyClient, ownedReg } from '@/lib/portal';

export const GET = account(async (_r, { client }) => json({ items: await query(`SELECT id, meeting_type, starts_at, duration_min, notes, status, meeting_link, admin_note, created_at FROM meetings WHERE account_id=$1 ORDER BY starts_at DESC LIMIT 100`, [client.id]) }));

export const POST = account(async (req, { client }) => {
  const d = await body(req, z.object({ meeting_type: z.enum(['Discovery call', 'Project review', 'Support call']), starts_at: z.string().datetime(), notes: z.string().trim().max(1000).optional().transform((v) => v || null), registration_id: z.number().int().optional() }));
  if (!(await hit(`book:${client.id}`, 6, 3600)).allowed) return fail('Too many booking attempts. Please try again later.', 429);
  if (d.registration_id && !(await ownedReg(d.registration_id, client.id))) return fail('Project not found.', 404);
  const cfg = await getBooking(); const start = new Date(d.starts_at);
  const day = new Date(start.getTime() + cfg.tzOffsetMin * 60000).toISOString().slice(0, 10);
  // The slot must be one the server currently offers (right day/hours, in the future, not already taken).
  if (!(await slotsFor(day, cfg)).includes(start.toISOString())) return fail('That time is no longer available. Please pick another slot.', 409);
  const active = await one<{ n: number }>(`SELECT count(*)::int AS n FROM meetings WHERE account_id=$1 AND status IN ('Requested','Confirmed') AND starts_at > now()`, [client.id]);
  if ((active?.n ?? 0) >= 3) return fail('You already have 3 upcoming meetings. Cancel one to book another.', 409);
  try {
    const row = await one<{ id: number }>(`INSERT INTO meetings(account_id, registration_id, meeting_type, starts_at, duration_min, notes) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`, [client.id, d.registration_id ?? null, d.meeting_type, start, cfg.duration, d.notes]);
    await notifyAdmin('New meeting request', `${client.name || client.email} requested a ${d.meeting_type}.`, '/admin/meetings');
    await notifyClient(client.id, 'Meeting request received', `${d.meeting_type} on ${start.toUTCString()}. We will confirm it shortly.`, '/account/book-a-call');
    return json({ id: row!.id, status: 'Requested' }, 201);
  } catch (e: any) { if (e.code === '23505') return fail('That time was just taken. Please pick another slot.', 409); throw e; }
});
