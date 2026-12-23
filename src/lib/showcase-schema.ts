import { z } from 'zod';
import { serviceSlug } from './service-slug';

const nz = (max: number) => z.string().trim().max(max).nullish().transform((v) => (v ? v : null));
const req = (max: number, msg: string) => z.string().trim().min(1, msg).max(max);
const url = z.string().trim().max(300).nullish().transform((v) => (v ? v : null)).refine((v) => !v || /^https?:\/\/[^\s]+$/i.test(v), 'URL must start with http:// or https://');
const list = (n = 30, max = 80) => z.array(z.string().trim().min(1).max(max)).max(n).default([]);
const uuid = z.string().uuid().nullish().transform((v) => v ?? null);
const int = (min: number, max: number) => z.number().int().min(min).max(max).nullish().transform((v) => v ?? null);

export const COMPLEXITY = ['Basic', 'Standard', 'Advanced', 'Enterprise'] as const;
export const GALLERY_KINDS = ['Screenshot', 'Desktop', 'Mobile', 'Dashboard', 'Other'] as const;
export const REG_STATUSES = ['Pending', 'Under Review', 'Contacted', 'Discussion', 'Approved', 'In Development', 'Completed', 'Rejected', 'Cancelled'] as const;

export const showcaseSchema = z.object({
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Slug may contain only lowercase letters, numbers and hyphens.').max(80),
  title: req(140, 'Title is required.'),
  short_description: z.string().trim().max(280).default(''),
  description: z.string().trim().max(10000).default(''),
  category: serviceSlug,
  project_type: nz(80),
  featured: z.boolean().default(false),
  status: z.enum(['draft', 'published', 'archived']).default('draft'),
  cover_image_id: uuid, thumb_image_id: uuid, logo_image_id: uuid,
  video_url: url, demo_url: url, case_study_url: url,
  languages: list(), frontend: list(), backend: list(), databases: list(), frameworks: list(), integrations: list(), dev_tools: list(),
  security_measures: list(20, 160), hosting: nz(120),
  delivery_days: int(1, 1500),
  complexity: z.enum(COMPLEXITY).nullish().transform((v) => v ?? null),
  stages: list(20, 160), milestones: list(20, 160),
  testing_process: nz(3000), deployment_process: nz(3000), support_details: nz(3000),
  maintenance_available: z.boolean().default(false), support_days: int(0, 3650), responsive: z.boolean().default(false),
  benefits: list(20, 160),
  starting_price: z.number().min(0).max(100000000).nullish().transform((v) => v ?? null),
  currency: z.string().trim().regex(/^[A-Z]{3}$/, 'Use a 3-letter currency code, e.g. USD.').default('USD'),
  seo_title: nz(70), seo_description: nz(180), seo_keywords: nz(300), seo_canonical: url, seo_og_image_id: z.string().uuid().nullish().transform((v) => v ?? null), seo_noindex: z.boolean().default(false),
  features: z.array(z.object({ title: req(120, 'Feature title is required.'), description: nz(1000), benefit: nz(600), icon: nz(40), category: nz(60) })).max(80).default([]),
  gallery: z.array(z.object({ image_id: z.string().uuid(), kind: z.enum(GALLERY_KINDS).default('Screenshot'), alt: nz(200) })).max(40).default([]),
});
export type ShowcaseInput = z.infer<typeof showcaseSchema>;

export const registrationSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your full name.').max(120),
  phone: z.string().trim().regex(/^[+()\-\s\d.]{7,25}$/, 'Enter a valid phone number.'),
  business_name: nz(160),
  requirements: z.string().trim().min(20, 'Please describe your requirements (at least 20 characters).').max(5000),
  extra_features: nz(3000), timeline: nz(100), budget: nz(100), message: nz(3000),
  consent: z.literal(true, { message: 'Please accept the privacy policy and terms.' }),
  file_ids: z.array(z.string().uuid()).max(3).default([]),
});
export const reviewSchema = z.object({
  registration_id: z.number().int().positive(),
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().min(3, 'Please add a short title.').max(120),
  body: z.string().trim().min(20, 'Please write at least 20 characters.').max(3000),
});
