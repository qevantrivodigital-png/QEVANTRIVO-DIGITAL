import { admin, json } from '@/lib/api';
import { projectHealthList } from '@/lib/workforce';
export const GET = admin(async (req) => {
  const sp = req.nextUrl.searchParams; const h = sp.get('health'); const limit = Math.min(Math.max(Number(sp.get('limit')) || 100, 1), 500); const rows = await projectHealthList();
  return json({ rows: (h ? rows.filter((r) => r.health === h) : rows).slice(0, limit), total: h ? rows.filter((r) => r.health === h).length : rows.length, counts: rows.reduce((a: Record<string, number>, r) => ((a[r.health] = (a[r.health] || 0) + 1), a), {}), note: 'Health is computed from recorded tasks and milestones. Completion forecasts are predictions, not facts.' });
});
