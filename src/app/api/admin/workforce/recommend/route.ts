import { z } from 'zod';
import { admin, body, json } from '@/lib/api';
import { recommend } from '@/lib/workforce';
import { hit } from '@/lib/ratelimit';
const schema = z.object({ registration_id: z.number().int().positive().optional(), title: z.string().trim().min(2).max(160), description: z.string().trim().max(3000).nullish(),
  required_skills: z.array(z.string().trim().min(1).max(60)).max(20).default([]), priority: z.enum(['Low', 'Medium', 'High', 'Urgent']).default('Medium'), estimated_hours: z.number().min(0).max(1000).nullish().transform((v) => v ?? null), due_date: z.string().nullish() });
/** Read-only: ranks members. It never assigns anything. */
export const POST = admin(async (req, { admin: a }) => {
  if (!(await hit(`aiwf:rec:${a.id}`, 60, 3600)).allowed) return json({ error: 'Too many requests.' }, 429);
  const d = await body(req, schema); return json({ ...(await recommend({ ...d, description: d.description ?? null })), disclaimer: 'Recommendation only. An administrator must approve the assignment.' });
});
