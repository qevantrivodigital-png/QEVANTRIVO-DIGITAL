import { z } from 'zod';
import { fail, json } from '@/lib/api';
import { member } from '@/lib/team-api';
import { one, query } from '@/lib/db';
import { buildPlan, memberTasks } from '@/lib/workforce-ai';
export const GET = member(async (_r, { me }) => {
  const [suggested, saved] = await Promise.all([buildPlan(me), one<any>('SELECT items, status FROM team_daily_plans WHERE account_id=$1 AND plan_date=CURRENT_DATE', [me.id])]);
  return json({ suggested, saved });
});
/** Accept (as suggested) or save a modified plan. Only the member's own open tasks are allowed; official task data is never changed. */
export const POST = member(async (req, { me }) => {
  const p = z.object({ items: z.array(z.object({ task_id: z.number().int().positive(), hours: z.number().min(0.25).max(12) })).max(30) }).safeParse(await req.json().catch(() => null)); if (!p.success) return fail('Invalid plan.', 422);
  if (new Set(p.data.items.map((i) => i.task_id)).size !== p.data.items.length) return fail('A task can appear only once.', 422);
  if (p.data.items.reduce((s, i) => s + i.hours, 0) > 12) return fail('A day plan cannot exceed 12 hours.', 422);
  const mine = new Map((await memberTasks(me)).filter((t) => t.status !== 'Completed').map((t) => [t.id, t]));
  for (const i of p.data.items) if (!mine.has(i.task_id)) return fail('You can only plan your own open tasks.', 404);
  const sug = await buildPlan(me); const same = sug.items.length === p.data.items.length && sug.items.every((s: any) => p.data.items.some((i) => i.task_id === s.task_id && Math.abs(i.hours - s.hours) < 0.01));
  const items = p.data.items.map((i) => ({ task_id: i.task_id, hours: i.hours, title: mine.get(i.task_id).title, project: mine.get(i.task_id).project }));
  await query(`INSERT INTO team_daily_plans(account_id, plan_date, items, status) VALUES ($1, CURRENT_DATE, $2, $3) ON CONFLICT (account_id, plan_date) DO UPDATE SET items=$2, status=$3`, [me.id, JSON.stringify(items), same ? 'Accepted' : 'Modified']);
  return json({ ok: true, status: same ? 'Accepted' : 'Modified' });
});
