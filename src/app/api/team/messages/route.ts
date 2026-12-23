import { fail, json } from '@/lib/api';
import { member } from '@/lib/team-api';
import { one, query } from '@/lib/db';
import { canSeeProject, ownTask, storeTeamFile } from '@/lib/team-portal';
import { notifyAdminTeam } from '@/lib/team-auth';

/** scope=direct (default) | task&task_id= | project&registration_id= . A member only ever sees their own direct/task threads. */
export const GET = member(async (req, { me }) => {
  const sp = req.nextUrl.searchParams; const scope = sp.get('scope') || 'direct';
  const sel = `SELECT m.id, m.sender, m.sender_name, m.body, m.created_at, m.file_id, f.name AS file_name, (m.sender_account_id=$1) AS mine FROM team_messages m LEFT JOIN team_files f ON f.id=m.file_id`;
  let rows: any[] = [];
  if (scope === 'direct') rows = await query(`${sel} WHERE m.scope='direct' AND m.account_id=$2 ORDER BY m.created_at ASC LIMIT 300`, [me.id, me.id]);
  else if (scope === 'task') { const t = await ownTask(me, Number(sp.get('task_id'))); if (!t) return fail('Task not found.', 404); rows = await query(`${sel} WHERE m.scope='task' AND m.task_id=$2 AND m.account_id=$3 ORDER BY m.created_at ASC LIMIT 300`, [me.id, t.id, me.id]); }
  else if (scope === 'project') {
    const rid = Number(sp.get('registration_id')); if (!(await canSeeProject(me, rid)) || me.permissions?.project_discussions === false) return fail('Project not found.', 404);
    rows = await query(`${sel} WHERE m.scope='project' AND m.registration_id=$2 ORDER BY m.created_at ASC LIMIT 300`, [me.id, rid]);
  } else return fail('Invalid scope.', 422);
  const ids = rows.filter((r) => !r.mine).map((r) => r.id);
  if (ids.length) await query('INSERT INTO team_message_reads(message_id, account_id) SELECT unnest($1::int[]), $2 ON CONFLICT DO NOTHING', [ids, me.id]);
  const unreadDirect = await one<any>(`SELECT count(*)::int AS n FROM team_messages m WHERE m.scope='direct' AND m.account_id=$1 AND m.sender='admin' AND NOT EXISTS (SELECT 1 FROM team_message_reads x WHERE x.message_id=m.id AND x.account_id=$1)`, [me.id]);
  return json({ rows, unread: unreadDirect.n });
});
export const POST = member(async (req, { me }) => {
  let text = ''; let file: File | null = null; let scope = 'direct'; let taskId: number | null = null; let regId: number | null = null;
  if ((req.headers.get('content-type') || '').includes('multipart/form-data')) {
    const fd = await req.formData(); text = String(fd.get('body') || ''); scope = String(fd.get('scope') || 'direct'); taskId = Number(fd.get('task_id')) || null; regId = Number(fd.get('registration_id')) || null;
    const f = fd.get('file'); if (f instanceof File && f.size > 0) file = f;
  } else { const j: any = await req.json().catch(() => ({})); text = String(j.body || ''); scope = String(j.scope || 'direct'); taskId = Number(j.task_id) || null; regId = Number(j.registration_id) || null; }
  text = text.trim(); if (!text && !file) return fail('Write a message first.', 422); if (text.length > 4000) return fail('Message is too long.', 422);
  if (scope === 'task') { if (!taskId || !(await ownTask(me, taskId))) return fail('Task not found.', 404); }
  else if (scope === 'project') { if (!regId || !(await canSeeProject(me, regId)) || me.permissions?.project_discussions === false) return fail('Project not found.', 404); }
  else if (scope !== 'direct') return fail('Invalid scope.', 422);
  let fileId: string | null = null;
  if (file) { const r = await storeTeamFile({ file, accountId: me.id, registrationId: regId, taskId, by: 'member' }); if ('error' in r) return fail(r.error, 422); fileId = r.id; }
  await query(`INSERT INTO team_messages(scope,account_id,task_id,registration_id,sender,sender_account_id,sender_name,body,file_id,read_by_admin) VALUES ($1,$2,$3,$4,'member',$2,$5,$6,$7,false)`, [scope, me.id, scope === 'task' ? taskId : null, scope === 'project' ? regId : null, me.full_name, text || '(attachment)', fileId]);
  await notifyAdminTeam('New team message', `${me.full_name}: ${text.slice(0, 100)}`, `/admin/team-hub/${me.id}?tab=messages`);
  return json({ ok: true }, 201);
});
