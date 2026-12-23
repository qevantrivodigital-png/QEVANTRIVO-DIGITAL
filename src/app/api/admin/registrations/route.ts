import { admin, json } from '@/lib/api';
import { query } from '@/lib/db';

export const GET = admin(async (req) => {
  const sp = req.nextUrl.searchParams;
  const where: string[] = []; const v: unknown[] = [];
  const add = (sql: string, val: unknown) => { v.push(val); where.push(sql.replaceAll('?', `$${v.length}`)); };
  const q = sp.get('q')?.trim(); if (q) add(`(r.name ILIKE ? OR r.email ILIKE ? OR r.reference ILIKE ?)`, `%${q.replace(/[%_]/g, '')}%`);
  const project = Number(sp.get('project')); if (project) add('r.project_id = ?', project);
  const status = sp.get('status'); if (status) add('r.status = ?', status);
  const from = sp.get('from'); if (from && /^\d{4}-\d{2}-\d{2}$/.test(from)) add('r.created_at >= ?::date', from);
  const to = sp.get('to'); if (to && /^\d{4}-\d{2}-\d{2}$/.test(to)) add(`r.created_at < ?::date + 1`, to);
  const items = await query(
    `SELECT r.id, r.reference, r.name, r.email, r.status, r.created_at, r.project_id, p.title AS project_title, t.full_name AS assigned_name
     FROM showcase_registrations r JOIN showcase_projects p ON p.id = r.project_id LEFT JOIN team_profiles t ON t.id = r.assigned_to
     ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY r.created_at DESC LIMIT 300`, v);
  const summary = await query(`SELECT status, count(*)::int AS n FROM showcase_registrations GROUP BY status`);
  return json({ items, summary });
});
