import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createHash} from 'node:crypto';
import {isAbsolute} from 'node:path';

const exec = promisify(execFile);
const course = x => typeof x === 'string' && /^[A-Z0-9][A-Z0-9-]{2,30}(?![\s\S])/.test(x);
const sha = x => typeof x === 'string' && /^[0-9a-f]{40}(?![\s\S])/.test(x) && !/^0+$/.test(x);
const pathSafe = x => typeof x === 'string' && x.length <= 240 && x.includes('/') &&
  x.split('/').every(s => /^[A-Za-z0-9][A-Za-z0-9._-]*(?![\s\S])/.test(s));
const limit = 1024 * 1024;

// Internal adapter only. repositoryPath, expected and classify must come from
// trusted orchestration, not a candidate record or an HTTP request. No fetches.
export function createGitEvidenceReader({repositoryPath, expected, classify}) {
  const courseId = expected?.courseId;
  const revision = expected?.revision;
  if (typeof repositoryPath !== 'string' || !isAbsolute(repositoryPath) ||
      !course(courseId) || !sha(revision) || typeof classify !== 'function') {
    throw new Error('Invalid Git evidence reader configuration.');
  }
  const git = async (...args) => (await exec('git', ['--no-replace-objects', '--literal-pathspecs', ...args], {
    cwd: repositoryPath, encoding: 'buffer', maxBuffer: limit, timeout: 10000,
    env: {PATH: process.env.PATH, GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: '/dev/null',
      GIT_NO_LAZY_FETCH: '1', GIT_TERMINAL_PROMPT: '0'}
  })).stdout;
  return async function readEvidence(query) {
    const path = query?.path;
    if (query?.courseId !== courseId || query?.revision !== revision || !pathSafe(path)) return null;
    try {
      if ((await git('cat-file', '-t', revision)).toString() !== 'commit\n') return null;
      const entry = (await git('ls-tree', '-z', revision, '--', path)).toString('utf8');
      const match = /^(100644|100755) blob ([0-9a-f]{40})\t([^\0]+)\0(?![\s\S])/.exec(entry);
      if (!match || match[3] !== path) return null;
      const blob = match[2];
      const size = Number((await git('cat-file', '-s', blob)).toString().trim());
      if (!Number.isSafeInteger(size) || size < 0 || size > limit) return null;
      const bytes = await git('cat-file', 'blob', blob);
      if (bytes.length !== size) return null;
      const sha256 = createHash('sha256').update(bytes).digest('hex');
      // Classification is independent of the candidate and bound to exact bytes.
      if (await classify(Object.freeze({courseId, revision, path, blob, sha256})) !== true) return null;
      return Object.freeze({courseId, revision, path, kind: 'regular-file', releaseSafe: true, sha256});
    } catch {
      // No raw paths, subprocess stderr, evidence content or internal errors.
      return null;
    }
  };
}
