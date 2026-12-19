import { createHash } from 'node:crypto';
import sharp from 'sharp';

export const MAX_UPLOAD_BYTES = 20 * 1024 * 1024;

/**
 * Resize to fit 1600px and convert to WebP at quality 80.
 * sharp drops EXIF and other metadata unless asked to keep it; rotate() first applies the EXIF orientation.
 */
export async function processImage(input) {
  const { data, info } = await sharp(input, { limitInputPixels: 100_000_000 })
    .rotate()
    .resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 80 })
    .toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height };
}

/** Object key such as portfolio/2026/barqata-dashboard-3f9a1c2b7d.webp. */
export function imageKey(name, data, now = new Date()) {
  const slug = String(name).toLowerCase().replace(/\.[a-z0-9]+$/, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'image';
  const hash = createHash('sha256').update(data).digest('hex').slice(0, 10);
  return `portfolio/${now.getUTCFullYear()}/${slug}-${hash}.webp`;
}
