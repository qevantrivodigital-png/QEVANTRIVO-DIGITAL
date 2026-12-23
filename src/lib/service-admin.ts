import { z } from 'zod';
import { safeHref } from './cms';
import { slugSchema } from './cms';

const list = (n: number, len: number) => z.array(z.string().trim().min(1).max(len)).max(n).default([]);
const opt = (max: number) => z.string().trim().max(max).nullish().transform((v) => (v ? v : null));
export const serviceFields = z.object({
  title: z.string().trim().min(2).max(80), description: z.string().trim().min(10).max(600),
  category: z.string().trim().min(1).max(60).default('General'), long_description: z.string().trim().max(8000).default(''),
  features: list(30, 200), benefits: list(30, 200), technologies: list(40, 60),
  pricing_note: z.string().trim().max(300).default(''), delivery_timeline: z.string().trim().max(120).default(''),
  image_id: z.string().uuid().nullish().transform((v) => v ?? null),
  faq: z.array(z.object({ q: z.string().trim().min(1).max(200), a: z.string().trim().min(1).max(1000) })).max(20).default([]),
  cta_label: z.string().trim().max(40).default(''),
  cta_href: z.string().trim().max(300).default('').refine((v) => v === '' || safeHref(v), 'Button link must start with /, #, http(s)://, mailto: or tel:'),
  visible: z.boolean().default(true), show_on_home: z.boolean().default(true), in_navigation: z.boolean().default(true),
  ai_enabled: z.boolean().default(true), ai_requirements: z.string().trim().max(600).default(''), ai_questions: list(10, 200),
  sort_order: z.number().int().min(0).max(1000).default(100),
  seo_title: opt(70), seo_description: opt(180), seo_keywords: opt(300), seo_noindex: z.boolean().default(false),
  related_projects: z.array(z.number().int()).max(12).default([]),
});
export const serviceCreate = serviceFields.extend({ slug: slugSchema });
export const SERVICE_COLS = ['title', 'description', 'category', 'long_description', 'features', 'benefits', 'technologies', 'pricing_note', 'delivery_timeline', 'image_id', 'faq', 'cta_label', 'cta_href', 'visible', 'show_on_home', 'in_navigation', 'ai_enabled', 'ai_requirements', 'ai_questions', 'sort_order', 'seo_title', 'seo_description', 'seo_keywords', 'seo_noindex'] as const;
export const JSON_COLS = ['features', 'benefits', 'technologies', 'faq', 'ai_questions'];
