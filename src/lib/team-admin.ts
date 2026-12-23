import { ZodError } from 'zod';
import { query, tx, logActivity } from './db';
import { cleanupMedia } from './media-cleanup';
import type { TeamInput } from './team-schema';

const SOCIAL_COLS = ['linkedin_url', 'github_url', 'x_url', 'facebook_url', 'instagram_url', 'youtube_url', 'website_url', 'behance_url', 'dribbble_url'] as const;

export async function saveProfile(id: number | null, d: TeamInput): Promise<number> {
  const old = { photo: null as string | null, images: [] as string[] };
  const savedId = await tx(async (q) => {
    const dup = await q('SELECT id FROM team_profiles WHERE slug=$1 AND id <> $2', [d.slug, id ?? 0]);
    if (dup.length) throw new ZodError([{ code: 'custom', path: ['slug'], message: 'This URL slug is already used by another member.' }]);

    const cols = ['slug', 'full_name', 'job_title', 'department', 'is_leader', 'photo_id', 'short_bio', 'seo_title', 'seo_description', 'photo_alt', 'seo_noindex', 'summary', 'quote', 'location', 'career_start_year',
      'availability', 'languages', 'expertise', 'responsibilities', 'experience_summary', 'public_email', 'public_phone', ...SOCIAL_COLS, 'published', 'internal_notes'] as const;
    const vals = cols.map((c) => (d as any)[c]);

    let pid: number;
    if (id) {
      const prev = await q<{ photo_id: string | null }>('SELECT photo_id FROM team_profiles WHERE id=$1 FOR UPDATE', [id]);
      if (!prev.length) throw new ZodError([{ code: 'custom', path: [], message: 'Team member not found.' }]);
      old.photo = prev[0].photo_id;
      old.images = (await q<{ image_id: string }>('SELECT image_id FROM team_profile_projects WHERE profile_id=$1 AND image_id IS NOT NULL', [id])).map((r) => r.image_id);
      await q(`UPDATE team_profiles SET ${cols.map((c, i) => `${c}=$${i + 1}`).join(', ')}, updated_at=now() WHERE id=$${cols.length + 1}`, [...vals, id]);
      pid = id;
      for (const t of ['team_profile_services', 'team_profile_skills', 'team_profile_experience', 'team_profile_education', 'team_profile_certifications', 'team_profile_projects', 'team_profile_milestones'])
        await q(`DELETE FROM ${t} WHERE profile_id=$1`, [pid]);
    } else {
      const r = await q<{ id: number }>(
        `INSERT INTO team_profiles(${cols.join(',')}, sort_order) VALUES (${cols.map((_, i) => `$${i + 1}`).join(',')}, (SELECT coalesce(max(sort_order),0)+1 FROM team_profiles)) RETURNING id`, vals);
      pid = r[0].id;
    }

    for (const s of d.services) await q('INSERT INTO team_profile_services(profile_id, service_slug) VALUES ($1,$2)', [pid, s]);
    for (const [i, x] of d.skills.entries()) await q('INSERT INTO team_profile_skills(profile_id,name,level,category,sort_order) VALUES ($1,$2,$3,$4,$5)', [pid, x.name, x.level, x.category, i]);
    for (const [i, x] of d.experience.entries()) await q('INSERT INTO team_profile_experience(profile_id,role,company,start_date,end_date,description,sort_order) VALUES ($1,$2,$3,$4,$5,$6,$7)', [pid, x.role, x.company, x.start_date, x.end_date, x.description, i]);
    for (const [i, x] of d.education.entries()) await q('INSERT INTO team_profile_education(profile_id,degree,institution,start_year,end_year,description,sort_order) VALUES ($1,$2,$3,$4,$5,$6,$7)', [pid, x.degree, x.institution, x.start_year, x.end_year, x.description, i]);
    for (const [i, x] of d.certifications.entries()) await q('INSERT INTO team_profile_certifications(profile_id,title,issuer,year,credential_url,sort_order) VALUES ($1,$2,$3,$4,$5,$6)', [pid, x.title, x.issuer, x.year, x.credential_url, i]);
    for (const [i, x] of d.projects.entries()) await q('INSERT INTO team_profile_projects(profile_id,title,description,role_in_project,service_slug,project_url,image_id,portfolio_id,published,sort_order) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)', [pid, x.title, x.description, x.role_in_project, x.service_slug, x.project_url, x.image_id, x.portfolio_id, x.published, i]);
    for (const [i, x] of d.milestones.entries()) await q('INSERT INTO team_profile_milestones(profile_id,title,description,date,sort_order) VALUES ($1,$2,$3,$4,$5)', [pid, x.title, x.description, x.date, i]);
    return pid;
  });

  const keep = new Set([d.photo_id, ...d.projects.map((p) => p.image_id)]);
  await cleanupMedia([old.photo, ...old.images].filter((x) => x && !keep.has(x)));
  await logActivity(`Team member ${d.full_name} ${id ? 'updated' : 'added'}${d.published ? '' : ' (draft)'}`);
  return savedId;
}

export async function deleteProfile(id: number) {
  const imgs = await query<{ id: string }>(
    `SELECT photo_id AS id FROM team_profiles WHERE id=$1 AND photo_id IS NOT NULL
     UNION SELECT image_id FROM team_profile_projects WHERE profile_id=$1 AND image_id IS NOT NULL`, [id]);
  const gone = await query<{ full_name: string }>('DELETE FROM team_profiles WHERE id=$1 RETURNING full_name', [id]);
  await cleanupMedia(imgs.map((r) => r.id));
  if (gone[0]) await logActivity(`Team member ${gone[0].full_name} deleted`);
}

export async function getProfileForEdit(id: number) {
  const [rows, services, skills, experience, education, certifications, projects, milestones] = await Promise.all([
    query('SELECT * FROM team_profiles WHERE id=$1', [id]),
    query('SELECT service_slug FROM team_profile_services WHERE profile_id=$1', [id]),
    query('SELECT name, level, category FROM team_profile_skills WHERE profile_id=$1 ORDER BY sort_order, id', [id]),
    query('SELECT role, company, start_date::text, end_date::text, description FROM team_profile_experience WHERE profile_id=$1 ORDER BY sort_order, id', [id]),
    query('SELECT degree, institution, start_year, end_year, description FROM team_profile_education WHERE profile_id=$1 ORDER BY sort_order, id', [id]),
    query('SELECT title, issuer, year, credential_url FROM team_profile_certifications WHERE profile_id=$1 ORDER BY sort_order, id', [id]),
    query('SELECT title, description, role_in_project, service_slug, project_url, image_id, portfolio_id, published FROM team_profile_projects WHERE profile_id=$1 ORDER BY sort_order, id', [id]),
    query('SELECT title, description, date::text FROM team_profile_milestones WHERE profile_id=$1 ORDER BY sort_order, id', [id]),
  ]);
  if (!rows[0]) return null;
  return { ...rows[0], services: services.map((s: any) => s.service_slug), skills, experience, education, certifications, projects, milestones };
}
