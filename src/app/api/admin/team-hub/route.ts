import { z } from 'zod';
import { admin, body, json, fail } from '@/lib/api';
import { one, query, tx } from '@/lib/db';
import { MEMBER_LIST, uniqueSlug, makeInvite, tryEmailInvite } from '@/lib/team-hub-admin';
import { logTeam } from '@/lib/team-auth';

const TABS: Record<string, string> = {
  all: 'NOT a.archived', active: "a.status='Approved' AND NOT a.archived", invited: "a.status IN ('Invited','Profile Incomplete') AND NOT a.archived", pending: "a.status='Pending Approval' AND NOT a.archived",
  rejected: "a.status='Rejected' AND NOT a.archived", suspended: "a.status='Suspended' AND NOT a.archived", archived: 'a.archived',
};
export const GET = admin(async (req) => {
  const sp = req.nextUrl.searchParams; const tab = TABS[sp.get('tab') || 'all'] || TABS.all; const q = (sp.get('q') || '').trim().slice(0, 80);
  const page = Math.max(1, Number(sp.get('page')) || 1); const size = 20;
  const params: unknown[] = []; let where = tab;
  if (q) { params.push(`%${q}%`); where += ` AND (p.full_name ILIKE $1 OR a.email ILIKE $1 OR a.designation ILIKE $1)`; }
  const [rows, total, counts] = await Promise.all([
    query(`${MEMBER_LIST} WHERE ${where} ORDER BY a.created_at DESC LIMIT ${size} OFFSET ${(page - 1) * size}`, params),
    one<any>(`SELECT count(*)::int AS n FROM team_accounts a JOIN team_profiles p ON p.id=a.profile_id WHERE ${where}`, params),
    one<any>(`SELECT count(*) FILTER (WHERE NOT archived)::int AS "all", count(*) FILTER (WHERE status='Approved' AND NOT archived)::int AS active,
      count(*) FILTER (WHERE status IN ('Invited','Profile Incomplete') AND NOT archived)::int AS invited, count(*) FILTER (WHERE status='Pending Approval' AND NOT archived)::int AS pending,
      count(*) FILTER (WHERE status='Rejected' AND NOT archived)::int AS rejected, count(*) FILTER (WHERE status='Suspended' AND NOT archived)::int AS suspended, count(*) FILTER (WHERE archived)::int AS archived FROM team_accounts`),
  ]);
  return json({ rows, total: total.n, page, size, counts });
});

const createSchema = z.object({
  full_name: z.string().trim().min(2, 'Full name is required.').max(120), email: z.string().trim().email('Enter a valid email.').max(200),
  designation: z.string().trim().min(2, 'Designation is required.').max(120), department: z.string().trim().max(80).nullish().transform((v) => v || null),
  employment_type: z.enum(['Full-time', 'Part-time', 'Contract', 'Intern']).default('Full-time'), joining_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullish().transform((v) => v || null),
  role: z.enum(['Member', 'Team Lead']).default('Member'), skills: z.array(z.string().trim().min(1).max(60)).max(30).default([]),
  permissions: z.object({ view_client_name: z.boolean().default(false), project_discussions: z.boolean().default(true) }).default({ view_client_name: false, project_discussions: true }),
});
export const POST = admin(async (req) => {
  const d = await body(req, createSchema); const email = d.email.toLowerCase();
  if (await one('SELECT 1 AS x FROM team_accounts WHERE lower(email)=$1', [email])) return fail('A team account with this email already exists.', 409, { fields: { email: 'Already exists.' } });
  const slug = await uniqueSlug(d.full_name);
  const id = await tx(async (q) => {
    const p = (await q(`INSERT INTO team_profiles(slug, full_name, job_title, department, published) VALUES ($1,$2,$3,$4,false) RETURNING id`, [slug, d.full_name, d.designation, d.department]))[0];
    const a = (await q(`INSERT INTO team_accounts(profile_id,email,status,role,permissions,designation,department,employment_type,joining_date,skills) VALUES ($1,$2,'Invited',$3,$4,$5,$6,$7,$8,$9) RETURNING id`,
      [p.id, email, d.role, JSON.stringify(d.permissions), d.designation, d.department, d.employment_type, d.joining_date, d.skills]))[0];
    return a.id as number;
  });
  const inv = await makeInvite(id); const mail = await tryEmailInvite(email, d.full_name, inv.link);
  await logTeam(id, 'admin', 'invited', email);
  return json({ ok: true, id, invite_link: inv.link, expires_hours: inv.expires_hours, emailed: mail.emailed }, 201);
});
