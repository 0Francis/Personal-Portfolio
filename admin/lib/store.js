// Reads and writes content/. Every write is validated with the same schemas the build uses.
import { existsSync, readFileSync, readdirSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { configSchema, createSchemas } from '../../content/schema.js';
import { parsePost } from '../../scripts/lib/content.js';

export class ValidationError extends Error {
  /** @param {string[]} problems */
  constructor(problems) {
    super(problems.join('\n'));
    this.name = 'ValidationError';
    this.problems = problems;
  }
}

const SLUG = /^[a-z0-9-]+$/;
const POST_FIELDS = ['title', 'slug', 'date', 'category', 'excerpt', 'coverImage', 'published'];

/** Write through a temp file so a crash never leaves half a JSON file behind. */
function writeAtomic(file, text) {
  writeFileSync(`${file}.tmp`, text);
  renameSync(`${file}.tmp`, file);
}

/** "projects.4.type" → "TenantManagementSystem: type", so problems point at the entry by name. */
function describePath(path, value) {
  const [section, index, ...rest] = path;
  const entry = Number.isInteger(index) ? value?.[section]?.[index] : undefined;
  if (!entry) return path.join('.') || '(root)';
  const name = entry.title || entry.role || entry.id || `${section} #${index + 1}`;
  return `${name}: ${rest.join('.') || 'entry'}`;
}

function parse(schema, value) {
  const result = schema.safeParse(value);
  if (!result.success) throw new ValidationError(result.error.issues.map(issue => `${describePath(issue.path, value)} ${issue.message}`));
  return result.data;
}

/** Frontmatter written as JSON scalars, which are valid YAML. The date stays bare so it reads as typed. */
export function serializePost(post) {
  const lines = POST_FIELDS
    .filter(key => post[key] !== undefined && post[key] !== '')
    .map(key => `${key}: ${key === 'date' ? post.date : JSON.stringify(post[key])}`);
  return `---\n${lines.join('\n')}\n---\n${post.body.trim()}\n`;
}

export function createStore({ contentDir, publicDir }) {
  const siteFile = join(contentDir, 'site.json');
  const configFile = join(contentDir, 'config.json');
  const postsDir = join(contentDir, 'posts');
  const postFile = slug => {
    if (!SLUG.test(slug)) throw new ValidationError([`slug may only use a-z, 0-9 and hyphens`]);
    return join(postsDir, `${slug}.md`);
  };

  const readJson = file => JSON.parse(readFileSync(file, 'utf8'));
  const readConfig = () => parse(configSchema, readJson(configFile));
  const schemas = () => createSchemas(readConfig());
  const missingImages = images => images
    .filter(image => image?.startsWith('/') && !existsSync(join(publicDir, image)))
    .map(image => `image ${image} does not exist`);

  return {
    readConfig,
    writeConfig(config) {
      writeAtomic(configFile, `${JSON.stringify(parse(configSchema, config), null, 2)}\n`);
    },

    readSite: () => readJson(siteFile),

    /** Replace one top-level section (profile, projects or experience) after validating the whole file. */
    writeSiteSection(section, value) {
      const site = { ...readJson(siteFile), [section]: value };
      const valid = parse(schemas().site, site);
      const problems = missingImages([valid.profile.photo, ...valid.projects.map(project => project.image)]);
      if (problems.length) throw new ValidationError(problems);
      writeAtomic(siteFile, `${JSON.stringify(site, null, 2)}\n`);
      return site;
    },

    /** Every post, including ones that fail validation, so they can still be opened and fixed. */
    listPosts() {
      if (!existsSync(postsDir)) return [];
      return readdirSync(postsDir).filter(name => name.endsWith('.md')).map(name => {
        const slug = name.slice(0, -3);
        try {
          const post = parsePost(readFileSync(join(postsDir, name), 'utf8'));
          const result = schemas().post.safeParse(post);
          return { ...post, slug, problems: result.success ? [] : result.error.issues.map(issue => `${issue.path.join('.')} ${issue.message}`) };
        } catch (error) {
          return { slug, title: slug, body: '', problems: [error.message] };
        }
      }).sort((a, b) => String(b.date).localeCompare(String(a.date)));
    },

    readPost(slug) {
      const file = postFile(slug);
      return existsSync(file) ? { ...parsePost(readFileSync(file, 'utf8')), slug } : null;
    },

    /** Save a post; passing previousSlug renames it. Refuses to overwrite a different post. */
    savePost(input, previousSlug) {
      const post = parse(schemas().post, { ...input, coverImage: input.coverImage || undefined });
      const problems = missingImages([post.coverImage]);
      if (problems.length) throw new ValidationError(problems);
      const file = postFile(post.slug);
      if (post.slug !== previousSlug && existsSync(file)) throw new ValidationError([`a post with slug "${post.slug}" already exists`]);
      writeAtomic(file, serializePost(post));
      if (previousSlug && previousSlug !== post.slug && existsSync(postFile(previousSlug))) unlinkSync(postFile(previousSlug));
      return post;
    },

    deletePost(slug) {
      const file = postFile(slug);
      if (!existsSync(file)) return false;
      unlinkSync(file);
      return true;
    },

    /** Where an image URL is still used, as readable labels. */
    referencesTo(url) {
      const site = readJson(siteFile);
      return [
        ...(site.profile.photo === url ? ['profile photo'] : []),
        ...site.projects.filter(project => project.image === url).map(project => `project "${project.title}"`),
        ...this.listPosts().filter(post => post.coverImage === url || post.body?.includes(url)).map(post => `post "${post.title}"`),
        ...(readConfig().ogImage === url ? ['social preview image (config.json)'] : [])
      ];
    }
  };
}
