import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { ContentError, loadContent } from '../../scripts/lib/content.js';

const PATHS = ['content'];
// A commit can only carry content changes, so nothing else in the working tree is ever published by accident.
const isContent = line => line.slice(3).replace(/^"|"$/g, '').startsWith('content/');

/**
 * Publish = validate → build → commit content/ → push. Netlify deploys the push.
 * Each step reports its output; the first failure stops the run.
 */
export function publishRoutes({ git, build, contentDir, publicDir }) {
  let busy = false;
  const exclusive = async action => {
    if (busy) throw new HTTPException(409, { message: 'A publish is already running' });
    busy = true;
    try { return await action(); } finally { busy = false; }
  };

  const validate = () => {
    try {
      loadContent({ contentDir, publicDir });
      return { name: 'validate', ok: true, output: 'Content is valid.' };
    } catch (error) {
      if (!(error instanceof ContentError)) throw error;
      return { name: 'validate', ok: false, output: error.message };
    }
  };

  const check = async steps => {
    steps.push(validate());
    if (!steps.at(-1).ok) return false;
    const built = await build();
    steps.push({ name: 'build', ...built });
    return built.ok;
  };

  return new Hono()
    .get('/status', async c => {
      const status = await git.status();
      return c.json({ ...status, contentChanges: status.changes.filter(isContent) });
    })
    /** Validate, build and show the content diff without committing anything. */
    .post('/check', c => exclusive(async () => {
      const steps = [];
      const ok = await check(steps);
      const tracked = await git.git('diff', '--stat', '--patch', 'HEAD', '--', ...PATHS);
      // New files are not in `git diff` until staged; show them without touching the index.
      const untracked = await git.git('ls-files', '--others', '--exclude-standard', '--', ...PATHS);
      const added = untracked.output ? await Promise.all(untracked.output.split('\n').map(file => git.git('diff', '--no-index', '--', '/dev/null', file))) : [];
      return c.json({ ok, steps, diff: [tracked.output, ...added.map(result => result.output)].filter(Boolean).join('\n') });
    }))
    .post('/', async c => exclusive(async () => {
      const { message } = await c.req.json();
      const summary = String(message ?? '').trim().replace(/\s+/g, ' ');
      const steps = [];
      const status = await git.status();
      const hasChanges = status.changes.some(isContent);
      if (!hasChanges && !status.ahead) throw new HTTPException(409, { message: 'Nothing to publish: content/ has no changes and every commit is pushed' });

      if (hasChanges) {
        if (!summary) throw new HTTPException(400, { message: 'Describe the change, e.g. "add BARQATA project"' });
        if (!(await check(steps))) return c.json({ ok: false, steps }, 422);
        const add = await git.git('add', '--all', '--', ...PATHS);
        const commit = add.ok ? await git.git('commit', '-m', `content: ${summary}`, '--', ...PATHS) : add;
        steps.push({ name: 'commit', ...commit });
        if (!commit.ok) return c.json({ ok: false, steps }, 500);
      }

      const push = await git.git('push', ...(status.ahead === null ? ['--set-upstream', 'origin', status.branch] : []));
      steps.push({
        name: 'push',
        ...push,
        // The usual cause is an SSH key that needs a passphrase: the commit is safe, push by hand.
        hint: push.ok ? undefined : `The commit is saved locally. Push it yourself with: git push${status.ahead === null ? ` --set-upstream origin ${status.branch}` : ''}`
      });
      return c.json({ ok: push.ok, committed: hasChanges, branch: status.branch, steps }, push.ok ? 200 : 502);
    }));
}
