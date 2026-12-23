import { json } from '@/lib/api';
import { member } from '@/lib/team-api';
import { query } from '@/lib/db';
import { memberTasks } from '@/lib/workforce-ai';
import { dashboard, parseRange, performance, activityFor } from '@/lib/team-portal';
import { runSweep } from '@/lib/workforce';
export const GET = member(async (_r, { me }) => {
  void runSweep().catch(() => {});
  const [tasks, dash, perf, act, week] = await Promise.all([memberTasks(me), dashboard(me, parseRange({ range: '7d' })), performance(me.id, me.profile_id), activityFor(me.id, 10),
    query(`WITH d AS (SELECT generate_series(CURRENT_DATE - 6, CURRENT_DATE, interval '1 day')::date AS day) SELECT to_char(d.day,'Dy') AS label, count(t.id)::int AS done FROM d LEFT JOIN registration_tasks t ON t.assignee_id=$1 AND t.status='Completed' AND t.completed_at::date=d.day GROUP BY d.day ORDER BY d.day`, [me.profile_id])]);
  const open = tasks.filter((t) => t.status !== 'Completed');
  const intelligence = open.map((t) => ({ id: t.id, title: t.title, project: t.project, status: t.status, priority: t.priority, due_date: t.due_date, percent: t.percent, overdue: t.overdue, remaining_hours: t.remaining_hours, blocked_by: t.blocked_by, requirements: t.completion_requirements, start_date: t.start_date }));
  return json({ overview: { projects: dash.activeProjects, pending: open.length, completed: tasks.length - open.length, overdue: open.filter((t) => t.overdue).length, upcoming: dash.deadlines, weekly: week }, intelligence, performance: perf, activity: act });
});
