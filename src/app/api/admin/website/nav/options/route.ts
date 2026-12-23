import { admin, json } from '@/lib/api';
import { query } from '@/lib/db';
/** Link targets the menu editor can choose from. */
export const GET = admin(async () => {
  const [pages, services] = await Promise.all([
    query(`SELECT title, slug, status FROM cms_pages WHERE status <> 'archived' ORDER BY title`),
    query(`SELECT slug, title, visible FROM services ORDER BY sort_order, slug`),
  ]);
  return json({ pages, services });
});
