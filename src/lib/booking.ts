import { getSetting } from './settings';
import { query } from './db';

export type BookingCfg = { days: number[]; start: string; end: string; duration: number; tzOffsetMin: number; notice_hours: number; horizon_days: number };
export const DEFAULT_BOOKING: BookingCfg = { days: [1, 2, 3, 4, 5], start: '10:00', end: '18:00', duration: 30, tzOffsetMin: 300, notice_hours: 4, horizon_days: 30 };
export const getBooking = async (): Promise<BookingCfg> => ({ ...DEFAULT_BOOKING, ...(await getSetting<Partial<BookingCfg>>('booking', {})) });
const mins = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };

/** All bookable slot start times (UTC ISO) for a calendar date in the business time zone, minus taken/past ones. */
export async function slotsFor(date: string, cfg?: BookingCfg) {
  const c = cfg ?? (await getBooking());
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return [];
  const [y, mo, d] = date.split('-').map(Number);
  const dow = new Date(Date.UTC(y, mo - 1, d)).getUTCDay();
  if (!c.days.includes(dow)) return [];
  const dayStartUtc = Date.UTC(y, mo - 1, d) - c.tzOffsetMin * 60000;
  const earliest = Date.now() + c.notice_hours * 3600000; const latest = Date.now() + c.horizon_days * 86400000;
  const out: number[] = [];
  for (let t = mins(c.start); t + c.duration <= mins(c.end); t += c.duration) { const ts = dayStartUtc + t * 60000; if (ts >= earliest && ts <= latest) out.push(ts); }
  if (!out.length) return [];
  const taken = await query<{ s: string }>(`SELECT starts_at AS s FROM meetings WHERE status IN ('Requested','Confirmed') AND starts_at >= $1 AND starts_at <= $2`, [new Date(out[0]), new Date(out[out.length - 1])]);
  const used = new Set(taken.map((r) => new Date(r.s).getTime()));
  return out.filter((t) => !used.has(t)).map((t) => new Date(t).toISOString());
}
