import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';

const API = 'https://api.github.com';
const REPO = /^[\w.-]+\/[\w.-]+$/;

/** TenantManagementSystem, tenant_management-system → separate words. Only a first guess: drafts are edited before saving. */
const words = name => name.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2').replace(/[-_.\s]+/g, ' ').trim();
const prettify = name => words(name).replace(/\b[a-z]/g, char => char.toUpperCase());
const toId = name => words(name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const httpsOrUndefined = url => (url && url.startsWith('https://') ? url : undefined);

/** Owner name from the profile's GitHub URL, e.g. https://github.com/0Francis → 0Francis. */
export const githubUser = profile => profile.socials.github?.match(/^https:\/\/github\.com\/([\w-]+)\/?$/)?.[1];

export function githubRoutes({ store, fetch = globalThis.fetch, token }) {
  async function get(path) {
    const response = await fetch(`${API}${path}`, {
      headers: {
        Accept: 'application/vnd.github+json',
        'User-Agent': 'portfolio-admin',
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      }
    });
    if (response.status === 403 || response.status === 429) throw new HTTPException(429, { message: 'GitHub rate limit reached. Wait a while or set GITHUB_TOKEN in .env.' });
    if (!response.ok) throw new HTTPException(502, { message: `GitHub returned ${response.status} for ${path}` });
    return response.json();
  }

  return new Hono()
    .get('/repos', async c => {
      const { profile, projects } = store.readSite();
      const user = c.req.query('user') || githubUser(profile);
      if (!user) throw new HTTPException(400, { message: 'Add your GitHub URL to the profile first' });
      const imported = new Set(projects.map(project => project.source?.github?.toLowerCase()).filter(Boolean));
      const repos = await get(`/users/${encodeURIComponent(user)}/repos?type=owner&sort=pushed&per_page=100`);
      return c.json(repos.map(repo => ({
        fullName: repo.full_name,
        name: repo.name,
        description: repo.description ?? '',
        language: repo.language,
        stars: repo.stargazers_count,
        pushedAt: repo.pushed_at,
        fork: repo.fork,
        archived: repo.archived,
        url: repo.html_url,
        homepage: repo.homepage ?? '',
        imported: imported.has(repo.full_name.toLowerCase())
      })));
    })
    /** A project draft prefilled from the repo. It is not saved: the editor shows it for review first. */
    .get('/draft', async c => {
      const fullName = c.req.query('repo') ?? '';
      if (!REPO.test(fullName)) throw new HTTPException(400, { message: 'repo must look like owner/repo' });
      const [repo, languages] = await Promise.all([get(`/repos/${fullName}`), get(`/repos/${fullName}/languages`)]);
      const { projects } = store.readSite();
      return c.json({
        id: toId(repo.name),
        title: prettify(repo.name),
        year: repo.created_at.slice(0, 4),
        type: '',
        summary: '',
        description: repo.description ?? '',
        tools: Object.keys(languages).slice(0, 6),
        image: '',
        imageAlt: '',
        links: { repo: repo.html_url, live: httpsOrUndefined(repo.homepage) },
        featured: false,
        order: Math.max(0, ...projects.map(project => project.order)) + 1,
        source: { github: repo.full_name }
      });
    });
}
