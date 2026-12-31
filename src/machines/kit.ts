/**
 * The drawing kit for the machines: small isometric solids as SVG markup.
 *
 * World axes: x runs right and down the screen, y runs left and down, z is up.
 * A machine is a list of solids in any order. `machine()` paints them back to
 * front, lets each one cast a shadow on the ground and on the flat tops below
 * it, and measures the frame.
 *
 * Colour comes from classes only (`m1`, `a2`, …). src/styles/machines.css maps
 * them to tokens, and src/lib/og.ts maps them to hex for the social cards.
 */

/** Enamel body, dark parts, white (paper and keys), and the accent: the one part that does the work. */
export type Material = 'm' | 'k' | 'w' | 'a';
/** A material's face: 1 is the top, 2 the left (front) face, 3 the right (side) face, 4 a slope between 1 and 2. */
export type Tone = `${Material}${1 | 2 | 3 | 4}`;

type Vec2 = readonly [number, number];
type Vec3 = readonly [number, number, number];
type Range = readonly [number, number];
/** A level circle. One of radius 0 is a corner. */
type Circle = readonly [x: number, y: number, z: number, r: number];

export interface Solid {
  art: string;
  x: Range;
  y: Range;
  z: Range;
  /** What stops the light: convex pieces, each as the circles it wraps. Without them it throws no shadow. */
  casts?: Circle[][];
  /** The outline of a flat top, which catches the shadows of the solids above it. */
  lid?: Vec2[];
  /** The height of the lid, where that is not the top. */
  lidAt?: number;
  /** Wraps the art, for a part that moves on hover. */
  wrap?: (art: string) => string;
}

export interface Drawing {
  art: string;
  /** Screen box of the solids and their shadow: left, top, right, bottom. */
  box: readonly [number, number, number, number];
  /** Right edge of the solids alone, to centre a drawing without its shadow. */
  right: number;
}

const COS30 = Math.cos(Math.PI / 6);
/** A circle of radius 1 that lies on one of the three planes: the half axes of its ellipse on screen. */
const LONG = Math.sqrt(1.5);
const SHORT = Math.SQRT1_2;
/** Where the light sends a shadow, per unit of height: right and a little back. */
const LIGHT: Vec2 = [0.46, -0.2];

const n = (value: number) => String(Math.round(value * 10) / 10);
/** Where the dark third of a round part starts on its front edge: a little right of the middle. */
const dusk = (cx: number, cy: number, r: number) => `${n(cx + r * LONG * 0.25)} ${n(cy + r * SHORT * 0.968)}`;
const project = (x: number, y: number, z: number): Vec2 => [(x - y) * COS30, (x + y) / 2 - z];
const at = (x: number, y: number, z: number) => project(x, y, z).map(n).join(' ');
const path = (tone: Tone | 'sh', d: string) => `<path class="${tone}" d="${d}"/>`;
export const range = (count: number) => Array.from({ length: count }, (_, i) => i);

/* Flat drawing on a face: these take face coordinates, x to the right and y down. */

export const rect = (tone: Tone, x: number, y: number, w: number, h: number, r = 0) =>
  `<rect class="${tone}" x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}"${r ? ` rx="${n(r)}"` : ''}/>`;
export const disc = (tone: Tone, x: number, y: number, r: number) =>
  `<circle class="${tone}" cx="${n(x)}" cy="${n(y)}" r="${n(r)}"/>`;
export const shape = (tone: Tone, d: string) => path(tone, d);
export const ring = (tone: Tone, x: number, y: number, r: number, width: number) =>
  `<circle class="${tone} s" cx="${n(x)}" cy="${n(y)}" r="${n(r)}" stroke-width="${n(width)}"/>`;
export const stroke = (tone: Tone, d: string, width: number) =>
  `<path class="${tone} s" d="${d}" stroke-width="${n(width)}"/>`;
export const text = (tone: Tone, x: number, y: number, size: number, value: string) =>
  `<text class="${tone}" x="${n(x)}" y="${n(y)}" font-size="${n(size)}">${value}</text>`;

/** Rows of rounded bars, one per width: print, vents, speaker slots. */
export const lines = (tone: Tone, x: number, y: number, gap: number, height: number, widths: number[]) =>
  widths.map((w, i) => rect(tone, x, y + i * gap, w, height, height / 2)).join('');

/** Short radial marks around a centre, from angle `from` to `to` (degrees, clockwise from three o'clock). */
export function ticks(
  tone: Tone,
  x: number,
  y: number,
  r: number,
  count: number,
  from: number,
  to: number,
  length = 5,
) {
  const marks = range(count).map((i) => {
    const a = ((from + ((to - from) * i) / (count - 1)) * Math.PI) / 180;
    const on = (radius: number) => `${n(x + radius * Math.cos(a))} ${n(y + radius * Math.sin(a))}`;
    return `M${on(r - length)}L${on(r)}`;
  });
  return stroke(tone, marks.join(''), 2);
}

/* The three faces, as groups that turn face coordinates into screen ones. */

const face = (matrix: string, origin: Vec2, inner = '') =>
  inner && `<g transform="matrix(${matrix} ${origin.map(n).join(' ')})">${inner}</g>`;
const FRONT = '.866 .5 0 1';
const SIDE = '.866 -.5 0 1';
const TOP = '.866 .5 -.866 .5';

/** Drawing on the faces of a solid. Each origin is the face's top left corner; a round face starts at its centre. */
interface Faces {
  top?: string;
  front?: string;
  side?: string;
}

/** A box from its back corner: width along x, depth along y, height along z. `r` rounds the upright edges. */
export function box(
  m: Material,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  h: number,
  { r = 0, top, front, side }: Faces & { r?: number } = {},
): Solid {
  const lid = z + h;
  // A rounding this small does not show in a shadow
  const soft = r < 2 ? 0 : r;
  const centers = rectangle(x + soft, y + soft, w - 2 * soft, d - 2 * soft);
  const cut = r * (1 - Math.SQRT1_2);
  const arc = (sweep: 0 | 1, px: number, py: number, pz: number) =>
    r ? `A${n(r * LONG)} ${n(r * SHORT)} 0 0 ${sweep} ${at(px, py, pz)}` : '';
  const [left, near, right] = [
    [x + cut, y + d - cut],
    [x + w - cut, y + d - cut],
    [x + w - cut, y + cut],
  ] as const;
  const down = ([px, py]: Vec2) => `M${at(px, py, lid)}V${n(project(px, py, z)[1])}`;
  const up = ([px, py]: Vec2) => `V${n(project(px, py, lid)[1])}Z`;
  const alongFront = r
    ? `${arc(0, x + r, y + d, z)}L${at(x + w - r, y + d, z)}${arc(0, ...near, z)}`
    : `L${at(...near, z)}`;
  const alongSide = r
    ? `${arc(0, x + w, y + d - r, z)}L${at(x + w, y + r, z)}${arc(0, ...right, z)}`
    : `L${at(...right, z)}`;
  const rim = r
    ? `M${at(x + r, y, lid)}L${at(x + w - r, y, lid)}${arc(1, x + w, y + r, lid)}L${at(x + w, y + d - r, lid)}${arc(1, x + w - r, y + d, lid)}L${at(x + r, y + d, lid)}${arc(1, x, y + d - r, lid)}L${at(x, y + r, lid)}${arc(1, x + r, y, lid)}Z`
    : `M${at(x, y, lid)}L${at(x + w, y, lid)} ${at(x + w, y + d, lid)} ${at(x, y + d, lid)}Z`;
  return {
    // The side face runs under the front one, and both run under the lid: no seams show between them.
    art:
      path(`${m}3`, `${down(left)}${alongFront}${alongSide}${up(right)}`) +
      path(`${m}2`, `${down(left)}${alongFront}${up(near)}`) +
      path(`${m}1`, rim) +
      face(FRONT, project(x, y + d, lid), front) +
      face(SIDE, project(x + w, y + d, lid), side) +
      face(TOP, project(x, y, lid), top),
    x: [x, x + w],
    y: [y, y + d],
    z: [z, lid],
    casts: [[...lift(centers, z, soft), ...lift(centers, lid, soft)]],
    lid: hull(centers.flatMap(([cx, cy]) => circle(cx, cy, soft))),
  };
}

const lift = (points: Vec2[], z: number, r = 0) => points.map(([x, y]): Circle => [x, y, z, r]);
/** Points around a circle, close enough together to stay within 0.1 of it. */
const circle = (x: number, y: number, r: number): Vec2[] =>
  range(Math.max(1, 4 * Math.ceil(1.8 * Math.sqrt(r)))).map((i, _, { length }) => {
    const a = (i * 2 * Math.PI) / length;
    return [x + r * Math.cos(a), y + r * Math.sin(a)];
  });
const rectangle = (x: number, y: number, w: number, d: number): Vec2[] => [
  [x, y],
  [x + w, y],
  [x + w, y + d],
  [x, y + d],
];

/** An upright cylinder around (x, y). */
export function cyl(m: Material, x: number, y: number, z: number, r: number, h: number, top?: string): Solid {
  return cone(m, x, y, z, r, r, h, top);
}

/** An upright cone frustum: radius `r` at the bottom, `r2` at the top. */
export function cone(
  m: Material,
  x: number,
  y: number,
  z: number,
  r: number,
  r2: number,
  h: number,
  top?: string,
): Solid {
  const [cx, low] = project(x, y, z);
  const high = low - h;
  // The sides touch both ellipses: slope the contact points when the radii differ.
  const lean = Math.max(-1, Math.min(1, ((r - r2) * SHORT) / h));
  const flat = Math.sqrt(1 - lean * lean);
  const edge = (radius: number, cy: number, side: number): string =>
    `${n(cx + side * radius * LONG * flat)} ${n(cy - radius * SHORT * lean)}`;
  const seam = (radius: number, cy: number) => dusk(cx, cy, radius);
  const under = (radius: number, wide: 0 | 1, to: string) =>
    `A${n(radius * LONG)} ${n(radius * SHORT)} 0 ${wide} 0 ${to}`;
  const ellipse = (tone: Tone, radius: number, cy: number) =>
    `<ellipse class="${tone}" cx="${n(cx)}" cy="${n(cy)}" rx="${n(radius * LONG)}" ry="${n(radius * SHORT)}"/>`;
  let sides = '';
  // So flat that the whole slope shows, like a pot lid
  if (lean === 1) sides = ellipse(`${m}4`, r, low);
  // So wide at the top that the rim hides the slope: draw no sides
  else if (lean > -1)
    sides =
      path(
        `${m}2`,
        `M${edge(r2, high, -1)}L${edge(r, low, -1)}${under(r, lean > 0 ? 1 : 0, edge(r, low, 1))}L${edge(r2, high, 1)}Z`,
      ) +
      path(
        `${m}3`,
        `M${seam(r2, high)}L${seam(r, low)}${under(r, 0, edge(r, low, 1))}L${edge(r2, high, 1)}Z`,
      );
  return {
    art: sides + ellipse(`${m}1`, r2, high) + face(TOP, [cx, high], top),
    x: [x - Math.max(r, r2), x + Math.max(r, r2)],
    y: [y - Math.max(r, r2), y + Math.max(r, r2)],
    z: [z, z + h],
    casts: [
      [
        [x, y, z, r],
        [x, y, z + h, r2],
      ],
    ],
    lid: circle(x, y, r2),
  };
}

/** The lit arc of a round body, up and to the left. */
const glint = (m: Material, cx: number, cy: number, r: number) =>
  stroke(
    `${m}1`,
    `M${n(cx - r * 0.76)} ${n(cy - r * 0.28)}A${n(r * 0.81)} ${n(r * 0.81)} 0 0 1 ${n(cx - r * 0.32)} ${n(cy - r * 0.74)}`,
    r * 0.11,
  );

/** Half a ball, flat side down. */
export function dome(m: Material, x: number, y: number, z: number, r: number): Solid {
  const [cx, cy] = project(x, y, z);
  const big = r * LONG;
  const low = r * SHORT;
  return {
    art:
      path(
        `${m}2`,
        `M${n(cx - big)} ${n(cy)}A${n(big)} ${n(big)} 0 0 1 ${n(cx + big)} ${n(cy)}A${n(big)} ${n(low)} 0 0 1 ${n(cx - big)} ${n(cy)}Z`,
      ) +
      path(
        `${m}3`,
        `M${n(cx + big * 0.42)} ${n(cy - big * 0.907)}A${n(big)} ${n(big)} 0 0 1 ${n(cx + big)} ${n(cy)}A${n(big)} ${n(low)} 0 0 1 ${dusk(cx, cy, r)}A${n(big * 1.25)} ${n(big * 1.25)} 0 0 0 ${n(cx + big * 0.42)} ${n(cy - big * 0.907)}Z`,
      ) +
      glint(m, cx, cy, big),
    x: [x - r, x + r],
    y: [y - r, y + r],
    z: [z, z + r],
    casts: [[0, 0.35, 0.65, 0.88, 1].map((up): Circle => [x, y, z + r * up, r * Math.sqrt(1 - up * up)])],
    // Its crown is level enough to catch the shadow of a knob.
    lid: circle(x, y, r * 0.6),
    lidAt: z + r * 0.9,
  };
}

/** A ball around (x, y, z). */
export function ball(m: Material, x: number, y: number, z: number, r: number): Solid {
  const [cx, cy] = project(x, y, z);
  const big = r * LONG;
  return {
    art:
      `<circle class="${m}2" cx="${n(cx)}" cy="${n(cy)}" r="${n(big)}"/>` +
      path(
        `${m}3`,
        `M${n(cx + big * 0.707)} ${n(cy - big * 0.707)}A${n(big)} ${n(big)} 0 0 1 ${n(cx - big * 0.5)} ${n(cy + big * 0.866)}A${n(big * 1.12)} ${n(big * 1.12)} 0 0 0 ${n(cx + big * 0.707)} ${n(cy - big * 0.707)}Z`,
      ) +
      glint(m, cx, cy, big),
    x: [x - r, x + r],
    y: [y - r, y + r],
    z: [z - r, z + r],
    // Its shadow is an ellipse, a little longer than wide: two circles this close together draw it
    casts: [
      [
        [x, y, z - r * 0.24, r],
        [x, y, z + r * 0.24, r],
      ],
    ],
  };
}

/** A cylinder that lies along x or y. (x, y, z) is the centre of its far end. `cap` is drawn on the near end. */
export function roll(
  m: Material,
  axis: 'x' | 'y',
  x: number,
  y: number,
  z: number,
  r: number,
  length: number,
  cap?: string,
): Solid {
  const alongX = axis === 'x';
  const near: Vec3 = alongX ? [x + length, y, z] : [x, y + length, z];
  // A point on the rim, by its angle up from the face that looks at the viewer.
  const rim = ([px, py, pz]: Vec3, degrees: number) => {
    const a = (degrees * Math.PI) / 180;
    const out = r * Math.cos(a);
    return at(px + (alongX ? 0 : out), py + (alongX ? out : 0), pz + r * Math.sin(a));
  };
  const tilt = alongX ? -60 : 60;
  const sweep = alongX ? 0 : 1;
  const far: Vec3 = [x, y, z];
  const band = (tone: Tone, from: number, to: number) =>
    path(
      tone,
      `M${rim(far, to)}A${n(r * LONG)} ${n(r * SHORT)} ${tilt} 0 ${sweep} ${rim(far, from)}L${rim(near, from)} ${rim(near, to)}Z`,
    );
  const [cx, cy] = project(...near);
  return {
    art:
      band(alongX ? `${m}2` : `${m}3`, -45, 135) +
      band(`${m}1`, 62, 135) +
      `<ellipse class="${m}${alongX ? 3 : 2}" cx="${n(cx)}" cy="${n(cy)}" rx="${n(r * LONG)}" ry="${n(r * SHORT)}" transform="rotate(${tilt} ${n(cx)} ${n(cy)})"/>` +
      face(alongX ? SIDE : FRONT, [cx, cy], cap),
    x: alongX ? [x, x + length] : [x - r, x + r],
    y: alongX ? [y - r, y + r] : [y, y + length],
    z: [z - r, z + r],
    casts: [
      [0, length].flatMap((along) =>
        circle(0, 0, r).map(([out, up]): Circle =>
          alongX ? [x + along, y + out, z + up, 0] : [x + out, y + along, z + up, 0],
        ),
      ),
    ],
  };
}

/**
 * A profile pulled out along an axis: stairs, a wedge, an arch. Along x the
 * outline is [y, z] points and its flat end faces right; along y it is [x, z]
 * and the end faces left. Points run up the back, over the top, and down the
 * front. `on` draws on the edge that starts at that point, `cap` on the end.
 */
export function extrude(
  m: Material,
  axis: 'x' | 'y',
  from: number,
  length: number,
  outline: Vec2[],
  { cap, on = {} }: { cap?: string; on?: Record<number, string> } = {},
): Solid {
  const alongX = axis === 'x';
  const place = (along: number, [out, z]: Vec2): Vec3 => (alongX ? [along, out, z] : [out, along, z]);
  const pen = (along: number, point: Vec2) => at(...place(along, point));
  const [near, faceTone] = [from + length, alongX ? 3 : 2] as const;
  const slab = alongX ? 2 : 3;

  /** Art on a sloped edge: its x runs along the length, its y down the slope. */
  const edgeFace = (start: Vec2, up: number, out: number, inner: string) => {
    const reach = Math.hypot(up, out);
    const [vx, vy] = project(...place(0, [up / reach, -out / reach]));
    return face(
      `.866 ${alongX ? '' : '-'}.5 ${vx.toFixed(3)} ${vy.toFixed(3)}`,
      project(...place(alongX ? from : near, start)),
      inner,
    );
  };

  // Neighbouring edges of one tone become one path, so a curve has no seams.
  const runs: { tone: Tone; points: Vec2[]; art: string }[] = [];
  outline.forEach((start, i) => {
    const stop = outline[(i + 1) % outline.length];
    const [up, out] = [stop[0] - start[0], start[1] - stop[1]];
    // Along x the outline runs clockwise on its face; along y it is mirrored.
    if (up + out <= 0.01) return;
    const tone: Tone = `${m}${out < up * 0.36 ? 1 : out > up * 2.6 ? slab : 4}`;
    const run = runs.at(-1);
    const joined = run?.tone === tone && run.points.at(-1) === start;
    let art = '';
    if (on[i]) art += edgeFace(start, up, out, on[i]);
    if (joined) {
      run.points.push(stop);
      run.art += art;
    } else runs.push({ tone, points: [start, stop], art });
  });

  const outs = outline.map(([out]) => out);
  const zs = outline.map(([, z]) => z);
  const [low, high, floor, roof] = [Math.min(...outs), Math.max(...outs), Math.min(...zs), Math.max(...zs)];
  const [capX, capY] = project(...place(near, [alongX ? high : low, roof]));
  return {
    art:
      runs
        .sort((a, b) => a.points[0][0] - b.points[0][0])
        .map(
          ({ tone, points, art }) =>
            path(
              tone,
              `M${points.map((point) => pen(from, point)).join('L')}L${[...points]
                .reverse()
                .map((point) => pen(near, point))
                .join('L')}Z`,
            ) + art,
        )
        .join('') +
      path(`${m}${faceTone}`, `M${outline.map((point) => pen(near, point)).join('L')}Z`) +
      face(alongX ? SIDE : FRONT, [capX, capY], cap),
    x: alongX ? [from, near] : [low, high],
    y: alongX ? [low, high] : [from, near],
    z: [floor, roof],
    casts: [outline.flatMap((point) => [from, near].map((along): Circle => [...place(along, point), 0]))],
    // The points at the top: a line on a ridge, and a face that catches shadows on a level top
    lid: outline
      .filter(([, z]) => z === roof)
      .flatMap(([out]) => [from, near].map((along): Vec2 => (alongX ? [along, out] : [out, along]))),
  };
}

/** Points on an arc from angle `from` to `to` (degrees, counted up from the outward axis), for outlines. */
export const arc = (out: number, z: number, r: number, from: number, to: number, steps = 10): Vec2[] =>
  range(steps + 1).map((i) => {
    const a = ((from + ((to - from) * i) / steps) * Math.PI) / 180;
    return [out + r * Math.cos(a), z + r * Math.sin(a)];
  });

/** Any plan, convex or not, pulled up along z: gears and jigsaw pieces. Points run clockwise on screen. */
export function prism(m: Material, outline: Vec2[], z: number, h: number, top?: string): Solid {
  const xs = outline.map(([x]) => x);
  const ys = outline.map(([, y]) => y);
  const walls = outline.flatMap(([x0, y0], i) => {
    const [x1, y1] = outline[(i + 1) % outline.length];
    const [nx, ny] = [y1 - y0, x0 - x1];
    if (nx + ny <= 0) return [];
    const tone: Tone = nx > ny ? `${m}3` : `${m}2`;
    return [
      {
        tone,
        depth: x0 + y0 + x1 + y1,
        d: `M${at(x0, y0, z)}L${at(x1, y1, z)} ${at(x1, y1, z + h)} ${at(x0, y0, z + h)}Z`,
      },
    ];
  });
  return {
    art:
      walls
        .sort((a, b) => a.depth - b.depth)
        .map(({ tone, d }) => path(tone, d))
        .join('') +
      path(`${m}1`, `M${outline.map(([x, y]) => at(x, y, z + h)).join('L')}Z`) +
      face(TOP, project(0, 0, z + h), top),
    x: [Math.min(...xs), Math.max(...xs)],
    y: [Math.min(...ys), Math.max(...ys)],
    z: [z, z + h],
    casts: [[...lift(outline, z), ...lift(outline, z + h)]],
    lid: hull(outline),
  };
}

/** A flat ring that stands up and faces left (axis y) or right (axis x): a key's bow, a carrying ring. */
export function hoop(
  m: Material,
  axis: 'x' | 'y',
  x: number,
  y: number,
  z: number,
  r: number,
  width: number,
  depth = 4,
): Solid {
  const alongX = axis === 'x';
  const layer = (tone: Tone, shift: number) =>
    face(
      alongX ? SIDE : FRONT,
      project(x + (alongX ? shift : 0), y + (alongX ? 0 : shift), z),
      ring(tone, 0, 0, r, width),
    );
  const [edge, front] = alongX ? ([`${m}2`, `${m}3`] as const) : ([`${m}3`, `${m}2`] as const);
  const reach = r + width / 2;
  return {
    art:
      range(depth)
        .map((i) => layer(edge, i))
        .join('') + layer(front, depth),
    x: alongX ? [x, x + depth] : [x - reach, x + reach],
    y: alongX ? [y - reach, y + reach] : [y, y + depth],
    z: [z - reach, z + reach],
  };
}

/** An upright sheet of paper that faces left. `inner` draws on it from its top left corner. */
export function sheet(
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  inner: string,
  blank = true,
): Solid {
  return {
    art: face(FRONT, project(x, y, z + h), (blank ? rect('w1', 0, 0, w, h) : '') + inner),
    x: [x, x + w],
    y: [y - 1, y],
    z: [z, z + h],
    casts: [[z, z + h].flatMap((level) => lift(rectangle(x, y - 1, w, 1), level))],
  };
}

/** A rod or cable through world points: one stroke, lit along its upper edge. A `bent` one curves through them. */
export function wire(m: Material, points: Vec3[], width: number, bent = false): Solid {
  const flat = points.map((point) => project(...point));
  const d = bent ? smooth(flat) : `M${flat.map((point) => point.map(n).join(' ')).join('L')}`;
  const span = (axis: 0 | 1 | 2): Range => [
    Math.min(...points.map((point) => point[axis])) - width / 2,
    Math.max(...points.map((point) => point[axis])) + width / 2,
  ];
  return {
    art:
      stroke(`${m}2`, d, width) +
      (width > 3
        ? `<g transform="translate(${n(-width * 0.12)} ${n(-width * 0.18)})">${stroke(`${m}1`, d, width * 0.34)}</g>`
        : ''),
    x: span(0),
    y: span(1),
    z: span(2),
    casts: (bent ? along(points) : points).map((to, i, all) =>
      [all[i - 1] ?? to, to].map((point): Circle => [...point, width / 2]),
    ),
  };
}

/** A curve through every point (Catmull-Rom as cubic Béziers). */
function smooth(points: Vec2[]): string {
  return points.slice(1).reduce(
    (d, to, i) => {
      const from = points[i];
      const before = points[i - 1] ?? from;
      const after = points[i + 2] ?? to;
      const control = (p: Vec2, a: Vec2, b: Vec2, way: 1 | -1) =>
        `${n(p[0] + (way * (b[0] - a[0])) / 6)} ${n(p[1] + (way * (b[1] - a[1])) / 6)}`;
      return `${d}C${control(from, before, to, 1)} ${control(to, from, after, -1)} ${to.map(n).join(' ')}`;
    },
    `M${points[0].map(n).join(' ')}`,
  );
}

/** Points along the same curve, six to a stretch, so its shadow bends as it does. */
const along = (points: Vec3[]): Vec3[] =>
  points.flatMap((to, i) => {
    if (i === 0) return [to];
    const from = points[i - 1];
    const before = points[i - 2] ?? from;
    const after = points[i + 1] ?? to;
    return [1, 2, 3, 4, 5, 6].map((sixths): Vec3 => {
      const t = sixths / 6;
      const on = (k: 0 | 1 | 2) => {
        const [a, b, c, d] = [before[k], from[k], to[k], after[k]];
        return b + (t / 2) * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
      };
      return [on(0), on(1), on(2)];
    });
  });

/** Parts that slide by this world vector when the machine is hovered (src/styles/machines.css). */
export function moves([dx, dy, dz]: Vec3, ...solids: Solid[]): Solid[] {
  const [x, y] = project(dx, dy, dz);
  const wrap = (art: string) => `<g class="go" style="--x:${n(x)}px;--y:${n(y)}px">${art}</g>`;
  return solids.map((solid) => ({ ...solid, wrap }));
}

/** A solid that is painted as if it filled another space: for a part that pokes into its neighbour. */
export const as = (solid: Solid, bounds: Partial<Pick<Solid, 'x' | 'y' | 'z'>>): Solid => ({
  ...solid,
  ...bounds,
});
/** A solid that takes its shadow along, for a part that moves to another level. */
export const grounded = (solid: Solid): Solid => ({
  ...unlit(solid),
  art: shade(shadowsOn(solid, solid.z[0]), solid.z[0], 'st') + solid.art,
});
/** A solid that throws no shadow. */
export const unlit = ({ casts: _casts, ...solid }: Solid): Solid => solid;

/** Four short feet under a body, so it stands on a thin dark gap. */
export const feet = (x: number, y: number, w: number, d: number, h = 4, inset = 9): Solid[] =>
  [
    [x + inset, y + inset],
    [x + w - inset, y + inset],
    [x + inset, y + d - inset],
    [x + w - inset, y + d - inset],
  ].map(([fx, fy]) => cyl('k', fx, fy, 0, 6, h));

/* Shadows */

function hull(points: Vec2[]): Vec2[] {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const turn = (o: Vec2, a: Vec2, b: Vec2) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list: Vec2[]) => {
    const kept: Vec2[] = [];
    for (const point of list) {
      while (kept.length > 1 && turn(kept[kept.length - 2], kept[kept.length - 1], point) <= 0) kept.pop();
      kept.push(point);
    }
    return kept.slice(0, -1);
  };
  return [...half(sorted), ...half(sorted.reverse())];
}

/** The part of convex `points` inside convex `clip`. Both run the same way round. */
function clipTo(points: Vec2[], clip: Vec2[]): Vec2[] {
  if (clip.length < 3) return [];
  return clip.reduce<Vec2[]>((kept, a, i) => {
    const b = clip[(i + 1) % clip.length];
    const inside = (p: Vec2) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
    return kept.flatMap((p, j) => {
      const q = kept[(j + 1) % kept.length];
      const [from, to] = [inside(p), inside(q)];
      const t = from / (from - to);
      const cross: Vec2[] = from * to < 0 ? [[p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]] : [];
      return from >= 0 ? [p, ...cross] : cross;
    });
  }, points);
}

const area = (points: Vec2[]) =>
  Math.abs(
    points.reduce((sum, [x, y], i) => {
      const [x1, y1] = points[(i + 1) % points.length];
      return sum + x * y1 - x1 * y;
    }, 0) / 2,
  );

/** A shadow on a level plane: points around it, to measure and cut it, and its true outline. */
interface Shadow {
  points: Vec2[];
  outline?: string;
}

const pointsOf = (circles: Circle[]) => hull(circles.flatMap(([x, y, , r]) => circle(x, y, r)));

/** The shadows of a solid on the plane z = `level`: every point above it, pushed away from the light. */
const shadowsOn = ({ casts = [] }: Solid, level: number): Shadow[] =>
  casts
    .filter((piece) => piece.some(([, , z]) => z > level + 1.5))
    .map((piece) => {
      const fallen = piece.map(([x, y, z, r]): Circle => {
        const up = Math.max(0, z - level);
        return [x + up * LIGHT[0], y + up * LIGHT[1], level, r];
      });
      return {
        points: pointsOf(fallen),
        outline: fallen.some(([, , , r]) => r > 0) ? around(fallen) : undefined,
      };
    });

/** A solid stands on the lid and hides all of it, as a body hides the tops of its feet. */
const hides = ({ casts = [], z, wrap }: Solid, lid: Vec2[], level: number): boolean =>
  !wrap &&
  z[0] <= level + 0.01 &&
  z[1] > level + 0.01 &&
  casts.some((piece) => {
    const foot = pointsOf(piece.filter(([, , up]) => up <= level + 0.01));
    return area(clipTo(lid, foot)) > area(lid) - 0.5;
  });

/**
 * The outline around circles on one level: an arc on each one that shows, and
 * the lines that touch two of them. A line turns once around them all, clockwise
 * on screen, and passes from circle to circle.
 */
function around(circles: Circle[]): string {
  const once = 2 * Math.PI;
  // Not along an axis, where two corners reach equally far
  const start = 1e-4;
  const reach = ([x, y, , r]: Circle) => x * Math.cos(start) + y * Math.sin(start) + r;
  /** How far a line that touches `a` at `angle` turns until it touches `b` too. */
  const turn = (a: Circle, angle: number, b: Circle): number => {
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    const lean = (a[3] - b[3]) / Math.hypot(dx, dy);
    // It never does: `b` lies inside `a`, or is `a`
    if (!(Math.abs(lean) < 1)) return Infinity;
    const by = (Math.atan2(dy, dx) - Math.acos(lean) - angle) % once;
    return by < -1e-9 ? by + once : by;
  };

  let [on, angle] = [circles.reduce((far, next) => (reach(next) > reach(far) ? next : far)), start];
  const stops: { on: Circle; angle: number }[] = [];
  for (;;) {
    const turns = circles.map((next) => turn(on, angle, next));
    const by = Math.min(...turns);
    if (angle + by > start + once) break;
    on = circles[turns.indexOf(by)];
    angle += by;
    stops.push({ on, angle });
  }

  const touch = ([x, y, z, r]: Circle, a: number) => at(x + r * Math.cos(a), y + r * Math.sin(a), z);
  const arcTo = ([x, y, z, r]: Circle, from: number, to: number) =>
    r ? `A${n(r * LONG)} ${n(r * SHORT)} 0 ${to - from > Math.PI ? 1 : 0} 1 ${touch([x, y, z, r], to)}` : '';
  if (!stops.length) return `M${touch(on, 0)}${arcTo(on, 0, Math.PI)}${arcTo(on, Math.PI, once)}Z`;
  const arcs = stops.map(({ on: circled, angle: from }, i) => {
    const to = stops[i + 1]?.angle ?? stops[0].angle + once;
    return touch(circled, from) + arcTo(circled, from, to);
  });
  return `M${arcs.join('L')}Z`;
}

/** The part of a shadow that falls on a lid. One that fits there whole keeps its exact outline. */
function onLid(shadow: Shadow, lid: Vec2[]): Shadow {
  const points = clipTo(shadow.points, lid);
  return area(points) > area(shadow.points) - 0.5 ? shadow : { points };
}

/** One path for every shadow on a plane, so overlaps do not darken twice. */
function shade(shadows: Shadow[], level: number, tone: 'sh' | 'st'): string {
  const kept = shadows.filter(({ points }, i) => {
    if (points.length < 3 || area(points) < 6) return false;
    // Skip a shadow that lies inside another one.
    return !shadows.some(
      ({ points: other }, j) =>
        j !== i &&
        other.length > 2 &&
        area(clipTo(points, hull(other))) > area(points) - 0.5 &&
        (area(other) > area(points) || j < i),
    );
  });
  if (!kept.length) return '';
  const corners = (points: Vec2[]) => `M${points.map(([x, y]) => at(x, y, level)).join('L')}Z`;
  const d = kept.map(({ points, outline }) => outline ?? corners(points)).join('');
  return `<path class="${tone}" d="${d}"/>`;
}

/* Painter's order */

/** The solids overlap on screen: their spans meet along all three screen axes of an isometric box. */
function overlap(a: Solid, b: Solid): boolean {
  const meet = (p: Range, q: Range, s: Range, t: Range) =>
    p[0] - q[1] < s[1] - t[0] - 0.01 && s[0] - t[1] < p[1] - q[0] - 0.01;
  return meet(a.x, a.y, b.x, b.y) && meet(a.x, a.z, b.x, b.z) && meet(a.y, a.z, b.y, b.z);
}

/** `a` is behind or below `b`. */
const behind = (a: Solid, b: Solid) =>
  a.x[1] <= b.x[0] + 0.01 || a.y[1] <= b.y[0] + 0.01 || a.z[1] <= b.z[0] + 0.01;

/** Back to front. Solids that poke into each other keep the order of the list. */
function paintOrder(solids: Solid[]): Solid[] {
  const waitsFor = solids.map((b, j) =>
    solids.flatMap((a, i) => {
      if (i === j || !overlap(a, b)) return [];
      const [ab, ba] = [behind(a, b), behind(b, a)];
      return (ab && !ba) || (ab === ba && i < j) ? [i] : [];
    }),
  );
  const painted = new Set<number>();
  while (painted.size < solids.length) {
    const next = solids.findIndex((_, j) => !painted.has(j) && waitsFor[j].every((i) => painted.has(i)));
    if (next < 0) {
      const stuck = solids.flatMap((_, j) => (painted.has(j) ? [] : [j])).join(', ');
      throw new Error(
        `machines/kit.ts: solids ${stuck} hide each other in a loop. Split a long one, or use as().`,
      );
    }
    painted.add(next);
  }
  return [...painted].map((i) => solids[i]);
}

/* Compact markup */

/** How many numbers each path command takes. */
const TAKES = { m: 2, l: 2, h: 1, v: 1, c: 6, a: 7, z: 0 };
type Command = keyof typeof TAKES;
const isCommand = (letter: string): letter is Command => letter in TAKES;

/**
 * A path in relative commands. Equal solids then have equal data wherever they
 * stand, and a page full of machines compresses to about 60% of its size.
 * Every step is the difference of two positions that are already rounded to
 * 0.1, so rounding errors do not add up.
 */
export function relative(d: string): string {
  let out = '';
  let last = '';
  let [x, y, startX, startY] = [0, 0, 0, 0];
  const write = (command: string, ...values: number[]) => {
    if (command !== last || command === 'm') out += command;
    values.forEach((value, i) => {
      const digits = n(value).replace(/^(-?)0\./, '$1.');
      out += (i || command === last ? digits.startsWith('-') : true) ? digits : ` ${digits}`;
    });
    last = command;
  };
  for (const [, letter, list] of d.matchAll(/([a-z])([^a-z]*)/gi)) {
    const command = letter.toLowerCase();
    if (!isCommand(command)) throw new Error(`machines/kit.ts: path command ${letter} in "${d}"`);
    const [fromPen, size] = [letter === command, TAKES[command]];
    const values = (list.match(/-?(?:\d+\.?\d*|\.\d+)/g) ?? []).map(Number);
    if (command === 'z') {
      write('z');
      [x, y] = [startX, startY];
    }
    for (let i = 0; i < values.length; i += size) {
      const step = values.slice(i, i + size);
      if (command === 'h' || command === 'v') {
        const by = step[0] - (fromPen ? 0 : command === 'h' ? x : y);
        write(command, by);
        if (command === 'h') x += by;
        else y += by;
        continue;
      }
      // The positions in this step, measured from the pen. An arc has one, after its five settings.
      const by = step.map((value, k) => {
        if (fromPen || (command === 'a' && k < 5)) return value;
        return value - ((k - (command === 'a' ? 5 : 0)) % 2 ? y : x);
      });
      const [dx, dy] = by.slice(-2);
      if (command === 'm' && i === 0) {
        write('m', dx, dy);
        [startX, startY] = [x + dx, y + dy];
      } else if (command !== 'm' && command !== 'l') write(command, ...by);
      else if (n(dy) === '0') write('h', dx);
      else if (n(dx) === '0') write('v', dy);
      else write('l', dx, dy);
      [x, y] = [x + dx, y + dy];
    }
  }
  return out;
}

/** The finished drawing of a list of solids. */
export function machine(...solids: Solid[]): Drawing {
  const ground = solids.flatMap((solid) => shadowsOn(solid, 0));
  const art = paintOrder(solids).map((solid) => {
    const lid = hull(solid.lid ?? []);
    const level = solid.lidAt ?? solid.z[1];
    const others = solids.filter((other) => other !== solid);
    const cast = others.some((other) => hides(other, lid, level))
      ? []
      : others.flatMap((other) => shadowsOn(other, level).map((shadow) => onLid(shadow, lid)));
    return (solid.wrap ?? String)(solid.art + shade(cast, level, 'st'));
  });
  const xs = (list: Solid[], pick: (s: Solid) => number) => list.map(pick);
  const right = Math.max(...xs(solids, (s) => (s.x[1] - s.y[0]) * COS30));
  const shadowPoints = ground.flatMap(({ points }) => points.map(([x, y]) => project(x, y, 0)));
  return {
    art: (shade(ground, 0, 'sh') + art.join('')).replace(
      / d="([^"]+)"/g,
      (_, d: string) => ` d="${relative(d)}"`,
    ),
    right,
    box: [
      Math.min(...xs(solids, (s) => (s.x[0] - s.y[1]) * COS30), ...shadowPoints.map(([x]) => x)),
      Math.min(...xs(solids, (s) => (s.x[0] + s.y[0]) / 2 - s.z[1])),
      Math.max(right, ...shadowPoints.map(([x]) => x)),
      Math.max(...xs(solids, (s) => (s.x[1] + s.y[1]) / 2 - s.z[0]), ...shadowPoints.map(([, y]) => y)),
    ],
  };
}
