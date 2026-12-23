import { z } from 'zod';
import { serviceSlug } from './service-slug';

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use a valid date').optional().or(z.literal('').transform(() => undefined));
const status = z.enum(['draft', 'published', 'archived']);
export const planSchema = z.object({
  service_slug: serviceSlug, name: z.string().trim().min(2, 'Name is required').max(80), tagline: z.string().trim().max(160).default(''),
  price: z.number().min(0).max(100000000).nullable(), currency: z.string().trim().toUpperCase().length(3, 'Currency must be a 3-letter code').default('USD'),
  billing: z.enum(['One-time', 'Monthly', 'Yearly', 'Custom']), features: z.array(z.string().trim().min(1).max(160)).max(30),
  delivery_days: z.number().int().min(1).max(1500).nullable(), popular: z.boolean(), status, sort_order: z.number().int().min(0).max(9999).default(0),
});
export const offerSchema = z.object({
  title: z.string().trim().min(2, 'Title is required').max(120), description: z.string().trim().max(1000).default(''), service_slug: serviceSlug.nullable(),
  plan_id: z.number().int().positive().nullable(), discount_type: z.enum(['none', 'percent', 'amount']), discount_value: z.number().min(0).max(100000000),
  code: z.string().trim().toUpperCase().max(30).regex(/^[A-Z0-9_-]*$/, 'Code may only use letters, numbers, - and _').optional().transform((v) => v || null),
  starts_on: date, ends_on: date, terms: z.string().trim().max(1500).optional().transform((v) => v || null), status,
}).refine((o) => o.discount_type !== 'percent' || o.discount_value <= 100, { message: 'Percent discount cannot exceed 100.', path: ['discount_value'] })
  .refine((o) => !o.starts_on || !o.ends_on || o.ends_on >= o.starts_on, { message: 'End date must be after the start date.', path: ['ends_on'] });
export const registerSchema = z.object({
  plan_id: z.number().int().positive().optional(), offer_id: z.number().int().positive().optional(),
  name: z.string().trim().min(2, 'Please enter your name').max(120), phone: z.string().trim().max(30).regex(/^[+()\-\d\s]*$/, 'Phone may only contain digits, spaces and + ( ) -').optional().transform((v) => v || null),
  requirements: z.string().trim().max(2000).optional().transform((v) => v || null), consent: z.literal(true, { message: 'Please agree to be contacted.' }),
}).refine((r) => r.plan_id || r.offer_id, { message: 'Choose a plan or an offer.' });
