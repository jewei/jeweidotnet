/**
 * Asset, date, and dependency rules. Runs without a build: `vp test tests/unit`.
 */
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vite-plus/test';

const root = path.resolve(__dirname, '../..');

function filesUnder(dir: string): string[] {
  return fs.readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap((entry) => {
    const rel = path.join(dir, entry.name);
    return entry.isDirectory() ? filesUnder(rel) : [rel];
  });
}

const assets = [...filesUnder('src/assets'), ...filesUnder('public')];

describe('images', () => {
  /** Full-page screenshots that a post links at full size on purpose. */
  const fullSizeOriginals = new Set([
    'public/content/images/2026/09/theme-home-after.webp',
    'public/content/images/2026/09/theme-home-before.webp',
  ]);

  test('raster images are optimized: 400 KB or less (compress with Squoosh)', () => {
    const tooBig = assets
      .filter((file) => /\.(png|jpe?g|webp|avif)$/i.test(file) && !fullSizeOriginals.has(file))
      .map((file) => [file, fs.statSync(path.join(root, file)).size] as const)
      .filter(([, size]) => size > 400 * 1024)
      .map(([file, size]) => `${file}: ${Math.round(size / 1024)} KB`);
    expect(tooBig).toEqual([]);
  });

  test('no GIFs: Astro turns them into WebPs that loop forever (commit an animated WebP with `webpmux -set loop <n>`)', () => {
    expect(assets.filter((file) => /\.gif$/i.test(file))).toEqual([]);
  });

  test('the home portrait is the one the eye overlay was measured on', () => {
    // src/components/Portrait.astro draws the eye openings and irises in this
    // file's pixel coordinates. A new portrait needs new measurements: re-measure
    // the paths and circles in Portrait.astro, then update the hash here.
    const portrait = fs.readFileSync(path.join(root, 'src/assets/jewei.jpg'));
    expect(createHash('sha256').update(portrait).digest('hex')).toBe(
      '2ed1c97239ba5dbe7620cb7753c57530e0cb1c3399039243fddc0e47e119839c',
    );
    expect(fs.readFileSync(path.join(root, 'src/components/Portrait.astro'), 'utf8')).toContain(
      'viewBox="0 0 1254 1254"',
    );
  });

  test('every file in src/assets is used (delete one that nothing imports; git keeps it)', () => {
    const source = filesUnder('src')
      .filter((file) => /\.(astro|css|md|ts|yaml)$/.test(file))
      .map((file) => fs.readFileSync(path.join(root, file), 'utf8'))
      .join('\n');
    expect(filesUnder('src/assets').filter((file) => !source.includes(path.basename(file)))).toEqual([]);
  });
});

describe('dates', () => {
  test('build code does not read dates in the time zone of the build machine', () => {
    // Cloudflare builds in UTC. From 16:00 there, it is already tomorrow in Kuala Lumpur.
    const local = /\.get(FullYear|Month|Date|Day|Hours|Minutes)\(\)/;
    const found = [...filesUnder('src'), ...filesUnder('scripts')]
      .filter((file) => /\.(astro|ts)$/.test(file))
      .filter((file) => local.test(fs.readFileSync(path.join(root, file), 'utf8')));
    expect(found, 'use formatDate, or toLocaleDateString with { timeZone: site.timeZone }').toEqual([]);
  });
});

describe('no client framework', () => {
  test('no UI framework or Astro renderer in package.json', () => {
    const pkg: { dependencies?: Record<string, string>; devDependencies?: Record<string, string> } =
      JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
    const names = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies });
    const framework =
      /^(react|react-dom|preact|vue|svelte|solid-js|lit|alpinejs|htmx\.org|@astrojs\/(react|preact|vue|svelte|solid-js|lit|alpinejs))$/;
    expect(names.filter((name) => framework.test(name))).toEqual([]);
  });

  test('no hydration directives: pages ship zero component JavaScript', () => {
    const hydrated = filesUnder('src')
      .filter((file) => file.endsWith('.astro'))
      .filter((file) =>
        /\sclient:(load|idle|visible|media|only)\b/.test(fs.readFileSync(path.join(root, file), 'utf8')),
      );
    expect(hydrated).toEqual([]);
  });
});
