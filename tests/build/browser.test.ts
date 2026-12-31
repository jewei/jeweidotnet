/**
 * Real-browser checks against the built site: interactions, console errors,
 * and layout overflow. Needs a build. Runs in Chromium; `BROWSER=webkit`
 * runs the same checks in WebKit (Safari's engine), as `vp run test:webkit`
 * and CI do.
 */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { chromium, webkit, type Browser, type Page } from 'playwright';
import { afterAll, beforeAll, describe, expect, test } from 'vite-plus/test';
import { findOverflow } from '../../scripts/overflow';
import { dist } from './helpers';

const engine = process.env.BROWSER === 'webkit' ? webkit : chromium;
const inWebKit = engine === webkit;

let server: http.Server;
let browser: Browser;
let origin: string;

const types: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
};

// The policy that Cloudflare sends, so a script it blocks shows up as a console error. This server has no HTTPS.
const policy = fs
  .readFileSync(path.join(dist, '_headers'), 'utf8')
  .match(/Content-Security-Policy: (.+); upgrade-insecure-requests/)?.[1];
if (!policy)
  throw new Error('dist/_headers has no Content-Security-Policy that ends in upgrade-insecure-requests');

beforeAll(async () => {
  server = http.createServer((request, response) => {
    const pathname = decodeURIComponent(new URL(request.url ?? '/', 'http://x').pathname);
    let file = path.join(dist, pathname.endsWith('/') ? `${pathname}index.html` : pathname);
    let status = 200;
    if (!fs.existsSync(file)) {
      file = path.join(dist, '404.html');
      status = 404;
    }
    response.writeHead(status, {
      'Content-Type': types[path.extname(file)] ?? 'application/octet-stream',
      'Content-Security-Policy': policy,
    });
    fs.createReadStream(file).pipe(response);
  });
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const address = server.address();
  if (address === null || typeof address === 'string') throw new Error('The test server has no TCP port.');
  origin = `http://localhost:${address.port}`;
  browser = await engine.launch();
});

afterAll(async () => {
  await browser?.close();
  server?.close();
});

async function open(
  route: string,
  width = 1280,
  colorScheme: 'light' | 'dark' = 'light',
  reducedMotion: 'reduce' | 'no-preference' = 'no-preference',
) {
  const context = await browser.newContext({
    viewport: { width, height: 900 },
    colorScheme,
    reducedMotion,
  });
  await context.route(/umami|cloudflareinsights/, (route) =>
    route.fulfill({ status: 200, contentType: 'text/javascript', body: '' }),
  );
  const page = await context.newPage();
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  await page.goto(`${origin}${route}`, { waitUntil: 'networkidle' });
  return { page, errors, context };
}

const routes = [
  '/',
  '/blog/',
  '/blog/ai/',
  '/projects/',
  '/about/',
  '/resume/',
  '/collections/',
  '/claude-code-tips/',
  '/contact/',
  // Long IDs in the text: user_01h455vb4pex5vsknk084sn02q
  '/introducing-typeid-php/',
  // Three topics stacked in the facts rail
  '/bopop-press-type-go/',
];
const widths = [320, 768, 1024, 1440];

describe('pages render without errors or overflow', () => {
  test.each(routes)('%s at 320, 768, 1024, and 1440px', async (route) => {
    const { page, errors, context } = await open(route, widths[0]);
    await page.evaluate(() => document.fonts.ready);
    const overflow: Record<number, string[]> = {};
    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 });
      const found = await findOverflow(page);
      if (found.length) overflow[width] = found;
    }
    expect(overflow).toEqual({});
    expect(errors).toEqual([]);
    await context.close();
  });
});

describe('target sizes', () => {
  // Every control is at least 36px tall and 24px wide (aim for 44px; 36px is
  // for dense lists), and nothing else covers it: a click inside it reaches it.
  // A link inside a sentence is exempt (WCAG 2.5.8 inline). The size is the
  // real hit area, measured by clicks (elementFromPoint) out from the centre,
  // so a larger ::after counts only where it actually lands. No hit area may
  // lie over text the control does not own.
  test.each(routes)('%s: controls are big enough to hit at 320 and 1280px', async (route) => {
    const { page, context } = await open(route, 320);
    const small: Record<number, string[]> = {};
    for (const width of [320, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      const found = await page.evaluate(() => {
        const inSentence = (el: Element) => {
          const block = el.closest('p, li, dd, td, th, figcaption, blockquote');
          const own = el.textContent?.trim().length ?? 0;
          return !!block && (block.textContent?.trim().length ?? 0) > own + 2;
        };
        const out: string[] = [];
        const controls = Array.from(document.querySelectorAll<HTMLElement>('a[href], button')).filter(
          (el) =>
            el.checkVisibility({ visibilityProperty: true }) &&
            !el.closest('.skip, .sr-only') &&
            !inSentence(el),
        );
        const name = (el: Element) =>
          `${el.tagName.toLowerCase()}.${el.className.toString().split(' ')[0]} in .${el.parentElement?.className.toString().split(' ')[0]} "${el.textContent?.trim().slice(0, 24)}"`;
        // A row link whose ::after covers its whole row (inset: 0) covers that row by design
        const stretched = (el: Element) => {
          const after = getComputedStyle(el, '::after');
          return (
            after.position === 'absolute' &&
            ['top', 'right', 'bottom', 'left'].every((side) => after.getPropertyValue(side) === '0px')
          );
        };
        // An inline link that wraps has one box per line: measure its largest piece
        const largest = (el: Element) => {
          const pieces = Array.from(el.getClientRects()).filter((r) => r.width > 0 && r.height > 0);
          return pieces.reduce(
            (big, r) => (r.width * r.height > big.width * big.height ? r : big),
            pieces[0] ?? el.getBoundingClientRect(),
          );
        };
        // How far each control's hit area reaches past its largest piece: top, right, bottom, left
        const beyond = new Map<Element, number[]>();

        for (const el of controls) {
          el.scrollIntoView({ block: 'center', inline: 'nearest' });
          const box = largest(el);
          const x = box.left + box.width / 2;
          const y = box.top + box.height / 2;
          const hits = (px: number, py: number) => {
            const hit = document.elementFromPoint(px, py);
            return !!hit && (hit === el || el.contains(hit));
          };
          // How many pixels a click can move from the centre, one way, and still reach the control
          const reach = (dx: number, dy: number) => {
            let n = 0;
            while (n < 40 && hits(x + dx * (n + 1), y + dy * (n + 1))) n++;
            return n;
          };
          const centre = hits(x, y);
          const [left, right, up, down] = centre
            ? [reach(-1, 0), reach(1, 0), reach(0, -1), reach(0, 1)]
            : [0, 0, 0, 0];
          const width = centre ? left + right + 1 : 0;
          const height = centre ? up + down + 1 : 0;
          const label = name(el);
          // 1px of slack for sub-pixel edges
          if (height < 35 || width < 23) out.push(`${label} ${width}x${height}`);
          // The area must be solid: a misplaced ::after can reach along both axes and still miss the corners
          const steps = [-0.9, -0.45, 0.45, 0.9];
          const holes = steps.flatMap((fx) =>
            steps.filter((fy) => !hits(x + fx * (fx < 0 ? left : right), y + fy * (fy < 0 ? up : down))),
          );
          if (centre && holes.length) out.push(`${label} ${width}x${height} has holes`);
          // Hit test five points inside the element's own box
          for (const [dx, dy] of [
            [0, 0],
            [-0.3, -0.3],
            [0.3, -0.3],
            [-0.3, 0.3],
            [0.3, 0.3],
          ]) {
            const hit = document.elementFromPoint(x + dx * box.width, y + dy * box.height);
            if (hit && hit !== el && !el.contains(hit)) {
              out.push(
                `${label} covered by ${hit.tagName.toLowerCase()}.${hit.className.toString().split(' ')[0]}`,
              );
              break;
            }
          }
          const past = (n: number, half: number) => Math.max(0, n - half);
          beyond.set(
            el,
            stretched(el)
              ? [0, 0, 0, 0]
              : [
                  past(up, box.height / 2),
                  past(right, box.width / 2),
                  past(down, box.height / 2),
                  past(left, box.width / 2),
                ],
          );
        }

        // No hit area may lie over text it does not own (a title, a label,
        // another link): that text would hand its clicks to the control. It
        // owns its parent's text, and inline text in it, such as the heading of
        // a permalink; not text in a sibling block, such as a toolbar's label.
        scrollTo(0, 0);
        const lines: { node: Node; rect: DOMRect }[] = [];
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        const range = document.createRange();
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
          let boxed = node.parentElement;
          if (!boxed || !node.textContent?.trim() || boxed.closest('.sr-only, .skip')) continue;
          while (boxed && getComputedStyle(boxed).display === 'contents') boxed = boxed.parentElement;
          if (!boxed?.checkVisibility({ visibilityProperty: true })) continue;
          range.selectNodeContents(node);
          for (const rect of range.getClientRects())
            if (rect.width && rect.height) lines.push({ node, rect });
        }
        const owns = (el: Element, node: Node) => {
          if (el.contains(node)) return true;
          if (node.parentElement?.closest('a[href], button')) return false;
          for (let p = node.parentElement; p; p = p.parentElement) {
            if (p === el.parentElement) return true;
            if (p === document.body || getComputedStyle(p).display !== 'inline') return false;
          }
          return false;
        };
        for (const el of controls) {
          const box = largest(el);
          const [top, right, bottom, left] = beyond.get(el) ?? [0, 0, 0, 0];
          const areas = [
            ...Array.from(el.getClientRects()),
            new DOMRect(box.left - left, box.top - top, box.width + left + right, box.height + top + bottom),
          ];
          const covered = lines.find(
            ({ node, rect }) =>
              !owns(el, node) &&
              areas.some(
                (area) =>
                  Math.min(area.right, rect.right) - Math.max(area.left, rect.left) > 1 &&
                  Math.min(area.bottom, rect.bottom) - Math.max(area.top, rect.top) > 1,
              ),
          );
          if (covered) out.push(`${name(el)} lies over "${covered.node.textContent?.trim().slice(0, 24)}"`);
        }
        scrollTo(0, 0);
        return out;
      });
      if (found.length) small[width] = found;
    }
    expect(small).toEqual({});
    await context.close();
  });
});

describe('hanging punctuation', () => {
  // The reset sets `hanging-punctuation: first last`. Safari (the only engine
  // with it) hangs a bracket or quote that starts or ends a flex or grid item
  // outside the item, over its neighbour: the wordmark's "(" once covered the
  // "g". Such items need `hanging-punctuation: none`. Chromium never hangs, so
  // only the WebKit run (`vp run test:webkit`) can fail here.
  test.each(routes)('%s: no punctuation hangs out of a flex or grid item', async (route) => {
    const { page, context } = await open(route, 320);
    const hanging: Record<number, string[]> = {};
    for (const width of [320, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      const found = await page.evaluate(() => {
        const edge = /^[\p{Ps}\p{Pi}\p{Pf}"']|[\p{Pe}\p{Pi}\p{Pf}"']$/u;
        const range = document.createRange();
        const out: string[] = [];
        for (const el of document.body.querySelectorAll('*')) {
          const parent = el.parentElement;
          if (!parent || !/flex|grid/.test(getComputedStyle(parent).display)) continue;
          if (getComputedStyle(el).display === 'contents' || !el.checkVisibility()) continue;
          const text = el.textContent?.trim() ?? '';
          if (!edge.test(text)) continue;
          const box = el.getBoundingClientRect();
          range.selectNodeContents(el);
          const outside = Array.from(range.getClientRects()).some(
            (line) => line.width > 0 && (line.left < box.left - 1 || line.right > box.right + 1),
          );
          if (outside)
            out.push(
              `${el.tagName.toLowerCase()}.${el.className.toString().split(' ')[0]} "${text.slice(0, 24)}"`,
            );
        }
        return out;
      });
      if (found.length) hanging[width] = found;
    }
    expect(hanging).toEqual({});
    await context.close();
  });
});

describe('focus rings', () => {
  // A focus ring drawn outside its element must not be cut off by any
  // ancestor that clips (a code frame with overflow: hidden once did). The
  // clip is the ancestor's padding box.
  test.each(routes)('%s: no focus ring is clipped', async (route) => {
    const { page, context } = await open(route, 1280);
    const clipped = await page.evaluate(async () => {
      const out: string[] = [];
      const focusable = Array.from(
        document.querySelectorAll<HTMLElement>('a[href], button, [tabindex]:not([tabindex="-1"])'),
      ).filter((el) => el.checkVisibility({ visibilityProperty: true }) && !el.closest('.skip'));
      const clips = (node: Element) => {
        const s = getComputedStyle(node);
        return s.overflowX !== 'visible' || s.overflowY !== 'visible';
      };
      for (const el of focusable) {
        el.focus({ focusVisible: true });
        // WebKit may scroll a focused element inside a scroller (the sticky
        // article rail) into view only by the next frame, as a real Tab does.
        let inScroller = false;
        for (let node = el.parentElement; node && node !== document.body; node = node.parentElement) {
          if (clips(node)) inScroller = true;
        }
        if (inScroller) await new Promise(requestAnimationFrame);
        const style = getComputedStyle(el);
        if (style.outlineStyle === 'none') continue;
        const grow = parseFloat(style.outlineOffset) + parseFloat(style.outlineWidth);
        const box = el.getBoundingClientRect();
        const ring = {
          left: box.left - grow,
          right: box.right + grow,
          top: box.top - grow,
          bottom: box.bottom + grow,
        };
        for (let node = el.parentElement; node && node !== document.body; node = node.parentElement) {
          const s = getComputedStyle(node);
          if (s.overflowX === 'visible' && s.overflowY === 'visible') continue;
          const outer = node.getBoundingClientRect();
          const left = outer.left + node.clientLeft;
          const top = outer.top + node.clientTop;
          const clip = { left, top, right: left + node.clientWidth, bottom: top + node.clientHeight };
          const xClips = s.overflowX !== 'visible';
          const yClips = s.overflowY !== 'visible';
          if (
            (xClips && (ring.left < clip.left - 0.5 || ring.right > clip.right + 0.5)) ||
            (yClips && (ring.top < clip.top - 0.5 || ring.bottom > clip.bottom + 0.5))
          ) {
            out.push(
              `${el.tagName.toLowerCase()}.${el.className.split(' ')[0]} in ${node.tagName.toLowerCase()}.${node.className.split(' ')[0]}`,
            );
          }
        }
      }
      return [...new Set(out)];
    });
    expect(clipped).toEqual([]);
    await context.close();
  });
});

describe('font preloads', () => {
  // A preload is a high-priority download. One the page never renders with
  // only competes with the fonts it does use (Source Serif once cost 40 KB on
  // pages without serif text).
  test.each(routes)('%s uses every font it preloads', async (route) => {
    const { page, context } = await open(route);
    await page.evaluate(() => document.fonts.ready);
    const unused = await page.evaluate(() => {
      const family = (value: string) => value.replace(/["']/g, '').trim();
      const faces: { family: string; src: string }[] = [];
      for (const sheet of Array.from(document.styleSheets)) {
        for (const rule of Array.from(sheet.cssRules)) {
          if (rule instanceof CSSFontFaceRule) {
            faces.push({
              family: family(rule.style.getPropertyValue('font-family')),
              src: rule.style.getPropertyValue('src'),
            });
          }
        }
      }
      const used = new Set(
        Array.from(document.fonts)
          .filter((face) => face.status === 'loaded')
          .map((face) => family(face.family)),
      );
      return Array.from(document.querySelectorAll<HTMLLinkElement>('link[rel="preload"][as="font"]'))
        .map((link) => new URL(link.href).pathname)
        .filter((href) => {
          const face = faces.find((candidate) => candidate.src.includes(href));
          return !face || !used.has(face.family);
        });
    });
    expect(unused).toEqual([]);
    await context.close();
  });
});

describe('theme toggle', () => {
  test('switches theme, updates its label, and persists across pages', async () => {
    const { page, context } = await open('/', 1280, 'light');
    const toggle = page.locator('[data-theme-toggle]');
    await expect.poll(() => toggle.getAttribute('aria-pressed')).toBe('false');
    await toggle.click();
    // The theme changes inside a view transition, once the browser has
    // captured the page: a frame on a real device, but near a second in CI's
    // software-rendered WebKit (the default 1s poll once ran out).
    await expect
      .poll(() => page.evaluate(() => document.documentElement.dataset.theme), { timeout: 5000 })
      .toBe('dark');
    expect(await toggle.getAttribute('aria-pressed')).toBe('true');
    expect(await toggle.getAttribute('aria-label')).toBe('Switch to light theme');
    await page.goto(`${origin}/blog/`);
    expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe('dark');
    await context.close();
  });
});

describe('footer', () => {
  test('its year follows the calendar, not the last build', async () => {
    const { page, context } = await open('/blog/');
    const year = page.locator('.footer [data-year]');
    const built = Number(await year.textContent());
    for (const [now, shown] of [
      [built + 1, built + 1],
      // A clock that is behind must not move the year back
      [built - 1, built],
    ]) {
      await page.clock.setFixedTime(new Date(now, 0, 1, 9));
      await page.reload();
      await expect.poll(() => year.textContent()).toBe(String(shown));
    }
    await context.close();
  });
});

describe('home portrait', () => {
  /** The home page with the irises painted in, and helpers that read what is on screen. */
  async function portrait(options: { width?: number; scale?: number } = {}) {
    const context = await browser.newContext({
      viewport: { width: options.width ?? 1280, height: 900 },
      deviceScaleFactor: options.scale ?? 1,
    });
    await context.route(/umami|cloudflareinsights/, (route) =>
      route.fulfill({ status: 200, contentType: 'text/javascript', body: '' }),
    );
    const page = await context.newPage();
    await page.goto(`${origin}/`, { waitUntil: 'networkidle' });
    const eyes = page.locator('[data-eyes]');
    // The irises appear once site.js has painted the portrait into them.
    await expect.poll(() => eyes.getAttribute('data-on'), { timeout: 5000 }).toBe('');
    const box = await eyes.boundingBox();
    if (!box) throw new Error('The eyes have no box');
    const row = box.y + box.height * 0.43;
    // The rendered sideways shift of the first iris, in portrait pixels.
    const shift = () =>
      page
        .locator('.eyes__iris')
        .first()
        .evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).e);
    const gaze = () => eyes.evaluate((el) => getComputedStyle(el).getPropertyValue('--x'));
    const sources = () =>
      page.evaluate(() => [
        document.querySelector('[data-eyes] image')?.getAttribute('href'),
        document.querySelector<HTMLImageElement>('.portrait__frame img')?.currentSrc,
      ]);
    return { page, context, eyes, row, shift, gaze, sources };
  }

  test('the eyes turn toward the pointer, drawn from the portrait itself', async () => {
    const { page, context, row, shift, sources } = await portrait();
    const [href, current] = await sources();
    expect(href).toBe(current);
    await page.mouse.move(0, row);
    await expect.poll(shift).toBeLessThan(-4);
    await page.mouse.move(1279, row);
    await expect.poll(shift).toBeGreaterThan(4);
    await context.close();
  });

  test('the eyes look ahead again when the pointer leaves the page', async () => {
    const { page, context, row, shift } = await portrait();
    // A plain leave, frames after the last move.
    await page.mouse.move(0, row);
    await expect.poll(shift).toBeLessThan(-4);
    await page.waitForTimeout(300);
    await page.evaluate(() =>
      document.documentElement.dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse' })),
    );
    await expect.poll(shift).toBe(0);
    // A last move and the leave in the same frame: the queued move must not win.
    await page.mouse.move(0, row);
    await expect.poll(shift).toBeLessThan(-4);
    await page.evaluate((y) => {
      dispatchEvent(new PointerEvent('pointermove', { clientX: 1, clientY: y, pointerType: 'mouse' }));
      document.documentElement.dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse' }));
    }, row);
    await expect.poll(shift).toBe(0);
    await context.close();
  });

  // A press aims the eyes. Only a mouse can hover, so only a mouse leave resets
  // them; a finger or a pen "leaves" after every tap and keeps the gaze.
  test.each([
    ['touch', 'keeps'],
    ['pen', 'keeps'],
    ['mouse', 'resets'],
  ] as const)('a %s press turns the eyes, and its leave %s the gaze', async (pointerType, after) => {
    const { page, context, row, gaze } = await portrait();
    await page.evaluate(
      ([y, type]) => {
        dispatchEvent(new PointerEvent('pointerdown', { clientX: 1, clientY: y, pointerType: type }));
      },
      [row, pointerType] as const,
    );
    await expect.poll(gaze).toMatch(/^-0\.[5-9]/);
    await page.evaluate(
      (type) =>
        document.documentElement.dispatchEvent(new PointerEvent('pointerleave', { pointerType: type })),
      pointerType,
    );
    if (after === 'keeps') {
      await page.waitForTimeout(300);
      expect(await gaze()).toMatch(/^-0\.[5-9]/);
    } else {
      await expect.poll(gaze).toBe('0.000');
    }
    await context.close();
  });

  test('reduced motion, switched on mid-visit, hides and stops the eyes; off, they follow again', async () => {
    const { page, context, eyes, row, shift, gaze } = await portrait();
    await page.mouse.move(0, row);
    await expect.poll(shift).toBeLessThan(-4);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect.poll(() => eyes.evaluate((el) => getComputedStyle(el).opacity)).toBe('0');
    await expect.poll(gaze).toBe('0.000');
    await page.mouse.move(1, row);
    await page.waitForTimeout(200);
    expect(await gaze()).toBe('0.000');
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await expect.poll(shift).toBeLessThan(-4);
    await context.close();
  });

  test('the irises follow a srcset swap', async () => {
    const { page, context, sources } = await portrait({ width: 375, scale: 2 });
    const [, before] = await sources();
    await page.setViewportSize({ width: 1440, height: 900 });
    await expect.poll(async () => (await sources())[1]).not.toBe(before);
    await expect.poll(async () => new Set(await sources()).size).toBe(1);
    await context.close();
  });

  test('nothing runs while the portrait is off screen', async () => {
    const { page, context, eyes, row, shift } = await portrait();
    await page.mouse.move(0, row);
    await expect.poll(shift).toBeLessThan(-4);
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(300);
    const writes = await eyes.evaluate(async (el) => {
      let count = 0;
      new MutationObserver((records) => (count += records.length)).observe(el, {
        attributeFilter: ['style'],
      });
      for (let i = 0; i < 10; i++) {
        dispatchEvent(
          new PointerEvent('pointermove', { clientX: i * 10, clientY: 100, pointerType: 'mouse' }),
        );
        dispatchEvent(new Event('scroll'));
        await new Promise(requestAnimationFrame);
      }
      return count;
    });
    expect(writes).toBe(0);
    await context.close();
  });

  // A late observer callback can deliver "out" and "in" together. The last
  // entry is the state now; the first would leave the eyes asleep on screen.
  test('the eyes wake when the portrait leaves and returns before the observer runs', async () => {
    const { page, context, row, gaze } = await portrait();
    // In one frame: scroll away, queue a long task, and scroll back in the
    // next frame. The long task holds the observer callback until both
    // entries are in (Chromium delivers "out,in" together every time).
    await page.evaluate(
      () =>
        new Promise<void>((resolve) =>
          requestAnimationFrame(() => {
            scrollTo(0, document.body.scrollHeight);
            setTimeout(() => {
              const end = performance.now() + 150;
              while (performance.now() < end);
            }, 0);
            requestAnimationFrame(() => {
              scrollTo(0, 0);
              resolve();
            });
          }),
        ),
    );
    await page.waitForTimeout(300);
    await page.mouse.move(0, row);
    await expect.poll(gaze).toMatch(/^-0\.[5-9]/);
    await context.close();
  });
});

describe('reading progress', () => {
  // Ending the scroll-driven animation at once (as base.css does for reduced
  // motion) leaves a full bar at the top of the page.
  test.each(['no-preference', 'reduce'] as const)(
    'motion %s: the bar is empty at the top of the page',
    async (motion) => {
      const { page, context } = await open('/claude-code-tips/', 1280, 'light', motion);
      const width = () => page.locator('.progress').evaluate((bar) => bar.getBoundingClientRect().width);
      expect(await width()).toBeLessThan(1);
      await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
      const drawn = await page
        .locator('.progress')
        .evaluate((bar) => getComputedStyle(bar).display !== 'none');
      if (drawn) await expect.poll(width).toBeGreaterThan(1270);
      await context.close();
    },
  );
});

describe('headings', () => {
  // This post has text, a table, and a code block under its headings
  test('a heading stays close to what it heads (add a new kind of box to "heading + box" in prose.css)', async () => {
    const { page, context } = await open('/database-primary-key/', 1440);
    const gaps = await page.locator('.prose :is(h2, h3, h4) + *').evaluateAll((blocks) =>
      blocks.map((block) => ({
        block: block.className || block.localName,
        gap:
          block.getBoundingClientRect().top -
          (block.previousElementSibling?.getBoundingClientRect().bottom ?? 0),
      })),
    );
    expect(new Set(gaps.map(({ block }) => block))).toEqual(new Set(['p', 'table-scroll', 'code']));
    expect(gaps.filter(({ gap }) => gap > 24)).toEqual([]);
    await context.close();
  });
});

describe('linked pictures', () => {
  // This post has a linked picture, a plain one, one with a caption, and links in its text
  const post = '/2026-year-in-review/';

  test('only a link in text ends in an arrow', async () => {
    const { page, context } = await open(post);
    const links = await page.locator('.prose a[data-external]').evaluateAll((all) =>
      all.map((link) => ({
        picture: link.querySelector('img') !== null,
        arrow: getComputedStyle(link, '::after').content.includes('↗'),
      })),
    );
    expect(new Set(links.map(({ picture }) => picture))).toEqual(new Set([true, false]));
    expect(links.filter(({ picture, arrow }) => picture === arrow)).toEqual([]);
    await context.close();
  });

  test('a linked picture has the same space around it as the others', async () => {
    const { page, context } = await open(post);
    const space = await page.locator('.prose > :has(img)').evaluateAll((blocks) =>
      blocks.map((block) => {
        const { marginTop, marginBottom } = getComputedStyle(block);
        return `${marginTop} above, ${marginBottom} below`;
      }),
    );
    expect(space.length).toBeGreaterThan(2);
    expect(new Set(space).size, space.join('; ')).toBe(1);
    await context.close();
  });
});

describe('article contents', () => {
  // WebKit has no :target-current yet: the list shows no tick there.
  test.skipIf(inWebKit)('marks the section in view', async () => {
    const { page, context } = await open('/claude-code-tips/', 1440);
    const links = page.locator('.toc a');
    const current = (index: number) => links.nth(index).evaluate((link) => link.matches(':target-current'));
    const target = (await links.nth(2).getAttribute('href'))?.slice(1) ?? '';
    await page.evaluate((id) => document.getElementById(id)?.scrollIntoView({ block: 'start' }), target);
    await expect.poll(() => current(2)).toBe(true);
    expect(await current(0)).toBe(false);
    await context.close();
  });
});

describe('article rail', () => {
  test('the contents list sticks beside the text; the facts scroll away', async () => {
    const { page, context } = await open('/claude-code-tips/', 1280);
    const placed = await page.evaluate(async () => {
      scrollTo(0, document.documentElement.scrollHeight / 2);
      await new Promise(requestAnimationFrame);
      const toc = document.querySelector('.toc')?.getBoundingClientRect();
      const facts = document.querySelector('.facts')?.getBoundingClientRect();
      if (!toc || !facts) throw new Error('No contents list or facts');
      return { tocAtTop: toc.top >= 0 && toc.top <= 64, factsGone: facts.bottom < 0 };
    });
    expect(placed).toEqual({ tocAtTop: true, factsGone: true });
    await context.close();
  });

  // A contents list taller than the window scrolls inside itself, so its last
  // link can come into view (it once stayed below the window until the article end).
  test('in a short window, the last contents link scrolls into view', async () => {
    const { page, context } = await open('/claude-code-tips/', 1280);
    await page.setViewportSize({ width: 1280, height: 600 });
    const last = page.locator('.toc a').last();
    await last.focus();
    const placed = await last.evaluate(async (el) => {
      await new Promise(requestAnimationFrame);
      const list = el.closest('.toc ol');
      if (!list) throw new Error('The link is not in the contents list');
      const box = el.getBoundingClientRect();
      const top = list.getBoundingClientRect().top + list.clientTop;
      return {
        inList: box.top >= top - 0.5 && box.bottom <= top + list.clientHeight + 0.5,
        inWindow: box.top >= 0 && box.bottom <= innerHeight,
      };
    });
    expect(placed).toEqual({ inList: true, inWindow: true });
    await context.close();
  });
});

describe('post cards', () => {
  // One link covers the whole card: the machine, the summary, the date.
  test.each([390, 1280])('at %spx, a click anywhere on a card opens its post', async (width) => {
    const { page, context } = await open('/blog/', width);
    const { probed, dead } = await page.evaluate(() => {
      let probed = 0;
      const dead = Array.from(document.querySelectorAll('.card')).flatMap((card) => {
        card.scrollIntoView({ block: 'center' });
        const link = card.querySelector(':is(h2, h3) a');
        return ['.machine', ':is(h2, h3)', '.card__summary', '.card__meta'].flatMap((part) => {
          const box = card.querySelector(part)?.getBoundingClientRect();
          if (!box) return [`${part} is missing`];
          // The middle, and a point near the end of the box, past its last words
          return [
            [box.left + box.width / 2, box.top + box.height / 2],
            [box.right - 4, box.bottom - 4],
          ].flatMap(([x, y]) => {
            if (y < 0 || y > innerHeight || x > innerWidth) return [];
            probed++;
            const hit = document.elementFromPoint(x, y);
            return hit && hit === link ? [] : [`${part} of "${link?.textContent?.trim().slice(0, 24)}"`];
          });
        });
      });
      return { probed, dead };
    });
    expect(probed).toBeGreaterThan(50);
    expect(dead).toEqual([]);
    await context.close();
  });

  // Wide cards take the cells that the last row misses (PostCards.astro). The
  // cards go one by one, so this holds for any number of posts.
  test.each([
    ['/', 768],
    ['/', 1280],
    ['/blog/', 768],
    ['/blog/', 1280],
  ])('%s at %spx: every row of cards is full, for any number of posts', async (route, width) => {
    const { page, context } = await open(route, width);
    const { counts, holes } = await page.evaluate(() => {
      const shelf = document.querySelector('.shelf:has(.card)');
      if (!shelf) throw new Error('The page has no shelf of cards');
      const { right } = shelf.getBoundingClientRect();
      const holes: string[] = [];
      let counts = 0;
      for (; shelf.lastElementChild; shelf.lastElementChild.remove()) {
        counts++;
        const cells = Array.from(shelf.children, (cell) => cell.getBoundingClientRect());
        cells.forEach((cell, i) => {
          const next = cells[i + 1];
          const endsRow = !next || next.left <= cell.left;
          if (endsRow && right - cell.right > 1) holes.push(`after cell ${i + 1} of ${cells.length}`);
        });
      }
      return { counts, holes };
    });
    expect(counts).toBeGreaterThan(6);
    expect(holes).toEqual([]);
    await context.close();
  });
});

describe('code blocks', () => {
  test('copy button copies the code and confirms', async () => {
    const { page, context } = await open('/claude-code-tips/');
    // WebKit lets a click write to the clipboard and knows no clipboard-write permission.
    const permissions = inWebKit ? ['clipboard-read'] : ['clipboard-read', 'clipboard-write'];
    await context.grantPermissions(permissions, { origin });
    const button = page.locator('[data-copy]').first();
    await button.click();
    await expect.poll(() => button.locator('[data-copy-label]').textContent()).toBe('Copied');
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied).toContain('"attribution"');
    await context.close();
  });
});

describe('keyboard', () => {
  test('the first Tab reveals the skip link, and it moves focus to main', async () => {
    const { page, context } = await open('/blog/');
    // On macOS, WebKit's Tab skips links (Safari's default); Option-Tab reaches them.
    await page.keyboard.press(inWebKit && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab');
    const skip = page.locator('a.skip');
    await expect.poll(() => skip.evaluate((el) => el === document.activeElement)).toBe(true);
    const box = await skip.boundingBox();
    expect(box?.y).toBeGreaterThanOrEqual(0);
    await page.keyboard.press('Enter');
    await expect.poll(() => page.evaluate(() => document.activeElement?.id)).toBe('main');
    await context.close();
  });

  test('focused links show a visible outline', async () => {
    const { page, context } = await open('/');
    await page.locator('.header__nav a').first().focus();
    const outline = await page.evaluate(
      () => document.activeElement && getComputedStyle(document.activeElement).outlineStyle,
    );
    expect(outline).toBe('solid');
    await context.close();
  });

  // Tab scrolls the next control into view. The page keeps a small scroll
  // padding at the bottom, so the whole ring shows: it once stuck out under
  // the lower edge of the window.
  test.each(['/blog/', '/about/'])('%s: every Tab stop shows its whole ring', async (route) => {
    const { page, context } = await open(route, 1280);
    await page.setViewportSize({ width: 1280, height: 700 });
    const tab = inWebKit && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab';
    const cut: string[] = [];
    for (let stop = 0; stop < 40; stop++) {
      await page.keyboard.press(tab);
      const found = await page.evaluate(async () => {
        const el = document.activeElement;
        if (!el || el === document.body) return '';
        // Tab's scroll-into-view can take more than one frame on Linux CI WebKit.
        // Wait until the focused box stops moving, then measure the ring.
        let prev = '';
        for (let i = 0; i < 30; i++) {
          await new Promise(requestAnimationFrame);
          const box = el.getBoundingClientRect();
          const key = `${box.top}:${box.left}:${box.bottom}:${box.right}`;
          if (key === prev) break;
          prev = key;
        }
        const style = getComputedStyle(el);
        if (style.outlineStyle === 'none') return '';
        const grow = parseFloat(style.outlineOffset) + parseFloat(style.outlineWidth);
        const box = el.getBoundingClientRect();
        const inside = box.top - grow >= -0.5 && box.bottom + grow <= innerHeight + 0.5;
        return inside ? '' : `${el.tagName.toLowerCase()} "${el.textContent?.trim().slice(0, 24)}"`;
      });
      if (found) cut.push(found);
    }
    expect(cut).toEqual([]);
    await context.close();
  });
});

async function contrastOf(page: Page, selector: string) {
  return page.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (!el) throw new Error(`No element matches ${sel}`);
    const canvas = document.createElement('canvas').getContext('2d');
    if (!canvas) throw new Error('The browser has no 2D canvas');
    const rgba = (color: string) => {
      canvas.clearRect(0, 0, 1, 1);
      canvas.fillStyle = color;
      canvas.fillRect(0, 0, 1, 1);
      return Array.from(canvas.getImageData(0, 0, 1, 1).data);
    };
    const rgb = (color: string) => rgba(color).slice(0, 3);
    // Text sits on the nearest opaque background: a button, a box, or the page.
    let surface: Element | null = el;
    while (surface && rgba(getComputedStyle(surface).backgroundColor)[3] < 255)
      surface = surface.parentElement;
    const background = getComputedStyle(surface ?? document.documentElement).backgroundColor;
    const lum = ([r, g, b]: number[]) =>
      [r, g, b]
        .map((v) => v / 255)
        .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
        .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
    const fg = lum(rgb(getComputedStyle(el).color));
    const bg = lum(rgb(background));
    const [hi, lo] = fg > bg ? [fg, bg] : [bg, fg];
    return (hi + 0.05) / (lo + 0.05);
  }, selector);
}

describe('contrast (WCAG AAA for text)', () => {
  test.each(['light', 'dark'] as const)(
    '%s theme: body, secondary, and meta text reach 7:1',
    async (scheme) => {
      const { page, context } = await open('/blog/', 1280, scheme);
      for (const selector of [
        '.card :is(h2, h3) a',
        '.card__summary',
        '.card__meta time',
        '.topic-nav a span',
      ]) {
        expect(await contrastOf(page, selector), selector).toBeGreaterThanOrEqual(7);
      }
      await context.close();
    },
  );
});

// Every built page with highlighted code
const codeRoutes = fs
  .readdirSync(dist, { recursive: true, encoding: 'utf8' })
  .filter(
    (file) =>
      // The class, not the name: every page's inlined stylesheet mentions astro-code
      file.endsWith('index.html') &&
      fs.readFileSync(path.join(dist, file), 'utf8').includes('class="astro-code'),
  )
  .map((file) => `/${path.dirname(file)}/`.replace('/./', '/'));

describe('code token contrast', () => {
  // Shiki's high-contrast themes are close to 7:1 on the well (--code); colours
  // below it are remapped in src/lib/markdown.ts (contrastFixes).
  test.each(['light', 'dark'] as const)(
    '%s theme: every code token reaches 7:1 on the code well',
    async (scheme) => {
      const weak = new Set<string>();
      for (const route of codeRoutes) {
        const { page, context } = await open(route, 1280, scheme);
        const found = await page.evaluate(() => {
          const canvas = document.createElement('canvas').getContext('2d');
          if (!canvas) throw new Error('The browser has no 2D canvas');
          const lum = (color: string) => {
            canvas.clearRect(0, 0, 1, 1);
            canvas.fillStyle = color;
            canvas.fillRect(0, 0, 1, 1);
            return Array.from(canvas.getImageData(0, 0, 1, 1).data.slice(0, 3))
              .map((v) => v / 255)
              .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
              .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
          };
          const out: string[] = [];
          for (const pre of document.querySelectorAll('.astro-code')) {
            const well = pre.closest('.code') ?? pre;
            const bg = lum(getComputedStyle(well).backgroundColor);
            for (const span of pre.querySelectorAll('span')) {
              if (!span.textContent?.trim() || span.children.length) continue;
              const color = getComputedStyle(span).color;
              const fg = lum(color);
              const [hi, lo] = fg > bg ? [fg, bg] : [bg, fg];
              const ratio = (hi + 0.05) / (lo + 0.05);
              if (ratio < 7) out.push(`${color} ${ratio.toFixed(2)}`);
            }
          }
          return out;
        });
        for (const f of found) weak.add(f);
        await context.close();
      }
      expect([...weak]).toEqual([]);
    },
  );
});

describe('résumé print', () => {
  // Playwright makes PDFs in Chromium only.
  test.skipIf(inWebKit)('prints on at most two A4 pages without site chrome', async () => {
    const { page, context } = await open('/resume/');
    await page.emulateMedia({ media: 'print' });
    expect(await page.locator('.header').isVisible()).toBe(false);
    expect(await page.locator('.footer').isVisible()).toBe(false);
    const pdf = await page.pdf({ format: 'A4' });
    const pages = pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g)?.length ?? 0;
    expect(pages).toBeGreaterThan(0);
    expect(pages).toBeLessThanOrEqual(2);
    await context.close();
  });

  // Print is black on white in every theme: no dark-theme grey on paper.
  test.each(['light', 'dark'] as const)('%s theme: every text prints at 7:1 on white', async (scheme) => {
    const { page, context } = await open('/resume/', 1280, scheme);
    await page.emulateMedia({ media: 'print', colorScheme: scheme });
    const weak = await page.evaluate(() => {
      const canvas = document.createElement('canvas').getContext('2d');
      if (!canvas) throw new Error('The browser has no 2D canvas');
      const lum = (color: string) => {
        canvas.clearRect(0, 0, 1, 1);
        canvas.fillStyle = color;
        canvas.fillRect(0, 0, 1, 1);
        return Array.from(canvas.getImageData(0, 0, 1, 1).data.slice(0, 3))
          .map((v) => v / 255)
          .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
          .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
      };
      return Array.from(document.querySelectorAll('.resume *'))
        .filter(
          (el) =>
            el.checkVisibility() &&
            Array.from(el.childNodes).some((n) => n.nodeType === 3 && n.textContent?.trim()),
        )
        .map((el) => ({ el, ratio: 1.05 / (lum(getComputedStyle(el).color) + 0.05) }))
        .filter(({ ratio }) => ratio < 7)
        .map(
          ({ el, ratio }) => `${el.tagName.toLowerCase()}.${el.className.split(' ')[0]} ${ratio.toFixed(2)}`,
        );
    });
    expect(weak).toEqual([]);
    await context.close();
  });
});
