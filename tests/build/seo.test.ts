/**
 * SEO and sharing contract for every built page. Needs `vp run build`.
 */
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { z } from 'astro/zod';
import sharp from 'sharp';
import { describe, expect, test } from 'vite-plus/test';
import { dist, exists, indexable, jsonLd, page, read, root } from './helpers';
import { tokenHex } from '../../src/lib/color';

const meta = (doc: Document, selector: string) => doc.querySelector(selector)?.getAttribute('content') ?? '';

describe.each(indexable)('%s', (route, doc) => {
  test('has one H1, a title, and a description in range', () => {
    expect(doc.querySelectorAll('h1').length).toBe(1);
    const title = doc.querySelector('title')?.textContent ?? '';
    expect(title.length).toBeGreaterThan(5);
    expect(title.length).toBeLessThanOrEqual(70);
    const description = meta(doc, 'meta[name="description"]');
    expect(description.length).toBeGreaterThanOrEqual(40);
    expect(description.length).toBeLessThanOrEqual(200);
  });

  test('has an absolute canonical URL with a trailing slash', () => {
    const canonical = doc.querySelector('link[rel="canonical"]')?.getAttribute('href');
    expect(canonical).toBe(`https://jewei.net${route}`);
    expect(meta(doc, 'meta[property="og:url"]')).toBe(canonical);
  });

  test('has complete Open Graph and Twitter tags', () => {
    for (const property of [
      'og:title',
      'og:description',
      'og:image',
      'og:image:alt',
      'og:type',
      'og:site_name',
    ]) {
      expect(meta(doc, `meta[property="${property}"]`), property).not.toBe('');
    }
    for (const name of ['twitter:card', 'twitter:image', 'twitter:image:alt']) {
      expect(meta(doc, `meta[name="${name}"]`), name).not.toBe('');
    }
  });

  test('has valid JSON-LD with WebSite and Person', () => {
    const blocks = jsonLd(doc);
    expect(blocks.length).toBe(1);
    const types = blocks[0]['@graph'].map((node) => node['@type']);
    expect(types).toContain('WebSite');
    expect(types).toContain('Person');
    expect(JSON.stringify(blocks)).not.toContain('jewei.net//');
  });

  test('declares the Markdown alternate, and it exists', () => {
    const href = doc.querySelector('link[rel="alternate"][type="text/markdown"]')?.getAttribute('href') ?? '';
    expect(href).toMatch(/index\.md$/);
    expect(exists(href)).toBe(true);
  });
});

test('the 404 page is noindex and has no canonical or Markdown alternate', () => {
  const doc = page('/404');
  expect(meta(doc, 'meta[name="robots"]')).toContain('noindex');
  expect(doc.querySelector('link[rel="canonical"]')).toBeNull();
  expect(doc.querySelector('link[rel="alternate"][type="text/markdown"]')).toBeNull();
});

test('titles and descriptions are unique across pages', () => {
  const titles = indexable.map(([, doc]) => doc.querySelector('title')?.textContent);
  const descriptions = indexable.map(([, doc]) => meta(doc, 'meta[name="description"]'));
  expect(new Set(titles).size).toBe(titles.length);
  expect(new Set(descriptions).size).toBe(descriptions.length);
});

test('every social image exists and reports its real size', async () => {
  const seen = new Set<string>();
  for (const [, doc] of indexable) {
    const url = meta(doc, 'meta[property="og:image"]');
    if (seen.has(url)) continue;
    seen.add(url);
    const file = path.join(dist, new URL(url).pathname);
    const info = await sharp(file).metadata();
    expect(info.width, url).toBe(Number(meta(doc, 'meta[property="og:image:width"]')));
    expect(info.height, url).toBe(Number(meta(doc, 'meta[property="og:image:height"]')));
  }
});

test('social cards and the manifest take their colours from the tokens', async () => {
  const tokens = fs.readFileSync(path.join(root, 'src/styles/tokens.css'), 'utf8');
  const { data } = await sharp(path.join(dist, 'og/default.png'))
    .extract({ left: 0, top: 0, width: 1, height: 1 })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const corner = `#${Array.from(data, (v) => v.toString(16).padStart(2, '0')).join('')}`;
  expect(corner).toBe(tokenHex(tokens, 'bg'));
  const manifest = z
    .object({ theme_color: z.string(), background_color: z.string() })
    .parse(JSON.parse(read('site.webmanifest')));
  expect(manifest.theme_color).toBe(tokenHex(tokens, 'bg'));
  expect(manifest.background_color).toBe(tokenHex(tokens, 'bg'));
});

// src/lib/og.ts fits the title, the subtitle, and the machine to the card. A
// title or a drawing that does not fit would run over the margins.
test('social card content stays inside the card padding (72px sides, 64px top and bottom)', async () => {
  const outside: string[] = [];
  for (const file of fs.readdirSync(path.join(dist, 'og')).filter((name) => name.endsWith('.png'))) {
    const { data, info } = await sharp(path.join(dist, 'og', file))
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    const bg = [data[0], data[1], data[2]];
    let [minX, minY, maxX, maxY] = [info.width, info.height, -1, -1];
    for (let y = 0; y < info.height; y++) {
      for (let x = 0; x < info.width; x++) {
        const i = (y * info.width + x) * 3;
        if (Math.abs(data[i] - bg[0]) + Math.abs(data[i + 1] - bg[1]) + Math.abs(data[i + 2] - bg[2]) < 60)
          continue;
        minX = Math.min(minX, x);
        maxX = Math.max(maxX, x);
        minY = Math.min(minY, y);
        maxY = Math.max(maxY, y);
      }
    }
    const inside = minX >= 70 && maxX <= info.width - 70 && minY >= 62 && maxY <= info.height - 62;
    if (!inside) outside.push(`${file}: ink spans x ${minX}–${maxX}, y ${minY}–${maxY}`);
  }
  expect(outside).toEqual([]);
});

// Cards keep fixed file names, and the edge holds them for a day. A content
// hash in the URL makes every changed card a new URL, so shares get the new one.
test('generated social cards load at a content-versioned URL', () => {
  const version = (pathname: string) =>
    createHash('sha256')
      .update(fs.readFileSync(path.join(dist, pathname)))
      .digest('hex')
      .slice(0, 10);
  for (const [route, doc] of indexable) {
    for (const selector of ['meta[property="og:image"]', 'meta[name="twitter:image"]']) {
      const url = new URL(meta(doc, selector));
      if (!url.pathname.startsWith('/og/')) continue;
      expect(url.search, `${route} ${selector}`).toBe(`?v=${version(url.pathname)}`);
    }
  }
  const article = jsonLd(page('/database-primary-key/'))[0]['@graph'].find(
    (node) => node['@type'] === 'BlogPosting',
  );
  const { url } = z.looseObject({ url: z.string() }).parse(article?.image);
  const image = new URL(url);
  expect(image.search).toBe(`?v=${version(image.pathname)}`);
});

test('articles publish BlogPosting and BreadcrumbList data', () => {
  const doc = page('/database-primary-key/');
  const graph = jsonLd(doc)[0]['@graph'];
  const article = graph.find((node) => node['@type'] === 'BlogPosting');
  expect(article?.headline).toBe('Database primary key: integer vs UUID vs NanoID');
  expect(article?.datePublished).toBeTruthy();
  expect(article?.dateModified).toBeTruthy();
  expect(graph.some((node) => node['@type'] === 'BreadcrumbList')).toBe(true);
  expect(meta(doc, 'meta[property="article:published_time"]')).not.toBe('');
});

test('the sitemap lists every indexable page with lastmod for posts, and no 404', () => {
  const sitemap = read('sitemap-0.xml');
  for (const [route] of indexable) expect(sitemap, route).toContain(`<loc>https://jewei.net${route}</loc>`);
  expect(sitemap).not.toContain('404');
  expect(sitemap).toMatch(/<url><loc>https:\/\/jewei\.net\/uppa\/<\/loc><lastmod>/);
});

test('robots.txt allows crawling and points at the sitemap', () => {
  const robots = read('robots.txt');
  expect(robots).toContain('Allow: /');
  expect(robots).toContain('Sitemap: https://jewei.net/sitemap-index.xml');
});

test('RSS lists every published post with categories and a self link', () => {
  const rss = read('rss.xml');
  const posts = fs.readdirSync(path.join(root, 'src/content/blog')).filter((file) => {
    const raw = fs.readFileSync(path.join(root, 'src/content/blog', file), 'utf8');
    return /\.mdx?$/.test(file) && !/^draft:\s*true/m.test(raw);
  });
  expect(rss.match(/<item>/g)?.length).toBe(posts.length);
  expect(rss).toContain('rel="self"');
  expect(rss).toContain('<category>');
  expect(rss).toContain('<language>en</language>');
});
