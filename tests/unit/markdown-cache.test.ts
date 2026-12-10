import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { expect, test } from 'vite-plus/test';
import { dropStaleMarkdownCache } from '../../scripts/markdown-cache';

test('the rendered-Markdown cache is dropped when a Markdown source changes, and only then', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'markdown-cache-'));
  const source = path.join(dir, 'markdown.ts');
  const cacheDir = path.join(dir, '.astro');
  const store = path.join(cacheDir, 'data-store.json');
  const fill = () => {
    fs.mkdirSync(cacheDir, { recursive: true });
    fs.writeFileSync(store, '{}');
  };

  fs.writeFileSync(source, 'export const v = 1;');
  fill();
  expect(dropStaleMarkdownCache({ sources: [source], cacheDir })).toBe(true);
  expect(fs.existsSync(store)).toBe(false);

  fill();
  expect(dropStaleMarkdownCache({ sources: [source], cacheDir })).toBe(false);
  expect(fs.existsSync(store)).toBe(true);

  fs.writeFileSync(source, 'export const v = 2;');
  expect(dropStaleMarkdownCache({ sources: [source], cacheDir })).toBe(true);
  expect(fs.existsSync(store)).toBe(false);
  fs.rmSync(dir, { recursive: true });
});
