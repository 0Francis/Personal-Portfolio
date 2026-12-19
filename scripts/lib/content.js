import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import matter from 'gray-matter';
import { configSchema, createSchemas } from '../../content/schema.js';

export const ROOT = resolve(import.meta.dirname, '../..');

export class ContentError extends Error {
  /** @param {string[]} problems */
  constructor(problems) {
    super(`Invalid content:\n${problems.map(problem => `  - ${problem}`).join('\n')}`);
    this.name = 'ContentError';
    this.problems = problems;
  }
}

const byOrder = (a, b) => a.order - b.order;

export function parsePost(source) {
  // gray-matter can evaluate JavaScript frontmatter (`---js`), so only plain YAML is let through.
  if (!/^---\r?\n/.test(source)) throw new Error('must start with a --- frontmatter block');
  const { data, content, matter: frontmatter } = matter(source, {});
  // YAML silently rolls impossible dates over (31 Feb → 3 Mar), so validate the date as it was typed.
  const date = frontmatter.match(/^date:\s*['"]?([^'"#\r\n]*)/m)?.[1].trim();
  return { ...data, date, body: content.trim() };
}

/**
 * Read and validate everything in the content folder.
 * Reports every problem at once, and throws a ContentError if there are any.
 */
export function loadContent({ contentDir = join(ROOT, 'content'), publicDir = join(ROOT, 'src/public') } = {}) {
  const problems = [];
  const attempt = (file, action) => {
    try { return action(); } catch (error) { problems.push(`${file}: ${error.message}`); }
  };
  const check = (file, schema, value) => {
    const result = schema.safeParse(value);
    if (result.success) return result.data;
    for (const issue of result.error.issues) problems.push(`${file}: ${issue.path.join('.') || '(root)'} ${issue.message}`);
  };
  const readJson = (file, schema) => {
    const value = attempt(file, () => JSON.parse(readFileSync(join(contentDir, file), 'utf8')));
    return value === undefined ? undefined : check(file, schema, value);
  };
  const checkImage = (file, image) => {
    if (image?.startsWith('/') && !existsSync(join(publicDir, image))) problems.push(`${file}: image ${image} does not exist`);
  };

  const config = readJson('config.json', configSchema);
  const schemas = createSchemas(config);
  const site = readJson('site.json', schemas.site);

  const postsDir = join(contentDir, 'posts');
  const files = existsSync(postsDir) ? readdirSync(postsDir).filter(name => name.endsWith('.md')) : [];
  const posts = files.flatMap(name => {
    const file = `posts/${name}`;
    const raw = attempt(file, () => parsePost(readFileSync(join(postsDir, name), 'utf8')));
    const post = raw && check(file, schemas.post, raw);
    if (!post) return [];
    // One file per slug also guarantees slugs are unique.
    if (name !== `${post.slug}.md`) problems.push(`${file}: file name must match its slug (${post.slug}.md)`);
    checkImage(file, post.coverImage);
    return [post];
  });

  checkImage('config.json', config?.ogImage);
  checkImage('site.json', site?.profile.photo);
  site?.projects.forEach(project => checkImage('site.json', project.image));
  if (problems.length) throw new ContentError(problems);

  return {
    config,
    profile: site.profile,
    projects: site.projects.toSorted(byOrder),
    experience: site.experience.toSorted(byOrder),
    posts: posts.toSorted((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug))
  };
}
