/**
 * Conventional Commit check, for the commit-msg hook and for CI.
 *
 *   bun scripts/commit-msg.ts <message-file>        (the Git hook)
 *   bun scripts/commit-msg.ts --range <base>..HEAD   (CI: every commit in a PR)
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

export const TYPES = [
  'feat',
  'fix',
  'refactor',
  'docs',
  'test',
  'perf',
  'ci',
  'chore',
  'build',
  'style',
  'revert',
];

const header = new RegExp(`^(${TYPES.join('|')})(\\([a-z0-9][a-z0-9-]*\\))?!?: \\S.*$`);
const generated = /^(Merge |Revert "|fixup! |squash! |amend! )/;

/** True when the first line of a commit message is a Conventional Commit header (or one Git writes). */
export function isConventional(message: string): boolean {
  const first = message.split('\n').find((line) => line.trim() && !line.startsWith('#')) ?? '';
  return header.test(first) || generated.test(first);
}

if (import.meta.main) {
  const [flag, value] = process.argv.slice(2);
  const subjects =
    flag === '--range'
      ? execFileSync('git', ['log', '--format=%s', value], { encoding: 'utf8' }).split('\n').filter(Boolean)
      : [fs.readFileSync(flag, 'utf8')];
  const bad = subjects.filter((subject) => !isConventional(subject));
  if (bad.length) {
    console.error(
      `Not a Conventional Commit (type(scope): summary, type one of ${TYPES.join(', ')}):\n${bad
        .map((subject) => `  ${subject.split('\n')[0]}`)
        .join('\n')}`,
    );
    process.exit(1);
  }
}
