import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { createApp } from '../admin/server.js';
import { createGit } from '../admin/lib/exec.js';
import { createR2 } from '../admin/lib/r2.js';
import { ROOT } from '../scripts/lib/content.js';

const PORT = 4399;
const ORIGIN = `http://localhost:${PORT}`;
const TOKEN = 'test-token';

function fakeR2() {
  const objects = new Map();
  return {
    objects,
    configured: true,
    publicHost: 'img.example.com',
    urlFor: key => `https://img.example.com/${key}`,
    async list() { return [...objects.keys()].map(key => ({ key, url: this.urlFor(key), size: objects.get(key).length, lastModified: new Date() })); },
    async put(key, body) { objects.set(key, body); return this.urlFor(key); },
    async remove(key) { objects.delete(key); }
  };
}

/** An admin over a temp copy of the content folder, with the sample site from tests/fixtures. */
function setup(t, options = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'admin-test-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  cpSync(join(ROOT, 'content'), join(dir, 'content'), { recursive: true });
  const contentDir = join(dir, 'content');
  cpSync(join(ROOT, 'tests/fixtures/site.json'), join(contentDir, 'site.json'));
  const app = createApp({ port: PORT, token: TOKEN, root: dir, contentDir, publicDir: join(ROOT, 'src/public'), env: {}, r2: { configured: false, missing: ['R2_BUCKET'] }, build: async () => ({ ok: true, output: 'built' }), ...options });
  const request = (path, { method = 'GET', body, headers = {}, form } = {}) => app.request(path, {
    method,
    headers: { host: `localhost:${PORT}`, 'x-admin-token': TOKEN, ...(method !== 'GET' ? { origin: ORIGIN } : {}), ...(body ? { 'content-type': 'application/json' } : {}), ...headers },
    body: form ?? (body ? JSON.stringify(body) : undefined)
  });
  const site = () => JSON.parse(readFileSync(join(contentDir, 'site.json'), 'utf8'));
  return { dir, contentDir, request, site };
}

test('requests with a foreign Host are refused (DNS rebinding)', async t => {
  const { request } = setup(t);
  for (const host of ['evil.example:4399', 'localhost:5173', '0.0.0.0:4399']) {
    assert.equal((await request('/', { headers: { host } })).status, 403, host);
  }
  assert.equal((await request('/', { headers: { host: `127.0.0.1:${PORT}` } })).status, 200);
});

test('the API needs the per-run token', async t => {
  const { request } = setup(t);
  assert.equal((await request('/api/site', { headers: { 'x-admin-token': '' } })).status, 401);
  assert.equal((await request('/api/site', { headers: { 'x-admin-token': 'wrong-token' } })).status, 401);
  assert.equal((await request('/api/site')).status, 200);
});

test('changes need a matching Origin', async t => {
  const { request, site } = setup(t);
  const { profile } = site();
  for (const origin of [undefined, 'https://evil.example', 'http://localhost:5173']) {
    const headers = origin ? { origin } : { origin: '' };
    assert.equal((await request('/api/site/profile', { method: 'PUT', body: profile, headers })).status, 403, String(origin));
  }
});

test('pages carry a restrictive CSP', async t => {
  const { request } = setup(t);
  assert.match((await request('/')).headers.get('content-security-policy'), /default-src 'self'.*frame-ancestors 'none'/);
});

test('invalid site edits are rejected and leave the file untouched', async t => {
  const { request, site } = setup(t);
  const before = site();
  const projects = structuredClone(before.projects);
  projects[0].links.repo = 'javascript:alert(1)';
  projects[1].id = projects[0].id;
  const response = await request('/api/site/projects', { method: 'PUT', body: projects });
  assert.equal(response.status, 400);
  const { problems } = await response.json();
  assert.ok(problems.some(problem => problem === `${projects[0].title}: links.repo must be an https:// URL`), problems.join('\n'));
  assert.ok(problems.some(problem => /duplicate id/.test(problem)), problems.join('\n'));
  assert.deepEqual(site(), before);
});

test('valid site edits are written', async t => {
  const { request, site } = setup(t);
  const projects = site().projects.toReversed().map((project, index) => ({ ...project, order: index + 1 }));
  projects[0].links = { repo: 'https://github.com/example/repo' };
  assert.equal((await request('/api/site/projects', { method: 'PUT', body: projects })).status, 200);
  assert.deepEqual(site().projects, projects);
  assert.equal((await request('/api/site/nope', { method: 'PUT', body: {} })).status, 404);
});

test('posts can be created, read, renamed and deleted', async t => {
  const { request, contentDir } = setup(t);
  const post = { title: 'Hello: "world"', slug: 'hello', date: '2026-03-01', category: 'NOTES', excerpt: 'Short.', published: true, body: 'Some **markdown**.' };
  assert.equal((await request('/api/posts', { method: 'POST', body: post })).status, 201);
  assert.equal((await request('/api/posts', { method: 'POST', body: post })).status, 400, 'no silent overwrite');
  assert.deepEqual(await (await request('/api/posts/hello')).json(), post);

  assert.equal((await request('/api/posts/hello', { method: 'PUT', body: { ...post, slug: 'hello-again' } })).status, 200);
  assert.ok(!existsSync(join(contentDir, 'posts/hello.md')));
  assert.ok(existsSync(join(contentDir, 'posts/hello-again.md')));

  assert.equal((await request('/api/posts/hello-again', { method: 'DELETE' })).status, 200);
  assert.equal((await request('/api/posts/hello-again')).status, 404);
});

test('post slugs cannot escape the posts folder', async t => {
  const { request } = setup(t);
  assert.equal((await request('/api/posts/..%2F..%2Fpackage')).status, 400);
  assert.equal((await request('/api/posts/..%2Fsite', { method: 'DELETE' })).status, 400);
});

test('the Markdown preview is sanitized like the build', async t => {
  const { request } = setup(t);
  const { html } = await (await request('/api/posts/preview', { method: 'POST', body: { body: '<script>x</script>\n\n[a](javascript:alert(1)) <img src=x onerror=alert(1)>' } })).json();
  assert.match(html, /<a>a<\/a>/, 'the link is kept but loses its href');
  assert.doesNotMatch(html, /<script|javascript:|onerror/);
});

test('image routes explain when R2 is not configured', async t => {
  const { request } = setup(t);
  const response = await request('/api/images');
  assert.equal(response.status, 503);
  assert.match((await response.json()).error, /R2_BUCKET/);
});

test('uploads are resized, converted to WebP and allowlisted', async t => {
  const r2 = fakeR2();
  const { request, contentDir } = setup(t, { r2 });
  const jpeg = await sharp({ create: { width: 3200, height: 1800, channels: 3, background: '#214d3a' } }).jpeg().withMetadata().toBuffer();
  const form = new FormData();
  form.append('file', new File([jpeg], 'My Photo.JPG', { type: 'image/jpeg' }));
  const response = await request('/api/images', { method: 'POST', form });
  assert.equal(response.status, 201);
  const { key, url, width, height } = await response.json();
  assert.match(key, /^portfolio\/\d{4}\/my-photo-[0-9a-f]{10}\.webp$/);
  assert.equal(url, `https://img.example.com/${key}`);
  assert.deepEqual([width, height], [1600, 900]);
  const meta = await sharp(r2.objects.get(key)).metadata();
  assert.equal(meta.format, 'webp');
  assert.equal(meta.exif, undefined);
  assert.deepEqual(JSON.parse(readFileSync(join(contentDir, 'config.json'), 'utf8')).imageHosts, ['img.example.com']);
});

test('non-images are refused', async t => {
  const { request } = setup(t, { r2: fakeR2() });
  const form = new FormData();
  form.append('file', new File(['not an image'], 'fake.png', { type: 'image/png' }));
  assert.equal((await request('/api/images', { method: 'POST', form })).status, 400);
});

test('deleting an image still in use needs confirmation', async t => {
  const r2 = fakeR2();
  const { request, site, contentDir } = setup(t, { r2 });
  const configFile = join(contentDir, 'config.json');
  writeFileSync(configFile, JSON.stringify({ ...JSON.parse(readFileSync(configFile, 'utf8')), imageHosts: ['img.example.com'] }));
  const key = 'portfolio/2026/used-0123456789.webp';
  r2.objects.set(key, Buffer.from('x'));
  const projects = site().projects;
  projects[0].image = r2.urlFor(key);
  assert.equal((await request('/api/site/projects', { method: 'PUT', body: projects })).status, 200);

  const path = `/api/images?key=${encodeURIComponent(key)}`;
  const refused = await request(path, { method: 'DELETE' });
  assert.equal(refused.status, 409);
  assert.match((await refused.json()).usedBy[0], new RegExp(projects[0].title));
  assert.ok(r2.objects.has(key));
  assert.equal((await request(`${path}&force=1`, { method: 'DELETE' })).status, 200);
  assert.ok(!r2.objects.has(key));
});

test('the profile photo counts as an image reference', async t => {
  const r2 = fakeR2();
  const { request, site, contentDir } = setup(t, { r2 });
  const configFile = join(contentDir, 'config.json');
  writeFileSync(configFile, JSON.stringify({ ...JSON.parse(readFileSync(configFile, 'utf8')), imageHosts: ['img.example.com'] }));
  const key = 'portfolio/2026/me-0123456789.webp';
  r2.objects.set(key, Buffer.from('x'));
  assert.equal((await request('/api/site/profile', { method: 'PUT', body: { ...site().profile, photo: r2.urlFor(key) } })).status, 200);
  const refused = await request(`/api/images?key=${encodeURIComponent(key)}`, { method: 'DELETE' });
  assert.equal(refused.status, 409);
  assert.deepEqual((await refused.json()).usedBy, ['profile photo']);
});

test('GitHub import prefills a draft without inventing a description', async t => {
  const calls = [];
  const fetch = async url => {
    calls.push(url);
    const body = url.endsWith('/languages')
      ? { Kotlin: 9000, Java: 100 }
      : url.includes('TenantManagementSystem') ? { name: 'TenantManagementSystem', full_name: 'someone/TenantManagementSystem', html_url: 'https://github.com/someone/TenantManagementSystem', homepage: '', description: null, created_at: '2025-04-02T00:00:00Z' }
      : { name: 'Tenant_Management-System', full_name: 'someone/Tenant_Management-System', html_url: 'https://github.com/someone/Tenant_Management-System', homepage: 'http://insecure.example', description: null, created_at: '2025-04-02T00:00:00Z' };
    return new Response(JSON.stringify(body), { status: 200 });
  };
  const { request } = setup(t, { fetch });
  const draft = await (await request('/api/github/draft?repo=someone/Tenant_Management-System')).json();
  assert.equal(draft.id, 'tenant-management-system');
  const camel = await (await request('/api/github/draft?repo=someone/TenantManagementSystem')).json();
  assert.equal(camel.title, 'Tenant Management System');
  assert.equal(camel.id, 'tenant-management-system');
  assert.equal(draft.title, 'Tenant Management System');
  assert.equal(draft.year, '2025');
  assert.equal(draft.description, '');
  assert.deepEqual(draft.tools, ['Kotlin', 'Java']);
  assert.deepEqual(draft.links, { repo: 'https://github.com/someone/Tenant_Management-System' }, 'http homepages are dropped');
  assert.deepEqual(draft.source, { github: 'someone/Tenant_Management-System' });
  assert.ok(calls.every(url => url.startsWith('https://api.github.com/repos/someone/')));
  assert.equal((await request('/api/github/draft?repo=../../etc')).status, 400);
});

/** A real git repo with a bare "origin", so publish runs real commits and pushes. */
function gitSetup(t, options) {
  const env = setup(t, options);
  const remote = mkdtempSync(join(tmpdir(), 'admin-remote-'));
  t.after(() => rmSync(remote, { recursive: true, force: true }));
  const git = (...args) => execFileSync('git', args, { cwd: env.dir, encoding: 'utf8' }).trim();
  execFileSync('git', ['init', '--bare', '-q', '-b', 'main', remote]);
  git('init', '-q', '-b', 'main');
  git('config', 'user.email', 'test@example.com');
  git('config', 'user.name', 'Test');
  writeFileSync(join(env.dir, 'notes.txt'), 'one');
  git('add', '.');
  git('commit', '-q', '-m', 'initial');
  git('remote', 'add', 'origin', remote);
  git('push', '-q', '-u', 'origin', 'main');
  return { ...env, git, remote };
}

test('publish commits only content/ and pushes', async t => {
  const { dir, request, site, git, remote } = gitSetup(t);
  const app = createApp({ port: PORT, token: TOKEN, root: dir, publicDir: join(ROOT, 'src/public'), env: {}, r2: { configured: false, missing: [] }, git: createGit(dir), build: async () => ({ ok: true, output: 'built' }) });
  const post = (path, body) => app.request(path, { method: 'POST', headers: { host: `localhost:${PORT}`, 'x-admin-token': TOKEN, origin: ORIGIN, 'content-type': 'application/json' }, body: JSON.stringify(body) });

  assert.equal((await post('/api/publish', { message: 'nothing' })).status, 409);

  const profile = { ...site().profile, availability: 'Open to internships' };
  assert.equal((await request('/api/site/profile', { method: 'PUT', body: profile })).status, 200);
  writeFileSync(join(dir, 'notes.txt'), 'two'); // must not be committed

  const check = await (await post('/api/publish/check', {})).json();
  assert.ok(check.ok);
  assert.match(check.diff, /Open to internships/);

  assert.equal((await post('/api/publish', { message: '' })).status, 400);
  const response = await post('/api/publish', { message: 'update   availability' });
  const result = await response.json();
  assert.equal(response.status, 200, JSON.stringify(result));
  assert.deepEqual(result.steps.map(step => step.name), ['validate', 'build', 'commit', 'push']);
  assert.equal(git('log', '-1', '--format=%s'), 'content: update availability');
  assert.equal(git('show', '--name-only', '--format=', 'HEAD'), 'content/site.json');
  assert.match(git('status', '--porcelain'), /notes\.txt/);
  assert.equal(execFileSync('git', ['--git-dir', remote, 'log', '-1', '--format=%s', 'main'], { encoding: 'utf8' }).trim(), 'content: update availability');
});

test('publish stops at the first failing step and commits nothing', async t => {
  const { dir, request, site, git } = gitSetup(t);
  const app = createApp({ port: PORT, token: TOKEN, root: dir, publicDir: join(ROOT, 'src/public'), env: {}, r2: { configured: false, missing: [] }, git: createGit(dir), build: async () => ({ ok: false, output: 'vite exploded' }) });
  await request('/api/site/profile', { method: 'PUT', body: { ...site().profile, location: 'Mombasa, KE' } });
  const response = await app.request('/api/publish', { method: 'POST', headers: { host: `localhost:${PORT}`, 'x-admin-token': TOKEN, origin: ORIGIN, 'content-type': 'application/json' }, body: JSON.stringify({ message: 'move' }) });
  assert.equal(response.status, 422);
  const { steps } = await response.json();
  assert.deepEqual(steps.map(step => [step.name, step.ok]), [['validate', true], ['build', false]]);
  assert.equal(git('log', '-1', '--format=%s'), 'initial');
});

test('R2 settings with pasted-in-the-wrong-place keys are caught before any request', () => {
  const good = { R2_ACCOUNT_ID: 'a'.repeat(32), R2_ACCESS_KEY_ID: 'b'.repeat(32), R2_SECRET_ACCESS_KEY: 'c'.repeat(64), R2_BUCKET: 'portfolio-media', R2_PUBLIC_URL: 'https://pub-x.r2.dev' };
  assert.equal(createR2(good).configured, true);
  const tokenValue = 'x'.repeat(51);
  const same = createR2({ ...good, R2_ACCESS_KEY_ID: tokenValue, R2_SECRET_ACCESS_KEY: tokenValue });
  assert.equal(same.configured, false);
  assert.match(same.missing.join('\n'), /same value.*Token value/);
  assert.match(createR2({ ...good, R2_SECRET_ACCESS_KEY: 'c'.repeat(40) }).missing.join('\n'), /SECRET_ACCESS_KEY \(should be 64 hex characters, got 40\)/);
  assert.match(createR2({ ...good, R2_PUBLIC_URL: 'http://pub-x.r2.dev' }).missing.join('\n'), /R2_PUBLIC_URL/);
  assert.deepEqual(createR2({ ...good, R2_BUCKET: '' }).missing, ['R2_BUCKET']);
});

test('case studies are saved per project and protect their project id', async t => {
  const { request, contentDir, site } = setup(t);
  const [project] = site().projects;
  assert.equal((await request(`/api/work/${project.id}`)).status, 404);
  assert.equal((await request('/api/work/no-such-project', { method: 'PUT', body: { published: false, body: '' } })).status, 400);
  assert.equal((await request('/api/work/..%2Fsite', { method: 'PUT', body: { published: false, body: '' } })).status, 400);
  assert.equal((await request(`/api/work/${project.id}`, { method: 'PUT', body: { published: true, body: '' } })).status, 400, 'published needs a body');

  const saved = await request(`/api/work/${project.id}`, { method: 'PUT', body: { published: true, body: '## Why\n\nBecause.' } });
  assert.equal(saved.status, 200);
  assert.equal(readFileSync(join(contentDir, `work/${project.id}.md`), 'utf8'), '---\npublished: true\n---\n## Why\n\nBecause.\n');
  assert.deepEqual(await (await request(`/api/work/${project.id}`)).json(), { published: true, project: project.id, body: '## Why\n\nBecause.' });
  assert.equal((await (await request('/api/work')).json()).length, 1);

  const renamed = site().projects.map((entry, index) => index === 0 ? { ...entry, id: 'renamed' } : entry);
  const refused = await request('/api/site/projects', { method: 'PUT', body: renamed });
  assert.equal(refused.status, 400);
  assert.match(JSON.stringify(await refused.json()), /has a case study/);

  assert.equal((await request(`/api/work/${project.id}`, { method: 'DELETE' })).status, 200);
  assert.equal((await request('/api/site/projects', { method: 'PUT', body: renamed })).status, 200);
});
