// Renders content/ and the src/ templates into a folder of plain HTML that Vite then bundles.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { marked } from 'marked';
import sanitizeHtml from 'sanitize-html';
import { ROOT, loadContent } from './lib/content.js';

export const BUILD_DIR = join(ROOT, '.site/build');
export const DEV_DIR = join(ROOT, '.site/dev');

export const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

/** Fill a template in one pass: {{name}} is escaped, {{{name}}} is trusted HTML. */
export function fill(template, values) {
  return template.replace(/\{\{\{(\w+)\}\}\}|\{\{(\w+)\}\}/g, (_, raw, escaped) => {
    const key = raw ?? escaped;
    if (!(key in values)) throw new Error(`Unknown template value "${key}"`);
    return raw ? values[key] : escapeHtml(values[key]);
  });
}

const formatDate = date => new Date(`${date}T00:00:00Z`).toLocaleDateString('en', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });
const postPath = post => `/blog/${post.slug}/`;
const workPath = id => `/work/${id}/`;
const renderAll = (items, render) => items.map(render).join('\n');

export function renderMarkdown(markdown) {
  return sanitizeHtml(marked.parse(markdown), {
    allowedTags: [...sanitizeHtml.defaults.allowedTags, 'img'],
    allowedAttributes: { a: ['href', 'title'], img: ['src', 'alt', 'title', 'loading'], code: ['class'] },
    allowedSchemes: ['https', 'mailto'],
    allowProtocolRelative: false,
    transformTags: { img: sanitizeHtml.simpleTransform('img', { loading: 'lazy' }) }
  });
}

function renderHead({ config, profile }, { title, description, path, type = 'website', image = config.ogImage, noindex = false }) {
  const url = new URL(path, config.siteUrl).href;
  const imageUrl = new URL(image, config.siteUrl).href;
  const meta = (attribute, name, content) => `<meta ${attribute}="${name}" content="${escapeHtml(content)}">`;
  return [
    '<meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">',
    `<title>${escapeHtml(title)}</title>`,
    meta('name', 'description', description),
    meta('name', 'theme-color', '#f7f6ef'),
    noindex && meta('name', 'robots', 'noindex'),
    `<link rel="canonical" href="${escapeHtml(url)}">`,
    meta('property', 'og:type', type),
    meta('property', 'og:site_name', profile.name),
    meta('property', 'og:title', title),
    meta('property', 'og:description', description),
    meta('property', 'og:url', url),
    meta('property', 'og:image', imageUrl),
    meta('name', 'twitter:card', type === 'article' && image !== config.ogImage ? 'summary_large_image' : 'summary'),
    meta('name', 'twitter:title', title),
    meta('name', 'twitter:description', description),
    meta('name', 'twitter:image', imageUrl),
    `<link rel="alternate" type="application/rss+xml" title="${escapeHtml(profile.name)}" href="/rss.xml">`,
    '<link rel="icon" href="/favicon.svg" type="image/svg+xml">',
    '<link rel="preload" href="/assets/fonts/manrope-v23.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="/assets/fonts/dm-sans-v17.woff2" as="font" type="font/woff2" crossorigin>',
    '<link rel="stylesheet" href="/assets/css/site.css">',
    '<script type="module" src="/assets/js/site.js"></script>',
    config.analyticsToken && `<script defer src="${ANALYTICS_SCRIPT}" data-cf-beacon="${escapeHtml(JSON.stringify({ token: config.analyticsToken }))}"></script>`
  ].filter(Boolean).join('\n  ');
}

const ANALYTICS_SCRIPT = 'https://static.cloudflareinsights.com/beacon.min.js';

/** Netlify _headers: the CSP is generated so it always allows the image hosts in config.json. */
export function renderHeaders({ config }) {
  const images = ["'self'", ...config.imageHosts.map(host => `https://${host}`)];
  const policy = [
    "default-src 'self'",
    `script-src 'self'${config.analyticsToken ? ` ${new URL(ANALYTICS_SCRIPT).origin}` : ''}`,
    "style-src 'self'",
    "font-src 'self'",
    `img-src ${images.join(' ')}`,
    `connect-src 'self'${config.analyticsToken ? ' https://cloudflareinsights.com' : ''}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    'upgrade-insecure-requests'
  ].join('; ');
  return `/*\n  Content-Security-Policy: ${policy}\n`;
}

function renderHeader({ profile, hasPosts }, { notesCurrent = false } = {}) {
  const notes = hasPosts ? `<a${notesCurrent ? ' aria-current="page"' : ''} href="/blog.html">Notes</a>` : '';
  return `<header class="site-header"><a class="wordmark" href="/">FK<span>.</span></a><nav><a href="/#work">Work</a>${notes}<a class="nav-about" href="/#about">About</a><a class="nav-contact" href="mailto:${escapeHtml(profile.email)}">Say hello <span>↗</span></a></nav></header>`;
}

function renderFooter({ profile, hasPosts }) {
  const links = [
    '<a href="/">Home</a>',
    hasPosts && '<a href="/blog.html">Notes</a>',
    profile.socials.github && `<a href="${escapeHtml(profile.socials.github)}" rel="me noreferrer">GitHub</a>`,
    profile.socials.linkedin && `<a href="${escapeHtml(profile.socials.linkedin)}" rel="me noreferrer">LinkedIn</a>`
  ].filter(Boolean).join('');
  return `<footer class="site-footer wrap"><a class="wordmark" href="/">FK<span>.</span></a><span>Made with care and a reasonable number of semicolons.</span><div>${links}<span>© <span data-year>${new Date().getFullYear()}</span></span></div></footer>`;
}

/** "Software, minus the drama." → last word accented, last two words on their own line. */
function renderHeadline(headline) {
  const words = headline.split(/\s+/).map(escapeHtml);
  const last = `<em>${words.pop()}</em>`;
  if (words.length < 2) return [...words, last].join(' ');
  const beforeLast = words.pop();
  return `${words.join(' ')}<br>${beforeLast} ${last}`;
}

const LINK_LABELS = { live: 'See it live ↗', repo: 'View code ↗', caseStudy: 'Case study ↗' };

function renderProjectLinks(project, hasCaseStudy) {
  const own = hasCaseStudy ? `<a class="text-link" href="${workPath(project.id)}">Read the case study →</a>` : '';
  return own + Object.entries(LINK_LABELS)
    // A case study page on this site takes the place of an external case study link.
    .filter(([key]) => project.links[key] && !(hasCaseStudy && key === 'caseStudy'))
    .map(([key, label]) => `<a class="text-link" href="${escapeHtml(project.links[key])}" target="_blank" rel="noreferrer">${label}</a>`).join('');
}

const renderTeam = project => project.team?.length
  ? `<p class="project-team">Built with ${project.team.map(user => `<a href="https://github.com/${escapeHtml(user)}" target="_blank" rel="noreferrer">@${escapeHtml(user)}</a>`).join(', ')}</p>`
  : '';

function renderProject(project, index, hasCaseStudy) {
  const links = renderProjectLinks(project, hasCaseStudy);
  const team = renderTeam(project);
  const image = project.image
    ? `<img src="${escapeHtml(project.image)}" alt="${escapeHtml(project.imageAlt || project.title)}" loading="lazy">`
    : `<span class="image-placeholder" aria-hidden="true">${escapeHtml(project.title.slice(0, 2).toUpperCase())}</span>`;
  return `<article class="project-row"><div class="project-index">${String(index + 1).padStart(2, '0')}</div><div class="project-copy"><p class="eyebrow">${escapeHtml(project.type)} <span>·</span> ${escapeHtml(project.year)}</p><h3>${escapeHtml(project.title)}</h3><p>${escapeHtml(project.description)}</p><div class="project-tools">${escapeHtml(project.tools.join(' · '))}</div>${team}${links && `<div class="project-links">${links}</div>`}</div><div class="project-image">${image}</div></article>`;
}

const renderExperience = item => `<article class="experience-row"><div class="experience-date">${escapeHtml(item.period)}</div><div><h3>${escapeHtml(item.role)}</h3><p class="experience-company">${escapeHtml(item.company)} <span>· ${escapeHtml(item.location)}</span></p><p>${escapeHtml(item.description)}</p></div></article>`;

const renderPostRow = post => `<article class="post-row"><p class="eyebrow">${escapeHtml(post.category)} <span>·</span> ${formatDate(post.date)}</p><h2><a href="${postPath(post)}">${escapeHtml(post.title)}</a></h2><p>${escapeHtml(post.excerpt)}</p><a class="text-link" href="${postPath(post)}">Read note →</a></article>`;

function renderSitemap({ config, posts, caseStudies }) {
  const entries = [{ path: '/' }, ...caseStudies.map(study => ({ path: workPath(study.project) })), ...(posts.length ? [{ path: '/blog.html' }] : []), ...posts.map(post => ({ path: postPath(post), date: post.date }))];
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${renderAll(entries, ({ path, date }) => `  <url><loc>${escapeHtml(new URL(path, config.siteUrl).href)}</loc>${date ? `<lastmod>${date}</lastmod>` : ''}</url>`)}
</urlset>
`;
}

function renderRss({ config, profile, posts }) {
  const items = renderAll(posts, post => {
    const url = escapeHtml(new URL(postPath(post), config.siteUrl).href);
    return `    <item><title>${escapeHtml(post.title)}</title><link>${url}</link><guid>${url}</guid><pubDate>${new Date(`${post.date}T00:00:00Z`).toUTCString()}</pubDate><description>${escapeHtml(post.excerpt)}</description></item>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>${escapeHtml(profile.name)}: Notes</title>
    <link>${escapeHtml(new URL('/blog.html', config.siteUrl).href)}</link>
    <description>Notes on software, projects and learning.</description>
${items}
  </channel>
</rss>
`;
}

/** Render the whole site. Content is validated first, so a bad edit leaves the last good output in place. */
export function buildContent({ outDir = BUILD_DIR, contentDir, srcDir = join(ROOT, 'src') } = {}) {
  const content = loadContent({ contentDir, publicDir: join(srcDir, 'public') });
  const posts = content.posts.filter(post => post.published);
  const caseStudies = content.caseStudies.filter(study => study.published);
  const site = { ...content, posts, caseStudies, hasPosts: posts.length > 0 };
  const studied = new Set(caseStudies.map(study => study.project));
  const { profile } = site;
  const template = name => readFileSync(join(srcDir, `${name}.html`), 'utf8');
  const footer = renderFooter(site);
  const files = {};

  files['index.html'] = fill(template('index'), {
    head: renderHead(site, {
      title: `${profile.name} | ${profile.headline.replace(/\.$/, '')}`,
      description: `${profile.name} is a Business Information Technology student building practical software, automation and data tools in Kenya.`,
      path: '/'
    }),
    header: renderHeader(site),
    footer,
    name: profile.name,
    email: profile.email,
    photo: profile.photo,
    photoAlt: profile.photoAlt || profile.name,
    intro: profile.intro,
    headline: renderHeadline(profile.headline),
    location: profile.location.toUpperCase(),
    availability: profile.availability && ` <span>·</span> ${escapeHtml(profile.availability.toUpperCase())}`,
    projects: site.projects.filter(project => project.featured).map((project, index) => renderProject(project, index, studied.has(project.id))).join('\n'),
    experience: renderAll(site.experience, renderExperience)
  });

  files['blog.html'] = fill(template('blog'), {
    head: renderHead(site, { title: `Notes | ${profile.name}`, description: `Notes on software, projects and learning by ${profile.name}.`, path: '/blog.html' }),
    header: renderHeader(site, { notesCurrent: true }),
    footer,
    posts: renderAll(posts, renderPostRow) || '<p class="muted">No published notes yet. The internet is patient.</p>'
  });

  for (const post of posts) {
    files[`blog/${post.slug}/index.html`] = fill(template('post'), {
      head: renderHead(site, { title: `${post.title} | ${profile.name}`, description: post.excerpt, path: postPath(post), type: 'article', image: post.coverImage || undefined }),
      header: renderHeader(site),
      footer,
      title: post.title,
      category: post.category,
      date: post.date,
      dateLabel: formatDate(post.date),
      excerpt: post.excerpt,
      cover: post.coverImage ? `<img class="post-cover" src="${escapeHtml(post.coverImage)}" alt="">` : '',
      body: renderMarkdown(post.body)
    });
  }

  for (const study of caseStudies) {
    const project = site.projects.find(entry => entry.id === study.project);
    files[`work/${project.id}/index.html`] = fill(template('work'), {
      head: renderHead(site, { title: `${project.title} | ${profile.name}`, description: project.summary || project.description, path: workPath(project.id), type: 'article', image: project.image || undefined }),
      header: renderHeader(site),
      footer,
      title: project.title,
      meta: `${project.type} · ${project.year}`,
      summary: project.summary || project.description,
      tools: project.tools.join(' · '),
      team: renderTeam(project),
      links: renderProjectLinks({ ...project, links: { ...project.links, caseStudy: undefined } }, false),
      cover: project.image ? `<img class="post-cover" src="${escapeHtml(project.image)}" alt="${escapeHtml(project.imageAlt || project.title)}">` : '',
      body: renderMarkdown(study.body)
    });
  }

  files['404.html'] = fill(template('404'), {
    head: renderHead(site, { title: `Page not found | ${profile.name}`, description: 'This page does not exist.', path: '/404.html', noindex: true }),
    header: renderHeader(site),
    footer
  });

  files['thanks.html'] = fill(template('thanks'), {
    head: renderHead(site, { title: `Message sent | ${profile.name}`, description: 'Thanks for getting in touch.', path: '/thanks.html', noindex: true }),
    header: renderHeader(site),
    footer
  });

  files['public/sitemap.xml'] = renderSitemap(site);
  files['public/_headers'] = renderHeaders(site);
  files['public/robots.txt'] = `User-agent: *\nAllow: /\nDisallow: /thanks.html\n\nSitemap: ${new URL('/sitemap.xml', site.config.siteUrl).href}\n`;
  files['public/rss.xml'] = renderRss(site);

  rmSync(outDir, { recursive: true, force: true });
  for (const folder of ['assets', 'public']) cpSync(join(srcDir, folder), join(outDir, folder), { recursive: true });
  for (const [file, body] of Object.entries(files)) {
    mkdirSync(dirname(join(outDir, file)), { recursive: true });
    writeFileSync(join(outDir, file), body);
  }
  return Object.keys(files).filter(file => file.endsWith('.html'));
}

if (import.meta.main ?? process.argv[1] === import.meta.filename) {
  console.log(`Rendered ${buildContent().length} pages.`);
}
