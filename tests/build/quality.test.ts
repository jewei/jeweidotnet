/**
 * Accessibility, links, agent output, and security headers. Needs a build.
 */
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vite-plus/test';
import { pages } from '../../src/data/pages';
import { site } from '../../src/site.config';
import { attr, dist, exists, htmlPages, page, read, resolveLocal, root } from './helpers';

/** The scripts written into a page: the stored theme and the speculation rules. JSON-LD is data. */
const inlineScripts = (doc: Document) =>
  Array.from(
    doc.querySelectorAll('script:not([src], [type="application/ld+json"])'),
    (script) => script.textContent ?? '',
  );

test('projects link to a built story or their source repository', () => {
  for (const project of Array.from(page('/projects/').querySelectorAll('article.project'))) {
    const links = Array.from(project.querySelectorAll('.project__links a'));
    const story = links.find((link) => link.textContent?.trim() === 'Write-up');
    const source = links.find((link) => link.textContent?.trim() === 'Source');
    const target = story ?? source;
    expect(target, project.id).toBeDefined();
    expect(project.querySelector('.project__name a')?.getAttribute('href')).toBe(
      target?.getAttribute('href'),
    );
    if (story) expect(resolveLocal(attr(story, 'href')), project.id).toBeDefined();
  }
});

test('draft posts are absent from production pages and feeds', () => {
  const blog = path.join(root, 'src/content/blog');
  for (const file of fs.readdirSync(blog).filter((file) => file.endsWith('.md'))) {
    if (!/^draft:\s*true\s*$/m.test(fs.readFileSync(path.join(blog, file), 'utf8'))) continue;
    const url = `/${file.replace(/\.md$/, '')}/`;
    expect(resolveLocal(url), url).toBeUndefined();
    for (const [route, doc] of htmlPages) {
      expect(doc.querySelector(`a[href="${url}"]`), route).toBeNull();
      for (const script of Array.from(doc.querySelectorAll('script[type="application/ld+json"]'))) {
        expect(script.textContent, route).not.toContain(url);
      }
    }
    expect(read('rss.xml')).not.toContain(url);
    expect(read('sitemap-0.xml')).not.toContain(url);
  }
});

describe.each(htmlPages)('%s', (_route, doc) => {
  test('has lang, a skip link, and one main landmark', () => {
    expect(doc.documentElement.getAttribute('lang')).toBe('en');
    expect(doc.querySelector('a.skip[href="#main"]')).not.toBeNull();
    expect(doc.querySelectorAll('main#main').length).toBe(1);
  });

  test('every image has an alt attribute and dimensions', () => {
    for (const img of Array.from(doc.querySelectorAll('img'))) {
      expect(img.hasAttribute('alt'), img.outerHTML.slice(0, 120)).toBe(true);
      expect(img.getAttribute('width'), img.outerHTML.slice(0, 120)).toBeTruthy();
      expect(img.getAttribute('height'), img.outerHTML.slice(0, 120)).toBeTruthy();
    }
  });

  test('no accessible name on an element whose role cannot have one', () => {
    // ARIA prohibits naming paragraph, generic, and inline text roles; screen readers ignore it.
    const unnamed = 'p, span, div, em, strong, b, i, small, code, sub, sup, del, ins';
    const named = Array.from(doc.querySelectorAll('[aria-label], [aria-labelledby]')).filter(
      (el) => el.matches(unnamed) && !el.hasAttribute('role'),
    );
    expect(named.map((el) => el.outerHTML.slice(0, 120))).toEqual([]);
  });

  test('images in the head of a page load with it (set loading="eager": a lazy one pops in late)', () => {
    const lazy = Array.from(doc.querySelectorAll('main header img[loading="lazy"]'));
    expect(lazy.map((img) => img.outerHTML.slice(0, 120))).toEqual([]);
  });

  test('prose images are sized for the prose column, not their source width', () => {
    for (const img of Array.from(doc.querySelectorAll('.prose img[srcset]'))) {
      expect(img.getAttribute('sizes'), img.getAttribute('src') ?? '').toContain('40rem');
    }
  });

  test('ids are unique', () => {
    const ids = Array.from(doc.querySelectorAll('[id]'), (el) => el.id);
    expect(ids.filter((id, index) => ids.indexOf(id) !== index)).toEqual([]);
  });

  test('headings do not skip levels', () => {
    const levels = Array.from(doc.querySelectorAll('main h1, main h2, main h3, main h4'), (h) =>
      Number(h.tagName[1]),
    );
    for (let i = 1; i < levels.length; i++) expect(levels[i] - levels[i - 1]).toBeLessThanOrEqual(1);
  });

  // Markdown bodies get these from Astro; titles, descriptions, and .astro text do not.
  test('text uses typographic quotes: ’ “ ” (straight ones are for code)', () => {
    const straight = Array.from(doc.querySelectorAll('title, body *'))
      .filter((el) => !el.closest('code, pre, kbd, samp, script, style'))
      // The parser splits text at every entity, so `it&#39;s` is three nodes: join them again.
      .map((el) =>
        Array.from(el.childNodes, (node) => (node.nodeType === 3 ? node.textContent : '\n')).join(''),
      )
      .flatMap((text) => text.split('\n'))
      .filter((text) => /\w['"]|['"]\w/.test(text));
    expect(straight).toEqual([]);
  });

  test('every internal link and asset resolves', () => {
    const refs = [
      ...Array.from(doc.querySelectorAll('a[href^="/"]'), (a) => attr(a, 'href')),
      ...Array.from(
        doc.querySelectorAll('img[src^="/"], link[href^="/"], script[src^="/"]'),
        (el) => el.getAttribute('src') ?? attr(el, 'href'),
      ),
    ];
    for (const ref of refs) expect(resolveLocal(ref), ref).toBeDefined();
  });

  test('in-page anchors point at existing ids', () => {
    for (const a of Array.from(doc.querySelectorAll('a[href^="#"]'))) {
      const id = decodeURIComponent(attr(a, 'href').slice(1));
      expect(doc.getElementById(id), `#${id}`).not.toBeNull();
    }
  });

  test('the CSP allows its inline scripts by their hashes, and no others', () => {
    const hashes = inlineScripts(doc).map(
      (source) => `'sha256-${createHash('sha256').update(source).digest('base64')}'`,
    );
    expect(hashes).toHaveLength(2);
    expect(
      read('_headers').match(/'sha256-[^']+'/g),
      'put the received hashes of the scripts in Base.astro into public/_headers and functions/_middleware.js',
    ).toEqual(hashes);
  });
});

describe('agent-readable output', () => {
  test('every HTML page except 404 has a Markdown copy that starts with an H1', () => {
    for (const [route] of htmlPages) {
      if (route === '/404') continue;
      const markdown = read(`${route}index.md`);
      expect(markdown, route).toMatch(/^# /);
    }
  });

  test('article Markdown keeps code fences with language and filename, and GFM tables', () => {
    const markdown = read('database-primary-key/index.md');
    expect(markdown).toContain('```sql title="schema-mysql.sql"');
    expect(markdown).toMatch(/\| Feature \| Big Integers \| UUIDv7 \| NanoID \|\n\| --- \|/);
    expect(markdown).not.toContain('<table');
    expect(markdown).not.toMatch(/Copy\b.*code/);
  });

  test('index Markdown lists posts as one-line links', () => {
    const markdown = read('blog/index.md');
    expect(markdown).toMatch(
      /^- \[Database primary key: integer vs UUID vs NanoID\]\(\/database-primary-key\/\) — Sep 1, 2022\. /m,
    );
  });

  test('llms.txt guides agents and every link resolves', () => {
    const llms = read('llms.txt');
    expect(llms).toMatch(/^# jewei\.toString\(\)/);
    expect(llms).toContain('## When to use this site');
    expect(llms).toContain('Accept: text/markdown');
    for (const [, url] of llms.matchAll(/\]\((https:\/\/jewei\.net[^)]+)\)/g)) {
      expect(exists(new URL(url).pathname), url).toBe(true);
    }
  });
});

/** A Pages URL pattern (`*` splat, `:name` placeholder) as a RegExp. */
const pagesPattern = (pattern: string) =>
  new RegExp(
    `^${pattern
      .replace(/[.+?^${}()|[\]\\]/g, '\\$&')
      .replace('*', '.*')
      .replace(/:[A-Za-z]\w*/g, '[^/]+')}$`,
  );

/** Every URL the build serves: each file, plus `/dir/` for each `dir/index.html`. */
const builtUrls = fs
  .readdirSync(dist, { recursive: true, encoding: 'utf8' })
  .filter((file) => fs.statSync(path.join(dist, file)).isFile())
  .flatMap((file) => {
    const url = `/${file.split(path.sep).join('/')}`;
    return url.endsWith('/index.html') ? [url, url.replace(/index\.html$/, '')] : [url];
  });

describe('security headers', () => {
  test('no two _headers rules set the same header for one URL', () => {
    // Pages applies every matching rule and joins a repeated header with a comma.
    const rules: { source: string; pattern: RegExp; names: string[] }[] = [];
    for (const line of read('_headers').split('\n')) {
      if (!line.trim() || line.trim().startsWith('#')) continue;
      if (/^\s/.test(line)) rules.at(-1)?.names.push(line.split(':')[0].trim().toLowerCase());
      else rules.push({ source: line.trim(), pattern: pagesPattern(line.trim()), names: [] });
    }
    const clashes: string[] = [];
    for (const url of builtUrls) {
      const setBy = new Map<string, string>();
      for (const rule of rules.filter(({ pattern }) => pattern.test(url))) {
        for (const name of rule.names) {
          if (setBy.has(name)) clashes.push(`${url}: ${name} from ${setBy.get(name)} and ${rule.source}`);
          else setBy.set(name, rule.source);
        }
      }
    }
    expect(clashes).toEqual([]);
  });

  test('_routes.json keeps static files out of the Function and pages in it', () => {
    const routes: { include: string[]; exclude: string[] } = JSON.parse(read('_routes.json'));
    expect(routes.include).toEqual(['/*']);
    expect(routes.include.length + routes.exclude.length).toBeLessThanOrEqual(100);
    const excluded = (url: string) => routes.exclude.some((rule) => pagesPattern(rule).test(url));
    for (const rule of routes.exclude) {
      expect(rule.length, rule).toBeLessThanOrEqual(100);
      expect(
        builtUrls.some((url) => pagesPattern(rule).test(url)),
        `${rule} matches no file`,
      ).toBe(true);
    }
    // Pages and Markdown copies need the middleware for negotiation and headers.
    const negotiated = builtUrls.filter((url) => url.endsWith('/') || url.endsWith('.md'));
    expect(negotiated.filter(excluded)).toEqual([]);
    // Every other file is static: add a new top-level one to the exclude list.
    const isPage = (url: string) => url.endsWith('/') || /\.(html|md)$/.test(url);
    const isConfig = (url: string) => /^\/_(headers|routes\.json|redirects)$/.test(url);
    const invoked = builtUrls.filter((url) => !isPage(url) && !isConfig(url) && !excluded(url));
    expect(invoked, 'static files that would invoke the Pages Function').toEqual([]);
    expect(excluded('/full-page/')).toBe(false);
  });

  test('_headers and the middleware send the same CSP', () => {
    const headers = read('_headers');
    const middleware = fs.readFileSync(path.join(root, 'functions/_middleware.js'), 'utf8');
    const fromHeaders = headers.match(/Content-Security-Policy: (.+)/)?.[1].trim();
    const fromMiddleware = middleware.match(/'Content-Security-Policy':\s*"([^"]+)"/)?.[1];
    expect(fromHeaders).toBeTruthy();
    expect(fromHeaders).toBe(fromMiddleware);
  });
});

// The scripts keep fixed file names, and caches (the edge, and browsers via the
// zone's 4-hour TTL) can hold an old copy after a deploy. A content hash in the
// URL makes every changed script a new URL, so new HTML never runs old JS.
test('pages load site.js at a content-versioned URL', () => {
  const hash = createHash('sha256')
    .update(fs.readFileSync(path.join(dist, 'site.js')))
    .digest('hex')
    .slice(0, 10);
  for (const [route, doc] of htmlPages) {
    const sources = Array.from(doc.querySelectorAll('script[src^="/"]'), (s) => attr(s, 'src'));
    expect(sources, route).toEqual([`/site.js?v=${hash}`]);
  }
});

test('the only script files are site.js and analytics (no bundled <script> in components)', () => {
  const allowed = /^(\/site\.js\?v=[0-9a-f]{10}|https:\/\/cloud\.umami\.is\/script\.js)$/;
  for (const [route, doc] of htmlPages) {
    const sources = Array.from(doc.querySelectorAll('script[src]'), (script) => attr(script, 'src'));
    expect(
      sources.filter((src) => !allowed.test(src)),
      route,
    ).toEqual([]);
  }
  const bundled = fs.readdirSync(path.join(dist, '_astro')).filter((file) => /\.m?js$/.test(file));
  expect(bundled, 'Astro bundled client JavaScript; put behaviour in public/site.js').toEqual([]);
});

test('analytics counts only the real site (keep data-domains: without it, previews and Lighthouse runs count as visits)', () => {
  const host = new URL(site.url).hostname;
  for (const [route, doc] of htmlPages) {
    const trackers = Array.from(doc.querySelectorAll('script[data-website-id]'));
    expect(
      trackers.map((script) => attr(script, 'data-domains')),
      route,
    ).toEqual([host]);
  }
});

test('each page has at most one primary button (the dark key)', () => {
  for (const [route, doc] of htmlPages) {
    expect(doc.querySelectorAll('.button--primary').length, route).toBeLessThanOrEqual(1);
  }
});

test('every fixed page in src/data/pages.ts builds', () => {
  for (const [key, entry] of Object.entries(pages)) {
    expect(resolveLocal(entry.path), `${key}: ${entry.path}`).toBeDefined();
  }
});

test('client JavaScript stays under 8 KB', () => {
  const size = fs.statSync(path.join(dist, 'site.js')).size + inlineScripts(page('/')).join('').length;
  expect(size).toBeLessThan(8 * 1024);
});

test('catalogue numbers follow publication date, then slug', () => {
  const blogDir = path.join(root, 'src/content/blog');
  const posts = fs
    .readdirSync(blogDir)
    .filter((file) => /\.mdx?$/.test(file))
    .map((file) => {
      const raw = fs.readFileSync(path.join(blogDir, file), 'utf8');
      const pubDate = raw.match(/^pubDate:\s*["']?([^"'\n]+)/m)?.[1] ?? '';
      return {
        slug: file.replace(/\.mdx?$/, ''),
        date: Date.parse(pubDate),
        draft: /^draft:\s*true/m.test(raw),
      };
    })
    .filter((post) => !post.draft)
    .sort((a, b) => a.date - b.date || a.slug.localeCompare(b.slug));
  posts.forEach((post, index) => {
    const shown = read(`${post.slug}/index.html`).match(/<dd[^>]*>No\.\s(\d+)<\/dd>/)?.[1];
    expect(shown, post.slug).toBe(String(index + 1).padStart(3, '0'));
  });
});
