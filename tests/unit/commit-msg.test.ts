import { expect, test } from 'vite-plus/test';
import { isConventional } from '../../scripts/commit-msg';

test.each([
  'feat(blog): publish 2026 year-in-review post',
  'fix: the status sticker sits on the shoulder',
  'chore(deps)!: drop Node 20',
  'Merge pull request #44 from jewei/content/blog-writing-pass',
  'Revert "feat(og): signal-orange social cards"',
  'fixup! docs: tighten the README',
  '# a comment Git adds\ndocs: skip comment lines',
])('accepts %s', (message) => {
  expect(isConventional(message)).toBe(true);
});

test.each(['Add new post', 'feat:no space', 'feature: not a type', 'fix(Blog): scope is lowercase', ''])(
  'rejects %s',
  (message) => {
    expect(isConventional(message)).toBe(false);
  },
);
