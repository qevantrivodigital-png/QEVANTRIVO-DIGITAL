import { account } from '@/lib/account-api';
import { json } from '@/lib/api';
import { getBooking, slotsFor } from '@/lib/booking';

export const GET = account(async (req) => {
  const cfg = await getBooking(); const date = req.nextUrl.searchParams.get('date') ?? '';
  return json({ slots: await slotsFor(date, cfg), duration: cfg.duration, days: cfg.days, horizon: cfg.horizon_days, tzOffsetMin: cfg.tzOffsetMin });
});
