import { z } from 'zod';
import { one, query } from './db';
import { sniffDoc } from './portal';

const nz = (m: number) => z.string().trim().max(m).nullish().transform((v) => v || null);
const url = z.string().trim().max(300).refine((v) => /^https?:\/\/[^\s]+$/i.test(v), 'Links must start with http:// or https://');
export const profileSchema = z.object({
  phone: z.string().trim().min(6, 'Phone is required.').max(40).regex(/^[+()\-\s\d.]{6,}$/, 'Enter a valid phone number.'),
  location: z.string().trim().min(2, 'Location is required.').max(120),
  bio: z.string().trim().min(20, 'Write a short bio (at least 20 characters).').max(1000),
  skills: z.array(z.string().trim().min(1).max(60)).min(1, 'Add at least one skill.').max(30),
  experience: z.array(z.object({ role: z.string().trim().min(1).max(120), company: nz(120), start: nz(20), end: nz(20), description: nz(800) })).max(15).default([]),
  portfolio_links: z.array(url).max(10).default([]),
  social_links: z.object({ linkedin: url.optional().or(z.literal('')), github: url.optional().or(z.literal('')) }).partial().default({}),
});
export const editSchema = profileSchema.partial();
export const PHOTO_MAX = 2 * 1024 * 1024;
export async function savePhoto(file: File): Promise<{ id: string } | { error: string }> {
  if (file.size > PHOTO_MAX) return { error: 'Photo must be 2 MB or smaller.' };
  const buf = Buffer.from(await file.arrayBuffer()); const mime = sniffDoc(buf);
  if (!mime || !mime.startsWith('image/')) return { error: 'Photo must be a PNG, JPEG or WebP image.' };
  const o = await (await import('./image-optimize')).optimizeImage(buf, mime);
  const r = await one<{ id: string }>('INSERT INTO media(mime, data) VALUES ($1,$2) RETURNING id', [o.mime, o.data]);
  return { id: r!.id };
}
export const cleanSocial = (o: Record<string, string | undefined>) => Object.fromEntries(Object.entries(o).filter(([, v]) => v));
export async function applyProfile(accountId: number, d: z.infer<typeof editSchema>, photoId?: string | null) {
  await query(`UPDATE team_accounts SET phone=coalesce($2,phone), location=coalesce($3,location), bio=coalesce($4,bio), skills=coalesce($5,skills),
      experience=coalesce($6::jsonb,experience), portfolio_links=coalesce($7::jsonb,portfolio_links), social_links=coalesce($8::jsonb,social_links), photo_id=coalesce($9,photo_id), updated_at=now() WHERE id=$1`,
    [accountId, d.phone ?? null, d.location ?? null, d.bio ?? null, d.skills ?? null, d.experience ? JSON.stringify(d.experience) : null, d.portfolio_links ? JSON.stringify(d.portfolio_links) : null,
      d.social_links ? JSON.stringify(cleanSocial(d.social_links as any)) : null, photoId ?? null]);
}
