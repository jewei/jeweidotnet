// @ts-check
import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, fontProviders } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { rehypeHeadingIds, unified } from '@astrojs/markdown-remark';
import rehypeExternalLinks from 'rehype-external-links';
import { parse } from 'yaml';
import {
  codeFilename,
  rehypeCodeBlocks,
  rehypeFigures,
  rehypeHeadingAnchors,
  rehypeImageSizes,
  rehypeTables,
} from './src/lib/markdown.ts';
import { dropStaleMarkdownCache } from './scripts/markdown-cache.ts';

const SITE = 'https://jewei.net';

/**
 * Sitemap `lastmod` per post URL. The sitemap hook runs outside Astro's
 * content layer, so this reads post frontmatter directly. Drafts are skipped.
 */
function postLastModified() {
  /** @type {Record<string, string>} */
  const dates = {};
  const dir = path.resolve('src/content/blog');
  for (const file of fs.readdirSync(dir)) {
    if (!/\.mdx?$/.test(file)) continue;
    const frontmatter = fs
      .readFileSync(path.join(dir, file), 'utf8')
      .match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1];
    const data = frontmatter ? parse(frontmatter) : null;
    if (!data || data.draft === true) continue;
    const date = new Date(data.updatedDate ?? data.pubDate);
    if (!Number.isNaN(date.getTime())) dates[`${SITE}/${file.replace(/\.mdx?$/, '')}/`] = date.toISOString();
  }
  const latest = Object.values(dates).sort().at(-1);
  if (latest) for (const page of ['/', '/blog/']) dates[`${SITE}${page}`] = latest;
  return dates;
}

const lastModified = postLastModified();

/**
 * One Latin font file of an @fontsource package.
 * @param {string} family
 * @param {number} weight
 * @param {'normal' | 'italic'} style
 * @returns {{ src: [string], weight: number, style: 'normal' | 'italic' }}
 */
const fontFile = (family, weight, style = 'normal') => ({
  src: [`@fontsource/${family}/files/${family}-latin-${weight}-${style}.woff2`],
  weight,
  style,
});

dropStaleMarkdownCache({ sources: ['src/lib/markdown.ts', 'astro.config.mjs'] });

export default defineConfig({
  site: SITE,
  output: 'static',
  trailingSlash: 'always',
  // Compression drops newline whitespace next to tags ("also<a>"). Brotli
  // at the edge makes the saving negligible, so keep the source spacing.
  compressHTML: false,
  // Inline CSS: it is small, and inlining removes a render-blocking request.
  build: { format: 'directory', inlineStylesheets: 'always' },
  image: { layout: 'constrained', responsiveStyles: true },
  markdown: {
    shikiConfig: {
      themes: { light: 'github-light-high-contrast', dark: 'github-dark-high-contrast' },
      defaultColor: false,
      transformers: [codeFilename],
      wrap: false,
    },
    processor: unified({
      rehypePlugins: [
        rehypeHeadingIds,
        rehypeHeadingAnchors,
        rehypeFigures,
        rehypeImageSizes,
        [rehypeExternalLinks, { target: false, rel: ['noopener'], properties: { dataExternal: '' } }],
        rehypeTables,
        rehypeCodeBlocks,
      ],
    }),
  },
  integrations: [
    sitemap({
      filter: (page) => !page.endsWith('/404/'),
      serialize(item) {
        const lastmod = lastModified[item.url];
        return lastmod ? { ...item, lastmod } : item;
      },
    }),
  ],
  // One static file per weight, straight from the @fontsource packages. The
  // three that every page preloads are 41 KB together, 7 KB less than Google's
  // variable file for the same weights, and the build needs no network.
  // src/lib/og.ts draws the social cards from the same files. The stand-ins
  // for text and headings are in src/styles/tokens.css.
  fonts: [
    {
      provider: fontProviders.local(),
      name: 'Rokkitt',
      cssVariable: '--font-rokkitt',
      options: { variants: [fontFile('rokkitt', 700)] },
      fallbacks: [],
    },
    {
      provider: fontProviders.local(),
      name: 'Hanken Grotesk',
      cssVariable: '--font-hanken',
      options: {
        variants: [
          fontFile('hanken-grotesk', 400),
          fontFile('hanken-grotesk', 600),
          fontFile('hanken-grotesk', 400, 'italic'),
          fontFile('hanken-grotesk', 600, 'italic'),
        ],
      },
      fallbacks: [],
    },
    {
      provider: fontProviders.local(),
      name: 'Geist Mono',
      cssVariable: '--font-geist-mono',
      options: { variants: [fontFile('geist-mono', 400)] },
      fallbacks: ['ui-monospace', 'monospace'],
    },
  ],
});
