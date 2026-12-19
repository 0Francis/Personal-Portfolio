// Local-only admin console. Being on this machine is the security boundary:
// it listens on 127.0.0.1, checks Host against DNS rebinding, and needs Origin + a per-run token for the API.
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { ROOT } from '../scripts/lib/content.js';
import { createGit, run } from './lib/exec.js';
import { createR2 } from './lib/r2.js';
import { ValidationError, createStore } from './lib/store.js';
import { githubRoutes } from './routes/github.js';
import { imageRoutes } from './routes/images.js';
import { postRoutes } from './routes/posts.js';
import { publishRoutes } from './routes/publish.js';
import { siteRoutes } from './routes/site.js';
import { workRoutes } from './routes/work.js';

const CSP = [
  "default-src 'self'",
  "img-src 'self' https: data: blob:",
  "style-src 'self'",
  "font-src 'self'",
  "connect-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'none'",
  "form-action 'none'"
].join('; ');

const sameToken = (given, expected) => {
  const a = Buffer.from(String(given ?? ''));
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
};

/**
 * Build the admin app. Everything with side effects outside content/ (R2, GitHub, git, the build)
 * can be swapped out, which is how the tests run it.
 */
export function createApp({
  port,
  token,
  root = ROOT,
  contentDir = join(root, 'content'),
  publicDir = join(root, 'src/public'),
  env = process.env,
  r2 = createR2(env),
  fetch = globalThis.fetch,
  git = createGit(root),
  build = () => run('npm', ['run', 'build'], { cwd: root })
}) {
  const hosts = new Set([`localhost:${port}`, `127.0.0.1:${port}`]);
  const origins = new Set([...hosts].map(host => `http://${host}`));
  const store = createStore({ contentDir, publicDir });
  const app = new Hono();

  app.use(async (c, next) => {
    if (!hosts.has(c.req.header('host') ?? '')) return c.text('Forbidden: unexpected Host header', 403);
    await next();
    c.header('Content-Security-Policy', CSP);
    c.header('X-Content-Type-Options', 'nosniff');
    c.header('Referrer-Policy', 'no-referrer');
    c.header('Cache-Control', 'no-store');
  });

  app.use('/api/*', async (c, next) => {
    const mutating = !['GET', 'HEAD', 'OPTIONS'].includes(c.req.method);
    if (mutating && !origins.has(c.req.header('origin') ?? '')) return c.json({ error: 'Forbidden: bad Origin' }, 403);
    if (!sameToken(c.req.header('x-admin-token'), token)) return c.json({ error: 'Missing or wrong admin token. Open the link printed in the terminal.' }, 401);
    await next();
  });

  const api = new Hono()
    .get('/info', c => {
      const config = store.readConfig();
      return c.json({
        siteUrl: config.siteUrl,
        previewUrl: env.PREVIEW_URL || 'http://localhost:5173',
        r2: r2.configured ? { configured: true, host: r2.publicHost } : { configured: false, missing: r2.missing },
        github: Boolean(env.GITHUB_TOKEN)
      });
    })
    .route('/site', siteRoutes({ store }))
    .route('/posts', postRoutes({ store }))
    .route('/work', workRoutes({ store }))
    .route('/images', imageRoutes({ store, r2 }))
    .route('/github', githubRoutes({ store, fetch, token: env.GITHUB_TOKEN }))
    .route('/publish', publishRoutes({ git, build, contentDir, publicDir }));
  app.route('/api', api);

  // Local images referenced by content (e.g. /assets/images/x.jpg), so the editor can show them.
  app.use('/assets/*', serveStatic({ root: publicDir }));
  app.get('/site.css', serveStatic({ path: join(root, 'src/assets/css/site.css') }));
  app.use('/*', serveStatic({ root: join(import.meta.dirname, 'public') }));

  app.onError((error, c) => {
    if (error instanceof ValidationError) return c.json({ error: 'Some fields need fixing', problems: error.problems }, 400);
    if (error instanceof HTTPException) return c.json({ error: error.message }, error.status);
    if (error instanceof SyntaxError) return c.json({ error: 'Request body is not valid JSON' }, 400);
    console.error(error);
    return c.json({ error: error.message || 'Unexpected error' }, 500);
  });
  return app;
}

if (import.meta.main ?? process.argv[1] === import.meta.filename) {
  if (existsSync(join(ROOT, '.env'))) process.loadEnvFile(join(ROOT, '.env'));
  const port = Number(process.env.ADMIN_PORT) || 4321;
  const token = randomBytes(24).toString('base64url');
  const app = createApp({ port, token });
  serve({ fetch: app.fetch, port, hostname: '127.0.0.1' }, () => {
    console.log(`\nPortfolio admin (local only): http://127.0.0.1:${port}/#token=${token}\n`);
    const r2 = createR2(process.env);
    if (!r2.configured) console.warn(`Image uploads are off. Fix in .env, then restart:\n${r2.missing.map(problem => `  - ${problem}`).join('\n')}\n`);
  });
}
