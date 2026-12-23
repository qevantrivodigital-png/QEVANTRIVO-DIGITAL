import { z } from 'zod';
import { admin, body, json } from '@/lib/api';
import { setSetting } from '@/lib/settings';
import { getBooking } from '@/lib/booking';

const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:MM');
export const GET = admin(async () => json({ item: await getBooking() }));
export const PUT = admin(async (req) => {
  const d = await body(req, z.object({ days: z.array(z.number().int().min(0).max(6)).max(7), start: hhmm, end: hhmm, duration: z.number().int().min(15).max(120), tzOffsetMin: z.number().int().min(-720).max(840), notice_hours: z.number().int().min(0).max(168), horizon_days: z.number().int().min(1).max(90) }).refine((v) => v.start < v.end, { message: 'End time must be after start time.' }));
  await setSetting('booking', d); return json({ ok: true });
});
