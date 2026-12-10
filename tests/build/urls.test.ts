/**
 * Every published URL keeps working. Needs a build.
 *
 * tests/build/published-urls.txt lists every URL the site has published.
 * Never delete a line. A renamed or removed page needs a 301 in
 * functions/_middleware.js to a page that still exists.
 */
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vite-plus/test';
import { onRequest } from '../../functions/_middleware.js';
import { indexable, resolveLocal, root } from './helpers';

const listFile = path.join(root, 'tests/build/published-urls.txt');
const published = fs.readFileSync(listFile, 'utf8').trim().split('\n');

/** The middleware's answer for a URL, with no assets behind it: only redirects answer. */
async function redirectTarget(url: string): Promise<string | undefined> {
  const notFound = async () => new Response('Not found', { status: 404 });
  const response = await onRequest({
    request: new Request(`https://jewei.net${url}`),
    next: notFound,
    env: { ASSETS: { fetch: notFound } },
  });
  if (response.status !== 301) return undefined;
  return new URL(response.headers.get('Location') ?? '', 'https://jewei.net').pathname;
}

describe('published URLs', () => {
  test.each(published)('%s still works: it builds, or redirects (301) to a page that builds', async (url) => {
    if (resolveLocal(url)) return;
    const target = await redirectTarget(url);
    expect(target, `${url} is gone. Add a 301 in functions/_middleware.js; keep this line.`).toBeDefined();
    expect(resolveLocal(target ?? ''), `${url} redirects to ${target}, which does not build`).toBeDefined();
  });

  test('every page and download the build publishes is in published-urls.txt (append; never remove)', () => {
    const listed = new Set(published);
    const downloads = fs
      .readdirSync(path.join(root, 'public/content/files'), { recursive: true, encoding: 'utf8' })
      .filter((file) => fs.statSync(path.join(root, 'public/content/files', file)).isFile())
      .map((file) => `/content/files/${file.split(path.sep).join('/')}`);
    const routes = [...indexable.map(([route]) => route), ...downloads];
    expect(routes.filter((route) => !listed.has(route))).toEqual([]);
  });
});
