/**
 * Agent-facing text stays small and true. Runs without a build.
 *
 * Prose goes stale silently: a skill named a font two releases after it was
 * removed, and docs named files after they were renamed. These checks make
 * every path, task, and package that the text names exist, and keep the root
 * file to the judgment that no test can check.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vite-plus/test';
import viteConfig from '../../vite.config';

const root = path.resolve(__dirname, '../..');
const read = (file: string) => fs.readFileSync(path.join(root, file), 'utf8');

function filesUnder(dir: string, match: RegExp): string[] {
  if (!fs.existsSync(path.join(root, dir))) return [];
  return fs.readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap((entry) => {
    const rel = path.join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === 'node_modules' ? [] : filesUnder(rel, match);
    return match.test(entry.name) ? [rel] : [];
  });
}

/** Committed files only: CI sees nothing else, and untracked local skills belong to their owner. */
const tracked = new Set(
  execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8' }).split('\0').filter(Boolean),
);

/** Skills written for this repo (they name the site); vendored skills describe other projects. */
const repoSkills = filesUnder('.claude/skills', /\.md$/)
  .filter((file) => tracked.has(file.split(path.sep).join('/')))
  .filter((file) => {
    const skill = file.split(path.sep).slice(0, 3).join(path.sep);
    return filesUnder(skill, /\.md$/).some((doc) => read(doc).includes('jewei'));
  });

const agentText = [
  ...['AGENTS.md', 'README.md'].filter((file) => fs.existsSync(path.join(root, file))),
  ...filesUnder('docs', /\.md$/),
  ...repoSkills,
];

/** Repo paths named in backticks or in relative Markdown links, without placeholders. */
function namedPaths(text: string): string[] {
  const tops = /^(src|tests|scripts|public|functions|docs|\.github|\.claude|\.vite-hooks)\//;
  const candidates = [
    ...Array.from(text.matchAll(/`([^`\s]+)`/g), (match) => match[1]),
    ...Array.from(text.matchAll(/\]\(([^)\s#]+)\)/g), (match) => match[1]),
  ];
  return candidates
    .filter((ref) => !/[<>*{}]/.test(ref) && !/^[a-z]+:/.test(ref))
    .filter((ref) => tops.test(ref) || /^[A-Z]+\.md$/.test(ref));
}

describe('root instructions', () => {
  test('CLAUDE.md is a symlink to AGENTS.md, so Claude Code and Codex read one file', () => {
    expect(fs.readlinkSync(path.join(root, 'CLAUDE.md'))).toBe('AGENTS.md');
  });

  test('AGENTS.md stays under 2 KB: move checkable rules into tests or lints', () => {
    expect(Buffer.byteLength(read('AGENTS.md'))).toBeLessThanOrEqual(2048);
  });
});

describe.each(agentText)('%s', (file) => {
  const text = read(file);

  test('every repo path it names exists', () => {
    const base = /^[A-Z]+\.md$/;
    const missing = namedPaths(text).filter((ref) => {
      const fromRoot = path.join(root, ref);
      const fromFile = path.join(root, path.dirname(file), ref);
      return !fs.existsSync(fromRoot) && !(base.test(ref) || fs.existsSync(fromFile));
    });
    expect(missing).toEqual([]);
  });

  test('every `vp run` task it names exists in vite.config.ts or package.json', () => {
    const scripts: { scripts?: Record<string, string> } = JSON.parse(read('package.json'));
    const tasks = [...Object.keys(viteConfig.run?.tasks ?? {}), ...Object.keys(scripts.scripts ?? {})];
    const named = Array.from(text.matchAll(/vp run ([\w:-]+)/g), (match) => match[1]);
    expect(named.filter((task) => !tasks.includes(task))).toEqual([]);
  });

  test('every scoped package it names is a dependency', () => {
    const pkg: { dependencies?: Record<string, string>; devDependencies?: Record<string, string> } =
      JSON.parse(read('package.json'));
    const deps = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies });
    const named = Array.from(text.matchAll(/`(@[\w-]+\/[\w.-]+)`/g), (match) => match[1]);
    expect(named.filter((name) => !deps.includes(name))).toEqual([]);
  });
});

test('code comments name only docs that exist (a bare name may live at the root or in docs/)', () => {
  const code = [
    ...filesUnder('src', /\.(ts|astro|css|mjs)$/),
    ...filesUnder('scripts', /\.ts$/),
    ...filesUnder('tests', /\.ts$/),
    ...filesUnder('functions', /\.js$/),
    ...filesUnder('.github', /\.ya?ml$/),
    ...fs.readdirSync(root).filter((file) => /\.[cm]?[jt]s$/.test(file)),
  ];
  const exists = (ref: string) =>
    [ref, path.join('docs', ref)].some((candidate) => fs.existsSync(path.join(root, candidate)));
  const missing = code.flatMap((file) =>
    Array.from(read(file).matchAll(/\b(docs\/[\w-]+\.md|[A-Z][A-Z0-9_-]*\.md)\b/g), (match) => match[1])
      .filter((ref) => !exists(ref))
      .map((ref) => `${file}: ${ref}`),
  );
  expect(missing).toEqual([]);
});
