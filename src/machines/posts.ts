/** One machine per post, by slug. Vermilion marks the part that does the work. */
import {
  type Drawing,
  as,
  ball,
  box,
  cone,
  cyl,
  disc,
  dome,
  extrude,
  feet,
  grounded,
  hoop,
  lines,
  machine,
  moves,
  range,
  rect,
  roll,
  shape,
  stroke,
  text,
  ticks,
  unlit,
  wire,
} from './kit';

/** A square key: a base and a smaller cap. */
const key = (m: 'm' | 'a' | 'w', x: number, y: number, z: number, w: number, d: number, top: string) => [
  box(m, x, y, z, w, d, 12, { r: 7 }),
  box(m, x + 5, y + 4, z + 12, w - 10, d - 10, 7, { r: 7, top }),
];

/** Half the beam of a balance. One half is behind the post and the other in front, so they are two solids. */
const arm = (x: number, z: number) =>
  unlit(
    wire(
      'k',
      [
        [x, 0, z],
        [0, 0, 134],
      ],
      7,
    ),
  );

/** The pan of a balance, on three cords from the end of the beam. */
const pan = (x: number, z: number) => [
  unlit(
    wire(
      'k',
      [
        [x - 31, 0, z - 80],
        [x, 0, z],
        [x + 31, 0, z - 80],
      ],
      1.6,
    ),
  ),
  unlit(
    wire(
      'k',
      [
        [x, 0, z],
        [x, 33, z - 80],
      ],
      1.6,
    ),
  ),
  cone('m', x, 0, z - 88, 27, 37, 9, disc('m4', 0, 0, 33)),
];

export const postMachines = {
  // A flip calendar, on its last page.
  '2026-year-in-review': machine(
    box('k', -74, -42, 0, 148, 88, 10, { r: 12 }),
    extrude('m', 'x', -62, 124, [
      [-34, 10],
      [-4, 126],
      [4, 126],
      [34, 10],
    ]),
    extrude(
      'w',
      'x',
      -56,
      112,
      [
        [8, 28],
        [6, 122],
        [8.4, 122],
        [31, 34],
        [31, 28],
      ],
      {
        on: {
          2:
            rect('w4', 0, 0, 112, 92) +
            rect('a4', 0, 0, 112, 25) +
            text('w1', 56, 18, 15, 'December') +
            text('k1', 56, 77, 58, '31'),
        },
      },
    ),
    ...range(6).map((i) => hoop('k', 'x', -46 + i * 18, 2, 124, 7, 2.6, 2)),
  ),

  // Hold two keys, press the third.
  'introducing-tinydash': machine(
    box('k', -84, -56, 0, 168, 116, 12, { r: 14 }),
    ...key('m', -72, -44, 12, 68, 44, text('k1', 29, 23, 18, 'ctrl')),
    ...key('m', 4, -44, 12, 68, 44, text('k1', 29, 23, 18, 'shift')),
    ...moves([0, 0, -5], ...key('a', -72, 6, 12, 144, 42, rect('w1', 47, 13, 40, 6, 3))),
  ),

  // A cabinet of local sites with one drawer open.
  'introducing-jerd': machine(
    ...feet(-54, -46, 112, 92),
    box('m', -54, -46, 4, 112, 92, 128, {
      r: 8,
      front: range(4)
        .map((i) => rect('m1', 9, 9 + i * 30, 94, 24, 4) + rect('k2', 43, 18 + i * 30, 26, 5, 2.5))
        .join(''),
    }),
    box('k', -45, 46, 41, 94, 2, 24),
    ...moves(
      [0, -10, 0],
      box('a', -44, 48, 42, 92, 52, 22, { r: 4, front: rect('w1', 28, 6, 36, 10, 2) }),
      box('k', -39, 52, 63.5, 82, 43, 1),
      ...range(4).map((i) => box('w', -36, 56 + i * 10, 64, 76, 3, 9 - i)),
    ),
  ),

  // A counter bell: it rings when an agent is done.
  'introducing-herdr-bar': machine(
    cyl('k', 0, 0, 0, 70, 12),
    cyl('m', 0, 0, 12, 60, 6),
    dome('m', 0, 0, 20, 54),
    cyl('k', 0, 0, 73, 8, 7),
    ...moves([0, 0, -5], cyl('a', 0, 0, 80, 15, 11)),
  ),

  // A tin of fresh paint, and the brush.
  'a-new-look': machine(
    cyl('m', 0, 0, 0, 52, 8),
    cyl('w', 0, 0, 8, 50, 72),
    cyl('m', 0, 0, 80, 52, 12, disc('m3', 0, 0, 48) + disc('a1', 0, 0, 45)),
    ...(
      [
        [0.72, 26],
        [0.95, 54],
        [1.2, 18],
      ] as const
    ).map(([turn, drop]) => {
      const spot = (out: number, z: number) => [out * Math.cos(turn), out * Math.sin(turn), z] as const;
      return as(wire('a', [spot(44, 92), spot(52, 92), spot(53, 90 - drop)], 8.5), {
        x: [60, 61],
        y: [60, 61],
      });
    }),
    ...moves(
      [0, -12, 0],
      box('w', -15, -24, 92, 30, 36, 8, { r: 4, top: lines('w3', 7, 5, 7, 1.6, [16, 16, 16, 16]) }),
      box('m', -15, 12, 92, 30, 14, 9),
      box('k', -7, 26, 93, 14, 78, 7, { r: 6 }),
    ),
  ),

  // A balance: what works on one side, bad habits on the other.
  'a-performance-review-of-how-i-use-ai': machine(
    cyl('k', 0, 0, 0, 42, 12),
    cone('m', 0, 0, 12, 14, 7, 12),
    arm(-84, 146),
    ...pan(-84, 146),
    cyl('m', 0, 0, 24, 6, 108),
    arm(84, 122),
    ball('m', 0, 0, 137, 9),
    ...pan(84, 122),
    ...range(3).map((i) => box('w', -102 + i * 3, -16, 67 + i * 5, 32, 32, 5, { r: 3 })),
    cyl('a', 84, 0, 43, 18, 24),
    cyl('a', 84, 0, 67, 7, 7),
  ),

  // A receipt printer that never cuts the page.
  'full-page-browser-screenshot': machine(
    box('m', -56, -78, 0, 116, 88, 74, {
      r: 14,
      top: rect('m2', 14, 14, 62, 42, 6) + lines('m3', 22, 24, 9, 3, [46, 46, 46]),
    }),
    cyl('a', 40, -52, 74, 8, 5),
    box('k', -42, 10, 44, 88, 5, 12, { r: 2 }),
    extrude(
      'w',
      'x',
      -34,
      72,
      [
        [14, 40],
        [14, 52],
        [19, 50],
        [22, 12],
        [27, 3],
        [35, 1.5],
        [116, 1.5],
        [116, 0],
        [30, 0],
        [22, 2],
        [18, 12],
      ],
      {
        on: {
          2: lines('k3', 10, 7, 9, 3, [40, 52, 34]),
          5: lines('k3', 10, 4, 12, 4, [52, 38, 48, 26, 52, 44]) + rect('a1', 10, 28, 48, 4, 2),
        },
      },
    ),
  ),

  // A light at the edge: it only goes out when the site does.
  uppa: machine(
    cyl('k', 0, 0, 0, 58, 10),
    cone('w', 0, 0, 10, 40, 34, 34),
    cone('m', 0, 0, 44, 34, 28, 34),
    cone('w', 0, 0, 78, 28, 22, 34),
    cyl('k', 0, 0, 112, 32, 6),
    cyl('a', 0, 0, 118, 17, 24),
    cyl('k', 0, 0, 142, 24, 5),
    dome('m', 0, 0, 147, 19),
    ball('k', 0, 0, 169, 3.4),
  ),

  // One big button.
  'bopop-press-type-go': machine(
    ...feet(-66, -66, 132, 132, 4, 14),
    box('m', -66, -66, 4, 132, 132, 36, {
      r: 26,
      front: rect('m1', 40, 8, 52, 20, 6) + text('k1', 66, 23, 17, 'go'),
    }),
    cyl('k', 0, 0, 40, 50, 7),
    ...moves([0, 0, -9], cyl('a', 0, 0, 47, 41, 22)),
  ),

  // Energy left, one cell per account.
  'claude-meter-v2': machine(
    box('k', -90, -34, 0, 180, 70, 18, {
      r: 14,
      front: range(3)
        .map((i) => disc('m1', 38 + i * 52, 9, 3.4))
        .join(''),
    }),
    ...[0.84, 0.36, 0.6].flatMap((level, i) => {
      const x = -52 + i * 52;
      return [
        cyl('m', x, 0, 18, 21, 5),
        cyl('a', x, 0, 23, 19, 78 * level),
        cyl('w', x, 0, 23 + 78 * level, 19, 78 * (1 - level)),
        cyl('m', x, 0, 101, 21, 7),
        cyl('k', x, 0, 108, 8, 5),
      ];
    }),
  ),

  // Ten switches, set the way I like them.
  'claude-code-tips': machine(
    ...feet(-96, -48, 192, 96),
    box('m', -96, -48, 4, 192, 96, 26, { r: 12 }),
    ...range(10).flatMap((i) => {
      const [x, y] = [-72 + (i % 5) * 36, i < 5 ? -22 : 22];
      const lean = [1, 1, -1, 1, 1, 1, -1, 1, 1, 1][i] * 7;
      const m = i === 3 ? 'a' : 'w';
      return [
        cyl('k', x, y, 30, 11, 4),
        wire(
          m,
          [
            [x, y, 34],
            [x, y - lean, 52],
          ],
          7,
        ),
      ];
    }),
  ),

  // A panel meter for the five-hour window.
  'introducing-claude-meter': machine(
    ...feet(-64, -30, 130, 62),
    box('m', -64, -30, 4, 130, 62, 112, {
      r: 12,
      front:
        rect('k3', 12, 11, 106, 66, 9) +
        rect('w1', 16, 15, 98, 58, 6) +
        ticks('k1', 65, 73, 48, 9, 205, 335, 7) +
        stroke('a1', 'M65 70L86 33', 4) +
        shape('k1', 'M52 73a13 13 0 0 1 26 0z') +
        disc('k2', 34, 94, 7) +
        disc('k2', 65, 94, 7) +
        disc('k2', 96, 94, 7),
    }),
  ),

  // Eight steps, and most people stand on the first.
  'the-eight-levels-of-ai-adoption': machine(
    extrude('m', 'x', -46, 92, [
      [-84, 0],
      ...range(8).flatMap(
        (i) =>
          [
            [-84 + i * 21, 132 - i * 16.5],
            [-63 + i * 21, 132 - i * 16.5],
          ] as const,
      ),
      [84, 0],
    ]),
    ...moves([0, -21, 16.5], grounded(ball('a', 0, 74.5, 26, 9.5))),
  ),

  // A numbering stamp and the ID it just printed.
  'introducing-typeid-php': machine(
    box('w', -90, -46, 0, 186, 112, 3, { top: text('k1', 93, 94, 17, 'user_01h455vb4pex') }),
    ...moves(
      [0, 0, 9],
      box('k', -56, -34, 3, 116, 54, 14, { r: 6 }),
      box('m', -50, -29, 17, 104, 44, 24, { r: 8 }),
      cyl('m', 2, -7, 41, 9, 20),
      cone('a', 2, -7, 61, 12, 18, 20),
      dome('a', 2, -7, 81, 18),
    ),
  ),

  // One fader, from no-code to machine code.
  'the-spectrum-of-software-makers': machine(
    ...feet(-104, -40, 212, 80),
    box('m', -104, -40, 4, 212, 80, 24, {
      r: 12,
      top:
        rect('k2', 22, 38, 168, 9, 4.5) +
        range(13)
          .map((i) => rect('k3', 24 + i * 13.4, i % 6 ? 20 : 15, 2.6, i % 6 ? 8 : 13, 1.3))
          .join(''),
    }),
    ...moves([-34, 0, 0], box('a', 22, -16, 28, 24, 38, 16, { r: 5, top: rect('w1', 10.5, 7, 3, 24, 1.5) })),
  ),

  // An old radio, still playing.
  'they-said-php-is-dead': machine(
    ...feet(-76, -30, 156, 62),
    wire(
      'k',
      [
        [-56, -16, 96],
        [-84, -16, 176],
      ],
      3,
    ),
    ball('k', -84, -16, 178, 3.4),
    box('m', -76, -30, 4, 156, 62, 92, {
      r: 12,
      front:
        lines(
          'k2',
          14,
          15,
          10,
          4.6,
          range(7).map(() => 66),
        ) +
        rect('w1', 94, 14, 48, 24, 4) +
        ticks('k1', 118, 70, 50, 7, 250, 290, 6) +
        stroke('a1', 'M128 17V35', 3.4) +
        disc('k1', 107, 62, 11) +
        disc('k1', 133, 62, 7.5),
    }),
    box('k', -44, -8, 96, 6, 10, 12),
    box('k', 36, -8, 96, 6, 10, 12),
    box('k', -44, -8, 108, 86, 10, 6, { r: 3 }),
  ),

  // A frame with room for the rest of the app.
  'laravel-skeleton': machine(
    ...range(9)
      .filter((i) => i !== 4)
      .flatMap((i) => {
        const [u, v] = [(i % 3) * 58, Math.floor(i / 3) * 58];
        return [
          box('m', -62, u - 62, v, 124, 8, 8),
          ...range(2).flatMap((half) => [
            box('m', u - 62, half * 58 - 54, v, 8, 50, 8),
            box('m', u - 62, v - 62, half * 58 + 8, 8, 8, 50),
          ]),
        ];
      }),
    box('a', -50, -50, 8, 42, 42, 42, { r: 6 }),
  ),

  // One server, then many.
  'scale-to-millions-of-users': machine(
    ...range(25).map((i) => {
      const [x, y] = [i % 5, Math.floor(i / 5)];
      const h = Math.round(74 / (1 + 0.32 * (x + y)) + (x === 2 && y === 2 ? 6 : 0));
      return box(x === 2 && y === 2 ? 'a' : 'm', -94 + x * 38, -94 + y * 38, 0, 29, 29, h, { r: 4 });
    }),
  ),

  // Three ways to cut a key.
  'database-primary-key': machine(
    box('k', -96, -24, 0, 192, 48, 10, { r: 10 }),
    box('m', -88, -12, 10, 176, 16, 122, {
      r: 6,
      front:
        text('k1', 34, 112, 16, 'int') + text('k1', 88, 112, 16, 'uuid') + text('k1', 142, 112, 16, 'nano'),
    }),
    ...(
      [
        ['a', -54, 22],
        ['w', 0, 44],
        ['w', 54, 33],
      ] as const
    ).flatMap(([m, x, length]) => [
      roll('k', 'y', x, 4, 116, 3, 9),
      hoop(m, 'y', x, 6, 106, 11, 8, 4),
      box(m, x - 4, 6, 92 - length, 8, 4, length),
      box(m, x + 4, 6, 92 - length, 9, 4, 6),
      box(m, x + 4, 6, 103 - length, 6, 4, 5),
    ]),
  ),
} satisfies Record<string, Drawing>;
