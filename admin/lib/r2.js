// Cloudflare R2 through its S3-compatible API.
import { DeleteObjectCommand, ListObjectsV2Command, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';

export const R2_VARIABLES = ['R2_ACCOUNT_ID', 'R2_ACCESS_KEY_ID', 'R2_SECRET_ACCESS_KEY', 'R2_BUCKET', 'R2_PUBLIC_URL'];
const PREFIX = 'portfolio/';

/** Returns { configured: false, missing } until every R2_* variable is set. */
export function createR2(env = process.env) {
  const missing = R2_VARIABLES.filter(name => !env[name]);
  if (missing.length) return { configured: false, missing };

  const publicUrl = env.R2_PUBLIC_URL.replace(/\/+$/, '');
  if (!publicUrl.startsWith('https://')) return { configured: false, missing: ['R2_PUBLIC_URL (must start with https://)'] };

  const bucket = env.R2_BUCKET;
  const client = new S3Client({
    region: 'auto',
    endpoint: `https://${env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId: env.R2_ACCESS_KEY_ID, secretAccessKey: env.R2_SECRET_ACCESS_KEY }
  });
  const urlFor = key => `${publicUrl}/${key}`;

  return {
    configured: true,
    publicHost: new URL(publicUrl).host,
    urlFor,
    async list() {
      const objects = [];
      let ContinuationToken;
      do {
        const page = await client.send(new ListObjectsV2Command({ Bucket: bucket, Prefix: PREFIX, ContinuationToken }));
        for (const item of page.Contents ?? []) objects.push({ key: item.Key, url: urlFor(item.Key), size: item.Size, lastModified: item.LastModified });
        ContinuationToken = page.IsTruncated ? page.NextContinuationToken : undefined;
      } while (ContinuationToken);
      return objects.sort((a, b) => new Date(b.lastModified) - new Date(a.lastModified));
    },
    async put(key, body, contentType) {
      // Keys contain a content hash, so the object never changes and can be cached forever.
      await client.send(new PutObjectCommand({ Bucket: bucket, Key: key, Body: body, ContentType: contentType, CacheControl: 'public, max-age=31536000, immutable' }));
      return urlFor(key);
    },
    async remove(key) {
      if (!key.startsWith(PREFIX)) throw new Error(`Refusing to delete ${key}: only ${PREFIX} objects are managed here`);
      await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
    }
  };
}
