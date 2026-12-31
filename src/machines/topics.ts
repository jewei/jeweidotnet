/** One machine per topic. A post without its own drawing uses its first topic's. */
import type { TopicKey } from '../data/topics';
import {
  type Drawing,
  arc,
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
  prism,
  range,
  rect,
  ring,
  roll,
  shape,
  stroke,
  text,
  ticks,
  unlit,
  wire,
} from './kit';

/** A gear's plan: square-cut teeth around (x, y). */
const gear = (x: number, y: number, r: number, teeth: number, turn = 0) =>
  range(teeth * 4).map((i) => {
    const a = ((i + (i % 2 ? 0.18 : -0.18)) / (teeth * 4)) * 2 * Math.PI + turn;
    const out = i % 4 < 2 ? r : r - 11;
    return [x + out * Math.cos(a), y + out * Math.sin(a)] as const;
  });

/** A point on the globe, `r` from its centre. Longitude 45 faces the viewer. */
const onGlobe = (lat: number, lon: number, r: number) => {
  const [a, b] = [(lat * Math.PI) / 180, (lon * Math.PI) / 180];
  return [r * Math.cos(a) * Math.cos(b), r * Math.cos(a) * Math.sin(b), 90 + r * Math.sin(a)] as const;
};

/** The globe with its latitude and longitude lines, drawn only where they face the viewer. */
function globe() {
  const solid = ball('w', 0, 0, 90, 48);
  const line = (points: (readonly [number, number, number])[]) => {
    const runs = points.reduce<(typeof points)[]>(
      (all, point) => {
        if (point[0] + point[1] + point[2] - 90 > 10) all[all.length - 1].push(point);
        else if (all[all.length - 1].length) all.push([]);
        return all;
      },
      [[]],
    );
    return runs
      .filter((run) => run.length > 2)
      .map((run) => wire('m', run, 1.5, true).art)
      .join('');
  };
  const parallels = [-30, 0, 30, 60].map((lat) => line(range(37).map((i) => onGlobe(lat, i * 10 - 135, 47))));
  const meridians = range(12).map((k) => line(range(17).map((i) => onGlobe(-80 + i * 10, k * 30, 47))));
  return { ...solid, art: solid.art + [...parallels, ...meridians].join('') };
}

export const topicMachines = {
  // A wind-up robot.
  ai: machine(
    ...[-34, 8].map((x) => box('k', x, -20, 0, 28, 46, 12, { r: 8 })),
    ...[-26, 16].map((x) => box('m', x, -6, 12, 12, 14, 16)),
    box('m', -42, -28, 28, 92, 56, 62, {
      r: 12,
      front:
        rect('w1', 16, 13, 60, 26, 6) +
        ticks('k1', 46, 37, 20, 6, 205, 335, 5) +
        stroke('a1', 'M46 36L56 21', 3) +
        [28, 46, 64].map((x) => disc('k2', x, 50, 4)).join(''),
    }),
    roll('k', 'x', -56, 0, 72, 8, 14),
    roll('k', 'x', 50, 0, 72, 8, 14),
    box('m', -66, -7, 40, 12, 16, 42, { r: 5 }),
    box('m', 62, -7, 40, 12, 16, 42, { r: 5 }),
    cyl('k', 4, 0, 90, 14, 6),
    box('m', -32, -24, 96, 72, 48, 44, {
      r: 12,
      front:
        disc('k2', 20, 20, 9) +
        disc('k2', 52, 20, 9) +
        disc('w1', 22.5, 17.5, 3) +
        disc('w1', 54.5, 17.5, 3) +
        rect('k2', 24, 34, 24, 4, 2),
    }),
    cyl('k', 4, 0, 140, 3, 18),
    ball('a', 4, 0, 165, 8),
  ),

  // A small extension that plugs into the big console.
  'browser-extensions': machine(
    ...feet(-90, -50, 180, 104),
    extrude(
      'm',
      'x',
      -90,
      180,
      [[-50, 4], [-50, 44], [2, 44], [44, 24], ...arc(44, 16, 8, 64, 0, 4), [54, 4]],
      {
        on: {
          1: rect('k3', 40, 14, 100, 24, 4),
          2:
            disc('k2', 34, 24, 10) +
            disc('k2', 146, 24, 10) +
            rect('m2', 62, 14, 56, 8, 4) +
            rect('m2', 62, 28, 56, 8, 4),
        },
      },
    ),
    ...moves(
      [0, 0, -12],
      box('a', -46, -34, 52, 92, 18, 50, {
        r: 5,
        front: rect('w1', 12, 9, 68, 27, 4) + lines('w3', 20, 17, 9, 3.4, [50, 34]),
      }),
    ),
  ),

  // A desk globe with a pin for every data centre that will fit.
  cloudflare: machine(
    cyl('k', 0, 0, 0, 44, 10),
    cone('m', 0, 0, 10, 13, 7, 24),
    wire(
      'k',
      range(19).map((i) => onGlobe(-90 + i * 10, 135, 55)),
      5,
      true,
    ),
    globe(),
    ...(
      [
        [38, 62],
        [8, 18],
        [-14, 58],
        [22, 100],
        [52, 14],
        [-6, -14],
        [58, 88],
      ] as const
    ).map(([lat, lon]) => unlit(ball('a', ...onGlobe(lat, lon, 49), 4))),
  ),

  // A stack of disks, one of them busy.
  database: machine(
    cyl('m', 0, 0, 0, 60, 28),
    cyl('k', 0, 0, 28, 53, 9),
    ...moves([0, 0, 4], cyl('a', 0, 0, 37, 60, 28)),
    cyl('k', 0, 0, 65, 53, 9),
    ...moves([0, 0, 10], cyl('m', 0, 0, 74, 60, 28, ring('m2', 0, 0, 40, 3) + disc('m2', 0, 0, 9))),
  ),

  // A compass that has drawn half of its circle.
  design: machine(
    box('w', -84, -84, 0, 168, 168, 4, {
      top:
        ring('w3', 84, 84, 58, 2) +
        stroke('a1', 'M84 26A58 58 0 0 1 84 142', 5) +
        stroke('w3', 'M84 14V154M14 84H154', 1.4),
    }),
    wire(
      'k',
      [
        [0, 0, 4],
        [-2, 26, 150],
      ],
      7,
    ),
    wire(
      'm',
      [
        [0, 58, 10],
        [-2, 30, 150],
      ],
      9,
    ),
    cyl('a', 0, 58, 4, 3.4, 26),
    roll('k', 'x', -12, 28, 150, 10, 20),
    cyl('m', -2, 28, 160, 4, 20),
  ),

  // A cash register.
  entrepreneurship: machine(
    ...feet(-72, -50, 144, 104),
    box('m', -72, -50, 4, 144, 104, 30, { r: 6 }),
    ...moves([0, 14, 0], box('a', -64, 54, 9, 128, 8, 20, { r: 2, front: rect('w1', 48, 7, 32, 5, 2.5) })),
    extrude(
      'm',
      'x',
      -62,
      124,
      [
        [-44, 34],
        [-44, 104],
        [-8, 104],
        [44, 52],
        [44, 34],
      ],
      {
        on: {
          2: range(12)
            .map((i) =>
              rect(i === 11 ? 'a1' : 'w1', 16 + (i % 4) * 25, 11 + Math.floor(i / 4) * 20, 17, 12, 4),
            )
            .join(''),
        },
      },
    ),
    box('k', -8, -32, 104, 16, 10, 12),
    box('m', -44, -38, 116, 88, 20, 32, {
      r: 5,
      front: rect('k3', 6, 6, 76, 20, 3) + text('w1', 44, 22, 16, '99.00'),
    }),
  ),

  // A rack of servers with one just added.
  infrastructure: machine(
    ...feet(-46, -44, 96, 92),
    box('k', -46, -44, 4, 96, 92, 148, { r: 6 }),
    ...range(6).flatMap((i) => (i === 2 ? moves([0, -12, 0], rackUnit('a', i, 16)) : [rackUnit('m', i, 5)])),
  ),

  // An all-in-one from the desk drawer.
  macos: machine(
    box('k', -40, -30, 0, 84, 64, 8, { r: 8 }),
    box('m', -52, -42, 8, 108, 88, 118, {
      r: 14,
      front:
        rect('m3', 10, 10, 88, 68, 10) +
        rect('k3', 15, 15, 78, 58, 7) +
        lines('m1', 24, 25, 11, 4, [40, 26, 34]) +
        rect('a1', 24, 58, 9, 5, 1) +
        rect('k2', 52, 92, 42, 4, 2) +
        disc('m1', 16, 94, 3.6),
    }),
    box('m', -56, 74, 0, 100, 36, 7, { r: 6 }),
    ...range(24).map((i) => box('w', -50 + (i % 8) * 11.2, 79 + Math.floor(i / 8) * 9.4, 7, 9, 7.4, 3)),
  ),

  // An open crate.
  'open-source': machine(
    box('m', -62, -52, 0, 128, 104, 10),
    box('k', -56, -46, 10, 116, 92, 1),
    ...range(2).flatMap((i) => [
      box('m', -62, -52, 14 + i * 28, 128, 8, 24),
      box('m', -62, -44, 14 + i * 28, 8, 88, 24),
    ]),
    box('a', -40, -34, 11, 46, 46, 78, { r: 8 }),
    cyl('w', 26, 20, 11, 19, 62),
    ball('m', 34, -24, 62, 19),
    ...range(2).flatMap((i) => [
      box('m', 58, -44, 14 + i * 28, 8, 88, 24, { side: disc('k2', 10, 12, 2.4) + disc('k2', 78, 12, 2.4) }),
      box('m', -62, 44, 14 + i * 28, 128, 8, 24, {
        front: disc('k2', 10, 12, 2.4) + disc('k2', 118, 12, 2.4),
      }),
    ]),
  ),

  // The elephant, as a wind-up toy.
  php: machine(
    ...[-18, 18].flatMap((y) => [cyl('m', -42, y, 0, 13, 40), cyl('m', 14, y, 0, 13, 40)]),
    box('m', -68, -32, 28, 98, 64, 68, { r: 18, front: text('k1', 44, 44, 30, 'php') }),
    roll('m', 'y', 34, -38, 90, 25, 5),
    box('m', 26, -25, 50, 48, 50, 60, { r: 16, side: disc('k2', 8, 20, 3.6) + disc('k2', 42, 20, 3.6) }),
    roll('m', 'y', 34, 32, 88, 25, 6, disc('m1', 0, 0, 16)),
    wire(
      'm',
      [
        [72, 0, 76],
        [86, 0, 60],
        [88, 0, 34],
        [104, 0, 20],
      ],
      17,
      true,
    ),
    ...moves(
      [0, 0, 4],
      cyl('k', -22, 0, 96, 6, 14),
      hoop('a', 'y', -35, -2, 124, 9, 7, 5),
      hoop('a', 'y', -9, -2, 124, 9, 7, 5),
    ),
  ),

  // A metronome: quick, and on the beat.
  swift: machine(
    box('k', -46, -38, 0, 92, 76, 10, { r: 8 }),
    extrude(
      'm',
      'x',
      -36,
      72,
      [
        [-30, 10],
        [-13, 142],
        [13, 142],
        [30, 10],
      ],
      {
        on: {
          2:
            shape('w1', 'M29 9H43L52 112H20Z') +
            range(8)
              .map((i) => rect('k3', 31 - i * 0.8, 20 + i * 11, 10 + i * 1.6, 2, 1))
              .join(''),
        },
      },
    ),
    roll('k', 'y', 0, 30, 24, 6, 5),
    ...moves(
      [-10, 0, 0],
      wire(
        'k',
        [
          [0, 36, 24],
          [-34, 20, 156],
        ],
        3.6,
      ),
      box('a', -31, 20, 104, 20, 8, 18, { r: 2 }),
    ),
  ),

  // A gear train: everything turns when one part does.
  'system-design': machine(
    box('k', -96, -70, 0, 196, 140, 10, { r: 14 }),
    prism('m', gear(-34, -8, 54, 14), 14, 18, disc('m2', -34, -8, 34) + disc('k2', -34, -8, 9)),
    prism('a', gear(43, 26, 34, 9, 0.22), 14, 18, disc('a2', 43, 26, 16) + disc('k2', 43, 26, 7)),
    prism('m', gear(54, -38, 28, 8), 14, 18, disc('m2', 54, -38, 11) + disc('k2', 54, -38, 6)),
  ),
} satisfies Record<TopicKey, Drawing>;

function rackUnit(m: 'm' | 'a', i: number, out: number) {
  return box(m, -40, 48, 14 + i * 22, 84, out, 18, {
    front:
      disc(m === 'a' ? 'w1' : 'k2', 10, 9, 3) + lines(m === 'a' ? 'a3' : 'k2', 40, 4.6, 5, 2.6, [36, 36]),
  });
}
