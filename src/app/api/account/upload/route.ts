import { account } from '@/lib/account-api';
import { fail, json } from '@/lib/api';
import { one, query } from '@/lib/db';
import { hit } from '@/lib/ratelimit';
import { optimizeImage } from '@/lib/image-optimize';

const MAX = 4 * 1024 * 1024;
function sniff(b: Buffer): string | null {
  if (b.length > 12 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b.length > 12 && b.subarray(0, 4).toString() === 'RIFF' && b.subarray(8, 12).toString() === 'WEBP') return 'image/webp';
  return null;
}
// Private reference-image upload for a project registration (max 4 MB, PNG/JPEG/WebP verified by content, never served publicly).
export const POST = account(async (req, { client }) => {
  if (!(await hit(`cupload:${client.id}`, 10, 3600)).allowed) return fail('Upload limit reached. Please try again later.', 429);
  const file = (await req.formData().catch(() => null))?.get('file');
  if (!(file instanceof File)) return fail('No file received.', 400);
  if (file.size > MAX) return fail('Image is too large (max 4 MB).', 413);
  const buf = Buffer.from(await file.arrayBuffer()); const mime = sniff(buf);
  if (!mime) return fail('Only PNG, JPEG or WebP images are allowed.', 415);
  const o = await optimizeImage(buf, mime);
  const m = await one<{ id: string }>('INSERT INTO media(mime,data) VALUES ($1,$2) RETURNING id', [o.mime, o.data]);
  await query('INSERT INTO client_uploads(media_id, account_id) VALUES ($1,$2)', [m!.id, client.id]);
  return json({ id: m!.id }, 201);
});
