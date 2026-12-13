// Cloudflare R2 through its S3-compatible API.
import { DeleteObjectCommand, ListObjectsV2Command, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';

export const R2_VARIABLES = ['R2_ACCOUNT_ID', 'R2_ACCESS_KEY_ID', 'R2_SECRET_ACCESS_KEY', 'R2_BUCKET', 'R2_PUBLIC_URL'];
const PREFIX = 'portfolio/';

const TOKEN_MIXUP = 'this looks like the "Token value"; R2 needs the Access Key ID and Secret Access Key shown under "S3 clients"';

/**
 * Catch the usual copy-paste mistakes before R2 answers with a vague error.
 * Access Key IDs are 32 hex characters and secrets 64; the Cloudflare "Token value" is neither.
 */
export function keyProblems(env) {
  const problems = [];
  const id = env.R2_ACCESS_KEY_ID.trim();
  const secret = env.R2_SECRET_ACCESS_KEY.trim();
  if (!/^[0-9a-f]{32}$/i.test(env.R2_ACCOUNT_ID.trim())) problems.push('R2_ACCOUNT_ID (should be 32 hex characters, from the R2 overview page)');
  if (id === secret) problems.push(`R2_ACCESS_KEY_ID and R2_SECRET_ACCESS_KEY are the same value: ${TOKEN_MIXUP}`);
  else {
    if (!/^[0-9a-f]{32}$/i.test(id)) problems.push(`R2_ACCESS_KEY_ID (should be 32 hex characters, got ${id.length}): ${TOKEN_MIXUP}`);
    if (!/^[0-9a-f]{64}$/i.test(secret)) problems.push(`R2_SECRET_ACCESS_KEY (should be 64 hex characters, got ${secret.length}): ${TOKEN_MIXUP}`);
  }
  if (!env.R2_PUBLIC_URL.startsWith('https://')) problems.push('R2_PUBLIC_URL (must start with https://)');
  return problems;
}

/** Returns { configured: false, missing } until every R2_* variable is set and looks right. */
export function createR2(env = process.env) {
  const missing = R2_VARIABLES.filter(name => !env[name]);
  if (missing.length) return { configured: false, missing };

  const problems = keyProblems(env);
  if (problems.length) return { configured: false, missing: problems };

  const publicUrl = env.R2_PUBLIC_URL.replace(/\/+$/, '');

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
