import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Astro caches rendered Markdown in `node_modules/.astro/data-store.json` and
 * does not notice when the rehype plugins change: a build after editing
 * `src/lib/markdown.ts` replays the old HTML. This drops the cache whenever
 * the files that shape rendered Markdown change. astro.config.mjs calls it, so
 * every `astro dev`, `build`, `check`, and `sync` starts from a fresh render.
 *
 * Returns true when it dropped the cache.
 */
export function dropStaleMarkdownCache({
  sources,
  cacheDir = path.resolve('node_modules/.astro'),
}: {
  sources: string[];
  cacheDir?: string;
}): boolean {
  const hash = createHash('sha256');
  for (const source of sources) hash.update(fs.readFileSync(source));
  const digest = hash.digest('hex');
  const stamp = path.join(cacheDir, 'markdown-sources.sha256');
  if (fs.existsSync(stamp) && fs.readFileSync(stamp, 'utf8') === digest) return false;
  fs.rmSync(path.join(cacheDir, 'data-store.json'), { force: true });
  fs.mkdirSync(cacheDir, { recursive: true });
  fs.writeFileSync(stamp, digest);
  return true;
}
