/** The site's own machine: it types the site's name. */
import {
  type Drawing,
  type Solid,
  arc,
  box,
  cyl,
  disc,
  extrude,
  feet,
  lines,
  machine,
  moves,
  rect,
  roll,
  shape,
  sheet,
  text,
  ticks,
  unlit,
  wire,
} from './kit';

const LINE = 'jewei.toString()';
const letters = LINE.split('');
const rows = ['1234567890', 'qwertyuiop', 'asdfghjkl;', 'zxcvbnm,./'];
/** The key that types a character: brackets share a key with 9 and 0. */
const keyFor = (character: string) => ({ '(': '9', ')': '0' })[character] ?? character.toLowerCase();

/** Height of the keyboard's slope at depth y. */
const deck = (y: number) => 62 - y * 0.36;

/** The forty letter keys. With `typing`, each key that LINE needs knows its beats (index.astro presses them). */
function keys(typing: boolean): Solid[] {
  return rows.flatMap((row, i) =>
    row.split('').map((name, k): Solid => {
      const y = 12 + i * 21;
      const key = cyl('w', -86 + k * 17.8 + i * 4, y, deck(y) + 5, 7.4, 5);
      if (!typing) return key;
      const beats = letters.flatMap((character, beat) => (keyFor(character) === name ? [beat] : []));
      const style = beats.map((beat, n) => `--b${n}:${beat}`).join(';');
      return {
        ...key,
        wrap: (art) => `<g class="key${style ? ' tap' : ''}"${style && ` style="${style}"`}>${art}</g>`,
      };
    }),
  );
}

function draw(typing: boolean): Drawing {
  const carriage = [
    box('m', -112, -74, 66, 224, 32, 8, { r: 4 }),
    extrude('m', 'x', -112, 8, [[-74, 74], ...arc(-58, 90, 16, 180, 0), [-42, 74]]),
    // Thin parts throw no shadow: on the ground they would look like scraps.
    unlit(paper(typing)),
    roll('k', 'x', -104, -58, 90, 14, 208),
    extrude('m', 'x', 104, 8, [[-74, 74], ...arc(-58, 90, 16, 180, 0), [-42, 74]]),
    unlit(roll('k', 'x', 112, -58, 90, 5, 5)),
    unlit(roll('k', 'x', 117, -58, 90, 13, 11, disc('k1', 0, 0, 8))),
    unlit(roll('k', 'x', -128, -58, 90, 13, 11)),
    // The return lever
    unlit(
      wire(
        'a',
        [
          [-112, -44, 98],
          [-118, -30, 106],
          [-124, 14, 110],
        ],
        8,
        true,
      ),
    ),
  ];
  return machine(
    ...feet(-106, -86, 212, 196),
    // Housing, with the type basket and the two ribbon spools
    box('m', -106, -86, 4, 212, 86, 62, {
      r: 14,
      top: shape('k3', 'M62 86A44 34 0 0 1 150 86Z') + ticks('w3', 106, 92, 31, 9, 205, 335, 15),
    }),
    ...[-66, 66].flatMap((x) => [
      cyl('k', x, -20, 66, 15, 4),
      cyl('a', x, -20, 70, 12, 6),
      cyl('k', x, -20, 76, 3, 3),
    ]),
    // Keyboard
    extrude(
      'm',
      'x',
      -106,
      212,
      [[0, 4], [0, deck(0)], [104, deck(104)], ...arc(104, deck(104) - 10, 10, 72, 0, 4), [114, 4]],
      {
        on: { 1: rect('k3', 8, 4, 196, 103, 8) },
      },
    ),
    ...keys(typing),
    box('w', -54, 93, deck(98) + 5, 108, 11, 6, { r: 5 }),
    ...(typing
      ? carriage.map((solid): Solid => ({ ...solid, wrap: (art) => `<g class="carriage">${art}</g>` }))
      : moves([-12, 0, 0], ...carriage)),
  );
}

/** The sheet of paper. With `typing`, every letter knows its beat, and the paper can feed up from the platen. */
function paper(typing: boolean): Solid {
  const typed = letters.map((letter, beat) => `<tspan style="--b:${beat}">${letter}</tspan>`).join('');
  const page = text('k1', 62, 32, 16, typing ? typed : LINE) + lines('w3', 14, 50, 15, 4, [96, 84, 58]);
  return typing
    ? sheet(-62, -62, 92, 124, 128, `<g class="paper">${rect('w1', 0, 0, 124, 128)}${page}</g>`, false)
    : sheet(-62, -62, 92, 124, 128, page);
}

export const typewriter = draw(false);
/** For the head of the home page (src/pages/index.astro), where it types its line once. */
export const typingTypewriter = draw(true);
