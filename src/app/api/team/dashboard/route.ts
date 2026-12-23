import { json } from '@/lib/api';
import { member } from '@/lib/team-api';
import { dashboard, parseRange } from '@/lib/team-portal';
export const GET = member(async (req, { me }) => {
  const sp = req.nextUrl.searchParams; const r = parseRange({ range: sp.get('range') || undefined, from: sp.get('from') || undefined, to: sp.get('to') || undefined });
  return json({ range: { key: r.key, label: r.label }, ...(await dashboard(me, r)) });
});
