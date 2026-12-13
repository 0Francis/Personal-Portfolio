import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { renderMarkdown } from '../../scripts/build-content.js';

export function postRoutes({ store }) {
  return new Hono()
    .get('/', c => c.json(store.listPosts()))
    // Rendered by the build's own Markdown pipeline, so the preview matches the live page.
    .post('/preview', async c => c.json({ html: renderMarkdown(String((await c.req.json()).body ?? '')) }))
    .get('/:slug', c => {
      const post = store.readPost(c.req.param('slug'));
      if (!post) throw new HTTPException(404, { message: 'Post not found' });
      return c.json(post);
    })
    .post('/', async c => c.json(store.savePost(await c.req.json()), 201))
    .put('/:slug', async c => c.json(store.savePost(await c.req.json(), c.req.param('slug'))))
    .delete('/:slug', c => {
      if (!store.deletePost(c.req.param('slug'))) throw new HTTPException(404, { message: 'Post not found' });
      return c.json({ deleted: true });
    });
}
