import { admin, json } from '@/lib/api';
import { getAnalytics, RANGES, RangeKey } from '@/lib/analytics';

export const GET = admin(async (req) => {
  const k = req.nextUrl.searchParams.get('range') ?? '30d';
  return json(await getAnalytics((k in RANGES ? k : '30d') as RangeKey));
});
