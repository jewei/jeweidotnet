/** Machines for the fixed pages, the error page, and the About page. */
import type { PageKey } from '../data/pages';
import {
  type Drawing,
  arc,
  as,
  ball,
  box,
  cone,
  cyl,
  disc,
  extrude,
  feet,
  hoop,
  lines,
  machine,
  moves,
  range,
  rect,
  ring,
  roll,
  shape,
  stroke,
  ticks,
  unlit,
  wire,
} from './kit';
import { typewriter } from './typewriter';

const camera = machine(
  box('k', -68, -22, 0, 136, 46, 52, { r: 9 }),
  box('m', -68, -22, 52, 136, 46, 24, {
    r: 9,
    front: rect('k3', 92, 6, 26, 12, 3) + rect('w1', 96, 9, 8, 3, 1.5),
  }),
  box('m', -20, -14, 76, 40, 30, 8, { r: 4 }),
  roll('m', 'y', 0, 24, 38, 33, 6),
  roll('k', 'y', 0, 30, 38, 29, 18),
  roll('m', 'y', 0, 48, 38, 25, 5, disc('k3', 0, 0, 20) + disc('k1', 0, 0, 13) + disc('w1', -6, -7, 4)),
  cyl('k', 44, 0, 76, 12, 7),
  ...moves([0, 0, -4], cyl('a', -46, 0, 76, 9, 8)),
);

/** Three pegs' worth of weeks: the filled ones are behind you, the orange one is now. */
const weeks = machine(
  box('m', -96, -66, 0, 192, 132, 16, {
    r: 14,
    top: range(70)
      .slice(44)
      .map((i) => disc('m3', 24 + (i % 10) * 16, 18 + Math.floor(i / 10) * 16, 4.4))
      .join(''),
  }),
  ...range(43).map((i) => cyl('w', -72 + (i % 10) * 16, -48 + Math.floor(i / 10) * 16, 16, 4.4, 9)),
  ...moves([0, 0, 6], cyl('a', -72 + 3 * 16, -48 + 4 * 16, 16, 4.4, 18)),
);

const padlock = machine(
  box('m', -46, -22, 0, 92, 44, 76, {
    r: 12,
    top: disc('k2', 22, 22, 10) + disc('k2', 70, 22, 10),
    front: disc('k2', 46, 34, 10) + shape('k2', 'M42 38h8l4 22H38Z'),
  }),
  wire(
    'a',
    [[-24, 0, 74], ...arc(0, 100, 24, 180, 0, 8).map(([x, z]) => [x, 0, z] as const), [24, 0, 74]],
    13,
    true,
  ),
);

export const pageMachines = {
  home: typewriter,
  blog: typewriter,

  // A toolbox, because most projects started as a missing tool.
  projects: machine(
    box('m', -78, -36, 0, 156, 72, 46, { top: rect('k3', 6, 6, 144, 60, 2) }),
    ...[-86, 78].map((x) =>
      extrude('m', 'x', x, 8, [
        [-36, 0],
        [-36, 58],
        [-12, 104],
        [12, 104],
        [36, 58],
        [36, 0],
      ]),
    ),
    roll('k', 'x', -78, 0, 92, 6, 156),
    unlit(box('w', -62, -26, 46, 20, 4, 66, { front: lines('k3', 11, 6, 8, 2, [9, 6, 9, 6, 9, 6, 9]) })),
    unlit(cyl('m', 12, -22, 46, 4.4, 46)),
    unlit(box('k', -10, -29, 92, 46, 14, 16, { r: 3 })),
    cyl('k', -44, 20, 46, 3.4, 12),
    ...moves([0, 0, 10], cone('a', -44, 20, 58, 7, 9, 30), cyl('k', -44, 20, 88, 6, 4)),
    hoop('m', 'y', 6, 16, 82, 9, 7, 5),
    box('m', 2, 16, 46, 8, 5, 28),
    cyl('w', 46, 20, 46, 6, 34),
    cone('k', 46, 20, 80, 6, 1, 10),
  ),

  about: camera,

  // A time clock with fifteen years of cards.
  resume: machine(
    ...feet(-50, -32, 100, 64),
    box('m', -50, -32, 4, 100, 64, 112, {
      r: 12,
      front:
        disc('k2', 50, 42, 34) +
        disc('w1', 50, 42, 30) +
        ticks('k1', 50, 42, 26, 13, 0, 360, 5) +
        stroke('k1', 'M50 42V24M50 42L63 50', 3.6) +
        rect('k2', 20, 88, 60, 9, 3),
    }),
    box('k', -34, -8, 116, 68, 16, 5, { r: 3 }),
    ...moves(
      [0, 0, -12],
      box('a', -27, -2, 121, 54, 4, 40, {
        front: rect('w1', 7, 6, 40, 7, 1.5) + lines('a3', 7, 18, 6, 2.4, [40, 40, 40]),
      }),
    ),
  ),

  // A shelf of things worth keeping.
  collections: machine(
    box('k', -66, -20, 0, 132, 4, 148),
    box('m', -72, -20, 0, 6, 44, 154),
    ...[0, 50, 100].map((z) => box('m', -66, -16, z, 132, 40, 6)),
    box('m', -66, -20, 148, 132, 44, 6),
    ...books(6, ['m', 'w', 'k', 'm', 'a', 'w', 'm'], [34, 30, 36, 32, 37, 33, 28]),
    ...books(56, ['w', 'm', 'm', 'k', 'w'], [30, 36, 33, 36, 28]),
    ball('w', 32, 10, 68, 12),
    ...books(106, ['k', 'w', 'm'], [34, 36, 30]),
    cone('w', 30, 12, 106, 7, 9, 11),
    ball('m', 30, 12, 123, 8.4),
    box('m', 66, -20, 0, 6, 44, 154),
  ),

  // Flag up: there is mail.
  contact: machine(
    cyl('k', 0, 0, 0, 24, 6),
    box('m', -7, -7, 6, 14, 14, 58),
    extrude('m', 'y', -52, 104, [[-32, 64], [-32, 98], ...arc(0, 98, 32, 180, 0, 16), [32, 64]], {
      cap: ring('m1', 32, 34, 23, 2.6) + rect('k2', 21, 30, 22, 6, 3),
    }),
    unlit(box('w', -20, 53, 76, 40, 8, 26, { front: stroke('w3', 'M2 2L20 15L38 2', 2.2) })),
    ...moves([0, 0, 8], unlit(box('a', 33, 14, 92, 4, 6, 46)), unlit(box('a', 33, -14, 113, 4, 28, 25))),
  ),

  privacy: padlock,
  weekstory: weeks,
  weekstoryPrivacy: weeks,

  // An incense burner.
  hallOfBlessingsPrivacy: machine(
    ...[
      [-28, 18],
      [18, -28],
      [22, 22],
    ].map(([x, y]) => cone('k', x, y, 0, 6, 10, 18)),
    cone('m', 0, 0, 16, 36, 54, 41),
    cyl('k', 0, 0, 55, 58.5, 3),
    cyl('m', 0, 0, 58, 60, 12, disc('m3', 0, 0, 53) + disc('w1', 0, 0, 50)),
    ...[
      [-20, 6],
      [2, -4],
      [22, -18],
    ].flatMap(([x, y], i) => [cyl('k', x, y, 70, 2, 70 - i * 13), cyl('a', x, y, 140 - i * 13, 2.6, 9)]),
  ),
} satisfies Record<PageKey, Drawing>;

/** Books standing in a row on a shelf at height `z`. */
function books(z: number, colours: ('m' | 'w' | 'k' | 'a')[], heights: number[]) {
  return colours.map((m, i) =>
    box(m, -60 + i * 13, -12, z, 11, 28, heights[i], {
      front: rect(m === 'w' ? 'w3' : `${m}3`, 3, 5, 5, 8, 1),
    }),
  );
}

/** 404: an extension lead, plugged into itself. */
export const loop = machine(
  ...feet(-92, -30, 156, 60, 3),
  box('m', -92, -30, 3, 156, 60, 20, {
    r: 14,
    top: [30, 78, 126]
      .map((x) => disc('k2', x, 30, 17) + disc('m1', x - 6, 30, 2.8) + disc('m1', x + 6, 30, 2.8))
      .join(''),
  }),
  ...moves([0, 0, 8], box('a', -76, -13, 26, 28, 26, 22, { r: 8 }), cyl('k', -62, 0, 48, 5, 7)),
  as(
    wire(
      'k',
      [
        [-62, 0, 54],
        [-60, 6, 76],
        [-44, 40, 70],
        [-20, 78, 12],
        [30, 92, 4],
        [86, 76, 4],
        [108, 34, 4],
        [92, 4, 8],
        [64, 0, 13],
      ],
      6,
      true,
    ),
    { y: [100, 101], x: [100, 101] },
  ),
);

/** The four pursuits on the About page. */
export const pursuitMachines = {
  camera,
  books: machine(
    box('m', -58, -40, 0, 116, 84, 5, { r: 3 }),
    box('w', -56, -38, 5, 110, 80, 16),
    box('m', -58, -40, 21, 116, 84, 5, { r: 3 }),
    box('k', -46, -36, 26, 100, 74, 5, { r: 3 }),
    box('w', -44, -34, 31, 94, 70, 12),
    box('k', -46, -36, 43, 100, 74, 5, { r: 3 }),
    box('a', -50, -30, 48, 96, 70, 5, { r: 3 }),
    box('w', -48, -28, 53, 90, 66, 18),
    box('a', -50, -30, 71, 96, 70, 5, {
      r: 3,
      top: rect('w1', 18, 16, 60, 5, 2.5) + rect('w1', 30, 28, 36, 4, 2),
    }),
  ),
  pot: machine(
    cyl('k', 0, 0, 0, 50, 5),
    cyl('m', 0, 0, 5, 56, 55),
    cyl('k', 0, 0, 60, 58, 3),
    ...[1, -1].map((side) => {
      const spot = (out: number, along: number) => [side * out + along, -side * out + along, 50] as const;
      return unlit(wire('k', [spot(39, 11), spot(52, 10), spot(52, -10), spot(39, -11)], 7));
    }),
    ...moves(
      [0, 0, 7],
      cyl('m', 0, 0, 63, 60, 5),
      cone('m', 0, 0, 68, 56, 18, 14),
      cyl('k', 0, 0, 82, 6, 6),
      cyl('a', 0, 0, 88, 13, 8),
    ),
  ),
  turntable: machine(
    ...feet(-78, -58, 156, 116),
    box('m', -78, -58, 4, 156, 116, 20, { r: 10 }),
    cyl(
      'k',
      -16,
      0,
      24,
      50,
      4,
      ring('k3', 0, 0, 40, 1.4) +
        ring('k3', 0, 0, 32, 1.4) +
        ring('k3', 0, 0, 24, 1.4) +
        disc('a1', 0, 0, 16) +
        disc('w1', 0, 0, 2.4),
    ),
    cyl('k', 56, -36, 24, 11, 9),
    wire(
      'w',
      [
        [56, -36, 36],
        [54, 14, 33],
        [30, 30, 31],
      ],
      4,
    ),
    box('w', 22, 26, 28, 13, 8, 5, { r: 2 }),
    cyl('w', 58, 40, 24, 8, 5),
  ),
};

/** A letter tray with one sheet for every post, until it is full. */
export function tray(posts: number): Drawing {
  const sheets = Math.min(posts, 24);
  const newest = rect('a1', 16, 16, 70, 8, 2) + lines('w3', 16, 34, 11, 4, [104, 92, 104, 60]);
  return machine(
    box('m', -84, -62, 0, 168, 124, 6),
    unlit(box('m', -78, -62, 6, 162, 6, 46)),
    box('m', -84, -62, 6, 6, 124, 46),
    ...range(sheets).map((i) =>
      box('w', -74 + ((i * 7) % 5), -52 + ((i * 5) % 7), 6 + i * 2.6, 142, 104, 2, {
        top: i === sheets - 1 ? newest : '',
      }),
    ),
    box('m', 78, -56, 6, 6, 118, 30),
  );
}
