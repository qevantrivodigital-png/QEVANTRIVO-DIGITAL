import { admin, fail, json } from '@/lib/api';
import { one } from '@/lib/db';
import { audit } from '@/lib/cms';
import { sniffImage } from '@/lib/image-info';
import { optimizeImage } from '@/lib/image-optimize';

const MAX = 4 * 1024 * 1024;
/** Swaps the image bytes but keeps the same ID, so every page, service and profile that uses it updates automatically. */
export const POST = admin(async (req, { params, admin: me }) => {
  if (!/^[0-9a-f-]{36}$/i.test(params.id)) return fail('Invalid id', 400);
  const form = await req.formData().catch(() => null); const file = form?.get('file');
  if (!(file instanceof File)) return fail('No file received.', 400);
  if (file.size > MAX) return fail('Image is too large (max 4 MB).', 413);
  const buf = Buffer.from(await file.arrayBuffer()); const mime = sniffImage(buf);
  if (!mime) return fail('Only PNG, JPEG or WebP images are allowed.', 415);
  const o = await optimizeImage(buf, mime);
  const r = await one<{ id: string }>('UPDATE media SET mime=$2, data=$3 WHERE id=$1 RETURNING id', [params.id, o.mime, o.data]);
  if (!r) return fail('Not found', 404);
  await audit(me.email, 'Media Replaced', 'media', params.id, undefined, { mime: o.mime, bytes: o.data.length, saved: o.saved });
  return json({ ok: true });
});
