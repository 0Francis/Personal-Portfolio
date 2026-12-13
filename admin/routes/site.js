import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';

const SECTIONS = new Set(['profile', 'projects', 'experience']);

/** Profile, projects and experience. Each section is saved whole, which also covers reordering and deleting. */
export function siteRoutes({ store }) {
  return new Hono()
    .get('/', c => c.json(store.readSite()))
    .put('/:section', async c => {
      const section = c.req.param('section');
      if (!SECTIONS.has(section)) throw new HTTPException(404, { message: `Unknown section "${section}"` });
      return c.json(store.writeSiteSection(section, await c.req.json()));
    });
}
