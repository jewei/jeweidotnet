/**
 * Content rules. Runs without a build: `vp test tests/content`.
 * The Astro schema (src/content.config.ts) already rejects bad types and
 * unknown topics; these tests cover rules the schema cannot express.
 */
import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';
import { describe, expect, test } from 'vite-plus/test';
import { topics } from '../../src/data/topics';
import { pages } from '../../src/data/pages';

const root = path.resolve(__dirname, '../..');
const blogDir = path.join(root, 'src/content/blog');
const projectDir = path.join(root, 'src/content/projects');

const posts = fs
  .readdirSync(blogDir)
  .filter((file) => /\.mdx?$/.test(file))
  .map((file) => {
    const raw = fs.readFileSync(path.join(blogDir, file), 'utf8');
    const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
    return { file, slug: file.replace(/\.mdx?$/, ''), data: parse(match?.[1] ?? ''), body: match?.[2] ?? '' };
  });

describe('blog posts', () => {
  test.each(posts.map((post) => [post.file, post]))('%s: slug is lowercase kebab-case', (_file, post) => {
    expect(post.slug).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
  });

  test.each(posts.map((post) => [post.file, post]))('%s: uses registered topics', (_file, post) => {
    for (const tag of post.data.tags ?? []) expect(Object.keys(topics)).toContain(tag);
  });

  test.each(posts.map((post) => [post.file, post]))(
    '%s: body has no H1 (the layout renders it)',
    (_file, post) => {
      const withoutCode = post.body.replace(/```[\s\S]*?```/g, '');
      expect(withoutCode).not.toMatch(/^# /m);
    },
  );

  test.each(posts.map((post) => [post.file, post]))('%s: local images exist', (_file, post) => {
    const refs = [
      ...Array.from(post.body.matchAll(/!\[[^\]]*\]\((\.{1,2}\/[^)\s]+)/g), (m) => m[1]),
      ...(post.data.image ? [post.data.image] : []),
    ];
    for (const ref of refs) expect(fs.existsSync(path.resolve(blogDir, ref)), ref).toBe(true);
    for (const [, src] of post.body.matchAll(/src="(\/content\/[^"]+)"/g)) {
      expect(fs.existsSync(path.join(root, 'public', src)), src).toBe(true);
    }
  });

  test.each(posts.map((post) => [post.file, post]))('%s: images have alt text', (_file, post) => {
    for (const [, alt] of post.body.matchAll(/!\[([^\]]*)\]\(/g))
      expect(alt.trim().length).toBeGreaterThan(3);
    for (const [tag] of post.body.matchAll(/<img\b[^>]*>/g)) expect(tag).toMatch(/\balt="[^"]{4,}"/);
  });

  test.each(posts.map((post) => [post.file, post]))(
    '%s: fenced code names its language (```ts title="file.ts")',
    (_file, post) => {
      const unlabelled: number[] = [];
      let fence: string | undefined;
      post.body.split('\n').forEach((line, index) => {
        const marker = line.match(/^\s*(`{3,}|~{3,})(.*)$/);
        if (!marker) return;
        if (fence === undefined) {
          fence = marker[1];
          if (!marker[2].trim()) unlabelled.push(index + 1);
        } else if (marker[1].startsWith(fence) && !marker[2].trim()) fence = undefined;
      });
      expect(unlabelled, 'body lines of fences without a language').toEqual([]);
    },
  );

  test.each(posts.map((post) => [post.file, post]))(
    '%s: raw <img> tags have width and height',
    (_file, post) => {
      for (const [tag] of post.body.matchAll(/<img\b[^>]*>/g)) {
        expect(tag).toMatch(/\bwidth="\d+"/);
        expect(tag).toMatch(/\bheight="\d+"/);
      }
    },
  );

  test.each(posts.map((post) => [post.file, post]))(
    '%s: links to this site are root-relative ([Uppa](/uppa/))',
    (_file, post) => {
      expect(post.body.match(/\]\(https?:\/\/(www\.)?jewei\.net[^)]*\)/g) ?? []).toEqual([]);
    },
  );

  test.each(posts.map((post) => [post.file, post]))(
    '%s: examples use placeholders, not real home directories',
    (_file, post) => {
      expect(
        post.body.match(/\/(Users|home)\/(?!(you|me|user|username|name|example)\b)[\w.-]+/g) ?? [],
      ).toEqual([]);
    },
  );

  // The text font has ¹²³ and no other raised digits, so 2⁶³ would mix two fonts.
  test.each(posts.map((post) => [post.file, post]))(
    '%s: exponents are written as 2<sup>63</sup>, not 2⁶³',
    (_file, post) => {
      expect(post.body.match(/[⁰¹²³⁴-⁹]+/g) ?? []).toEqual([]);
    },
  );

  test('slugs do not collide with fixed pages', () => {
    const reserved = new Set([
      'blog',
      'projects',
      'about',
      'resume',
      'collections',
      'contact',
      'privacy',
      'og',
      '404',
    ]);
    for (const post of posts) expect(reserved.has(post.slug), post.slug).toBe(false);
  });
});

describe('projects', () => {
  const files = fs.readdirSync(projectDir).filter((file) => file.endsWith('.yaml'));
  const projects = files.map((file) => ({
    file,
    data: parse(fs.readFileSync(path.join(projectDir, file), 'utf8')),
  }));

  test('order values are unique', () => {
    const orders = projects.map((project) => project.data.order);
    expect(new Set(orders).size).toBe(orders.length);
  });

  test.each(projects.map((p) => [p.file, p]))('%s: story post exists', (_file, project) => {
    const slug = project.data.story.replace(/^\/|\/$/g, '');
    expect(posts.some((post) => post.slug === slug)).toBe(true);
  });
});

describe('Markdown pages in src/pages', () => {
  const pagesDir = path.join(root, 'src/pages');
  const markdownPages = fs
    .readdirSync(pagesDir, { recursive: true, encoding: 'utf8' })
    .filter((file) => file.endsWith('.md'))
    .map((file) => {
      const raw = fs.readFileSync(path.join(pagesDir, file), 'utf8');
      const data: { layout?: string; page?: string } = parse(
        raw.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? '',
      );
      const route = `/${file.replace(/(^|\/)index\.md$/, '$1').replace(/\.md$/, '/')}`;
      return { file, data, route };
    });

  test.each(markdownPages.map((page) => [page.file, page]))(
    '%s: uses the Prose layout and its pages.ts entry',
    (_file, page) => {
      expect(path.resolve(pagesDir, path.dirname(page.file), page.data.layout ?? '')).toBe(
        path.join(root, 'src/layouts/Prose.astro'),
      );
      const entry = Object.entries(pages).find(([key]) => key === page.data.page);
      expect(entry, `page: ${page.data.page} is not a key in src/data/pages.ts`).toBeDefined();
      expect(entry?.[1].path).toBe(page.route);
    },
  );
});

describe('metadata', () => {
  test.each(Object.entries(pages))('%s: description is 70–160 characters', (_key, page) => {
    expect(page.description.length).toBeGreaterThanOrEqual(70);
    expect(page.description.length).toBeLessThanOrEqual(160);
  });

  test.each(Object.entries(topics))('topic %s: description is 70–160 characters', (_key, topic) => {
    expect(topic.description.length).toBeGreaterThanOrEqual(70);
    expect(topic.description.length).toBeLessThanOrEqual(160);
  });
});
