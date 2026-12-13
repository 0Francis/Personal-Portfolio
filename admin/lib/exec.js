import { execFile } from 'node:child_process';

/**
 * Run a command without a shell and collect its output.
 * Resolves with { ok, code, output } instead of throwing, so callers can show the output on failure.
 */
export function run(command, args, { cwd, env, timeout = 5 * 60_000 } = {}) {
  return new Promise(resolve => {
    execFile(command, args, { cwd, env: { ...process.env, ...env }, timeout, maxBuffer: 20 * 1024 * 1024 }, (error, stdout, stderr) => {
      const output = [stdout, stderr].filter(Boolean).join('\n').trimEnd();
      resolve({ ok: !error, code: error ? (error.code ?? 1) : 0, output: error && !output ? error.message : output });
    });
  });
}

/** Git with prompts disabled: a push that needs a passphrase fails fast instead of hanging the admin. */
export function createGit(cwd) {
  const git = (...args) => run('git', args, {
    cwd,
    env: { GIT_TERMINAL_PROMPT: '0', GIT_SSH_COMMAND: 'ssh -o BatchMode=yes' }
  });
  return {
    git,
    async status() {
      const [branch, porcelain, last, ahead] = await Promise.all([
        git('rev-parse', '--abbrev-ref', 'HEAD'),
        git('status', '--porcelain', '--untracked-files=all'),
        git('log', '-1', '--format=%h%x09%s%x09%cr'),
        git('rev-list', '--count', '@{upstream}..HEAD')
      ]);
      const [hash, subject, when] = last.output.split('\t');
      return {
        branch: branch.output,
        changes: porcelain.output ? porcelain.output.split('\n') : [],
        lastCommit: last.ok ? { hash, subject, when } : null,
        // null when the branch has no upstream yet.
        ahead: ahead.ok ? Number(ahead.output) : null
      };
    }
  };
}
