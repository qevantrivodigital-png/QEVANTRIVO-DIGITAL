import { z } from 'zod';
import { serviceSlug } from './service-slug';
import { INQUIRY_STATUSES, PROJECT_STATUSES } from './constants';

const t = (max: number) => z.string().trim().max(max);
const optText = (max: number) => z.string().trim().max(max).optional().nullable().transform((v) => (v ? v : null));
const url = z.string().trim().max(300).optional().nullable().transform((v) => (v ? v : null))
  .refine((v) => !v || /^https?:\/\//i.test(v), 'URL must start with http:// or https://');
const optUrlOrBlank = z.string().trim().max(300).refine((v) => !v || /^https?:\/\//i.test(v), 'URL must start with http:// or https://');

export const inquirySchema = z.object({
  name: t(120).min(2, 'Please enter your full name.'),
  email: t(200).email('Please enter a valid email address.'),
  phone: t(40).min(6, 'Please enter a valid phone number.').regex(/^[+()\-\s\d.]{6,}$/, 'Please enter a valid phone number.'),
  company: optText(160),
  service: serviceSlug.min(1, 'Please select a service.'),
  budget: optText(60),
  details: t(5000).min(20, 'Please describe your project in at least 20 characters.'),
  website: z.string().max(200).optional(), // honeypot
  startedAt: z.number().optional(),
});

export const inquiryPatch = z.object({
  status: z.enum(INQUIRY_STATUSES).optional(),
  archived: z.boolean().optional(),
  client_id: z.number().int().nullable().optional(),
});

export const clientSchema = z.object({
  name: t(120).min(2, 'Name is required.'),
  email: t(200).email('Valid email required.'),
  phone: optText(40), company: optText(160),
  notes: t(5000).default(''),
});

export const projectSchema = z.object({
  client_id: z.number().int().nullable().optional(),
  inquiry_id: z.number().int().nullable().optional(),
  service_slug: serviceSlug,
  title: t(200).min(2, 'Title is required.'),
  description: t(5000).default(''),
  status: z.enum(PROJECT_STATUSES).default('Planning'),
  progress: z.number().int().min(0).max(100).default(0),
  deadline: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/).optional().nullable().or(z.literal('')).transform((v) => v || null),
});

export const serviceSchema = z.object({
  title: t(80).min(2).optional(),
  description: t(600).min(10).optional(),
  visible: z.boolean().optional(),
  sort_order: z.number().int().min(0).max(100).optional(),
  seo_title: optText(70), seo_description: optText(180), seo_keywords: optText(300), seo_noindex: z.boolean().optional(),
});

export const portfolioSchema = z.object({
  title: t(160).min(2, 'Title is required.'),
  service_slug: serviceSlug,
  description: t(1000).default(''),
  image_id: z.string().uuid().nullable().optional(),
  link_url: url,
  published: z.boolean().default(false),
});

export const faqSchema = z.object({
  question: t(300).min(5, 'Question is required.'),
  answer: t(3000).min(5, 'Answer is required.'),
  published: z.boolean().default(true),
});

export const contentSchema = z.object({
  hero_heading: t(200), hero_description: t(500), hero_cta_primary: t(40), hero_cta_secondary: t(40),
  about_heading: t(200), about_body: t(3000), services_heading: t(200), team_heading: t(200), team_text: t(500),
  contact_heading: t(200), contact_text: t(500),
  cta_heading: t(200), cta_text: t(500), footer_description: t(500),
}).partial();

export const contactSchema = z.object({
  email: t(200).refine((v) => !v || z.string().email().safeParse(v).success, 'Invalid email'),
  phone: t(40), whatsapp: t(40), address: t(300),
  facebook: optUrlOrBlank, instagram: optUrlOrBlank, linkedin: optUrlOrBlank,
  x: optUrlOrBlank, github: optUrlOrBlank, youtube: optUrlOrBlank,
}).partial();
