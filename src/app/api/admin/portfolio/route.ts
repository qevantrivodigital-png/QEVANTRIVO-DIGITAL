import { admin, body, json } from '@/lib/api';
import { query, one, logActivity } from '@/lib/db';
import { portfolioSchema } from '@/lib/schemas';

export const GET = admin(async () => json({ items: await query('SELECT * FROM portfolio ORDER BY sort_order, id') }));
export const POST = admin(async (req) => {
  const d = await body(req, portfolioSchema);
  const row = await one(
    `INSERT INTO portfolio(title,service_slug,description,image_id,link_url,published,sort_order)
     VALUES ($1,$2,$3,$4,$5,$6,(SELECT coalesce(max(sort_order),0)+1 FROM portfolio)) RETURNING *`,
    [d.title, d.service_slug, d.description, d.image_id ?? null, d.link_url, d.published]);
  await logActivity(`Portfolio project "${d.title}" added`);
  return json({ item: row }, 201);
});
