import * as C from './constants.ts';
import type { Player } from './types.ts';

export function isMount(kind: number): boolean {
  return kind === C.K_RAM || kind === C.K_TOAD || kind === C.K_HOUND;
}

export function boonLevel(p: Player, boon: number): number {
  return (p.boons >>> (boon * 2)) & 3;
}

export function hasArt(p: Player, id: number): boolean {
  return !!((p.solo?.veil ?? 0) & (1 << id));
}

export function weaponUses(p: Player): number {
  const rank = p.solo?.ranks[p.wpn] ?? 0;
  return Math.round(C.WEAPONS[p.wpn].uses * (1 + .2 * Math.max(0, rank - 1)));
}

export interface Swing { dmg: [number, number, number]; reach: number; depth: number; ticks: number; burn: number; heavy: boolean; kind: C.WeaponDef['kind'] }

export function swingOf(p: Player): Swing {
  const h = C.HERO[p.cls];
  const w = C.WEAPONS[p.wpn] ?? C.WEAPONS[0];
  const bonus = w.dmg + Math.max(0, (p.solo?.ranks[p.wpn] ?? 0) - 1);
  const reach = (w.reach || h.reach) + 6 * boonLevel(p, C.BOON_REACH);
  const ticks = (w.ticks || h.atkTicks) * (p.shards > 0 ? 0.75 : 1) * (1 - 0.1 * boonLevel(p, C.BOON_FRENZY));
  return {
    dmg: [h.dmg[0] + bonus, h.dmg[1] + bonus, h.dmg[2] + bonus],
    reach, depth: w.depth || h.depth, ticks: Math.max(6, Math.round(ticks)),
    burn: w.burn, heavy: w.heavy, kind: p.wpn ? w.kind : 'melee',
  };
}
