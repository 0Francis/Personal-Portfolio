import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { HTTPException } from 'hono/http-exception';
import { MAX_UPLOAD_BYTES, imageKey, processImage } from '../lib/images.js';

export function imageRoutes({ store, r2 }) {
  const requireR2 = () => {
    if (!r2.configured) throw new HTTPException(503, { message: `R2 is not configured. Set ${r2.missing.join(', ')} in .env and restart the admin.` });
  };

  /** Images on R2 only render once its host is allowlisted, so add it the first time it is needed. */
  const allowR2Host = () => {
    const config = store.readConfig();
    if (config.imageHosts.includes(r2.publicHost)) return false;
    store.writeConfig({ ...config, imageHosts: [...config.imageHosts, r2.publicHost] });
    return true;
  };

  return new Hono()
    .get('/', async c => {
      requireR2();
      const images = await r2.list();
      return c.json(images.map(image => ({ ...image, usedBy: store.referencesTo(image.url) })));
    })
    .post('/', bodyLimit({ maxSize: MAX_UPLOAD_BYTES, onError: () => { throw new HTTPException(413, { message: 'Images must be under 20 MB' }); } }), async c => {
      requireR2();
      const form = await c.req.parseBody();
      const file = form.file;
      if (!(file instanceof File) || !file.type.startsWith('image/')) throw new HTTPException(400, { message: 'Choose an image file to upload' });
      let processed;
      try {
        processed = await processImage(Buffer.from(await file.arrayBuffer()));
      } catch {
        throw new HTTPException(400, { message: `${file.name} could not be read as an image` });
      }
      const key = imageKey(form.name || file.name, processed.data);
      const url = await r2.put(key, processed.data, 'image/webp');
      const hostAdded = allowR2Host();
      return c.json({ key, url, width: processed.width, height: processed.height, bytes: processed.data.length, hostAdded }, 201);
    })
    .delete('/', async c => {
      requireR2();
      const key = c.req.query('key') ?? '';
      const usedBy = store.referencesTo(r2.urlFor(key));
      if (usedBy.length && c.req.query('force') !== '1') return c.json({ error: 'This image is still in use', usedBy }, 409);
      await r2.remove(key);
      return c.json({ deleted: key });
    });
}
