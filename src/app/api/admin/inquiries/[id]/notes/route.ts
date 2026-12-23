import { z } from 'zod';
import { admin, body, intParam, json } from '@/lib/api';
import { one } from '@/lib/db';

export const POST = admin(async (req, { params, admin: me }) => {
  const id = intParam(params.id);
  const { body: text } = await body(req, z.object({ body: z.string().trim().min(1, 'Note cannot be empty.').max(3000) }));
  const row = await one('INSERT INTO inquiry_notes(inquiry_id, admin_id, body) VALUES ($1,$2,$3) RETURNING id, body, created_at', [id, me.id, text]);
  return json({ note: { ...row, author: me.name } }, 201);
});
