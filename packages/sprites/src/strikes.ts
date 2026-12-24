import * as C from '../../../shared/constants.ts';
import type { Weapon } from './costumes.ts';
import type { Figure } from './motion.ts';

// Grip relative to the collar, clockwise degrees from horizontal, then
// weight transfer at the hips and the tilt of the spine. Positive drop bends the knees.
export type Key = readonly [x: number, y: number, angle: number, hip: number, drop: number, tilt: number];
interface Stroke {
  load: Key;
  drive: Key;
  hit: Key;
  follow: Key;
  effect: 'cut' | 'pierce' | 'release' | 'hex' | 'blast';
}

const crush: Stroke = {
  load: [-6, -8, -144, -4, 1, -17], drive: [8, -9, -91, 0, -1, 0],
  hit: [14, 7, 9, 4, 5, 22], follow: [12, 10, 23, 5, 6, 26], effect: 'cut',
};
const lift: Stroke = {
  load: [4, 12, 17, -4, 5, 12], drive: [11, 10, 28, -2, 4, 8],
  hit: [15, 3, -12, 3, 1, 16], follow: [12, -6, -76, 4, -1, 5], effect: 'cut',
};
const quake: Stroke = {
  load: [-10, -5, -167, -5, 3, -24], drive: [5, -11, -117, -1, -2, -8],
  hit: [14, 9, 18, 5, 7, 28], follow: [11, 9, 21, 6, 7, 30], effect: 'cut',
};
const slash: Stroke = {
  load: [1, -7, -139, -3, 2, -9], drive: [10, -5, -82, 0, 1, 4],
  hit: [16, 5, 5, 4, 5, 23], follow: [12, 10, 39, 5, 5, 25], effect: 'cut',
};
const cross: Stroke = {
  load: [2, 15, 66, -4, 7, 15], drive: [10, 12, 48, -1, 6, 12],
  hit: [16, 6, -6, 4, 3, 18], follow: [12, -4, -62, 3, 1, 6], effect: 'cut',
};
const scissor: Stroke = {
  load: [-4, -9, -158, -4, 5, -7], drive: [7, -10, -94, 1, 2, 10],
  hit: [16, 2, 16, 6, 8, 32], follow: [13, 11, 39, 6, 9, 39], effect: 'cut',
};
const jab: Stroke = {
  load: [-4, 8, -19, -4, 4, -5], drive: [6, 6, -5, 0, 3, 8],
  hit: [16, 6, 0, 4, 5, 21], follow: [13, 7, 3, 5, 6, 25], effect: 'pierce',
};
const skewer: Stroke = {
  load: [-7, 14, -3, -6, 8, 4], drive: [4, 13, 1, -1, 7, 14],
  hit: [17, 8, -11, 5, 3, 17], follow: [14, 3, -21, 4, 1, 12], effect: 'pierce',
};
const vault: Stroke = {
  load: [9, -7, -122, -3, 0, -12], drive: [10, -6, -76, 0, -1, 7],
  hit: [17, 7, 10, 6, 7, 29], follow: [12, 12, 16, 6, 9, 34], effect: 'cut',
};
const reap: Stroke = {
  load: [-7, 7, -175, -3, 5, -16], drive: [8, -7, -102, 0, 0, 0],
  hit: [15, 4, 4, 4, 2, 19], follow: [12, 11, 45, 5, 6, 27], effect: 'cut',
};
const claw: Stroke = {
  load: [-3, -1, -108, -2, 5, 9], drive: [7, -5, -63, 1, 2, 15],
  hit: [16, 5, 6, 4, 4, 30], follow: [10, 13, 47, 5, 6, 37], effect: 'cut',
};
const shoot: Stroke = {
  load: [12, 2, -5, -3, 2, -8], drive: [14, 3, 0, -2, 2, -7],
  hit: [16, 3, 0, 0, 2, 2], follow: [13, 3, -9, -1, 3, -4], effect: 'release',
};
const toss: Stroke = {
  load: [-12, 0, -129, -4, 3, -19], drive: [1, -10, -98, 0, 0, 1],
  hit: [16, 2, -7, 4, 4, 24], follow: [14, 10, 26, 5, 6, 30], effect: 'release',
};
const curse: Stroke = {
  load: [8, -7, -92, -2, 0, -12], drive: [12, -4, -58, -1, -1, -5],
  hit: [15, 6, -18, 3, 3, 17], follow: [13, 9, -4, 4, 5, 23], effect: 'hex',
};
const fuse: Stroke = {
  load: [5, -7, -89, -1, 4, -7], drive: [4, -8, -106, 0, 5, 0],
  hit: [9, 6, -5, 2, 6, 30], follow: [8, 8, 0, 2, 7, 34], effect: 'blast',
};

const unfurl: Stroke = {
  load: [-9, 3, -132, -4, 2, -11], drive: [4, -8, -84, 0, 0, 4],
  hit: [16, 1, -6, 5, 6, 27], follow: [10, 11, 52, 4, 8, 31], effect: 'cut',
};
const bore: Stroke = {
  load: [6, 10, -22, -6, 4, -13], drive: [9, 6, -7, -2, 5, 4],
  hit: [15, 9, 0, 2, 7, 18], follow: [6, 4, -33, -5, 1, -16], effect: 'release',
};

const sequences = {
  hammer: [crush, lift, quake], sabres: [slash, cross, scissor],
  spear: [jab, skewer, vault], glaive: [reap, lift, vault],
  emberbrand: [slash, cross, reap], skylance: [jab, skewer, vault], maul: [crush, lift, quake],
  bow: [shoot], bombhand: [toss], chakram: [toss], bomb: [fuse],
  blade: [slash], club: [quake], claws: [claw], greataxe: [crush], staff: [curse],
  fan: [unfurl, cross, scissor], hook: [jab, skewer, reap], rod: [curse, jab, vault], drill: [bore],
} satisfies Record<Weapon, Stroke[]>;

// The simulation increments its byte-sized attack counter when windup ends.
export function swingIndex(a: Figure): number {
  return a.st === C.ST_WINDUP ? a.atkN : (a.atkN + 255) % 256;
}

export function strokeOf(a: Figure, weapon: Weapon): Stroke {
  if (a.kind === C.K_BOSS) return [crush, curse, lift, quake, reap, slash, curse, lift, quake, curse][a.sub];
  if (a.kind === C.K_SHIELD) return jab;
  const sequence = sequences[weapon];
  // The boss and revenant use combo as a spell flag.
  return sequence[a.kind === C.K_HERO ? a.combo % sequence.length : swingIndex(a) % sequence.length];
}
