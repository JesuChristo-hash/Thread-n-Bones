/**
 * Line endings as they are committed. On Windows, core.autocrlf checks LF files out as CRLF, so the
 * working copy alone cannot say whether a file is LF; when it holds a CR, ask git what is staged.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const git = (...args: string[]): string => {
  try {
    return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' }).trim();
  } catch {
    return '';
  }
};

/** True when `path` (from the repo root) is LF, or is only CRLF here because git converts it on checkout. */
export function isCommittedLf(path: string): boolean {
  if (!readFileSync(new URL(`../${path}`, import.meta.url), 'utf8').includes('\r')) return true;
  return git('config', 'core.autocrlf') === 'true' && git('ls-files', '--eol', '--', path).startsWith('i/lf');
}
