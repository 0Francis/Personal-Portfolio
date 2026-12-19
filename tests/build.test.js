import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildContent, fill, renderMarkdown } from '../scripts/build-content.js';
import { ContentError, ROOT, loadContent } from '../scripts/lib/content.js';

/** Copy the content config and the sample site to a temp folder, let the test change it, and clean up afterwards. */
function fixture(t, { site, config, posts = {}, work = {} } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'portfolio-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const contentDir = join(dir, 'content');
  mkdirSync(join(contentDir, 'posts'), { recursive: true });
  // A fixed sample site, so the tests do not depend on whatever the real content is today.
  for (const [file, change, source] of [['site.json', site, join(ROOT, 'tests/fixtures/site.json')], ['config.json', config, join(ROOT, 'content/config.json')]]) {
    const data = JSON.parse(readFileSync(source, 'utf8'));
    change?.(data);
    writeFileSync(join(contentDir, file), JSON.stringify(data));
  }
  for (const [name, source] of Object.entries(posts)) writeFileSync(join(contentDir, 'posts', name), source);
  if (Object.keys(work).length) mkdirSync(join(contentDir, 'work'));
  for (const [name, source] of Object.entries(work)) writeFileSync(join(contentDir, 'work', name), source);
  const outDir = join(dir, 'out');
  return { contentDir, outDir, read: file => readFileSync(join(outDir, file), 'utf8') };
}

const post = (overrides = {}, body = 'Hello **world**.') => {
  const data = { title: 'First post', slug: 'first-post', date: '2026-03-01', category: 'NOTES', excerpt: 'An excerpt.', published: true, ...overrides };
  return `---\n${Object.entries(data).map(([key, value]) => `${key}: ${key === 'date' ? value : JSON.stringify(value)}`).join('\n')}\n---\n${body}\n`;
};

const problemsIn = contentDir => {
  try { loadContent({ contentDir }); } catch (error) {
    assert.ok(error instanceof ContentError, error.stack);
    return error.problems.join('\n');
  }
  return '';
};

test('the committed content is valid', () => {
  assert.doesNotThrow(() => loadContent());
});

const invalidSites = {
  'duplicate ids': [data => { data.projects[1].id = data.projects[0].id; }, /duplicate id/],
  'ids with unsafe characters': [data => { data.projects[0].id = '../Oops'; }, /hyphens/],
  'http links': [data => { data.projects[0].links.repo = 'http://example.com'; }, /links\.repo must be an https/],
  'javascript links': [data => { data.profile.socials.github = 'javascript:alert(1)'; }, /socials\.github/],
  'images on unknown hosts': [data => { data.projects[0].image = 'https://evil.example/a.webp'; }, /imageHosts/],
  'missing local images': [data => { data.projects[0].image = '/assets/images/nope.webp'; }, /does not exist/],
  'a missing profile photo': [data => { data.profile.photo = '/assets/images/nope.webp'; }, /nope\.webp does not exist/],
  'a profile photo on an unknown host': [data => { data.profile.photo = 'https://evil.example/me.webp'; }, /profile\.photo/],
  'unknown fields': [data => { data.projects[0].titel = 'typo'; }, /titel/],
  'teammates written with @ or a URL': [data => { data.projects[0].team = ['@someone']; }, /GitHub username/],
  'empty titles': [data => { data.projects[0].title = ' '; }, /title is required/]
};
for (const [name, [site, expected]] of Object.entries(invalidSites)) {
  test(`validation rejects ${name}`, t => assert.match(problemsIn(fixture(t, { site }).contentDir), expected));
}

test('images on an allowlisted host are accepted', t => {
  const { contentDir } = fixture(t, {
    config: data => { data.imageHosts = ['img.example.com']; },
    site: data => { data.projects[0].image = 'https://img.example.com/portfolio/a.webp'; }
  });
  assert.equal(problemsIn(contentDir), '');
});

const invalidPosts = {
  'impossible dates': [{ 'first-post.md': post({ date: '2026-02-31' }) }, /date/],
  'a file name that differs from the slug': [{ 'other.md': post() }, /file name must match/],
  'published posts without a body': [{ 'first-post.md': post({}, '') }, /body is required/],
  'executable frontmatter': [{ 'first-post.md': '---js\n{ title: process.exit(1) }\n---\nHi' }, /frontmatter/]
};
for (const [name, [posts, expected]] of Object.entries(invalidPosts)) {
  test(`validation rejects ${name}`, t => assert.match(problemsIn(fixture(t, { posts }).contentDir), expected));
}

test('pages are rendered from content, and only featured projects are shown', t => {
  const { contentDir, outDir, read } = fixture(t);
  buildContent({ contentDir, outDir });
  const home = read('index.html');
  const { projects, experience } = loadContent({ contentDir });
  for (const project of projects) assert.equal(home.includes(`<h3>${project.title}</h3>`), project.featured, project.title);
  assert.equal(home.match(/class="experience-row"/g).length, experience.length);
  assert.match(home, /<link rel="canonical" href="https:/);
  assert.match(home, /property="og:image" content="https:/);
  assert.doesNotMatch(home, /\{\{/);
});

test('with no published posts the Notes link is hidden and drafts are not rendered', t => {
  const { contentDir, outDir, read } = fixture(t, { posts: { 'first-post.md': post({ published: false }) } });
  buildContent({ contentDir, outDir });
  assert.doesNotMatch(read('index.html'), /Notes<\/a>/);
  assert.match(read('blog.html'), /No published notes yet/);
  assert.equal(existsSync(join(outDir, 'blog')), false);
  for (const file of ['public/sitemap.xml', 'public/rss.xml']) assert.doesNotMatch(read(file), /first-post/);
});

test('published posts get their own page, listing, sitemap and RSS entry', t => {
  const { contentDir, outDir, read } = fixture(t, {
    posts: { 'first-post.md': post(), 'newer.md': post({ slug: 'newer', title: 'Newer <b>post</b>', date: '2026-04-01' }) }
  });
  buildContent({ contentDir, outDir });
  const page = read('blog/first-post/index.html');
  assert.match(page, /<title>First post \| /);
  assert.match(page, /og:type" content="article"/);
  assert.match(page, /<strong>world<\/strong>/);
  const index = read('blog.html');
  assert.ok(index.indexOf('/blog/newer/') < index.indexOf('/blog/first-post/'), 'newest first');
  assert.match(index, /Newer &lt;b&gt;post/);
  assert.match(read('index.html'), /Notes<\/a>/);
  for (const file of ['public/sitemap.xml', 'public/rss.xml']) assert.match(read(file), /\/blog\/first-post\//);
});

test('content is escaped and post HTML is sanitized', t => {
  const { contentDir, outDir, read } = fixture(t, { site: data => { data.projects[0].title = '<script>alert(1)</script> {{email}} $&'; } });
  buildContent({ contentDir, outDir });
  assert.match(read('index.html'), /&lt;script&gt;alert\(1\)&lt;\/script&gt; \{\{email\}\} \$&amp;/);
  const html = renderMarkdown('<script>x</script><img src="https://a.example/i.png" onerror="x">\n\n[bad](javascript:alert(1)) [ok](https://example.com)');
  assert.doesNotMatch(html, /script|onerror/);
  assert.match(html, /href="https:\/\/example\.com"/);
});

test('templates fail loudly on unknown values', () => {
  assert.throws(() => fill('{{missing}}', {}), /missing/);
});

test('an invalid edit leaves the previous output alone', t => {
  const { contentDir, outDir, read } = fixture(t);
  buildContent({ contentDir, outDir });
  const before = read('index.html');
  writeFileSync(join(contentDir, 'site.json'), '{ nope');
  assert.throws(() => buildContent({ contentDir, outDir }), ContentError);
  assert.equal(read('index.html'), before);
});

test('the production build contains no admin, API or Identity code', () => {
  execFileSync('npm', ['run', 'build'], { cwd: ROOT, stdio: 'pipe' });
  const files = readdirSync(join(ROOT, 'dist'), { recursive: true });
  assert.ok(files.includes('index.html') && files.includes('sitemap.xml'));
  assert.deepEqual(files.filter(file => /admin|netlify/i.test(file)), []);
  for (const file of files.filter(name => /\.(html|js)$/.test(name))) {
    assert.doesNotMatch(readFileSync(join(ROOT, 'dist', file), 'utf8'), /\/api\/|admin\.html|netlifyIdentity|\.netlify\/functions/, file);
  }
});

test('the hero photo and its alt text come from the profile', t => {
  const { contentDir, outDir, read } = fixture(t, {
    config: data => { data.imageHosts = ['img.example.com']; },
    site: data => { data.profile.photo = 'https://img.example.com/portfolio/2026/me.webp'; data.profile.photoAlt = 'Francis at a whiteboard'; }
  });
  buildContent({ outDir, contentDir });
  assert.match(read('index.html'), /<img src="https:\/\/img\.example\.com\/portfolio\/2026\/me\.webp" alt="Francis at a whiteboard" fetchpriority="high"[^>]*>/);
});

test('teammates render as links to their GitHub profiles', t => {
  const { contentDir, outDir, read } = fixture(t, {
    site: data => { data.projects[0].featured = true; data.projects[0].team = ['ShanaGithu', 'Steve19Luyo']; }
  });
  buildContent({ outDir, contentDir });
  assert.match(read('index.html'), /Built with <a href="https:\/\/github\.com\/ShanaGithu"[^>]*>@ShanaGithu<\/a>, <a href="https:\/\/github\.com\/Steve19Luyo"[^>]*>@Steve19Luyo<\/a>/);
});

test('the CSP allows only listed image hosts, and analytics only when a token is set', t => {
  const plain = fixture(t, { config: data => { delete data.analyticsToken; } });
  buildContent({ outDir: plain.outDir, contentDir: plain.contentDir });
  const headers = plain.read('public/_headers');
  assert.match(headers, /img-src 'self';/);
  assert.doesNotMatch(headers, /cloudflareinsights/);
  assert.doesNotMatch(plain.read('index.html'), /cloudflareinsights/);

  const token = 'a'.repeat(32);
  const tracked = fixture(t, { config: data => { data.imageHosts = ['img.example.com']; data.analyticsToken = token; } });
  buildContent({ outDir: tracked.outDir, contentDir: tracked.contentDir });
  assert.match(tracked.read('public/_headers'), /img-src 'self' https:\/\/img\.example\.com;/);
  assert.match(tracked.read('public/_headers'), /script-src 'self' https:\/\/static\.cloudflareinsights\.com;/);
  assert.match(tracked.read('index.html'), new RegExp(`<script defer src="https://static\\.cloudflareinsights\\.com/beacon\\.min\\.js" data-cf-beacon="\\{&quot;token&quot;:&quot;${token}&quot;\\}"></script>`));
});

test('validation rejects a malformed analytics token', t => {
  assert.match(problemsIn(fixture(t, { config: data => { data.analyticsToken = '<script>'; } }).contentDir), /analyticsToken/);
});

test('the 404 page is rendered and kept out of search', t => {
  const { contentDir, outDir, read } = fixture(t, {});
  buildContent({ outDir, contentDir });
  assert.match(read('404.html'), /<meta name="robots" content="noindex">/);
  assert.doesNotMatch(read('public/sitemap.xml'), /404/);
});

test('netlify.toml has no functions and hides /admin', () => {
  const toml = readFileSync(join(ROOT, 'netlify.toml'), 'utf8');
  assert.doesNotMatch(toml, /functions|\/api\//);
  assert.match(toml, /from = "\/admin\*"[\s\S]*?status = 404/);
});

test('the contact form is a Netlify form with a honeypot and a noindex thank-you page', t => {
  const { contentDir, outDir, read } = fixture(t, {});
  buildContent({ outDir, contentDir });
  const form = read('index.html').match(/<form class="contact-form"[\s\S]*?<\/form>/)?.[0];
  assert.ok(form, 'contact form rendered');
  assert.match(form, /name="contact" method="POST" action="\/thanks\.html" data-netlify="true" netlify-honeypot="company"/);
  assert.match(form, /<input type="hidden" name="form-name" value="contact">/);
  for (const field of ['name', 'email', 'message']) assert.match(form, new RegExp(`name="${field}"[^>]*required`));
  assert.match(read('thanks.html'), /<meta name="robots" content="noindex">/);
});

test('fonts are self-hosted and robots.txt points at the sitemap', t => {
  const { contentDir, outDir, read } = fixture(t, {});
  buildContent({ outDir, contentDir });
  assert.doesNotMatch(read('index.html'), /fonts\.googleapis|fonts\.gstatic/);
  assert.match(read('index.html'), /<link rel="preload" href="\/assets\/fonts\/manrope-v23\.woff2" as="font"/);
  assert.match(read('public/_headers'), /font-src 'self';/);
  assert.match(read('public/robots.txt'), /^Sitemap: https:\/\/[^\n]+\/sitemap\.xml$/m);
  for (const font of ['manrope-v23', 'dm-sans-v17', 'dm-mono-400-v16', 'dm-mono-500-v16']) {
    assert.ok(existsSync(join(ROOT, 'src/public/assets/fonts', `${font}.woff2`)), font);
  }
});

const sampleProjects = JSON.parse(readFileSync(join(ROOT, 'tests/fixtures/site.json'), 'utf8')).projects;

test('a published case study gets its own page, a card link and a sitemap entry', t => {
  const [project] = sampleProjects;
  const { contentDir, outDir, read } = fixture(t, {
    site: data => { data.projects[0].featured = true; },
    work: { [`${project.id}.md`]: '---\npublished: true\n---\n## The problem\n\nIt was <script>alert(1)</script> slow.\n' }
  });
  buildContent({ outDir, contentDir });
  const page = read(`work/${project.id}/index.html`);
  assert.match(page, /<h2>The problem<\/h2>/);
  assert.doesNotMatch(page, /<script>alert/);
  assert.match(page, new RegExp(`<link rel="canonical" href="[^"]+/work/${project.id}/">`));
  assert.match(read('index.html'), new RegExp(`<a class="text-link" href="/work/${project.id}/">Read the case study →</a>`));
  assert.match(read('public/sitemap.xml'), new RegExp(`/work/${project.id}/</loc>`));
});

test('draft case studies are not built', t => {
  const [project] = sampleProjects;
  const { contentDir, outDir, read } = fixture(t, { work: { [`${project.id}.md`]: '---\npublished: false\n---\nNot yet.\n' } });
  buildContent({ outDir, contentDir });
  assert.ok(!existsSync(join(outDir, 'work')));
  assert.doesNotMatch(read('index.html'), /Read the case study/);
});

test('validation rejects case studies without a project, or published without a body', t => {
  assert.match(problemsIn(fixture(t, { work: { 'no-such-project.md': '---\npublished: false\n---\n' } }).contentDir), /work\/no-such-project\.md: there is no project/);
  assert.match(problemsIn(fixture(t, { work: { [`${sampleProjects[0].id}.md`]: '---\npublished: true\n---\n' } }).contentDir), /body is required to publish/);
});
