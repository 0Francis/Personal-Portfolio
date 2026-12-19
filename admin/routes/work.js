import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';

/** Case studies: one Markdown file per project, content/work/<project id>.md. */
export function workRoutes({ store }) {
  return new Hono()
    .get('/', c => c.json(store.listCaseStudies()))
    .get('/:id', c => {
      const study = store.readCaseStudy(c.req.param('id'));
      if (!study) throw new HTTPException(404, { message: 'No case study for this project yet' });
      return c.json(study);
    })
    .put('/:id', async c => c.json(store.saveCaseStudy(c.req.param('id'), await c.req.json())))
    .delete('/:id', c => {
      if (!store.deleteCaseStudy(c.req.param('id'))) throw new HTTPException(404, { message: 'No case study for this project' });
      return c.json({ deleted: true });
    });
}
