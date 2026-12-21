import * as C from './constants.ts';
import { distanceSquared } from './encounters.ts';
import { hasArt, weaponUses } from './combat.ts';
import type { Actor, Item, Player, State } from './types.ts';

type Loot = Item | Actor; // loose drop or a stage rack
const rangeSquared = C.PICKUP_RADIUS ** 2;

function weapon(s: State, loot: Loot): number {
  return 'own' in loot ? loot.a : C.RACK_WEAPON[s.stage];
}

// Both Use and automatic pickup wait until the drop is coming down.
function ready(it: Item): boolean {
  return it.z <= 6 && it.vz <= 0;
}

export function equip(s: State, p: Player, loot: Loot): void {
  p.wpn = weapon(s, loot);
  p.uses = weaponUses(p);
  if ('own' in loot) {
    p.score += 50;
    loot.kind = 0;
  } else {
    p.flasks = Math.min(C.MAX_FLASKS, p.flasks + 1);
    loot.hp = 0;
  }
}

// Explicit swaps use the same distance and tie break as walking over gear.
export function nearestGear(s: State, hero: Actor, p: Player): Loot | undefined {
  let best: Loot | undefined;
  let distance = rangeSquared;
  function consider(loot: Loot): void {
    const d = distanceSquared(hero, loot);
    if (d > distance || (d === distance && best && best.id < loot.id)) return;
    if (p.wpn === weapon(s, loot) && p.uses >= weaponUses(p) &&
      ('own' in loot || p.flasks >= C.MAX_FLASKS)) return;
    best = loot;
    distance = d;
  }
  for (const it of s.items) if (it.kind === C.IT_WEAPON && ready(it)) consider(it);
  for (const a of s.actors) if (a.kind === C.K_PROP && a.sub === C.PROP_RACK && a.hp > 0) consider(a);
  return best;
}

interface Claim { hero: Actor; p: Player; loot: Loot; distance: number }

// Resolve after all heroes move. A full inventory or an incompatible weapon
// leaves the drop available for the next nearest teammate in the same tick.
export function collectNearby(s: State): void {
  const claims: Claim[] = [];
  function offer(loot: Loot): void {
    for (const hero of s.actors) {
      if (hero.kind !== C.K_HERO || hero.hp <= 0 || hero.z !== 0 || hero.frz || hero.hitstop ||
        hero.st === C.ST_FALL || hero.st === C.ST_DOWN || hero.st === C.ST_HURT || hero.st === C.ST_GETUP) continue;
      const distance = distanceSquared(hero, loot);
      if (distance > rangeSquared) continue;
      // Cursed shards affect the ending. Keep their original close contact.
      if ('own' in loot && loot.kind === C.IT_SHARD &&
        (Math.abs(hero.x-loot.x) > 14 || Math.abs(hero.y-loot.y) > 10)) continue;
      const p = s.players.find(q => q.actor === hero.id && q.conn);
      if (p) claims.push({ hero, p, loot, distance });
    }
  }
  for (const it of s.items) {
    if (ready(it) && (it.kind === C.IT_FLASK || it.kind === C.IT_BREAD || it.kind === C.IT_RUNE ||
      it.kind === C.IT_SHARD || it.kind === C.IT_WEAPON)) offer(it);
  }
  for (const a of s.actors) if (a.kind === C.K_PROP && a.sub === C.PROP_RACK && a.hp > 0) offer(a);

  claims.sort((a,b) => a.distance - b.distance || a.p.slot - b.p.slot || a.loot.id - b.loot.id);
  for (const { hero, p, loot } of claims) {
    if ('own' in loot ? !loot.kind : !loot.hp) continue;
    if (!('own' in loot) || loot.kind === C.IT_WEAPON) {
      // Changing equipment midway through a combo would move its hit tick.
      if (s.phase === C.PH_DUEL || (hero.st !== C.ST_FREE && hero.st !== C.ST_ROLL)) continue;
      if (p.wpn && (p.wpn !== weapon(s, loot) || p.uses >= weaponUses(p))) continue;
      equip(s, p, loot);
      continue;
    }
    if (loot.kind === C.IT_FLASK) {
      if (p.flasks >= C.MAX_FLASKS) continue;
      p.flasks++;
    } else if (loot.kind === C.IT_BREAD) {
      const feast = hasArt(p,C.WINTER_FEAST);
      if (hero.hp >= hero.maxHp && !(feast && (hero.burn || p.flasks < C.MAX_FLASKS))) continue;
      if (feast) {
        p.flasks = Math.min(C.MAX_FLASKS,p.flasks+1);
        hero.burn = 0;
      }
      hero.hp = Math.min(hero.maxHp, hero.hp + 35);
    } else if (loot.kind === C.IT_RUNE) {
      if ((p.rune | (1 << p.cls)) & loot.a) continue;
      p.rune |= loot.a;
    } else if (loot.kind === C.IT_SHARD) {
      if (p.shards >= 9 || hero.st === C.ST_ATTACK) continue;
      p.shards++;
    }
    p.score += 50;
    loot.kind = 0;
  }
}
