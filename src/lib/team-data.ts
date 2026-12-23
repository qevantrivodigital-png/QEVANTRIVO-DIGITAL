import { query } from './db';
import { cachedPublic } from './cache';
import { SOCIALS } from './social';
import { serviceTitle } from './constants';

const CARD_COLS = `id, slug, full_name, job_title, department, is_leader, photo_id, short_bio, sort_order, ${SOCIALS.map((s) => s.key).join(', ')}`;

export type SocialLink = { key: string; label: string; short: string; url: string };
const socialsOf = (r: any): SocialLink[] => SOCIALS.filter((s) => r[s.key]).map((s) => ({ key: s.key, label: s.label, short: s.short, url: r[s.key] }));

export type TeamCard = { id: number; slug: string; full_name: string; job_title: string; department: string | null; is_leader: boolean; photo_id: string | null; short_bio: string | null; services: { slug: string; title: string }[]; socials: SocialLink[] };

/** Published members only; leaders first. Never selects internal_notes. */
async function loadTeamCards(): Promise<TeamCard[]> {
  const [rows, svc] = await Promise.all([
    query(`SELECT ${CARD_COLS} FROM team_profiles WHERE published ORDER BY is_leader DESC, sort_order, id`),
    query(`SELECT s.profile_id, s.service_slug FROM team_profile_services s JOIN team_profiles p ON p.id = s.profile_id WHERE p.published ORDER BY s.service_slug`),
  ]);
  return rows.map((r: any) => ({
    id: r.id, slug: r.slug, full_name: r.full_name, job_title: r.job_title, department: r.department, is_leader: r.is_leader, photo_id: r.photo_id, short_bio: r.short_bio,
    services: svc.filter((s: any) => s.profile_id === r.id).map((s: any) => ({ slug: s.service_slug, title: serviceTitle(s.service_slug) })),
    socials: socialsOf(r),
  }));
}

const teamCardsCached = cachedPublic('team-cards', loadTeamCards, 120);
export const getTeamCards = (): Promise<TeamCard[]> => teamCardsCached();

export async function getTeamMember(slug: string) {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return null;
  const rows = await query(
    `SELECT id, slug, full_name, job_title, department, is_leader, photo_id, photo_alt, seo_title, seo_description, seo_noindex, short_bio, summary, quote, location, career_start_year, availability, languages, expertise, responsibilities,
            experience_summary, public_email, public_phone, ${SOCIALS.map((s) => s.key).join(', ')}, updated_at
       FROM team_profiles WHERE slug=$1 AND published`, [slug]);
  const m: any = rows[0]; if (!m) return null;
  const [services, skills, experience, education, certifications, projects, milestones] = await Promise.all([
    query('SELECT service_slug FROM team_profile_services WHERE profile_id=$1 ORDER BY service_slug', [m.id]),
    query('SELECT name, level, category FROM team_profile_skills WHERE profile_id=$1 ORDER BY sort_order, id', [m.id]),
    query('SELECT role, company, start_date::text, end_date::text, description FROM team_profile_experience WHERE profile_id=$1 ORDER BY sort_order, id', [m.id]),
    query('SELECT degree, institution, start_year, end_year, description FROM team_profile_education WHERE profile_id=$1 ORDER BY sort_order, id', [m.id]),
    query('SELECT title, issuer, year, credential_url FROM team_profile_certifications WHERE profile_id=$1 ORDER BY sort_order, id', [m.id]),
    query('SELECT title, description, role_in_project, service_slug, project_url, image_id FROM team_profile_projects WHERE profile_id=$1 AND published ORDER BY sort_order, id', [m.id]),
    query('SELECT title, description, date::text FROM team_profile_milestones WHERE profile_id=$1 ORDER BY sort_order, id', [m.id]),
  ]);
  const years = m.career_start_year ? Math.max(0, new Date().getFullYear() - m.career_start_year) : null;
  return {
    ...m, socials: socialsOf(m), years,
    services: services.map((s: any) => ({ slug: s.service_slug, title: serviceTitle(s.service_slug) })),
    skills, experience, education, certifications,
    projects: projects.map((p: any) => ({ ...p, service_title: p.service_slug ? serviceTitle(p.service_slug) : null })),
    milestones,
  };
}
export type TeamMember = NonNullable<Awaited<ReturnType<typeof getTeamMember>>>;

export async function getOtherMembers(slug: string, limit = 3): Promise<TeamCard[]> {
  return (await getTeamCards()).filter((m) => m.slug !== slug).slice(0, limit);
}
export async function getTeamSlugs() {
  try { return await query<{ slug: string; updated_at: string }>('SELECT slug, updated_at FROM team_profiles WHERE published ORDER BY sort_order'); } catch { return []; }
}
