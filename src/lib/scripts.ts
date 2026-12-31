/**
 * The URL of public/site.js, with a hash of its content (`/site.js?v=<hash>`).
 * The file keeps a fixed name, and caches can keep an old copy after a deploy:
 * the Cloudflare edge, and browsers through the zone's 4-hour Browser Cache
 * TTL, which overrides `_headers`. A changed script gets a new URL, so new
 * HTML never runs old JavaScript.
 */
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const source = fs.readFileSync(path.resolve('public/site.js'));

export const siteScript = `/site.js?v=${createHash('sha256').update(source).digest('hex').slice(0, 10)}`;
