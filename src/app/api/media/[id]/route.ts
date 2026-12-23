import { NextRequest } from 'next/server';
import { one } from '@/lib/db';
import { getAdmin } from '@/lib/auth';

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new Response('Not found', { status: 404 });
  // Public only when attached to PUBLISHED content (portfolio item, team member photo, or a published team project image).
  // Signed-in admins may preview any media (e.g. images in unpublished page drafts); everyone else only gets media attached to PUBLISHED content.
  const isAdmin = !!(await getAdmin().catch(() => null));
  const row = isAdmin ? await one<{ mime: string; ver: string }>('SELECT m.mime, md5(octet_length(m.data)::text || substring(m.data from 1 for 2048)) AS ver FROM media m WHERE m.id=$1', [id]) : await one<{ mime: string; ver: string }>(
    `SELECT m.mime, md5(octet_length(m.data)::text || substring(m.data from 1 for 2048)) AS ver FROM media m WHERE m.id=$1 AND (
       EXISTS (SELECT 1 FROM portfolio p WHERE p.image_id=m.id AND p.published)
    OR EXISTS (SELECT 1 FROM team_profiles t WHERE t.photo_id=m.id AND t.published)
    OR EXISTS (SELECT 1 FROM showcase_projects sp WHERE sp.status='published' AND (sp.cover_image_id=m.id OR sp.thumb_image_id=m.id OR sp.logo_image_id=m.id))
    OR EXISTS (SELECT 1 FROM showcase_gallery g JOIN showcase_projects sp ON sp.id=g.project_id WHERE g.image_id=m.id AND sp.status='published')
    OR EXISTS (SELECT 1 FROM cms_pages cp WHERE cp.status='published' AND (cp.featured_image_id=m.id OR strpos(cp.published_sections::text, m.id::text) > 0 OR strpos(cp.seo::text, m.id::text) > 0))
    OR EXISTS (SELECT 1 FROM services sv WHERE sv.visible AND sv.image_id=m.id)
    OR EXISTS (SELECT 1 FROM team_profile_projects tp JOIN team_profiles t ON t.id=tp.profile_id WHERE tp.image_id=m.id AND tp.published AND t.published))`, [id]);
  if (!row) return new Response('Not found', { status: 404 });
  // Authorisation is re-checked on every request (unpublished content stops being served), but the heavy image bytes are only read when the browser needs them.
  const etag = `"${id}-${row.ver.slice(0, 12)}"`; const headers = { 'Cache-Control': isAdmin ? 'private, no-store' : 'public, max-age=300, stale-while-revalidate=3600', ETag: etag, 'X-Content-Type-Options': 'nosniff' };
  if (!isAdmin && req.headers.get('if-none-match') === etag) return new Response(null, { status: 304, headers });
  const blob = await one<{ data: Buffer }>('SELECT data FROM media WHERE id=$1', [id]);
  if (!blob) return new Response('Not found', { status: 404 });
  return new Response(new Uint8Array(blob.data), { headers: { ...headers, 'Content-Type': row.mime } });
}
