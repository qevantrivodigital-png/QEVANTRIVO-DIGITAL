import { z } from 'zod';
import { serviceSlug } from './service-slug';
import { TEAM_RESERVED } from './team-reserved';

const nz = (max: number) => z.string().trim().max(max).nullish().transform((v) => (v ? v : null));
const req = (max: number, msg: string) => z.string().trim().min(1, msg).max(max);
const url = z.string().trim().max(300).nullish().transform((v) => (v ? v : null))
  .refine((v) => !v || /^https?:\/\/[^\s]+$/i.test(v), 'URL must start with http:// or https://');
const date = z.string().trim().nullish().transform((v) => (v ? v : null))
  .refine((v) => !v || /^\d{4}-\d{2}-\d{2}$/.test(v), 'Use a valid date');
const year = z.number().int().min(1950).max(2100).nullish().transform((v) => v ?? null);
const list = (n: number, max: number) => z.array(z.string().trim().min(1).max(max)).max(n).default([]);
const uuid = z.string().uuid().nullish().transform((v) => v ?? null);

export const teamSchema = z.object({
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Slug may contain only lowercase letters, numbers and hyphens.').max(80).refine((v) => !TEAM_RESERVED.includes(v), 'This slug is reserved for the team portal. Choose another.'),
  full_name: req(120, 'Full name is required.'),
  job_title: req(120, 'Job title is required.'),
  department: nz(80),
  is_leader: z.boolean().default(false),
  photo_id: uuid,
  short_bio: nz(240),
  seo_title: nz(70), seo_description: nz(180), photo_alt: nz(160), seo_noindex: z.boolean().default(false),
  summary: nz(6000),
  quote: nz(400),
  location: nz(120),
  career_start_year: z.number().int().min(1960).max(2100).nullish().transform((v) => v ?? null),
  availability: z.enum(['Available', 'Busy', 'On leave']).nullish().transform((v) => v ?? null),
  languages: list(12, 40),
  expertise: list(20, 80),
  responsibilities: list(20, 160),
  experience_summary: nz(500),
  public_email: z.string().trim().max(200).nullish().transform((v) => (v ? v : null)).refine((v) => !v || z.string().email().safeParse(v).success, 'Enter a valid email.'),
  public_phone: z.string().trim().max(40).nullish().transform((v) => (v ? v : null)).refine((v) => !v || /^[+()\-\s\d.]{6,}$/.test(v), 'Enter a valid phone number.'),
  linkedin_url: url, github_url: url, x_url: url, facebook_url: url, instagram_url: url,
  youtube_url: url, website_url: url, behance_url: url, dribbble_url: url,
  published: z.boolean().default(false),
  internal_notes: nz(3000),
  services: z.array(serviceSlug).max(40).default([]),
  skills: z.array(z.object({ name: req(80, 'Skill name is required.'), level: z.number().int().min(0).max(100).nullish().transform((v) => v ?? null), category: nz(60) })).max(40).default([]),
  experience: z.array(z.object({ role: req(120, 'Role is required.'), company: nz(120), start_date: date, end_date: date, description: nz(1500) })).max(20).default([]),
  education: z.array(z.object({ degree: req(160, 'Degree is required.'), institution: nz(160), start_year: year, end_year: year, description: nz(800) })).max(20).default([]),
  certifications: z.array(z.object({ title: req(160, 'Title is required.'), issuer: nz(120), year, credential_url: url })).max(20).default([]),
  projects: z.array(z.object({
    title: req(160, 'Project title is required.'), description: nz(1500), role_in_project: nz(120),
    service_slug: serviceSlug.nullish().transform((v) => v ?? null),
    project_url: url, image_id: uuid, portfolio_id: z.number().int().nullish().transform((v) => v ?? null), published: z.boolean().default(true),
  })).max(30).default([]),
  milestones: z.array(z.object({ title: req(160, 'Milestone title is required.'), description: nz(800), date })).max(30).default([]),
});
export type TeamInput = z.infer<typeof teamSchema>;
