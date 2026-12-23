import 'server-only';

/**
 * Shrinks an uploaded image: caps the longest side at 2000 px, auto-rotates from EXIF (metadata is stripped),
 * and re-encodes as WebP (keeps transparency). The original is kept whenever the result would not be smaller,
 * and on any failure, so an upload never breaks because of optimisation.
 */
export async function optimizeImage(buf: Buffer, mime: string): Promise<{ data: Buffer; mime: string; saved: number }> {
  try {
    const sharp = (await import('sharp')).default;
    const out = await sharp(buf, { failOn: 'none' }).rotate().resize({ width: 2000, height: 2000, fit: 'inside', withoutEnlargement: true }).webp({ quality: 82, effort: 4 }).toBuffer();
    if (out.length < buf.length) return { data: out, mime: 'image/webp', saved: buf.length - out.length };
  } catch { /* fall through: keep original */ }
  return { data: buf, mime, saved: 0 };
}
