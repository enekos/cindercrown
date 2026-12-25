import * as C from './constants.ts';
import { byId, isBarrier, isFoe } from './simulation.ts';
import type { State } from './types.ts';

/** A simple bot for tests and the attract mode: close on the nearest foe, mash attack, cast when stocked. */
export function botInput(s: State, slot: number): number {
  const p = s.players.find((q) => q.slot === slot);
  if (s.phase === C.PH_BOON) return s.tick % 6 < 3 ? C.IN_ATTACK : 0;
  const me = p && byId(s, p.actor);
  if (!p || !me) return 0;
  if (s.phase === C.PH_DUEL) return C.IN_USE;
  let best = null;
  for (const a of s.actors) {
    if (!isFoe(a.kind) || a.hp <= 0) continue;
    if (!best || Math.abs(a.x - me.x) < Math.abs(best.x - me.x)) best = a;
  }
  const direction = best && best.x < me.x ? -1 : 1;
  if (s.actors.some(v => isBarrier(v) && Math.abs(v.y - me.y) <= 10 && (v.x - me.x) * direction > 0 && (v.x - me.x) * direction <= 20)) {
    return (direction > 0 ? C.IN_RIGHT : C.IN_LEFT) | (s.tick % 6 < 3 ? C.IN_ATTACK : 0);
  }
  if (!best) return C.IN_RIGHT | (s.tick % 40 < 2 ? C.IN_USE : 0);
  let inp = 0;
  const dx = best.x - me.x;
  const dy = best.y - me.y;
  const reach = C.HERO[p.cls].reach;
  // A retreating archer can lure every respawn across the same gap.
  // Stay in a safe lane until we clear the lip on the target's side.
  for (const [left,right,top,bottom] of C.STAGES[s.stage].pits) {
    if (direction>0 ? me.x>=right+3 || best.x<right : me.x<=left-3 || best.x>left) continue;
    if (me.x<left-32 || me.x>right+32) continue;
    if (top<=me.y+4 && bottom>=me.y-4) {
      const passBelow = top===0 || (bottom<C.DEPTH && me.y>C.DEPTH/2);
      return passBelow ? C.IN_DOWN : C.IN_UP;
    }
    if (Math.abs(dx)>reach-8) return direction>0 ? C.IN_RIGHT : C.IN_LEFT;
  }
  if (Math.abs(dx) > reach - 8) inp |= dx > 0 ? C.IN_RIGHT : C.IN_LEFT;
  if (Math.abs(dy) > 4) inp |= dy > 0 ? C.IN_DOWN : C.IN_UP;
  if (Math.abs(dx) < reach && Math.abs(dy) < 10 && s.tick % 6 < 3) inp |= C.IN_ATTACK;
  if (p.flasks >= 2 && s.tick % 50 === 0) inp |= C.IN_MAGIC;
  return inp;
}
