/** Every machine on the site, and the frame it stands in. */
import type { TopicKey } from '../data/topics';
import { type Drawing, box, machine, text } from './kit';
import { postMachines } from './posts';
import { topicMachines } from './topics';

export type { Drawing } from './kit';
export { loop, pageMachines, pursuitMachines, tray } from './pages';
export { topicMachines } from './topics';
export { typewriter, typingTypewriter } from './typewriter';

const drawn = new Map<string, Drawing>(Object.entries(postMachines));

/**
 * A post's own machine. A post without one gets its first topic's, with the
 * post's number on a sign beside it, so no two covers are the same and a new
 * post never waits for a drawing. Pages read it as `post.machine`.
 */
export function postMachine(slug: string, topic: TopicKey, number: string): Drawing {
  return drawn.get(slug) ?? withSign(topicMachines[topic], number);
}

function withSign({ art, box: [left, top, right, bottom], right: edge }: Drawing, label: string): Drawing {
  const sign = machine(box('w', -27, -4, 0, 54, 8, 34, { r: 3, front: text('k1', 27, 24, 20, label) }));
  const [x, y] = [left + 20, bottom - 12];
  return {
    art: `${art}<g transform="translate(${Math.round(x)} ${Math.round(y)})">${sign.art}</g>`,
    box: [Math.min(left, x + sign.box[0]), top, right, Math.max(bottom, y + sign.box[3])],
    right: edge,
  };
}

/** Every frame has this width, so all machines are drawn at one scale. A frame is as tall as its machine. */
export const FRAME_WIDTH = 340;

/** The viewBox for a drawing: a frame of the shared width, or `tight` around it. */
export function viewBox({ box: [left, top, right, bottom], right: edge }: Drawing, tight = false): string {
  // Centre the machine, and give its shadow a third of its own weight.
  const middle = (left + edge) / 2 + (right - edge) / 3;
  const width = tight ? right - left + 8 : FRAME_WIDTH;
  return [tight ? left - 4 : middle - width / 2, top - 4, width, bottom - top + 8].map(Math.round).join(' ');
}
