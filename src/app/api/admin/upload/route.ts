import { admin, fail, json } from '@/lib/api';
import { one } from '@/lib/db';
import { optimizeImage } from '@/lib/image-optimize';

const MAX = 4 * 1024 * 1024;
// Magic-number sniffing so a renamed file or spoofed Content-Type can't slip through. SVG is intentionally not allowed (XSS vector).
function sniff(b: Buffer): string | null {
  if (b.length > 12 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b.length > 12 && b.subarray(0, 4).toString() === 'RIFF' && b.subarray(8, 12).toString() === 'WEBP') return 'image/webp';
  return null;
}

export const POST = admin(async (req) => {
  const form = await req.formData().catch(() => null);
  const file = form?.get('file');
  if (!(file instanceof File)) return fail('No file received.', 400);
  if (file.size > MAX) return fail('Image is too large (max 4 MB).', 413);
  const buf = Buffer.from(await file.arrayBuffer());
  const mime = sniff(buf);
  if (!mime) return fail('Only PNG, JPEG or WebP images are allowed.', 415);
  const o = await optimizeImage(buf, mime);
  const row = await one<{ id: string }>('INSERT INTO media(mime,data) VALUES ($1,$2) RETURNING id', [o.mime, o.data]);
  return json({ id: row!.id, bytes: o.data.length, saved: o.saved }, 201);
});
