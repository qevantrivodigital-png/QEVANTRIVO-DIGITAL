import { admin, body, json } from '@/lib/api';
import { query, one } from '@/lib/db';
import { faqSchema } from '@/lib/schemas';

export const GET = admin(async () => json({ items: await query('SELECT * FROM faqs ORDER BY sort_order, id') }));
export const POST = admin(async (req) => {
  const d = await body(req, faqSchema);
  const row = await one('INSERT INTO faqs(question,answer,published,sort_order) VALUES ($1,$2,$3,(SELECT coalesce(max(sort_order),0)+1 FROM faqs)) RETURNING *', [d.question, d.answer, d.published]);
  return json({ item: row }, 201);
});
