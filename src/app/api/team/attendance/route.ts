import { z } from 'zod';
import { fail, json } from '@/lib/api';
import { member } from '@/lib/team-api';
import { one, query } from '@/lib/db';
import { attendanceSummary } from '@/lib/team-portal';
import { logTeam } from '@/lib/team-auth';
export const GET = member(async (_r, { me }) => json(await attendanceSummary(me.id)));
/** All times are taken from the server clock, never from the browser. */
export const POST = member(async (req, { me }) => {
  const p = z.object({ action: z.enum(['clock_in', 'clock_out', 'break_start', 'break_end']) }).safeParse(await req.json().catch(() => null)); if (!p.success) return fail('Invalid request.', 422);
  const act = await one<any>('SELECT id, break_started_at FROM team_attendance WHERE account_id=$1 AND clock_out IS NULL', [me.id]);
  switch (p.data.action) {
    case 'clock_in':
      if (act) return fail('You are already clocked in.', 409);
      try { await query('INSERT INTO team_attendance(account_id, clock_in) VALUES ($1, now())', [me.id]); } catch (e: any) { if (e.code === '23505') return fail('You are already clocked in.', 409); throw e; } break;
    case 'clock_out':
      if (!act) return fail('You are not clocked in.', 409);
      await query('UPDATE team_attendance SET break_seconds = break_seconds + CASE WHEN break_started_at IS NOT NULL THEN extract(epoch FROM (now()-break_started_at))::int ELSE 0 END, break_started_at=NULL, clock_out=now() WHERE id=$1', [act.id]); break;
    case 'break_start':
      if (!act) return fail('Clock in first.', 409); if (act.break_started_at) return fail('You are already on a break.', 409);
      await query('UPDATE team_attendance SET break_started_at=now() WHERE id=$1', [act.id]); break;
    case 'break_end':
      if (!act || !act.break_started_at) return fail('You are not on a break.', 409);
      await query('UPDATE team_attendance SET break_seconds = break_seconds + extract(epoch FROM (now()-break_started_at))::int, break_started_at=NULL WHERE id=$1', [act.id]); break;
  }
  await logTeam(me.id, 'member', p.data.action);
  return json({ ok: true, ...(await attendanceSummary(me.id)) });
});
