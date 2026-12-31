/**
 * Build-time social cards (1200×630 PNG) for every page, topic, and post: the
 * title on the left, the page's machine (src/machines) on the right.
 *
 * A card is one SVG string that Sharp turns into a PNG. All text in it is
 * drawn as outlines, so a card does not depend on the fonts of the computer
 * that builds it. Colours come from tokens.css as hex (./color).
 *
 * Pages link a card with `ogImage(key)`: `/og/<key>.png?v=<hash>`. The hash
 * is of the card's pixels, so a changed card gets a new URL. The files keep
 * fixed names, and the edge holds them for a day.
 */
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { type Font, create } from 'fontkit';
import sharp from 'sharp';
import { tokenHex } from './color';
import { type PageKey, ogPath, pageKeys, pages } from '../data/pages';
import { type TopicKey, topicKeys, topics } from '../data/topics';
import { type Drawing, pageMachines, topicMachines } from '../machines';
import tokens from '../styles/tokens.css?raw';
import { site } from '../site.config';
import { getPosts, postSlug } from './posts';

export interface Card {
  title: string;
  /** Two or three lines under the title. */
  subtitle: string;
  machine: Drawing;
}

/** Every card by key: `default`, the page keys, `topic-<topic>`, and `post-<slug>`. */
export async function cardList(): Promise<{ key: string; card: Card }[]> {
  const posts = await getPosts();
  const page = (key: PageKey): Card => ({
    title: pages[key].title,
    subtitle: pages[key].card,
    machine: pageMachines[key],
  });
  const topic = (key: TopicKey): Card => ({
    title: topics[key].name,
    subtitle: topics[key].description,
    machine: topicMachines[key],
  });
  return [
    { key: 'default', card: page('home') },
    ...pageKeys.map((key) => ({ key, card: page(key) })),
    ...topicKeys.map((key) => ({ key: `topic-${key}`, card: topic(key) })),
    ...posts.map((post) => ({
      key: `post-${postSlug(post)}`,
      card: { title: post.data.title, subtitle: post.data.description, machine: post.machine },
    })),
  ];
}

/**
 * Rendered cards: each card renders once per build, for its file and its URL
 * hash. The memo key is the whole card, so `astro dev` renders again after a
 * title or a drawing changes.
 */
const rendered = new Map<string, Promise<Buffer>>();

export function cardPng(key: string, card: Card): Promise<Buffer> {
  const id = `${key}\n${JSON.stringify(card)}`;
  let png = rendered.get(id);
  if (!png) {
    png = sharp(Buffer.from(cardSvg(card)))
      .png({ compressionLevel: 9, palette: true, quality: 90 })
      .toBuffer();
    rendered.set(id, png);
  }
  return png;
}

/** `/og/<key>.png?v=<hash>`. Throws for a key that has no card. */
export async function ogImage(key: string): Promise<string> {
  const entry = (await cardList()).find((candidate) => candidate.key === key);
  if (!entry) throw new Error(`og.ts: no social card for "${key}"`);
  const png = await cardPng(key, entry.card);
  return `${ogPath(key)}?v=${createHash('sha256').update(png).digest('hex').slice(0, 10)}`;
}

/* Text */

function openFont(name: string, weight: number): Font {
  const file = path.resolve(`node_modules/@fontsource/${name}/files/${name}-latin-${weight}-normal.woff2`);
  const font = create(fs.readFileSync(file));
  if (!('layout' in font)) throw new Error(`og.ts: ${file} is a font collection`);
  return font;
}
const slab = openFont('rokkitt', 700);
const sans = openFont('hanken-grotesk', 400);

const textWidth = (font: Font, value: string, size: number) =>
  (font.layout(value).advanceWidth * size) / font.unitsPerEm;

/** A line of text as SVG path data on the baseline `y`. Its ink starts at `x`; with `centre`, `x` is its middle. */
function outline(font: Font, value: string, x: number, y: number, size: number, centre = false): string {
  const scale = size / font.unitsPerEm;
  const { glyphs, positions } = font.layout(value);
  let pen = centre ? x - textWidth(font, value, size) / 2 : x - glyphs[0].bbox.minX * scale;
  return positions
    .map(({ xAdvance, xOffset, yOffset }, i) => {
      const at = [pen + xOffset * scale, y - yOffset * scale] as const;
      pen += xAdvance * scale;
      return glyphs[i].path.transform(scale, 0, 0, -scale, ...at).toSVG();
    })
    .join('');
}

/** Break text into lines no wider than `width`, all of them about as long as each other. */
function wrap(font: Font, value: string, size: number, width: number): string[] {
  const fill = (limit: number) =>
    value.split(' ').reduce<string[]>((lines, word) => {
      const longer = lines.length ? `${lines.at(-1)} ${word}` : word;
      return lines.length && textWidth(font, longer, size) <= limit
        ? [...lines.slice(0, -1), longer]
        : [...lines, word];
    }, []);
  const count = fill(width).length;
  let limit = width;
  while (limit > 80 && fill(limit - 8).length === count) limit -= 8;
  return fill(limit);
}

/** The whole sentences that fit in `max` characters. The first one always stays. */
function opening(value: string, max = 118): string {
  const [first = value, ...rest] = value.split(/(?<=[.?!]) /);
  return rest.reduce((kept, next) => (`${kept} ${next}`.length <= max ? `${kept} ${next}` : kept), first);
}

/* The card */

/** 72px at the sides, 64px above and below. The text and the machine each have a column. */
const CARD = { width: 1200, height: 630, left: 72, right: 1128, top: 64, bottom: 566 };
const TEXT_WIDTH = 552;
const MACHINE_WIDTH = 476;

const fill = (token: string) => tokenHex(tokens, token);
/** The classes of src/machines/kit.ts, as in src/styles/machines.css: faces with a hair of an outline, lines, shadows. */
const machineCss = [
  ...['m', 'k', 'w', 'a']
    .flatMap((material) => [1, 2, 3, 4].map((face) => [`${material}${face}`, fill(`${material}${face}`)]))
    .map(
      ([tone, hex]) =>
        `.${tone}{fill:${hex}}path.${tone}:not(.s){stroke:${hex};stroke-width:.5}.${tone}.s{fill:none;stroke:${hex}}`,
    ),
  ...['sh', 'st'].map((tone) => `.${tone}{fill:${fill(tone)}}`),
].join('');

/** The machine as large as its column allows, in the middle of it. */
function placed({ art, box: [left, top, right, bottom] }: Drawing): string {
  const scale = Math.min(MACHINE_WIDTH / (right - left), (CARD.bottom - CARD.top) / (bottom - top), 2.1);
  const x = CARD.right - MACHINE_WIDTH / 2 - ((left + right) / 2) * scale;
  const y = CARD.height / 2 - ((top + bottom) / 2) * scale;
  const lettered = art.replace(
    /<text class="(\w+)" x="([^"]+)" y="([^"]+)" font-size="([^"]+)">([^<]*)<\/text>/g,
    (_, tone: string, tx: string, ty: string, size: string, value: string) =>
      `<path class="${tone}" d="${outline(slab, value, Number(tx), Number(ty), Number(size), true)}"/>`,
  );
  if (lettered.includes('<text'))
    throw new Error('og.ts: `placed` no longer matches the text that kit.ts draws');
  return `<g transform="translate(${x} ${y}) scale(${scale})" stroke-linecap="round" stroke-linejoin="round">${lettered}</g>`;
}

function cardSvg({ title, subtitle, machine }: Card): string {
  const small = { size: 28, leading: 39 };
  const note = wrap(sans, opening(subtitle), small.size, TEXT_WIDTH);
  // The largest title that leaves room for the wordmark and the subtitle
  const room = CARD.bottom - CARD.top - 110 - note.length * small.leading;
  const [head, size] = [104, 96, 88, 80, 72, 64, 56]
    .map((step) => [wrap(slab, title, step, TEXT_WIDTH), step] as const)
    .find(
      ([lines, step]) =>
        lines.length * step * 0.92 <= room &&
        lines.every((line) => textWidth(slab, line, step) <= TEXT_WIDTH),
    ) ?? [wrap(slab, title, 50, TEXT_WIDTH), 50];

  // The last line of the subtitle stands on the bottom margin; the rest builds up from it.
  const noteTop = CARD.bottom - 8 - (note.length - 1) * small.leading;
  const headTop = noteTop - 44 - size * 0.24 - (head.length - 1) * size * 0.92;
  const lines = [
    ...head.map((line, i) => outline(slab, line, CARD.left, headTop + i * size * 0.92, size)),
    outline(slab, site.name, CARD.left, CARD.top + 27, 38),
  ];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${CARD.width}" height="${CARD.height}">
<style>${machineCss}</style>
<path fill="${fill('bg')}" d="M0 0H${CARD.width}V${CARD.height}H0Z"/>
<path fill="${fill('fg')}" d="${lines.join('')}"/>
<path fill="${fill('fg-2')}" d="${note.map((line, i) => outline(sans, line, CARD.left, noteTop + i * small.leading, small.size)).join('')}"/>
${placed(machine)}
</svg>`;
}
