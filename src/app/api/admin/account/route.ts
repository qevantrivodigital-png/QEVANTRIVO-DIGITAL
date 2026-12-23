import { z } from 'zod';
import { admin, body, json } from '@/lib/api';
import { query, one } from '@/lib/db';
import { mailConfigured } from '@/lib/mail';

export const GET = admin(async (_r, { admin: me }) => json({ item: me, emailConfigured: mailConfigured() }));
export const PUT = admin(async (req, { admin: me }) => {
  const d = await body(req, z.object({
    name: z.string().trim().min(2).max(120),
    email: z.string().trim().email().max(200),
    notify_new_inquiry: z.boolean(), notify_email: z.boolean(),
  }));
  const row = await one('UPDATE admins SET name=$1,email=$2,notify_new_inquiry=$3,notify_email=$4 WHERE id=$5 RETURNING id,email,name,notify_new_inquiry,notify_email', [d.name, d.email, d.notify_new_inquiry, d.notify_email, me.id]);
  return json({ item: row });
});
