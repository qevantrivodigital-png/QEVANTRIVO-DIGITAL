import { admin, json } from '@/lib/api';
import { query } from '@/lib/db';

export const GET = admin(async (req) => {
  const slug = (req.nextUrl.searchParams.get('slug') || '').toLowerCase();
  const exclude = Number(req.nextUrl.searchParams.get('exclude') || 0) || 0;
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return json({ available: false });
  return json({ available: (await query('SELECT 1 FROM showcase_projects WHERE slug=$1 AND id <> $2', [slug, exclude])).length === 0 });
});
