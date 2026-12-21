import * as C from './constants.ts';
import type { Actor } from './types.ts';

// All timing, rails and warning footprints use the same coordinates on both
// sides of a snapshot. A trap's t counts down to the next rest.
export const traps: Record<number, { period: number; warning: number; live: number; hp: number; hint: string }> = {
  [C.PROP_VENT]:   { period: 174, warning: 48, live: 32, hp: 2, hint: 'Seal vent' },
  [C.PROP_BLOOM]:  { period: 200, warning: 60, live: 15, hp: 2, hint: 'Cut roots' },
  [C.PROP_SAW]:    { period: 180, warning: 42, live: 72, hp: 2, hint: 'Break drive' },
  [C.PROP_SENTRY]: { period: 190, warning: 52, live: 24, hp: 3, hint: 'Break sentry' },
  [C.PROP_PYLON]:  { period: 162, warning: 42, live: 42, hp: 2, hint: 'Cut link' },
};

export function sawOffset(t: number): number {
  const { live } = traps[C.PROP_SAW];
  const phase = Math.max(0, live - t) / live;
  return Math.round(92 * (1 - Math.abs(phase * 2 - 1)));
}

export function pairedPylon(actors: Actor[], a: Actor): Actor | undefined {
  return actors.find(v => v.kind === C.K_PROP && v.sub === C.PROP_PYLON && v.x === a.x && v !== a && v.hp > 0);
}

export function distanceSquared(a: {x: number; y: number}, b: {x: number; y: number}): number {
  const dx = a.x - b.x, dy = (a.y - b.y) * 2;
  return dx * dx + dy * dy;
}

export function inRadius(a: {x: number; y: number}, b: {x: number; y: number}, radius: number): boolean {
  return distanceSquared(a,b) <= radius * radius;
}

// A moving line hits once on crossing, including left-facing attacks.
export function crosses(front: number, speed: number, x: number, previous = x): boolean {
  return speed > 0 ? previous > front - speed && x <= front : previous < front - speed && x >= front;
}
