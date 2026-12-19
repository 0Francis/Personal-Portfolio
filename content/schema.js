// Content schemas, shared by the build, CI and the local admin.
import { z } from 'zod';

const ID = /^[a-z0-9-]+$/;
const LOCAL_IMAGE = /^\/assets\/images\/[a-z0-9_-]+(\.[a-z0-9_-]+)*$/i;

const parseHttps = value => {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' ? url : null;
  } catch {
    return null;
  }
};

const text = z.string().trim().min(1, 'is required');
const id = z.string().regex(ID, 'may only use a-z, 0-9 and hyphens');
const httpsUrl = z.string().refine(value => parseHttps(value), 'must be an https:// URL');
const order = z.number().int();

const uniqueBy = key => (items, ctx) => {
  const seen = new Set();
  items.forEach((item, index) => {
    if (seen.has(item[key])) ctx.addIssue({ code: 'custom', path: [index, key], message: `duplicate ${key} "${item[key]}"` });
    seen.add(item[key]);
  });
};

export const configSchema = z.strictObject({
  siteUrl: httpsUrl.refine(value => !value.endsWith('/'), 'must not end with a slash'),
  ogImage: z.string().regex(LOCAL_IMAGE).or(httpsUrl),
  // Hostnames images may be served from, e.g. the public R2 domain.
  imageHosts: z.array(z.string().regex(/^[a-z0-9.-]+$/, 'must be a bare hostname')),
  // Cloudflare Web Analytics site token (public by design). Leave out to load no analytics.
  analyticsToken: z.string().regex(/^[a-f0-9]{32}$/i, 'must be the 32-character token from the Cloudflare snippet').optional()
});

/** Build the content schemas for a given image-host allowlist. */
export function createSchemas({ imageHosts = [] } = {}) {
  const image = z.string().refine(
    value => LOCAL_IMAGE.test(value) || imageHosts.includes(parseHttps(value)?.host),
    'must be in /assets/images/ or on a host listed in imageHosts (content/config.json)'
  );
  const optionalImage = z.literal('').or(image);

  const project = z.strictObject({
    id,
    title: text,
    year: z.string().regex(/^\d{4}$/, 'must be a four-digit year'),
    type: text,
    summary: z.string(),
    description: text,
    tools: z.array(text),
    // Teammates' GitHub usernames, shown as profile links.
    team: z.array(z.string().regex(/^[a-z\d](?:[a-z\d-]{0,38})$/i, 'must be a GitHub username without @')).optional(),
    image: optionalImage,
    imageAlt: z.string(),
    links: z.strictObject({ repo: httpsUrl.optional(), live: httpsUrl.optional(), caseStudy: httpsUrl.optional() }),
    featured: z.boolean(),
    order,
    source: z.strictObject({ github: z.string().regex(/^[\w.-]+\/[\w.-]+$/, 'must look like owner/repo') }).optional()
  });

  const experience = z.strictObject({
    id, role: text, company: text, period: text, location: text, description: text, order
  });

  const profile = z.strictObject({
    name: text,
    headline: text,
    intro: text,
    location: text,
    email: z.email(),
    photo: image,
    photoAlt: z.string(),
    availability: z.string(),
    socials: z.strictObject({ github: z.literal('').or(httpsUrl), linkedin: z.literal('').or(httpsUrl) })
  });

  return {
    site: z.strictObject({
      profile,
      projects: z.array(project).superRefine(uniqueBy('id')),
      experience: z.array(experience).superRefine(uniqueBy('id'))
    }),
    post: z.strictObject({
      title: text,
      slug: id,
      date: z.iso.date('must be a real date in YYYY-MM-DD form'),
      category: text,
      excerpt: text,
      coverImage: optionalImage.optional(),
      published: z.boolean(),
      body: z.string()
    }).refine(post => !post.published || post.body.trim(), { path: ['body'], message: 'is required to publish' }),
    // content/work/<project id>.md: a long-form write-up shown at /work/<id>/.
    caseStudy: z.strictObject({
      project: id,
      published: z.boolean(),
      body: z.string()
    }).refine(study => !study.published || study.body.trim(), { path: ['body'], message: 'is required to publish' })
  };
}
