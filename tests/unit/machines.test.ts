/**
 * The machines (src/machines): the pictures of the posts, topics, and pages.
 * Runs without a build: `vp test tests/unit`.
 */
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vite-plus/test';
import {
  type Drawing,
  FRAME_WIDTH,
  loop,
  pageMachines,
  postMachine,
  pursuitMachines,
  topicMachines,
  tray,
  typingTypewriter,
  viewBox,
} from '../../src/machines';
import {
  type Solid,
  as,
  ball,
  box,
  cone,
  cyl,
  dome,
  extrude,
  feet,
  grounded,
  machine,
  moves,
  wire,
} from '../../src/machines/kit';
import { postMachines } from '../../src/machines/posts';

const root = path.resolve(__dirname, '../..');
const css = fs.readFileSync(path.join(root, 'src/styles/machines.css'), 'utf8');

/** The ones that stand on a shelf of cards, so they share one scale. */
const shelf: [string, Drawing][] = [
  ...Object.entries(postMachines),
  ...Object.entries(topicMachines).map(([key, drawing]): [string, Drawing] => [`topic ${key}`, drawing]),
  ...Object.entries(pursuitMachines).map(([key, drawing]): [string, Drawing] => [`pursuit ${key}`, drawing]),
  ['loop', loop],
  ['tray', tray(200)],
];
const all: [string, Drawing][] = [
  ...shelf,
  ...Object.entries(pageMachines).map(([key, drawing]): [string, Drawing] => [`page ${key}`, drawing]),
  ['typing typewriter', typingTypewriter],
];

test('every key in src/machines/posts.ts is the slug of a post (rename or delete the key)', () => {
  const slugs = fs
    .readdirSync(path.join(root, 'src/content/blog'))
    .map((file) => file.replace(/\.mdx?$/, ''));
  expect(Object.keys(postMachines).filter((key) => !slugs.includes(key))).toEqual([]);
});

test('a post without a drawing gets its first topic’s machine, with its number on a sign', () => {
  const drawing = postMachine('a-post-without-a-drawing', 'php', '020');
  expect(drawing.art).toContain(topicMachines.php.art);
  expect(drawing.art).toContain('>020</text>');
  expect(drawing.box[3]).toBeGreaterThanOrEqual(topicMachines.php.box[3]);
});

describe('drawings', () => {
  test.each(shelf)(
    '%s: one part is vermilion, the part that does the work (material `a`)',
    (_name, { art }) => {
      expect(art).toMatch(/class="a[1-4]/);
    },
  );

  // The class is all the colour there is: machines.css and src/lib/og.ts turn it into a token.
  test.each(all)('%s: every class has a colour or a motion in the stylesheets', (_name, { art }) => {
    const styled = `${css}\n${fs.readFileSync(path.join(root, 'src/pages/index.astro'), 'utf8')}`;
    const classes = new Set(
      Array.from(art.matchAll(/class="([^"]+)"/g), ([, names]) => names.split(' ')).flat(),
    );
    expect([...classes].filter((name) => !new RegExp(`\\.${name}\\b`).test(styled))).toEqual([]);
    expect(art).not.toMatch(/\b(fill|stroke)="/);
  });

  test.each(shelf)('%s: fits the shared frame, so every machine is drawn at one scale', (_name, drawing) => {
    const [left, , right] = drawing.box;
    expect(right - left).toBeLessThanOrEqual(FRAME_WIDTH);
    expect(viewBox(drawing).split(' ')[2]).toBe(String(FRAME_WIDTH));
  });

  // Every card repeats its machine's markup in the page, and /blog/ shows them all.
  test.each(all)('%s: is 24 KB of markup or less', (_name, { art }) => {
    expect(art.length).toBeLessThanOrEqual(24 * 1024);
  });
  test('the machines of all posts together are 160 KB of markup or less', () => {
    const total = Object.values(postMachines).reduce((sum, { art }) => sum + art.length, 0);
    expect(total).toBeLessThanOrEqual(160 * 1024);
  });
});

describe('shadows', () => {
  /** The shadows on the tops of a machine's parts, one path for each top that catches any. */
  const caught = (...solids: Solid[]) => machine(...solids).art.match(/<path class="st"[^>]*>/g) ?? [];
  const cube = (z: number, height = 20) => box('a', -10, -10, z, 20, 20, height);

  test('a part throws its shadow on every flat top below it', () => {
    expect(caught(box('m', -50, -50, 0, 100, 100, 10), cube(10))).toHaveLength(1);
    expect(caught(cyl('m', 0, 0, 0, 50, 10), cube(10))).toHaveLength(1);
    expect(caught(dome('m', 0, 0, 0, 50), cube(50))).toHaveLength(1);
    const wedge: [number, number][] = [
      [-50, 0],
      [-50, 30],
      [50, 30],
      [80, 0],
    ];
    expect(caught(extrude('m', 'x', -50, 100, wedge), cube(30))).toHaveLength(1);
    expect(caught(extrude('m', 'y', -50, 100, wedge), cube(30))).toHaveLength(1);
  });

  test('a part that pokes into a top, or stands beside it, throws one there too', () => {
    const slab = box('m', -50, -50, 0, 100, 100, 10);
    expect(caught(slab, as(cube(4), { z: [10, 24] }))).toEqual(caught(slab, cube(10, 14)));
    const bow: [number, number, number][] = [
      [-20, 0, 6],
      [-20, 0, 40],
      [20, 0, 40],
    ];
    expect(caught(slab, wire('a', bow, 8))).toHaveLength(1);
    expect(caught(slab, box('m', -80, -20, 0, 20, 40, 90))).toHaveLength(1);
  });

  test('a round edge, a rod, and a ball throw a round shadow, and a sharp box a sharp one', () => {
    const arcs = (solid: Solid) => {
      const shadow = machine(solid).art.match(/<path class="sh" d="([^"]+)"/)?.[1] ?? '';
      return Array.from(shadow.matchAll(/a([\d.]+) ([\d.]+)/g), ([, long, short]) => `${long} ${short}`);
    };
    // On screen, a level circle of radius 8 is an ellipse of 9.8 by 5.7
    expect(arcs(box('m', -20, -20, 0, 40, 40, 20, { r: 8 }))).toEqual(Array(6).fill('9.8 5.7'));
    expect(arcs(box('m', -20, -20, 0, 40, 40, 20))).toEqual([]);
    const rod: [number, number, number][] = [
      [0, 0, 0],
      [0, 0, 60],
    ];
    expect(arcs(wire('k', rod, 16))).toEqual(['9.8 5.7', '9.8 5.7']);
    expect(arcs(ball('a', 0, 0, 8, 8))).toEqual(['9.8 5.7', '9.8 5.7']);
  });

  test('a grounded part takes its shadow along when it moves', () => {
    const { art } = machine(...moves([0, -20, 15], grounded(ball('a', 0, 0, 10, 10))));
    expect(art).toMatch(/<g class="go"[^>]*><path class="st"/);
    expect(art).not.toContain('class="sh"');
  });

  test('a top that is out of sight catches none, so its shadow adds no markup', () => {
    expect(caught(...feet(-50, -50, 100, 100), box('m', -50, -50, 4, 100, 100, 30))).toHaveLength(0);
    expect(caught(cube(0), box('m', -10, -10, 20, 20, 20, 5))).toHaveLength(0);
  });
});

test('a cone draws the sides that show: none on a plate whose rim hides them', () => {
  const tones = (r: number, r2: number, h: number) =>
    Array.from(cone('m', 0, 0, 0, r, r2, h).art.matchAll(/class="(m\d)"/g), ([, tone]) => tone);
  expect(tones(30, 36, 9)).toEqual(['m2', 'm3', 'm1']); // a dish
  expect(tones(20, 36, 9)).toEqual(['m1']); // a plate
  expect(tones(36, 10, 9)).toEqual(['m4', 'm1']); // a pot lid
});
