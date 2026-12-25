import * as C from './constants.ts';
import type { Actor, Item, Player, State } from './types.ts';
import { boonLevel, hasArt, isMount, swingOf, weaponUses } from './combat.ts';
import { FOLLOW_UP, STOMP_RADIUS, steedOf } from './riding.ts';
import { crosses, distanceSquared, inRadius, pairedPylon, sawOffset, traps } from './encounters.ts';
import { collectNearby, equip, nearestGear } from './pickups.ts';
import { available, FROST_TICKS, frostRadius, IRON_SPEED, IRON_TICKS, opportunity, rivalOf, rollingKeg } from './rivals.ts';
import * as Ops from './sorties.ts';
export { boonLevel, isMount, swingOf, type Swing } from './combat.ts';

export function rnd(s: State): number {
  let x = s.rng || 0x9e3779b9;
  x ^= x << 13; x >>>= 0;
  x ^= x >>> 17;
  x ^= x << 5; x >>>= 0;
  s.rng = x;
  return x / 4294967296;
}

export function createState(seed: number, stage = 0, atBoss = false): State {
  const s: State = {
    tick: 0, rng: (seed >>> 0) || 1, route: seed>>>0, rescued: 0, stage, phase: C.PH_PLAY, phaseT: 0, wave: 0, locked: 0,
    camX: 0, nextId: 1, ending: C.END_NONE, winner: 255, revSlain: 0, hazT: 0,
    players: [], actors: [], items: [],
    revs: C.STAGES.map(() => ({ cls: 0, style: 0, flasks: 0 })),
  };
  if (atBoss) {
    s.wave = C.STAGES[stage].waves.length - 1;
    s.camX = C.STAGES[stage].len - C.VIEW_W;
  }
  spawnProps(s);
  return s;
}

export function cloneState(s: State): State {
  return {
    ...s,
    players: s.players.map((p) => p.solo ? { ...p, solo: {...p.solo} } : { ...p }),
    actors: s.actors.map((a) => ({ ...a })),
    items: s.items.map((i) => ({ ...i })),
    revs: s.revs.map((r) => ({ ...r })),
  };
}

function nextId(s: State): number {
  const id = s.nextId;
  s.nextId = s.nextId >= 65000 ? 1 : s.nextId + 1;
  return id;
}

function newActor(s: State, kind: number, x: number, y: number): Actor {
  const a: Actor = {
    id: nextId(s), kind, sub: 0, slot: -1, x, y, z: 0, vx: 0, vy: 0, vz: 0, face: 1,
    hp: 1, maxHp: 1, st: C.ST_FREE, t: 0, combo: 0, buf: 0, hitstop: 0, flash: 0, inv: 0,
    mount: 0, rider: 0, ai: 0, aiT: 0, target: 0, atkN: 0, hby: 0, hbn: 0, burn: 0, thrown: 0,
    tapDir: 0, tapT: 0, run: 0, lastHit: -1, frz: 0, sp: 0,
  };
  s.actors.push(a);
  return a;
}

function newItem(s: State, kind: number, x: number, y: number): Item {
  const it: Item = { id: nextId(s), kind, x, y, z: 0, vx: 0, vz: 0, t: 0, a: 0, b: 0, c: 0, own: -1 };
  s.items.push(it);
  return it;
}

export function byId(s: State, id: number): Actor | undefined {
  if (!id) return undefined;
  for (const a of s.actors) if (a.id === id) return a;
  return undefined;
}

export function isFoe(kind: number): boolean {
  return C.FOE[kind] !== undefined;
}
function playerOf(s: State, slot: number): Player | undefined {
  if (slot < 0) return undefined;
  for (const p of s.players) if (p.slot === slot) return p;
  return undefined;
}

// Scroll is one-way. Stream only the strip the camera just revealed, including
// a margin for projectiles. Use the same precision as a network snapshot.
function spawnProps(s: State, previous = -Infinity): void {
  const edge = C.VIEW_W + 80;
  const left = Math.max(Math.fround(s.camX) - 80, Math.fround(previous) + edge);
  for (const [x, y, type] of C.STAGES[s.stage].props) {
    if (x <= left || x > Math.fround(s.camX) + edge) continue;
    const a = newActor(s, C.K_PROP, x, y);
    a.sub = type;
    a.hp = a.maxHp = type === C.PROP_CHEST || type === C.PROP_BARRIER ? 3 : type === C.PROP_CAGE ? 2 : 1;
    if (type === C.PROP_SPIKES) a.t = C.SPIKE_PERIOD;
    const trap = traps[type];
    if (trap) {
      a.hp = a.maxHp = trap.hp;
      a.t = trap.period;
      if (type === C.PROP_SENTRY) a.face = -1;
    }
  }
}

function spawnHero(s: State, p: Player): void {
  const a = newActor(s, C.K_HERO, s.camX + 70 + p.slot * 26, 18 + p.slot * 17);
  // A direct boss start skips the approach. Land clear of the Quay bell
  // and the Hall's pylon so the first attack can't trigger either by mistake.
  if (s.tick === 0 && s.camX > 0 && s.actors.some(prop => prop.kind === C.K_PROP &&
      Math.abs(prop.x - a.x) < 30 && Math.abs(prop.y - a.y) < 18)) {
    a.x += 44;
    a.y = C.DEPTH / 2;
  }
  a.sub = p.cls;
  a.slot = p.slot;
  a.hp = a.maxHp = C.HERO[p.cls].hp + 20 * boonLevel(p, C.BOON_VIGOR) + (p.solo?.hp ?? 0);
  if (p.solo) {
    p.solo.saved = p.solo.jumped = false;
    p.wpn = p.solo.weapon;
    p.uses = weaponUses(p);
    p.flasks = Math.max(2, p.flasks);
  }
  a.z = 130;
  a.st = C.ST_AIR;
  a.inv = 120;
  p.actor = a.id;
  p.respawn = 0;
}

export function addPlayer(s: State, slot: number, cls: number, solo?: Player['solo']): void {
  let p = s.players.find((q) => q.slot === slot);
  if (!p) {
    p = {
      slot, cls, conn: 1, actor: 0, lives: C.START_LIVES, flasks: 1, shards: 0, score: 0,
      inp: 0, prev: 0, ack: 0, respawn: 0, jumps: 0, attacks: 0, mountKills: 0, kneel: 0, duelDmg: 0,
      wpn: 0, uses: 0, rune: 0, boons: 0, opt: 0, pick: 1, picked: 1, chain: 0, chainT: 0,
    };
    if (solo) {
      p.solo = solo;
      p.boons = solo.boons;
      p.lives += boonLevel(p, C.BOON_LIFE);
      p.flasks = 2 + boonLevel(p, C.BOON_ALCHEMY);
    }
    s.players.push(p);
    s.players.sort((a, b) => a.slot - b.slot);
  }
  p.conn = 1;
  p.cls = cls < C.CLASS_COUNT ? cls : 0;
  p.inp = p.prev = 0;
  p.ack = 0;
  if (p.lives < 1) p.lives = 1;
  if (!byId(s, p.actor) && s.phase <= C.PH_CLEAR) spawnHero(s, p);
}

export function removePlayer(s: State, slot: number): void {
  const p = s.players.find((q) => q.slot === slot);
  if (!p) return;
  p.conn = 0;
  p.inp = p.prev = 0;
  const a = byId(s, p.actor);
  if (a) {
    dismount(s, a);
    a.kind = 0;
  }
  p.actor = 0;
  s.actors = s.actors.filter((x) => x.kind !== 0);
}

export function inPit(s: State, x: number, y: number): boolean {
  for (const [x0, x1, y0, y1] of C.STAGES[s.stage].pits) {
    if (x > x0 && x < x1 && y >= y0 && y <= y1) return true;
  }
  return false;
}

function dismount(s: State, a: Actor): void {
  const m = byId(s, a.mount);
  if (m) {
    m.rider = 0;
    m.aiT = 0;
    m.st = C.ST_FREE;
    m.z = 0;
  }
  a.mount = 0;
  a.buf = 0;
}

function saddle(a: Actor, m: Actor): void {
  m.rider = a.id;
  m.sp = m.aiT = 0;
  m.st = C.ST_FREE;
  a.mount = m.id;
  a.run = a.tapT = a.buf = 0;
}

/** Practice can start in the saddle without changing a campaign or room spawn. */
export function practiceMount(s: State, kind: number): void {
  const hero = byId(s,s.players[0]?.actor);
  if (!hero || hero.mount || !isMount(kind)) return;
  const m = newActor(s,kind,hero.x,hero.y);
  m.z = hero.z;
  saddle(hero,m);
}

function freeze(v: Actor, ticks: number): void {
  if (v.kind === C.K_PROP || v.kind === C.K_CRAB || v.hp <= 0) return;
  if (v.kind === C.K_BOSS || v.kind === C.K_REVENANT) ticks *= 0.3;
  if (v.kind === C.K_HERO) ticks = Math.min(ticks, 45);
  v.frz = Math.max(v.frz, Math.round(ticks));
}

function drop(s: State, kind: number, x: number, y: number, a = 0): Item {
  const it = newItem(s, kind, x, y);
  it.vz = 3 + rnd(s) * 1.5;
  it.vx = (rnd(s) - 0.5) * 3;
  it.a = a;
  return it;
}

function dropRune(s: State, x: number, y: number): void {
  drop(s, C.IT_RUNE, x, y, 1 << Math.floor(rnd(s) * 4));
}
function dropWeapon(s: State, x: number, y: number): void {
  drop(s, C.IT_WEAPON, x, y, 1 + Math.floor(rnd(s) * (C.WEAPONS.length - 1)));
}

// Broken cages stay in the simulation as the fleeing prisoner. Kegs and
// crystals keep a short fuse so a chain reaction travels across the screen.
function breakProp(s: State, v: Actor, slot: number): void {
  v.lastHit = slot;
  if (v.sub === C.PROP_MORTAR || v.sub === C.PROP_PAYROLL) {
    // Keep the wreck for the explosion and let the next update resolve
    // its blast, outside the strike that broke the vehicle.
    v.t = 0;
    for (const p of s.players) if (p.conn) p.score += v.sub===C.PROP_PAYROLL ? 500 : 250;
    dropWeapon(s,v.x,v.y);
    if (v.sub===C.PROP_PAYROLL) dropRune(s,v.x,v.y);
    else drop(s,C.IT_FLASK,v.x,v.y);
    return;
  }
  if (traps[v.sub]) {
    if (v.sub === C.PROP_PYLON) {
      const partner = pairedPylon(s.actors, v);
      if (partner) {
        partner.kind = 0;
        drop(s, C.IT_FLASK, v.x, (v.y + partner.y) / 2);
      }
    }
    v.kind = 0;
    return;
  }
  if (v.sub === C.PROP_KEG || v.sub === C.PROP_CRYSTAL) {
    v.t = v.sub === C.PROP_KEG ? 15 : 8;
    return;
  }
  if (v.sub === C.PROP_CAGE) {
    s.rescued++;
    v.t = 110;
    dropWeapon(s, v.x, v.y);
    const rescuer = playerOf(s, slot);
    if (rescuer) rescuer.score += 300;
    return;
  }
  v.kind = 0;
  if (v.sub === C.PROP_BARRIER || v.sub === C.PROP_SPIKES) return;
  const r = rnd(s);
  if (v.sub === C.PROP_CHEST) {
    dropWeapon(s, v.x, v.y);
    dropRune(s, v.x, v.y);
    drop(s, C.IT_FLASK, v.x, v.y);
  } else if (v.sub === C.PROP_CRATE) {
    if (r < 0.4) dropWeapon(s, v.x, v.y);
    else if (r < 0.6) dropRune(s, v.x, v.y);
    else drop(s, C.IT_FLASK, v.x, v.y);
  } else if (v.sub === C.PROP_URN) {
    if (r < 0.45) dropRune(s, v.x, v.y);
    else if (r < 0.85) drop(s, C.IT_FLASK, v.x, v.y);
  } else if (r < 0.35) {
    drop(s, C.IT_BREAD, v.x, v.y);
  } else if (r < 0.6) {
    drop(s, C.IT_FLASK, v.x, v.y);
  }
}

function updateTrap(s: State, a: Actor): void {
  const { period, warning, live } = traps[a.sub];
  if (--a.t <= 0) {
    a.t = period;
    a.atkN = (a.atkN + 1) & 255;
  }
  if (a.t > live + warning || s.phase !== C.PH_PLAY) return;
  if (a.sub === C.PROP_SENTRY) {
    if (a.t === live || a.t === live - 12) {
      const friendly = a.face > 0;
      shoot(s, a, C.PR_ICICLE, friendly ? 14 : 6, friendly ? 0 : 1, a.lastHit, 3.2);
    }
    return;
  }
  if (a.t > live && a.sub !== C.PROP_BLOOM) return;
  const link = a.sub === C.PROP_PYLON ? pairedPylon(s.actors, a) : undefined;
  if (a.sub === C.PROP_PYLON && (!link || link.y < a.y)) return;
  for (const v of targetsOf(s, 2)) {
    const dx = v.x - a.x, dy = Math.abs(v.y - a.y);
    const dir = dx < 0 ? -1 : 1;
    if (a.sub === C.PROP_VENT) {
      if (v.z < 34 && Math.abs(dx) <= 17 && dy <= 10 && damage(s, v, 8, 1, dir, a, -1)) {
        v.burn = Math.max(v.burn, 60);
      }
    } else if (a.sub === C.PROP_BLOOM && v.z < 8) {
      if (a.t > live) {
        if (!v.inv && v.st === C.ST_FREE && inRadius(a, v, 58)) pull(a, v, .52);
      } else if (inRadius(a, v, 29)) damage(s, v, 13, 2, dir, a, -1);
    } else if (a.sub === C.PROP_SAW) {
      if (v.z < 14 && dy <= 9 && Math.abs(dx - sawOffset(a.t)) <= 11) {
        damage(s, v, 12, 2, a.t > live / 2 ? 1 : -1, a, -1);
      }
    } else if (link && Math.abs(dx) <= 8 && v.y >= a.y - 4 && v.y <= link.y + 4 && v.z < 21) {
      damage(s, v, 14, 2, dir, a, -1);
    }
  }
}

function updateProp(s: State, a: Actor): void {
  if (a.sub===C.PROP_MORTAR || a.sub===C.PROP_PAYROLL) return updateCrawler(s,a);
  // Keep the entire moving blade in play as its drive scrolls off the left edge.
  const margin = a.sub === C.PROP_SAW ? 112 : 80;
  if (a.x < s.camX - margin) { a.kind = 0; return; }
  if (traps[a.sub]) return updateTrap(s, a);
  if (a.t === 0) return;
  a.t--;
  if (a.sub === C.PROP_SPIKES) {
    if (a.t < C.SPIKE_ACTIVE) {
      for (const v of targetsOf(s, 2)) {
        if (v.z > 10 || Math.abs(v.x - a.x) > 16 || Math.abs(v.y - a.y) > 9) continue;
        damage(s, v, 12, 2, v.x >= a.x ? 1 : -1, a, -1);
      }
    }
    if (!a.t) {
      a.t = C.SPIKE_PERIOD;
      a.atkN = (a.atkN + 1) & 255;
    }
  } else if (a.sub === C.PROP_CAGE) {
    if (a.t < 65) a.x -= 2;
    if (!a.t) a.kind = 0;
  } else if (a.sub === C.PROP_KEG || a.sub === C.PROP_CRYSTAL) {
    if (a.vx) {
      a.x += a.vx;
      if (s.actors.some(v => (isBarrier(v) || (v.kind===C.K_PROP && v.sub===C.PROP_KEG) ||
          (rollingKeg(a) ? v.kind===C.K_HERO && !v.inv && v.z<15 : isFoe(v.kind))) &&
          v.hp > 0 && Math.abs(v.x - a.x) < 14 && Math.abs(v.y - a.y) < 13)) a.t = 0;
    }
    if (!a.t) {
      a.kind = 0;
      if (a.sub === C.PROP_KEG) blast(s,a.x,a.y,65,a.ai===1 ? 14 : 38,a.ai===1 ? 2 : 0,a.lastHit);
      else blast(s, a.x, a.y, 76, 8, 0, a.lastHit, 120);
    }
  }
}

function canHit(s: State, a: Actor, v: Actor): boolean {
  if (v === a || v.kind === 0 || isMount(v.kind)) return false;
  if (a.kind === C.K_HERO) {
    return isFoe(v.kind) || v.kind === C.K_CRAB || v.kind === C.K_PROP || (s.phase === C.PH_DUEL && v.kind === C.K_HERO);
  }
  if (a.thrown) return isFoe(v.kind) || v.kind === C.K_PROP;
  return v.kind === C.K_HERO;
}

function returnKeg(keg:Actor, slot:number):void {
  keg.ai=0;
  keg.vx=-Math.sign(keg.vx)*5;
  keg.t=76;
  keg.lastHit=slot;
  keg.flash=5;
}

/** kb: 0 none, 1 stagger, 2 knockdown. Returns true when the hit landed (or was blocked). */
function damage(s: State, v: Actor, dmg: number, kb: number, dir: number, src: Actor | null, slot: number): boolean {
  if (slot>=0 && rollingKeg(v)) {
    returnKeg(v,slot);
    return true;
  }
  if (v.inv > 0 || v.st === C.ST_DEAD || v.st === C.ST_FALL || v.st === C.ST_GETUP || v.hp <= 0) return false;
  if (v.st === C.ST_DOWN && v.z <= 0 && v.vz === 0) return false; // lying on the ground
  if (src) {
    if (v.hby === src.id && v.hbn === src.atkN) return false;
    v.hby = src.id;
    v.hbn = src.atkN;
  }
  if (v.kind === C.K_CRAB) {
    v.flash = 6;
    v.inv = 14;
    if (v.combo < 4) {
      v.combo++;
      const it = newItem(s, rnd(s) < 0.7 ? C.IT_FLASK : C.IT_BREAD, v.x, v.y);
      it.vz = 3.4;
      it.vx = dir * (0.6 + rnd(s));
    }
    return true;
  }
  if (v.kind === C.K_PROP) {
    if (v.sub === C.PROP_CANNON || v.sub === C.PROP_BELL || v.sub === C.PROP_RACK) return false;
    if (v.sub === C.PROP_SENTRY && v.face > 0) return false;
    v.flash = 6;
    if (--v.hp <= 0) breakProp(s, v, slot);
    else if (v.sub===C.PROP_PAYROLL) drop(s,v.hp===1 ? C.IT_FLASK : C.IT_BREAD,v.x,v.y);
    return true;
  }
  // Shield-bearers (and the Span-Warden) turn aside light blows from the front.
  const shielded = v.kind === C.K_SHIELD || (v.kind === C.K_BOSS && v.sub === 2);
  if (shielded && src && kb < 2 && v.frz === 0 && (v.st === C.ST_FREE || v.st === C.ST_WINDUP) && Math.sign(src.x - v.x) === v.face) {
    v.buf = 10;
    src.hitstop = 6;
    return true;
  }
  const p = playerOf(s, slot);
  if (p && src && src.kind === C.K_HERO) dmg *= 1 + 0.15 * boonLevel(p, C.BOON_MIGHT);
  if (p?.solo && isFoe(v.kind)) dmg *= p.solo.power;
  if (v.kind === C.K_HERO && playerOf(s, v.slot)?.solo) dmg *= .85;
  if (v.kind === C.K_HERO && warded(s, v)) dmg *= .5;
  if (v.frz > 0) {
    dmg *= 1.5;
    if (kb === 2) v.frz = 0;
  }
  dmg = Math.max(1, Math.round(dmg));
  v.hp -= dmg;
  v.flash = 7;
  if (kb > 0) {
    v.hitstop = kb === 2 ? 5 : 3;
    if (src) src.hitstop = src.kind===C.K_HERO && src.mount ? 2 : v.hitstop;
  }
  if (p) {
    p.score += dmg * 10;
    if (v.kind === C.K_HERO) {
      p.duelDmg = Math.min(65000, p.duelDmg + dmg);
    } else {
      p.chain = Math.min(999, p.chain + 1);
      p.chainT = 150;
      p.score += Math.min(50, p.chain) * 5;
      if (src && src.kind === C.K_HERO) {
        const leech = boonLevel(p, C.BOON_LEECH);
        if (leech) src.hp = Math.min(src.maxHp, src.hp + leech);
        const ember = boonLevel(p, C.BOON_EMBER);
        if (ember) v.burn = Math.max(v.burn, 60 * ember);
      }
    }
    if (v.hp <= 0 && isFoe(v.kind)) {
      p.score += C.FOE[v.kind].score;
      if (p.solo && hasArt(p,C.KINDLING) && ++p.solo.kills % 6 === 0) {
        p.flasks = Math.min(C.MAX_FLASKS,p.flasks+1);
      }
      if (src && src.kind === C.K_HERO && src.mount) p.mountKills++;
    }
    v.lastHit = slot;
  }
  if (v.kind === C.K_HERO) {
    const vp = playerOf(s, v.slot);
    if (vp) {
      if (v.hp <= 0 && vp.solo && hasArt(vp,C.LAST_STAND) && !vp.solo.saved) {
        vp.solo.saved = true;
        v.hp = 1;
        v.burn = v.frz = 0;
        v.inv = 150;
      }
      vp.chain = 0;
      const thorns = boonLevel(vp, C.BOON_THORNS);
      if (thorns && src && isFoe(src.kind) && src.hp > 1) {
        src.hp = Math.max(1, src.hp - 4 * thorns);
        src.flash = 5;
      }
    }
  }
  if (kb && rivalOf(v.kind)) v.sp=v.ai=0;
  const dead = v.hp <= 0;
  if (dead) {
    v.hp = 0;
    v.frz = 0;
  }
  if (v.mount && (kb === 2 || dead)) dismount(s, v);
  const armored = v.kind === C.K_BOSS || v.kind === C.K_BRUTE;
  if (dead || (kb === 2 && v.kind !== C.K_BOSS)) {
    v.st = C.ST_DOWN;
    v.t = 0;
    v.buf = 0;
    v.vx = dir * (dead ? 2.2 : 2.6);
    v.vy = 0;
    v.vz = kb === 0 ? 2 : 4.2;
    v.z = Math.max(v.z, 0.1);
    v.run = 0;
  } else if (kb >= 1) {
    if (armored && (v.st === C.ST_WINDUP || v.st === C.ST_ATTACK || v.st === C.ST_TACKLE)) return true;
    if (v.z > 0 && v.kind === C.K_HERO) {
      v.st = C.ST_DOWN; v.t = 0; v.buf = 0; v.vx = dir * 1.6; v.vy = 0; v.vz = 2.5;
    } else {
      v.st = C.ST_HURT; v.t = 0; v.buf = 0; v.vx = dir * 0.9; v.vy = 0;
    }
    v.run = 0;
  }
  return true;
}

interface StrikeOpts { back?: number; depth?: number; burn?: number; frz?: number; hook?: boolean }

function strike(s: State, a: Actor, dmg: number, reach: number, kb: number, slot: number, o: StrikeOpts = {}): number {
  const back = o.back ?? 6;
  const depth = o.depth ?? 12;
  let hits = 0;
  for (const v of s.actors) {
    if (!canHit(s, a, v)) continue;
    const dx = (v.x - a.x) * a.face;
    if (dx < -back || dx > reach) continue;
    if (Math.abs(v.y - a.y) > depth || Math.abs(v.z - a.z) > 34) continue;
    if (damage(s, v, dmg, kb, a.face, a, slot)) {
      hits++;
      if (o.burn) v.burn = Math.max(v.burn, o.burn);
      if (o.frz) freeze(v, o.frz);
      if (o.hook && dx > 23 && v.st === C.ST_HURT && !v.mount && v.kind !== C.K_BRUTE && v.kind !== C.K_BOSS) {
        v.vx = -a.face * Math.min(10, (dx - 18) / 5.4);
      }
    }
  }
  return hits;
}

/** Everything a blast or spell from `team` can hurt: 0 = heroes' side, 1 = foes' side, 2 = both. */
function targetsOf(s: State, team: number, props = false): Actor[] {
  const out: Actor[] = [];
  for (const a of s.actors) {
    const hero = a.kind === C.K_HERO;
    const foe = isFoe(a.kind) || (props && (a.kind === C.K_PROP || a.kind === C.K_CRAB));
    if (!(team === 0 ? foe : team === 1 ? hero : hero || foe)) continue;
    if (a.st === C.ST_DEAD || a.st === C.ST_FALL || a.hp <= 0) continue;
    if (a.x < s.camX - 30 || a.x > s.camX + C.VIEW_W + 30) continue;
    out.push(a);
  }
  return out;
}

function blast(s: State, x: number, y: number, radius: number, dmg: number, team: number, slot: number, frz = 0): void {
  for (const v of targetsOf(s, team, true)) {
    const dx = v.x - x;
    const dy = (v.y - y) * 2;
    if (dx * dx + dy * dy > radius * radius || v.z > 40) continue;
    if (damage(s, v, dmg, frz && team === 0 ? 1 : 2, dx >= 0 ? 1 : -1, null, v.kind === C.K_HERO ? -1 : slot) && frz) freeze(v, frz);
  }
}

function hazard(s: State, x: number, y: number, look: number, dmg: number, team: number, delay = 55): void {
  const it = newItem(s, C.IT_HAZARD, Math.max(s.camX + 12, Math.min(s.camX + C.VIEW_W - 12, x)), Math.max(2, Math.min(C.DEPTH - 2, y)));
  it.t = delay;
  it.a = look;
  it.b = Math.max(1, Math.round(dmg));
  it.c = team;
}

export function isBarrier(a: Actor): boolean {
  return a.kind === C.K_PROP && a.sub === C.PROP_BARRIER;
}

function physics(s: State, a: Actor): void {
  const prevX = a.x, prevY = a.y;
  a.x += a.vx;
  a.y += a.vy;
  if (a.y < 0) a.y = 0;
  if (a.y > C.DEPTH) a.y = C.DEPTH;
  // Slide along the face we crossed. Landing on a fence never traps a player.
  if (a.z < 17 && !a.thrown && (a.kind === C.K_HERO || (isFoe(a.kind) && a.kind !== C.K_WISP))) {
    for (const wall of s.actors) {
      if (!isBarrier(wall) || Math.abs(wall.x - a.x) >= 16 || Math.abs(wall.y - a.y) >= 10) continue;
      if (Math.abs(prevX - wall.x) >= 16) a.x = wall.x + Math.sign(prevX - wall.x) * 16;
      else if (Math.abs(prevY - wall.y) >= 10) a.y = wall.y + Math.sign(prevY - wall.y) * 10;
      else continue;
      if (isFoe(a.kind) && !wall.flash) damage(s, wall, 1, 0, a.face, null, -1);
    }
  }
  if (a.kind === C.K_HERO || (a.kind === C.K_BOSS && a.hp > 0)) {
    const margin = a.kind === C.K_BOSS ? 54 : 10;
    const lo = s.camX + margin;
    const hi = s.camX + C.VIEW_W - margin;
    if (a.x < lo) a.x = lo;
    if (a.x > hi) a.x = hi;
  }
  if (a.z > 0 || a.vz > 0) {
    a.vz -= C.GRAVITY;
    a.z += a.vz;
    if (a.z <= 0) {
      a.z = 0;
      a.vz = 0;
    }
  }
}

function startAttackHero(a: Actor, p: Player): void {
  p.attacks++;
  a.t = 0;
  a.buf = 0;
  a.atkN = (a.atkN + 1) & 255;
  if (a.mount) a.st = C.ST_MOUNTATK;
  else if (a.run) a.st = C.ST_TACKLE;
  else {
    a.st = C.ST_ATTACK;
    a.combo = 0;
  }
}

function doMagic(s: State, a: Actor, p: Player): void {
  if (p.flasks < 1) return;
  if (p.inp & C.IN_DOWN && !a.mount && s.phase !== C.PH_DUEL) {
    const spell = p.solo?.spell ?? C.QUICK_SPELL[p.cls];
    if (s.items.some(it => it.kind === C.IT_SPELL && it.a === spell && it.own === p.slot)) return;
    const it = newItem(s, C.IT_SPELL, a.x, a.y);
    it.a = spell;
    it.t = C.SPELL_TICKS[spell];
    it.own = p.slot;
    it.vx = a.face;
    p.flasks--;
    a.st = C.ST_CAST;
    a.t = a.run = a.vx = a.vy = 0;
    return;
  }
  const elements = s.practiceSpell && s.practiceSpell<C.OAK_WARD ? s.practiceSpell : (1 << p.cls) | p.rune;
  const power = p.flasks + boonLevel(p, C.BOON_ALCHEMY);
  for (const it of s.items) {
    if (it.kind !== C.IT_RITUAL) continue;
    const dx = it.x - a.x;
    const dy = (it.y - a.y) * 2;
    if (dx * dx + dy * dy > C.RITUAL_RADIUS * C.RITUAL_RADIUS) continue;
    if (it.c & (1 << p.slot)) return;
    it.a |= elements;
    it.b = Math.min(C.MAX_FLASKS, it.b + power);
    it.c |= 1 << p.slot;
    p.flasks = 0;
    p.rune = 0;
    a.st = C.ST_CAST;
    a.t = 0;
    return;
  }
  const it = newItem(s, C.IT_RITUAL, a.x, a.y);
  it.t = C.RITUAL_TICKS;
  it.a = elements;
  it.b = Math.min(C.MAX_FLASKS, power);
  it.c = 1 << p.slot;
  it.own = p.slot;
  p.flasks = 0;
  p.rune = 0;
  if (!a.mount) {
    a.st = C.ST_CAST;
    a.t = 0;
  }
}

// Keep the prompt and the authoritative action in the same priority order.
export function useTarget(s: State, a: Actor): Item | Actor | undefined {
  if (a.mount || s.phase === C.PH_DUEL) return;
  // Nearby loot should not steal the Use button from a mount or mechanism.
  const p = playerOf(s, a.slot);
  return s.actors.find(m => isMount(m.kind) && !m.rider && Math.abs(m.x - a.x) < 28 && Math.abs(m.y - a.y) < 14)
    ?? s.actors.find(v => v.kind === C.K_PROP && (v.hp > 0 || rollingKeg(v)) && Math.abs(v.x - a.x) < 26 && Math.abs(v.y - a.y) < 14 &&
      (v.sub === C.PROP_CANNON || v.sub === C.PROP_BELL || v.sub === C.PROP_KEG ||
       (v.sub === C.PROP_SENTRY && v.face < 0)))
    ?? (p && nearestGear(s, a, p));
}

function useAction(s: State, a: Actor, p: Player): void {
  if (a.mount) {
    dismount(s, a);
    a.t = 0;
    a.vz = 3.4;
    a.z = 0.1;
    a.st = C.ST_AIR;
    return;
  }
  const target = useTarget(s, a);
  if (!target) return;
  if ('own' in target || target.sub === C.PROP_RACK) {
    equip(s, p, target);
  } else if (isMount(target.kind)) {
    saddle(a,target);
  } else if (rollingKeg(target)) {
    returnKeg(target,p.slot);
  } else if (target.sub === C.PROP_SENTRY) {
    target.face = 1;
    target.lastHit = p.slot;
    target.t = traps[target.sub].live + 12;
  } else {
    target.hp = 0;
    target.lastHit = p.slot;
    target.t = 32;
    if (target.sub === C.PROP_CANNON) {
      shoot(s, target, C.PR_SHOT, 55, 0, p.slot, 9);
    } else if (target.sub === C.PROP_BELL) {
      for (const v of s.actors) {
        if (v.kind === C.K_HERO && v.hp > 0) v.hp = Math.min(v.maxHp, v.hp + 25);
      }
    } else {
      target.vx = 3 * a.face;
    }
  }
}

function shoot(s: State, a: Actor, type: number, dmg: number, team: number, slot: number, speed: number, dy = 0): Item {
  const it = newItem(s, C.IT_PROJ, a.x + a.face * 12, Math.max(0, Math.min(C.DEPTH, a.y + dy)));
  it.z = a.z + 16;
  it.vx = a.face * speed;
  it.a = type;
  it.b = Math.max(1, Math.round(dmg));
  it.c = team;
  it.own = slot;
  if (type === C.PR_BOMB) it.vz = 3.6;
  return it;
}

function tapDirection(pressed: number): number {
  return pressed & C.IN_RIGHT ? 1 : pressed & C.IN_LEFT ? -1 : pressed & C.IN_DOWN ? 2 : pressed & C.IN_UP ? -2 : 0;
}

function wantsRoll(a: Actor, pressed: number): boolean {
  if ((a.st !== C.ST_FREE && a.st !== C.ST_CHARGE) || a.mount || a.frz || a.hitstop) return false;
  const tap = tapDirection(pressed);
  return !!(pressed & C.IN_EVADE) || (!(pressed & C.IN_MAGIC) && Math.abs(tap) === 2 && a.tapDir === tap && a.tapT > 1);
}

function leap(a: Actor, p: Player, speed: number): void {
  a.st = C.ST_AIR;
  a.t = a.buf = 0;
  a.vz = speed;
  a.z = .1;
  p.jumps++;
}

function mountedStrike(s: State, a: Actor, p: Player, mount: Actor, dx: number, dy: number): void {
  const ride = steedOf(mount.kind);
  const t = a.t;
  // Keep the committed direction through contact. The hound can turn
  // between puffs and the toad can aim until the tongue leaves its mouth.
  if (mount.kind===C.K_RAM) {
    if (dx===-a.face && t>=4 && a.buf!==C.IN_JUMP) {
      a.st=C.ST_FREE;
      a.vx=a.vy=a.t=a.buf=0;
      return;
    }
    const drive=Math.min(1,t/4,(ride.ticks-t)/7);
    a.vx=a.face*(ride.speed+(4.5-ride.speed)*drive);
    a.vy=dy*1.6;
    strike(s,a,16,ride.reach,2,p.slot,{depth:16});
  } else if (mount.kind===C.K_HOUND) {
    if (dx) a.face=dx;
    a.vx=dx*1.45;
    a.vy=dy*1.08;
    if (ride.hits.some(hit=>hit===t)) {
      a.atkN=(a.atkN+1)&255;
      strike(s,a,7,ride.reach,t===ride.hits.at(-1)?2:1,p.slot,{depth:18,burn:150});
    }
  } else {
    if (dx && (t<=4 || t>=17)) a.face=dx;
    a.vx=dx*(t<5 || t>=16 ? 1.65 : .55);
    a.vy=dy*.95;
    if (t===ride.hits[0]) strike(s,a,13,ride.reach,2,p.slot,{depth:17});
  }
  if (a.buf===C.IN_JUMP && t>=ride.hits[0]) {
    leap(a,p,ride.jump);
  } else if (t>=ride.ticks) {
    a.st=C.ST_FREE;
    a.t=0;
    if (dx) a.face=dx;
    if (a.buf===C.IN_ATTACK) startAttackHero(a,p);
  }
}

function updateHero(s: State, a: Actor, p: Player): void {
  const st = C.HERO[a.sub];
  const inp = p.inp;
  const pressed = inp & ~p.prev;
  const dx = (inp & C.IN_RIGHT ? 1 : 0) - (inp & C.IN_LEFT ? 1 : 0);
  const dy = (inp & C.IN_DOWN ? 1 : 0) - (inp & C.IN_UP ? 1 : 0);
  const quick = 1 + 0.1 * boonLevel(p, C.BOON_SWIFT);
  const mount = byId(s, a.mount);
  if (a.mount && !mount) a.mount = 0;
  a.t++;
  if (a.st !== C.ST_KNEEL) p.kneel = 0;
  const roll = wantsRoll(a, pressed);
  if (a.st === C.ST_CHARGE && (roll || (pressed & (C.IN_JUMP | C.IN_MAGIC)))) {
    a.st = C.ST_FREE;
    a.t = 0;
  }
  // J sends both bits through the existing input protocol. Preserve attack
  // combos and mounted strikes. Down + J deliberately dismounts or kneels.
  const useHeld = (inp & C.IN_USE) && (!(inp & C.IN_ATTACK) || (inp & C.IN_DOWN));
  if (a.tapT > 0) a.tapT--;

  switch (a.st) {
    case C.ST_FREE: {
      if (p.solo) p.solo.jumped = false;
      const tap = tapDirection(pressed);
      if (tap) {
        if (Math.abs(tap) === 1 && a.tapDir === tap && a.tapT > 0 && !mount) a.run = 1;
        a.tapDir = tap;
        a.tapT = 14;
      }
      if (dx === 0) a.run = 0;
      const speed = mount ? steedOf(mount.kind).speed : (a.run ? st.run : st.walk) * quick;
      a.vx = dx * speed;
      a.vy = dy * speed * 0.6;
      if (dx) a.face = dx;
      if (roll) {
        // Commit to the chosen vector. With no direction, retreat while facing
        // the attacker. Keep the last few frames vulnerable to punish spam.
        const side = dx || (!dy ? -a.face : 0);
        const scale = side && dy ? Math.SQRT1_2 : 1;
        a.st = C.ST_ROLL;
        a.t = 0;
        a.vx = side * 3.2 * scale;
        a.vy = dy * 2.7 * scale;
        a.tapT = 0;
        a.run = 0;
      } else if (s.phase === C.PH_DUEL && useHeld && !mount) {
        a.st = C.ST_KNEEL; a.t = 0; a.vx = a.vy = 0;
      } else if (pressed & C.IN_ATTACK && pressed & C.IN_JUMP && !mount) {
        startSpin(a, p);
      } else if (pressed & C.IN_JUMP) {
        leap(a,p,mount ? steedOf(mount.kind).jump : st.jump);
      } else if (pressed & C.IN_USE && s.phase !== C.PH_DUEL &&
        (!(inp & C.IN_ATTACK) || (mount ? useHeld : useTarget(s, a)))) {
        useAction(s, a, p);
      } else if (pressed & C.IN_ATTACK) {
        startAttackHero(a, p);
        if ((a.st as number) === C.ST_ATTACK) a.vx = a.vy = 0;
      } else if (pressed & C.IN_MAGIC) {
        doMagic(s, a, p);
      }
      break;
    }
    case C.ST_ROLL:
      if (hasArt(p,C.CINDERSTEP) && (a.t === 1 || a.t === 10)) {
        const trail = newItem(s,C.IT_MAGMA,a.x,a.y);
        trail.own = p.slot;
        trail.t = 45;
      }
      if (a.t >= C.ROLL_INVULNERABLE) { a.vx *= 0.6; a.vy *= 0.6; }
      if (a.t >= C.ROLL_TICKS) {
        a.st = C.ST_FREE;
        a.vx = a.vy = 0;
      }
      break;
    case C.ST_ATTACK: {
      const sw = swingOf(p);
      const dur = sw.ticks;
      const hitT = C.heroHitTick(dur);
      a.vx = a.t < hitT && sw.kind === 'melee' ? a.face * 0.5 : 0;
      a.vy = 0;
      if (pressed & C.IN_JUMP && a.combo === 0 && a.t <= 4) {
        startSpin(a, p);
        break;
      }
      if (pressed & C.IN_ATTACK) a.buf = 1;
      if (a.t === hitT) {
        const finisher = a.combo === 2;
        const might = 1 + 0.15 * boonLevel(p, C.BOON_MIGHT);
        if (sw.kind === 'fan') {
          for (const spread of [-1, 0, 1]) {
            const feather = shoot(s, a, C.PR_FEATHER, sw.dmg[a.combo] * might * .55, 0, p.slot, 5, spread * 4);
            feather.vz = spread * .75; // fan spreads across the lane, at constant height
          }
        } else if (sw.kind === 'rod' || sw.kind === 'drill') {
          shoot(s, a, sw.kind === 'rod' ? C.PR_SPARK : C.PR_DRILL, sw.dmg[a.combo] * might, 0, p.slot, 6);
        } else if (sw.kind === 'bow') {
          shoot(s, a, C.PR_ARROW, sw.dmg[a.combo] * might, 0, p.slot, 6.5);
          if (finisher) {
            shoot(s, a, C.PR_ARROW, sw.dmg[0] * might, 0, p.slot, 6.5, -12);
            shoot(s, a, C.PR_ARROW, sw.dmg[0] * might, 0, p.slot, 6.5, 12);
          }
        } else if (sw.kind === 'chakram') {
          shoot(s, a, C.PR_CHAKRAM, sw.dmg[0] * might, 0, p.slot, 4.6);
        } else if (sw.kind === 'bomb') {
          shoot(s, a, C.PR_BOMB, sw.dmg[2] * might, 0, p.slot, 2.6);
        } else {
          const holdBack = dx === -a.face;
          let thrown = false;
          if (finisher && holdBack) {
            for (const v of s.actors) {
              if (!isFoe(v.kind) || v.kind === C.K_BOSS || v.kind === C.K_BRUTE || v.mount) continue;
              const d = (v.x - a.x) * a.face;
              if (d < -6 || d > sw.reach || Math.abs(v.y - a.y) > sw.depth || v.z > 26) continue;
              if (damage(s, v, sw.dmg[2], 2, -a.face, a, p.slot)) {
                v.thrown = 1;
                v.atkN = (v.atkN + 1) & 255;
                v.x = a.x - a.face * 10;
                v.vx = -a.face * 3.6;
                v.vz = 5;
                a.face = -a.face;
                thrown = true;
                break;
              }
            }
          }
          if (!thrown) {
            const rime = a.sub === C.CLS_RIME && finisher && !p.wpn;
            strike(s, a, sw.dmg[a.combo], sw.reach, finisher || sw.heavy ? 2 : 1, p.slot,
              { depth: sw.depth, burn: sw.burn, frz: rime ? 50 : 0, hook: sw.kind === 'hook' && !finisher });
          }
        }
        // Keep the weapon's timing through recovery. Switching to a slower
        // default weapon here could trigger a second contact in this swing.
        if (finisher && hasArt(p,C.ECHO_EDGE)) shoot(s,a,C.PR_SPARK,8,0,p.slot,6);
        if (p.uses > 0) p.uses--;
      }
      if (a.t >= dur) {
        if (!p.uses) p.wpn = 0;
        if (a.buf && a.combo < 2) {
          a.combo++;
          a.t = 0;
          a.buf = 0;
          a.atkN = (a.atkN + 1) & 255;
          if (dx) a.face = dx;
        } else {
          // Keep the tap's original hit tick. Only a hold through the end
          // of recovery enters the stance, after queued combos take priority.
          a.st = inp & C.IN_ATTACK ? C.ST_CHARGE : C.ST_FREE;
          a.t = a.buf = 0;
          a.combo = 0;
        }
      }
      break;
    }
    case C.ST_CHARGE:
      if (dx) a.face = dx;
      a.vx = dx * st.walk * .45;
      a.vy = dy * st.walk * .27;
      // Keep the looping stance inside the snapshot's 16-bit clock.
      if (a.t >= C.CHARGE_TICKS+256) a.t -= 256;
      if (!(inp & C.IN_ATTACK)) {
        a.vx = a.vy = 0;
        if (a.t >= C.CHARGE_TICKS) {
          a.st = C.ST_RELEASE;
          a.atkN = (a.atkN+1) & 255;
          p.attacks++;
        } else a.st = C.ST_FREE;
        a.t = 0;
      }
      break;
    case C.ST_RELEASE: {
      const move = C.CHARGED[a.sub];
      a.vx = a.vy = 0;
      if (a.t === C.RELEASE_HIT) strike(s,a,move.dmg,move.reach,2,p.slot,move);
      if (pressed & C.IN_ATTACK) a.buf = 1;
      if (a.t >= C.RELEASE_TICKS) {
        a.st = C.ST_FREE;
        a.t = 0;
        if (a.buf) startAttackHero(a,p);
      }
      break;
    }
    case C.ST_TACKLE:
      a.vx = a.face * st.run * 1.25;
      a.vy = 0;
      strike(s, a, st.dmg[1] + 3, 28, 2, p.slot, { depth: 16 });
      if (a.t >= 22) {
        a.st = C.ST_FREE;
        a.run = 0;
      }
      break;
    case C.ST_AIR:
    case C.ST_AIRATK: {
      const speed = mount ? steedOf(mount.kind).speed : (a.run ? st.run : st.walk) * quick;
      a.vx = dx * speed;
      a.vy = dy * speed * 0.5;
      if (dx && a.st === C.ST_AIR) a.face = dx;
      if (pressed & C.IN_JUMP && p.solo && hasArt(p,C.SKYBOUND) && !p.solo.jumped &&
          !mount && a.st === C.ST_AIR && a.z > 0 && a.z < 65 && a.t > 4) {
        p.solo.jumped = true;
        a.vz = st.jump * .92;
        p.jumps++;
      }
      if (a.st === C.ST_AIR && pressed & C.IN_ATTACK && a.vz !== 0) {
        if (a.t <= 4 && !mount && a.inv === 0) {
          startSpin(a, p);
          break;
        }
        a.st = C.ST_AIRATK;
        a.t = 0;
        a.atkN = (a.atkN + 1) & 255;
        p.attacks++;
      }
      // Catch a jump tapped in the last five ticks of a descent.
      if (mount && (pressed&C.IN_JUMP) && a.vz<=0 && a.z+5*a.vz-15*C.GRAVITY<=0) a.buf=C.IN_JUMP;
      const diving = a.st===C.ST_AIRATK && mount?.kind===C.K_TOAD;
      if (diving && a.z>0) {
        a.vz=Math.min(-5.4,a.vz);
        a.vx*=.6;
      } else if (!diving && a.st === C.ST_AIRATK && a.t < 18) {
        // A running leap turns the air slash into a downward cleave.
        if (a.run) strike(s, a, st.dmg[2] + 5, st.reach - 4, 2, p.slot, { depth: st.depth });
        else strike(s, a, st.dmg[1] + 1, st.reach - 6, 1, p.slot, { depth: st.depth });
      }
      if (a.z <= 0 && a.vz === 0 && (a.t > 1 || mount)) {
        if (diving) strike(s,a,15,STOMP_RADIUS,2,p.slot,{back:STOMP_RADIUS,depth:20});
        if (a.st === C.ST_AIRATK && hasArt(p,C.EARTHSHAKER)) {
          for (const v of targetsOf(s,0)) {
            if (inRadius(a,v,66) && v.z<=26) damage(s,v,10,2,v.x<a.x ? -1 : 1,null,p.slot);
          }
        }
        a.st = C.ST_FREE;
        a.t = 0;
        if (mount && a.buf===C.IN_JUMP) leap(a,p,steedOf(mount.kind).jump);
        else if (mount && pressed&C.IN_ATTACK) startAttackHero(a,p);
      }
      break;
    }
    case C.ST_SPIN:
      a.vx = a.vy = 0;
      if (a.t >= 6 && a.t <= 18) {
        strike(s, a, st.dmg[1], 44, 2, p.slot, { back: 44, depth: 21, frz: hasArt(p,C.COLD_SNAP) ? 58 : 0 });
        if (a.t % 6 === 0) a.face = -a.face;
      }
      if (a.t >= 28) a.st = C.ST_FREE;
      break;
    case C.ST_MOUNTATK:
      if (!mount) a.st = C.ST_FREE;
      else if (a.buf===C.IN_USE) useAction(s,a,p);
      else mountedStrike(s,a,p,mount,dx,dy);
      break;
    case C.ST_CAST:
      a.vx = a.vy = 0;
      if (a.t >= 20) a.st = C.ST_FREE;
      break;
    case C.ST_KNEEL:
      a.vx = a.vy = 0;
      if (s.phase === C.PH_DUEL && useHeld) p.kneel = Math.min(60000, p.kneel + 1);
      else a.st = C.ST_FREE;
      break;
    default:
      updateCommon(s, a);
      return;
  }
  physics(s, a);
}

function startSpin(a: Actor, p: Player): void {
  a.st = C.ST_SPIN;
  a.t = 0;
  a.z = 0;
  a.vz = 0;
  a.atkN = (a.atkN + 1) & 255;
  a.run = 0;
  if (a.hp > 4) a.hp -= 4;
  p.attacks++;
}

/** States every actor shares: hurt, knocked down, getting up, dying, falling. */
function updateCommon(s: State, a: Actor): void {
  switch (a.st) {
    case C.ST_HURT:
      a.vx *= 0.85;
      physics(s, a);
      if (a.t >= (a.kind===C.K_IRONBACK && a.ai ? 66 : 18)) {
        if (a.kind===C.K_IRONBACK) a.ai=0;
        a.st = a.z > 0 ? C.ST_AIR : C.ST_FREE;
        a.vx = 0;
      }
      break;
    case C.ST_DOWN:
      if (a.thrown && a.z > 0) strike(s, a, 10, 14, 2, a.lastHit, { back: 14 });
      physics(s, a);
      if (a.z <= 0 && a.vz === 0) {
        a.vx = 0;
        a.thrown = 0;
        if (a.hp <= 0) {
          a.st = C.ST_DEAD;
          a.t = 0;
        } else if (++a.buf > 34) {
          a.st = C.ST_GETUP;
          a.t = 0;
          a.buf = 0;
        }
      }
      break;
    case C.ST_GETUP:
      if (a.t >= 18) {
        a.st = C.ST_FREE;
        if (a.kind === C.K_HERO) a.inv = 40;
      }
      break;
    case C.ST_FALL:
      a.z -= 3;
      if (a.t >= 36) {
        if (a.kind === C.K_HERO) {
          a.hp -= 25;
          if (a.hp <= 0) {
            a.hp = 0;
            a.st = C.ST_DEAD;
            a.t = 50;
            a.z = -200;
          } else {
            a.x = Math.max(s.camX + 40, a.x - 70);
            let y = C.DEPTH / 2;
            for (let i = 0; i < 6 && inPit(s, a.x, y); i++) a.x -= 30;
            if (inPit(s, a.x, y)) y = C.DEPTH;
            a.y = y;
            a.z = 110;
            a.vx = a.vy = a.vz = 0;
            a.st = C.ST_AIR;
            a.t = 0;
            a.inv = 100;
          }
        } else {
          const p = playerOf(s, a.lastHit);
          if (p && isFoe(a.kind)) p.score += C.FOE[a.kind].score;
          a.hp = 0;
          a.st = C.ST_DEAD;
          a.t = 200;
        }
      }
      break;
    case C.ST_DEAD:
      if (a.t >= 70) removeDead(s, a);
      break;
  }
}

function removeDead(s: State, a: Actor): void {
  const lost = a.z < -50; // fell into a pit or blew itself up: nothing to drop
  if (a.kind === C.K_HERO) {
    const p = playerOf(s, a.slot);
    if (p) {
      p.actor = 0;
      p.wpn = 0;
      if (s.phase !== C.PH_DUEL) {
        if (p.lives > 0) p.lives--;
        if (p.lives > 0) p.respawn = 80;
      }
    }
  } else if (a.kind === C.K_REVENANT) {
    s.revSlain |= 1 << s.stage;
    const n = Math.min(5, s.revs[s.stage].flasks) + 1;
    for (let i = 0; i < n; i++) drop(s, C.IT_FLASK, a.x, a.y);
    drop(s, C.IT_SHARD, a.x, a.y);
    dropRune(s, a.x, a.y);
  } else if (lost) {
    // no loot
  } else if (a.kind === C.K_BOSS) {
    drop(s, C.IT_BREAD, a.x, a.y);
    drop(s, C.IT_BREAD, a.x, a.y);
    dropWeapon(s, a.x, a.y);
  } else if (isFoe(a.kind)) {
    const r = rnd(s);
    if (r < 0.12) drop(s, C.IT_BREAD, a.x, a.y);
    else if (r < 0.19) drop(s, C.IT_FLASK, a.x, a.y);
    else if (r < 0.23) dropRune(s, a.x, a.y);
    else if (r < 0.27) dropWeapon(s, a.x, a.y);
  }
  a.kind = 0;
}

function nearestHero(s: State, a: Actor, preferMounted: boolean): Actor | undefined {
  let best: Actor | undefined;
  let bestD = 1e9;
  for (const h of s.actors) {
    if (h.kind !== C.K_HERO || h.st === C.ST_DEAD || h.st === C.ST_FALL) continue;
    let d = Math.abs(h.x - a.x) + Math.abs(h.y - a.y) * 2;
    if (preferMounted && h.mount) d -= 400;
    if (d < bestD) {
      bestD = d;
      best = h;
    }
  }
  return best;
}

function bossSpecial(s: State, a: Actor, h: Actor, dmg: number): void {
  const heroes = s.actors.filter((v) => v.kind === C.K_HERO && v.hp > 0);
  const dir = h.x >= a.x ? 1 : -1;
  switch (a.sub) {
    case 0:
      for (let i = 1; i <= 4; i++) hazard(s, a.x + dir * i * 46, a.y + (h.y - a.y) * (i / 4), 0, dmg, 1, 30 + i * 10);
      break;
    case 1:
      for (const v of heroes) hazard(s, v.x, v.y, 1, dmg, 1);
      spawnFoe(s, C.K_WISP, 1, 20, 0);
      spawnFoe(s, C.K_WISP, -1, 66, 0);
      break;
    case 2:
      for (const v of heroes) hazard(s, v.x + v.vx * 20, v.y, 2, dmg, 1, 45);
      break;
    case 3:
      for (let i = -3; i <= 3; i++) hazard(s, h.x + i * 44, h.y, 3, dmg, 1, 50 + Math.abs(i) * 8);
      break;
    case C.QUAY:
      // A ship fires across one lane, from the admiral's side of the screen.
      for (let i = 0; i < 9; i++) {
        const x = s.camX + 32 + (dir === 1 ? i : 8-i) * 52;
        hazard(s, x, h.y, C.BROADSIDE, dmg, 1, 42 + i * 7);
      }
      break;
    case C.DUNES: {
      // A wall of light closes over the middle. One outside lane stays open.
      const centre = Math.max(s.camX+116,Math.min(s.camX+C.VIEW_W-116,h.x));
      for (let i=-2; i<=2; i++) {
        hazard(s,centre+i*52,43,C.SUNBEAM,dmg,1,54);
        hazard(s,centre+i*52,h.y<43 ? 16 : 70,C.SUNBEAM,dmg,1,82);
      }
      break;
    }
    case C.MINES: {
      // Two advancing cracks meet at Orun's target.
      const centre = Math.max(s.camX+158,Math.min(s.camX+C.VIEW_W-158,h.x));
      for (const sign of [-1,1]) for (let i=3;i>0;i--)
        hazard(s,centre+sign*48*i,h.y,C.GEODE,dmg,1,82-i*13);
      hazard(s,centre,h.y,C.GEODE,dmg,1,88);
      break;
    }
    case C.ABBEY: {
      // Four petals bloom outwards, then Briar marks the same place again.
      const x=Math.max(s.camX+122,Math.min(s.camX+C.VIEW_W-122,h.x));
      hazard(s,x,43,C.ROSE,dmg,1,44);
      for (const sign of [-1,1]) {
        for (const y of [16,70]) hazard(s,x+sign*55,y,C.ROSE,dmg,1,68);
        hazard(s,x+sign*108,43,C.ROSE,dmg,1,89);
      }
      hazard(s,x,43,C.ROSE,dmg,1,108);
      break;
    }
    case C.OBSERVATORY: {
      // The stars close in on the targeted position, then the centre falls.
      const x = Math.max(s.camX+88, Math.min(s.camX+C.VIEW_W-88, h.x));
      const y = Math.max(34, Math.min(C.DEPTH-34, h.y));
      for (let i = 0; i < 6; i++) {
        const theta = i * Math.PI / 3;
        hazard(s, x + Math.cos(theta)*72, y + Math.sin(theta)*34, C.FALLING_STAR, dmg, 1, 52);
      }
      hazard(s, x, y, C.FALLING_STAR, dmg, 1, 93);
      break;
    }
    default:
      for (const v of heroes) hazard(s, v.x, v.y, 4, dmg, 1);
      for (let i = 0; i < 6; i++) hazard(s, a.x + Math.cos(i) * 70, a.y + Math.sin(i) * 30, 4, dmg, 1, 70);
  }
}

// Special attacks use the same stagger, hitstop, knockdown and cooldown
// rules as other foes. With no available prop the first three fight on foot.
function planRival(s:State, a:Actor, hero:Actor, speed:number):boolean {
  if (a.aiT || a.mount || s.phase!==C.PH_PLAY) return false;
  const onScreen=a.x>s.camX+12 && a.x<s.camX+C.VIEW_W-12;
  if (a.kind===C.K_IRONBACK) {
    if (!onScreen || Math.abs(hero.x-a.x)>IRON_TICKS*IRON_SPEED || Math.abs(hero.y-a.y)>10) return false;
    a.face=hero.x>=a.x ? 1 : -1;
  } else {
    const obj=opportunity(s,a,hero);
    if (!obj) { a.sp=a.ai=0; return false; }
    a.sp=obj.id;
    if (a.kind===C.K_RIMECALLER) {
      if (!onScreen) return false;
      a.face=obj.x>=a.x ? 1 : -1;
    } else {
      const keg=a.kind===C.K_KEGKICKER;
      const side=hero.x>=obj.x ? 1 : -1;
      const dx=obj.x-(keg ? side*20 : 0)-a.x;
      const dy=obj.y-a.y;
      // Give up on a fleeing beast or a prop behind impassable terrain.
      if (++a.ai>205 || inPit(s,a.x+Math.sign(dx)*6,a.y+Math.sign(dy)*4)) {
        a.sp=a.ai=0;
        a.aiT=100;
        return false;
      }
      if (!onScreen || Math.abs(dx)>(keg?4:24) || Math.abs(dy)>7) {
        a.vx=Math.sign(dx)*Math.min(speed,Math.abs(dx));
        a.vy=Math.sign(dy)*Math.min(speed*.6,Math.abs(dy));
        if (dx) a.face=Math.sign(dx);
        return true;
      }
      a.face=keg ? side : Math.sign(obj.x-a.x) || a.face;
    }
  }
  a.st=C.ST_WINDUP;
  a.t=a.ai=a.vx=a.vy=0;
  return true;
}

function finishRival(a:Actor, cooldown:number):void {
  a.st=C.ST_FREE;
  a.t=a.sp=a.ai=a.vx=a.vy=0;
  a.aiT=cooldown;
}

function rivalAttack(s:State, a:Actor, dmg:number):boolean {
  if (a.kind===C.K_IRONBACK) {
    if (a.st===C.ST_WINDUP) {
      if (a.t>=C.FOE[a.kind].windup) {
        a.st=C.ST_TACKLE;
        a.atkN=(a.atkN+1)&255;
        a.t=0;
      }
      return true;
    }
    if (a.st!==C.ST_TACKLE) return false;
    a.vx=a.face*IRON_SPEED;
    // Resolve the obstacle before the body check, so a fence really is cover.
    for (const prop of s.actors) {
      if (prop.kind!==C.K_PROP || prop.hp<=0 || Math.abs(a.y-prop.y)>11) continue;
      const dx=(prop.x-a.x)*a.face;
      if (dx<0 || dx>24) continue;
      if (isBarrier(prop)) {
        prop.hp=0;
        breakProp(s,prop,-1);
        finishRival(a,90);
        a.st=C.ST_HURT;
        a.ai=1;
        a.vx=-a.face*1.7;
        a.flash=6;
        return true;
      }
      if (prop.sub===C.PROP_KEG || prop.sub===C.PROP_CRATE || prop.sub===C.PROP_BARREL)
        damage(s,prop,1,0,a.face,a,-1);
    }
    strike(s,a,dmg,21,2,-1,{depth:11});
    if (a.t>=IRON_TICKS || inPit(s,a.x+a.vx,a.y) ||
        a.x+a.vx<s.camX+14 || a.x+a.vx>s.camX+C.VIEW_W-14) finishRival(a,C.FOE[a.kind].cooldown);
    return true;
  }
  if (!a.sp || (a.st!==C.ST_WINDUP && a.st!==C.ST_ATTACK)) return false;
  const obj=byId(s,a.sp);
  const frost=a.kind===C.K_RIMECALLER;
  if (!obj || !available(a.kind,obj) || (!frost && !inRadius(a,obj,38))) {
    finishRival(a,60);
    if (frost) freeze(a,72);
    return true;
  }
  if (a.st===C.ST_WINDUP) {
    if (a.t>=C.FOE[a.kind].windup) {
      a.st=C.ST_ATTACK;
      a.atkN=(a.atkN+1)&255;
      a.t=0;
    }
    return true;
  }
  if (a.t<C.FOE_HIT_TICK) return true;
  if (frost) {
    const r=frostRadius(a.t);
    for (const v of targetsOf(s,1)) {
      const d=Math.sqrt(distanceSquared(obj,v));
      if (v.z<13 && Math.abs(d-r)<=5 && damage(s,v,dmg,1,v.x<obj.x?-1:1,a,-1)) freeze(v,22);
    }
    if (a.t>=FROST_TICKS) finishRival(a,C.FOE[a.kind].cooldown);
  } else {
    if (a.kind===C.K_BINDER) {
      saddle(a,obj);
      finishRival(a,28);
    } else {
      obj.hp=0;
      obj.ai=1; // An enemy kick stays deflectable until contact.
      obj.t=100;
      obj.vx=a.face*3.1;
    }
    a.sp=0; // Finish the recovery of the normal attack.
  }
  return true;
}

// The same actors and moves as a campaign fight, isolated for local Practice.
export function practiceRival(s:State, kind:number):void {
  const hero=byId(s,s.players[0]?.actor);
  if (!hero || !rivalOf(kind)) return;
  s.practiceFoe=kind;
  s.locked=1;
  s.actors=s.actors.filter(a=>a.kind!==C.K_PROP);
  hero.x=100;
  hero.y=43;
  hero.inv=54;
  const a=spawnFoe(s,kind,1,43,0);
  a.x=390;
  a.aiT=36;
  if (kind===C.K_BINDER) newActor(s,C.K_HOUND,250,43);
  else {
    const obj=newActor(s,C.K_PROP,kind===C.K_KEGKICKER?304:212,43);
    obj.sub=kind===C.K_KEGKICKER ? C.PROP_KEG : kind===C.K_IRONBACK ? C.PROP_BARRIER : C.PROP_CRYSTAL;
    if (isBarrier(obj)) obj.hp=obj.maxHp=3;
  }
}

function updateFoe(s: State, a: Actor): void {
  const base = C.FOE[a.kind];
  const rev = a.kind === C.K_REVENANT ? s.revs[s.stage] : null;
  const mount = byId(s, a.mount);
  if (a.mount && !mount) a.mount = 0;
  const chapter = C.chapter(s.stage);
  let dmg = base.dmg + chapter * .9;
  // Give players the full opening district to learn each tell. Later foes
  // regroup 5–10% sooner, without speeding up a single windup or hit.
  const pace = chapter === 0 || rev ? 1 : 1 - Math.min(.10,.04 + chapter * .01);
  let cooldown = base.cooldown * pace;
  let reach = base.reach;
  let burn = 0;
  if (rev) {
    reach = C.REVENANT_REACH[a.sub];
    if (rev.style === C.STYLE_BERSERKER) { dmg += 4; cooldown *= 0.5; }
    if (rev.style === C.STYLE_POISONER) { burn = 240; cooldown *= 1.6; }
  }
  if (mount) reach = mount.kind === C.K_TOAD ? 84 : mount.kind === C.K_HOUND ? 58 : 30;
  if (mount && mount.kind === C.K_HOUND) burn = 150;
  const ranged = a.kind === C.K_ARCHER || a.kind === C.K_HEXER;
  const wisp = a.kind === C.K_WISP;
  a.t++;
  if (a.buf > 0 && a.st !== C.ST_DOWN) a.buf--;
  const rival=rivalOf(a.kind);
  if (rival && rivalAttack(s,a,dmg)) {
    physics(s,a);
    return;
  }

  switch (a.st) {
    case C.ST_FREE: {
      if (a.aiT > 0) a.aiT--;
      let h = byId(s, a.target);
      if (!h || h.kind !== C.K_HERO || h.st === C.ST_DEAD || (s.tick + a.id) % 30 === 0) {
        h = nearestHero(s, a, rev?.style === C.STYLE_MOUNT_HUNTER);
        a.target = h ? h.id : 0;
      }
      if (!h) {
        a.vx = a.vy = 0;
        break;
      }
      if (rival && planRival(s,a,h,base.speed+chapter*.03)) break;
      const melee = !ranged && !wisp && a.kind !== C.K_BOMBER;
      let rank = 0;
      if (melee) {
        for (const o of s.actors) {
          if (o === a) break;
          if (isFoe(o.kind) && o.target === a.target && o.st <= C.ST_TACKLE && o.kind !== C.K_ARCHER && o.kind !== C.K_HEXER && o.kind !== C.K_WISP) rank++;
        }
      }
      let engage = rank < 2 || a.kind === C.K_BOSS || a.kind === C.K_REVENANT;
      if (burn && rev && a.aiT > 0) engage = false; // poisoners strike, then back away
      const side = a.x < h.x ? -1 : 1;
      const adx = Math.abs(h.x - a.x);
      const ady = Math.abs(h.y - a.y);
      let gx: number;
      let gy: number;
      if (ranged) {
        const want = a.kind === C.K_ARCHER ? 170 : 150;
        gx = Math.max(s.camX + 16, Math.min(s.camX + C.VIEW_W - 16, h.x + side * want));
        gy = a.kind === C.K_ARCHER ? h.y : Math.min(C.DEPTH, Math.max(0, h.y + ((a.id * 29) % 60) - 30));
      } else if (wisp) {
        gx = a.aiT > 0 ? h.x + side * 64 : h.x;
        gy = a.aiT > 0 ? Math.min(C.DEPTH, Math.max(0, h.y + ((a.id * 29) % 50) - 25)) : h.y;
      } else if (a.kind === C.K_BOMBER) {
        gx = h.x;
        gy = h.y;
      } else {
        gx = engage ? h.x + side * (reach - 8) : h.x + side * (72 + (a.id % 3) * 24);
        gy = engage ? h.y : Math.min(C.DEPTH, Math.max(0, h.y + ((a.id * 29) % 50) - 25));
      }
      const speed = mount ? (mount.kind === C.K_HOUND ? 1.9 : 1.6) : base.speed + (rev ? 0 : chapter * 0.03);
      const ex = gx - a.x;
      const ey = gy - a.y;
      a.vx = Math.abs(ex) < speed ? ex : Math.sign(ex) * speed;
      a.vy = Math.abs(ey) < speed * 0.6 ? ey : Math.sign(ey) * speed * 0.6;
      if (!wisp) {
        // Approach around an exposed pit instead of waiting offscreen
        // forever when a ranged enemy's preferred lane ends at the gap.
        if (a.vx && inPit(s, a.x + a.vx * 6, a.y)) {
          a.vx = 0;
          if (a.x < s.camX+24 || a.x > s.camX+C.VIEW_W-24)
            a.vy = Math.sign(C.DEPTH/2-a.y) * speed * .6;
        }
        if (inPit(s, a.x + a.vx * 6, a.y + a.vy * 6)) a.vy = 0;
      }
      a.face = h.x >= a.x ? 1 : -1;
      const ready = a.aiT === 0 && s.phase === C.PH_PLAY;
      const half = a.hp < a.maxHp / 2;
      if (a.kind === C.K_BOSS) a.sp++;
      if (rev && a.combo === 0 && half && rev.flasks > 0) {
        a.combo = 1;
        const it = newItem(s, C.IT_SPELL, a.x, a.y);
        it.a = 1 << a.sub;
        it.b = Math.min(3, rev.flasks);
        it.c = 1;
        it.t = C.SPELL_TICKS[it.a];
        a.st = C.ST_CAST;
        a.t = 0;
      } else if (a.kind === C.K_BOSS && a.combo === 0 && half) {
        a.combo = 1;
        spawnFoe(s, a.sub === C.QUAY ? C.K_RAIDER : a.sub === 3 ? C.K_HEXER : C.K_HUSK, -1, 20, 0);
        spawnFoe(s, a.sub === C.OBSERVATORY ? C.K_HEXER : a.sub >= 2 ? C.K_SHIELD : C.K_HUSK, 1, 66, 1);
        a.vx = a.vy = 0;
        if (a.sub >= C.QUAY) bossSpecial(s, a, h, dmg * .7);
        if (a.sub === 4) {
          const it = newItem(s, C.IT_SPELL, a.x, a.y);
          it.a = C.EL_FLAME;
          it.b = 3;
          it.c = 1;
          it.t = C.SPELL_TICKS[it.a];
        }
        a.st = C.ST_CAST;
        a.t = 0;
      } else if (a.kind === C.K_BOSS && a.sp >= Math.round((half ? 240 : 330) * pace) && s.phase === C.PH_PLAY) {
        a.sp = 0;
        bossSpecial(s, a, h, dmg * 0.7);
        a.st = C.ST_CAST;
        a.t = 0;
      } else if (ranged) {
        const aligned = a.kind === C.K_HEXER ? adx < 260 : ady < 8 && adx < 240 && adx > 40;
        if (ready && aligned && a.x > s.camX + 4 && a.x < s.camX + C.VIEW_W - 4) {
          a.vx = a.vy = 0;
          a.t = 0;
          a.st = C.ST_WINDUP;
        }
      } else if (wisp) {
        if (ready && adx < 14 && ady < 9 && Math.abs(h.z - a.z) < 34) {
          a.atkN = (a.atkN + 1) & 255;
          strike(s, a, dmg, 16, 1, -1, { back: 16 });
          a.aiT = Math.round(cooldown);
        }
      } else if (a.kind === C.K_BOMBER) {
        if (adx < reach && ady < 10 && s.phase === C.PH_PLAY) {
          a.vx = a.vy = 0;
          a.t = 0;
          a.st = C.ST_WINDUP;
        }
      } else if (a.kind!==C.K_IRONBACK && ready && engage && adx <= reach && ady < 9 && h.z < 24) {
        a.vx = a.vy = 0;
        a.t = 0;
        if (mount && mount.kind === C.K_RAM) {
          a.st = C.ST_TACKLE;
          a.atkN = (a.atkN + 1) & 255;
        } else {
          a.st = C.ST_WINDUP;
        }
      } else if (ready && ady < 10 && adx > 70 && adx < 150 && !mount) {
        const dash = a.kind === C.K_RAIDER ? 0.02 : a.kind === C.K_BOSS ? 0.03 : rev ? 0.04 : 0;
        if (dash && rnd(s) < dash) {
          a.st = C.ST_TACKLE;
          a.t = 0;
          a.atkN = (a.atkN + 1) & 255;
        }
      }
      break;
    }
    case C.ST_WINDUP:
      a.vx = a.vy = 0;
      if (a.t >= base.windup) {
        a.st = C.ST_ATTACK;
        a.t = 0;
        a.atkN = (a.atkN + 1) & 255;
      }
      break;
    case C.ST_ATTACK:
      a.vx = a.vy = 0;
      if (a.t === C.FOE_HIT_TICK) {
        const h = byId(s, a.target);
        if (a.kind === C.K_BOSS) {
          strike(s, a, dmg, 58, 2, -1, { back: 58, depth: 22, frz: a.sub === 3 ? 40 : 0 });
        } else if (a.kind === C.K_ARCHER) {
          shoot(s, a, C.PR_ARROW, dmg, 1, -1, 4.2);
        } else if (a.kind === C.K_HEXER) {
          if (h) hazard(s, h.x + h.vx * 12, h.y + h.vy * 12, 5, dmg, 1, 50);
        } else if (a.kind === C.K_BOMBER) {
          blast(s, a.x, a.y, 46, dmg, 2, a.lastHit);
          a.hp = 0;
          a.st = C.ST_DEAD;
          a.t = 64;
          a.z = -60; // spent: no loot, quick removal
          break;
        } else {
          strike(s, a, dmg, reach + 4, base.heavy || !!mount ? 2 : 1, -1, { burn });
        }
      }
      if (a.t >= 22) {
        a.st = C.ST_FREE;
        a.aiT = Math.round(cooldown * (0.7 + rnd(s) * 0.6));
      }
      break;
    case C.ST_TACKLE: {
      const boss = a.kind === C.K_BOSS;
      a.vx = a.face * (boss ? 3.2 : mount ? 3.4 : 2.8);
      a.vy = 0;
      if (inPit(s, a.x + a.vx * 4, a.y)) a.vx = 0;
      strike(s, a, dmg + 2, 22, 2, -1, { depth: boss ? 16 : 11, burn });
      if (a.t >= (boss ? 46 : 28)) {
        a.st = C.ST_FREE;
        a.aiT = Math.round(cooldown);
      }
      break;
    }
    case C.ST_CAST:
      a.vx = a.vy = 0;
      if (a.t >= 30) a.st = C.ST_FREE;
      break;
    case C.ST_AIR:
      if (a.z <= 0) a.st = C.ST_FREE;
      break;
    default:
      updateCommon(s, a);
      return;
  }
  if ((a.st as number) === C.ST_DEAD) return;
  physics(s, a);
  if (wisp) {
    a.vz = 0;
    a.z = 18 + Math.abs(((s.tick + a.id * 7) % 40) - 20) * 0.4;
  }
}

function updateMount(s: State, a: Actor): void {
  a.t++;
  const rider = byId(s, a.rider);
  if (a.rider && (!rider || rider.mount !== a.id)) {
    a.rider = 0;
    a.aiT = 0;
    a.z = 0;
  }
  if (rider && rider.mount === a.id) {
    a.sp = 0;
    a.x = rider.x;
    a.y = rider.y;
    a.z = rider.z;
    a.face = rider.face;
    a.vx = rider.vx;
    a.st = rider.st === C.ST_MOUNTATK || rider.st === C.ST_TACKLE || rider.st === C.ST_ATTACK ? C.ST_MOUNTATK : C.ST_FREE;
    a.flash = rider.flash;
    return;
  }
  if (a.sp>0) {
    a.sp--;
    a.vx = 2.5*a.face;
    a.x += a.vx;
    for (const v of targetsOf(s,0)) {
      if (Math.abs(v.x-a.x)<19 && Math.abs(v.y-a.y)<14 && v.z<20)
        damage(s,v,10,1,a.face,a,-1);
    }
    return;
  }
  if (a.st === C.ST_LEAVE) {
    a.face = -1;
    a.x -= 1.5;
    if (a.x < s.camX - 60) a.kind = 0;
    return;
  }
  a.st = C.ST_FREE;
  a.vx = 0;
  if (++a.aiT > C.MOUNT_IDLE_TICKS) a.st = C.ST_LEAVE;
}

function updateCrab(s: State, a: Actor): void {
  a.t++;
  a.vx = a.combo >= 4 ? -2.6 : -1.25;
  a.vy = ((a.t >> 5) & 1 ? 0.5 : -0.5);
  a.face = -1;
  physics(s, a);
  if (a.x < s.camX - 40) a.kind = 0;
}

function spawnFoe(s: State, kind: number, side: number, depth: number, i: number, mountKind = 0): Actor {
  const x = side > 0 ? s.camX + C.VIEW_W + 26 + i * 16 : s.camX - 26 - i * 16;
  const a = newActor(s, kind, x, depth);
  const n = Math.max(1, s.players.filter((p) => p.conn).length);
  if (kind === C.K_BOSS) {
    // Drop into the arena facing the party, clear of the screen edge.
    a.x = s.camX + (side > 0 ? C.VIEW_W - 78 : 78);
    a.st = C.ST_AIR;
    a.z = 92;
    a.vx = -side * 1.25;
  }
  a.sub = s.stage;
  a.hp = a.maxHp = Math.round(C.FOE[kind].hp * (1 + 0.4 * (n - 1)) * (1 + 0.065 * C.chapter(s.stage)));
  a.face = -side;
  a.aiT = 20 + Math.floor(rnd(s) * 40);
  if (mountKind && kind===C.K_BINDER) {
    // Let both sides race to the beast, starting clear of pits and fences.
    const mx=s.camX+(side>0 ? C.VIEW_W-140 : 140);
    const safe=(y:number)=>!inPit(s,mx,y) && !s.actors.some(v=>isBarrier(v) && inRadius(v,{x:mx,y},28));
    newActor(s,mountKind,mx,[depth,43,18,68].find(safe) ?? 43);
  } else if (mountKind) {
    const m = newActor(s, mountKind, x, depth);
    m.rider = a.id;
    a.mount = m.id;
  }
  return a;
}

function pull(it: Pick<Item, 'x' | 'y'>, v: Actor, force: number): void {
  if (v.kind === C.K_BOSS) force *= 0.4;
  const dx = it.x - v.x;
  const dy = it.y - v.y;
  if (Math.abs(dx) > 220) return;
  v.x += Math.abs(dx) < force ? dx : Math.sign(dx) * force;
  v.y += Math.abs(dy) < force * 0.5 ? dy : Math.sign(dy) * force * 0.5;
}

function warded(s: State, target: Pick<Item, 'x' | 'y'>): boolean {
  return s.items.some(it => it.kind === C.IT_SPELL && it.a === C.OAK_WARD && inRadius(it, target, 62));
}

type Origins = ReadonlyMap<Actor, number> | undefined;

function quickSpell(s: State, it: Item, elapsed: number, origins: Origins): void {
  if (it.a === C.OAK_WARD) return;
  if (it.a === C.IRON_HALO) {
    const caster = byId(s,playerOf(s,it.own)?.actor ?? 0);
    if (!caster?.hp) { it.kind=0; return; }
    it.x=caster.x;
    it.y=caster.y;
    if (elapsed%30===8) {
      for (const v of targetsOf(s,0)) {
        if (inRadius(it,v,56)) damage(s,v,7,1,v.x<it.x ? -1 : 1,null,it.own);
      }
    }
    return;
  }
  if (it.a === C.STARFALL) {
    if (elapsed%30===0) {
      const caster = byId(s,playerOf(s,it.own)?.actor ?? 0) ?? it;
      const target = targetsOf(s,0).sort((a,b)=>distanceSquared(caster,a)-distanceSquared(caster,b))[0];
      if (target) { it.x = target.x; it.y = target.y; }
    }
    if (elapsed%30===18) blast(s,it.x,it.y,52,19,0,it.own);
    return;
  }
  if (it.a === C.THUNDER_GATE) {
    if (elapsed%20===8) {
      for (const v of targetsOf(s,0)) {
        const dist = (v.x-it.x)*it.vx;
        if (dist >= -6 && dist <= 265 && Math.abs(it.y-v.y)<=22 && v.z<48) damage(s,v,12,1,it.vx,null,it.own);
      }
    }
    return;
  }
  if (it.a === C.WINTER_STAR) {
    if (elapsed<36) it.x = Math.min(s.camX+C.VIEW_W-15, Math.max(s.camX+15,it.x+it.vx*3));
    if (elapsed===36) blast(s,it.x,it.y,108,25,0,it.own,115);
    return;
  }
  if (it.a === C.SPRINGWELL) {
    if (elapsed % 30 === 5) {
      for (const a of s.actors) {
        if (a.kind !== C.K_HERO || a.hp <= 0 || !inRadius(it, a, 62)) continue;
        a.hp = Math.min(a.maxHp, a.hp + 7);
        a.burn = a.frz = 0;
      }
    }
    return;
  }
  if (it.a === C.WILDFIRE) {
    if (elapsed % 16 === 8) {
      it.x += it.vx * (elapsed === 8 ? 24 : 54);
      for (const v of targetsOf(s, 0)) {
        if (inRadius(it, v, 48) && damage(s, v, 16, 1, it.vx, null, it.own)) v.burn = 150;
      }
    }
    return;
  }
  if (it.a === C.STORM_KITE) {
    const caster = byId(s, playerOf(s, it.own)?.actor ?? 0);
    if (!caster || !caster.hp) { it.kind = 0; return; }
    it.x = caster.x;
    it.y = caster.y;
    if (elapsed % 36 === 8) {
      const nearest = targetsOf(s, 0).filter(v => inRadius(it, v, 152))
        .sort((a,b) => distanceSquared(it,a) - distanceSquared(it,b))[0];
      if (nearest) {
        const arc = newItem(s, C.IT_ARC, it.x, it.y);
        arc.z = 44;
        arc.vx = nearest.x;
        arc.vz = nearest.y;
        arc.b = Math.round(nearest.z);
        arc.t = 12;
        it.b = 8;
        if (damage(s, nearest, it.b, 1, nearest.x < it.x ? -1 : 1, null, it.own)) arcChain(s, it, nearest);
      }
    }
    return;
  }
  if (it.a === C.MOON_SNARE) {
    if (elapsed === 6 || elapsed === 64) {
      for (const v of targetsOf(s, 0)) {
        if (!inRadius(it, v, 91)) continue;
        const dir = v.x < it.x ? -1 : 1;
        if (elapsed === 6) {
          if (damage(s, v, 4, 0, dir, null, it.own)) freeze(v, 72);
        } else damage(s, v, 16, 2, dir, null, it.own);
      }
    }
    return;
  }
  if (it.a === C.RIME_ORBIT) {
    const caster = byId(s, playerOf(s, it.own)?.actor ?? 0);
    if (!caster || !caster.hp) { it.kind = 0; return; }
    it.x = caster.x;
    it.y = caster.y;
    if (elapsed % 45 !== 10) return;
  }
  if (elapsed < 6) return;
  if (it.a === C.SUNBIRD) it.x += it.vx * 5;
  if (it.a === C.CYCLONE && elapsed < 70) it.x += it.vx * 1.5;
  for (const v of targetsOf(s, 0)) {
    const dir = v.x < it.x ? -1 : 1;
    if (it.a === C.SUNBIRD) {
      if (Math.abs(v.y - it.y) <= 21 && crosses(it.x, it.vx * 5, v.x, origins?.get(v)) &&
          damage(s, v, 19, 1, it.vx, null, it.own)) v.burn = Math.max(v.burn, 120);
    } else if (it.a === C.CYCLONE && inRadius(it, v, 69)) {
      if (it.t > 14) pull(it, v, 2.4);
      if (it.t === 14) damage(s, v, 16, 2, dir, null, it.own);
      else if (it.t > 14 && elapsed % 20 === 0) damage(s, v, 3, 0, dir, null, it.own);
    } else if (it.a === C.RIME_ORBIT && inRadius(it, v, 47)) {
      if (damage(s, v, 5, 1, dir, null, it.own)) freeze(v, 28);
    }
  }
}

function updateSpell(s: State, it: Item, origins: Origins): void {
  const e = C.SPELL_TICKS[it.a] - it.t;
  if (it.a >= C.OAK_WARD) return quickSpell(s, it, e, origins);
  const power = it.b;
  const team = it.c;
  const slot = team === 0 ? it.own : -1;
  const frost = (it.a & C.EL_FROST) !== 0;
  const core = it.a & 7;
  const base = (8 + 5 * power) * (frost && core ? 1.15 : 1);
  const chill = frost ? 90 + power * 12 : 0;
  const ts = targetsOf(s, team);
  const dirOf = (v: Actor): number => (v.x >= it.x ? 1 : -1);
  const hit = (v: Actor, dmg: number, kb: number): boolean => {
    const ok = damage(s, v, dmg, kb, dirOf(v), null, slot);
    if (ok && chill) freeze(v, chill);
    return ok;
  };
  const nearest = (from: { x: number; y: number }, skip: Set<Actor>): Actor | undefined => {
    let best: Actor | undefined;
    let bd = 1e9;
    for (const v of ts) {
      if (skip.has(v)) continue;
      const d = Math.abs(v.x - from.x) + Math.abs(v.y - from.y);
      if (d < bd) { bd = d; best = v; }
    }
    return best;
  };
  const mend = (amount: number): void => {
    for (const a of s.actors) {
      if ((team === 0 ? a.kind === C.K_HERO : isFoe(a.kind)) && a.hp > 0) a.hp = Math.min(a.maxHp, a.hp + amount);
    }
  };
  const impact=C.RITUAL_IMPACT[core];
  switch (core) {
    case 0: // pure frost: spikes freeze everything standing
      if (e === impact) for (const v of ts) if (v.z < 2) hit(v, base * 0.9, 1);
      break;
    case C.EL_STONE:
      if (e === impact) {
        for (const v of ts) {
          // An avalanche also sweeps its victims off the screen edge.
          if (v.z < 2 && hit(v, base, 2) && frost && v.kind !== C.K_BOSS) v.vx = (team === 0 ? 1 : -1) * 4.5;
        }
      }
      break;
    case C.EL_FLAME:
      if (e === impact) {
        if (frost) {
          // Steamburst scalds the other side and mends the casters' side.
          for (const v of ts) damage(s, v, base * 1.2, 2, dirOf(v), null, slot);
          mend(8 + 4 * power);
        } else {
          for (const v of ts) if (hit(v, base * 0.8, 1)) v.burn = 180;
        }
      }
      break;
    case C.EL_STORM:
      if (e === 10 || e === 25 || e === 40) {
        const done = new Set<Actor>();
        for (let i = 0; i <= power; i++) {
          const v = nearest(it, done);
          if (!v) break;
          done.add(v);
          hit(v, base * 0.5, 1);
        }
      }
      break;
    case C.EL_STONE | C.EL_FLAME:
      if (e === impact) {
        const n = 2 + Math.min(power, 4);
        for (let i = 0; i < n; i++) {
          const v = ts.length ? ts[i % ts.length] : null;
          const off = (i - (n - 1) / 2) * 46;
          const m = newItem(s, C.IT_MAGMA, v ? v.x + (i >= ts.length ? off : 0) : it.x + off, v ? v.y : it.y);
          m.t = 300;
          m.a = frost ? 1 : 0; // obsidian pools chill as well as burn
          m.b = power;
          m.c = team;
          m.own = it.own;
        }
        for (const v of ts) if (v.z < 2) hit(v, base * 0.4, 1);
      }
      break;
    case C.EL_STONE | C.EL_STORM:
      if (e < impact) for (const v of ts) pull(it, v, 1.6);
      if (e === impact) {
        for (const v of ts) {
          const dx = v.x - it.x;
          const dy = (v.y - it.y) * 2;
          if (dx * dx + dy * dy < 70 * 70) hit(v, base * 1.3, 2);
        }
      }
      break;
    case C.EL_FLAME | C.EL_STORM:
      if (e % 20 === 10) {
        const done = new Set<Actor>();
        let from: { x: number; y: number } = it;
        for (let i = 0; i < 2 + power; i++) {
          const v = nearest(from, done);
          if (!v) break;
          done.add(v);
          hit(v, 4 + 2 * power, 1);
          from = v;
        }
      }
      break;
    default:
      if (e < impact) for (const v of ts) pull(it, v, 2);
      if (e === impact) {
        for (const v of ts) if (hit(v, base * 2, 2)) v.burn = 180;
        if (frost) mend(20 + 4 * power);
      }
  }
}

// Draw only the actual hops made by the bolt. The short-lived endpoints
// travel in snapshots, so clients never have to guess which target was next.
function arcChain(s: State, it: Item, first: Actor): void {
  let from = first;
  const visited = new Set([first.id]);
  for (let hop = 0; hop < 2; hop++) {
    let next: Actor | undefined, nearest = Infinity;
    for (const v of targetsOf(s, 0)) {
      if (visited.has(v.id) || !inRadius(from, v, 98)) continue;
      const d = Math.abs(v.x - from.x) + 2 * Math.abs(v.y - from.y);
      if (d < nearest) { next = v; nearest = d; }
    }
    if (!next) break;
    const arc = newItem(s, C.IT_ARC, from.x, from.y);
    arc.z = from.z;
    arc.vx = next.x;
    arc.vz = next.y;
    arc.b = Math.round(next.z);
    arc.t = 12;
    damage(s, next, it.b * (hop ? .5 : .75), 1, next.x < from.x ? -1 : 1, null, it.own);
    visited.add(next.id);
    from = next;
  }
}

function updateProjectile(s: State, it: Item, origins: Origins): void {
  it.t++;
  it.x += it.vx;
  const dir = it.vx >= 0 ? 1 : -1;
  if (it.a === C.PR_BOMB) {
    it.vz -= C.GRAVITY * 0.6;
    it.z += it.vz;
    if (it.z <= 0) {
      blast(s, it.x, it.y, it.c === 0 ? 56 : 44, it.b, it.c === 0 ? 0 : 1, it.own);
      it.kind = 0;
    }
    return;
  }
  if (it.a === C.PR_FEATHER) {
    it.y += it.vz;
    if (it.y < 0 || it.y > C.DEPTH || it.t > 52) { it.kind = 0; return; }
  }
  if ((it.a === C.PR_ARROW || it.a === C.PR_ICICLE) && it.c === 1) {
    if (warded(s, it) || s.items.some(v=>v.kind===C.IT_SPELL && v.a===C.IRON_HALO && inRadius(v,it,56))) {
      it.kind = 0; return;
    }
    const cover = s.actors.find(v => isBarrier(v) && Math.abs(v.x - it.x) < 10 && Math.abs(v.y - it.y) < 10);
    if (cover) {
      damage(s, cover, 1, 0, dir, null, -1);
      it.kind = 0;
      return;
    }
  }
  const ts = targetsOf(s, it.c, true);
  // Shots start 12 pixels out at the hand. Cover the space from the
  // hero's body to the first simulated position, even when facing left.
  const heroShot = it.c === 0 && it.a !== C.PR_ICICLE && it.a !== C.PR_SHOT;
  const sweep = it.vx + (heroShot && it.t === 1 ? dir * 16 : 0);
  if (it.a === C.PR_SHOT || it.a === C.PR_DRILL) {
    // Sweep the lane once, independent of how many actors overlap one another.
    const drill = it.a === C.PR_DRILL;
    for (const v of ts) {
      if (!crosses(it.x, sweep, v.x, origins?.get(v)) || Math.abs(v.y - it.y) > (drill ? 15 : 19) || v.z > 34) continue;
      if (damage(s, v, it.b, drill ? 1 : 2, dir, null, it.own) && drill) freeze(v, 38);
    }
    if (it.x < s.camX - 30 || it.x > s.camX + C.VIEW_W + 30) it.kind = 0;
    return;
  }
  if (it.a === C.PR_CHAKRAM) {
    if (it.t === 30) it.vx = -it.vx;
    if (it.t === 1 || it.t % 6 === 0) {
      for (const v of ts) {
        const contact = it.t === 1 ? crosses(it.x + dir*5, sweep + dir*5, v.x) : Math.abs(v.x - it.x) < 18;
        if (contact && Math.abs(v.y - it.y) < 16 && Math.abs(v.z + 16 - it.z) < 30) {
          if (damage(s, v, it.b, 1, dir, null, it.own)) freeze(v, 35);
        }
      }
    }
    if (it.t > 60) it.kind = 0;
    return;
  }
  for (const v of ts) {
    const contact = Math.abs(v.x - it.x) < 9 || (heroShot && it.t === 1 && crosses(it.x, sweep, v.x));
    if (contact && Math.abs(v.y - it.y) < (heroShot ? 14 : 9) && Math.abs(v.z + 16 - it.z) < 28) {
      if (damage(s, v, it.b, 1, dir, null, it.own)) {
        if (it.a === C.PR_FEATHER) v.burn = Math.max(v.burn, 60);
        if (it.a === C.PR_ICICLE) freeze(v, 24);
        if (it.a === C.PR_SPARK) arcChain(s, it, v);
        it.kind = 0;
        return;
      }
    }
  }
  if (it.t > (heroShot ? 96 : 80) || it.x < s.camX - 40 || it.x > s.camX + C.VIEW_W + 40) it.kind = 0;
}

// Flying and rolling encounters never hold the wave gate. The approach
// direction, cargo and lane all come from the run seed, not the loot RNG.
function launchSortie(s:State,boss:boolean):void {
  if (boss && !s.rescued) return;
  const roll=Ops.routeRoll(s.route,s.stage,10+s.wave);
  const type=boss ? Ops.RAID : Ops.sortie(s.route,s.stage,s.wave);
  const dir=roll&1 ? 1 : -1;
  const lanes=[17,43,69].filter(y=>!C.STAGES[s.stage].pits.some(([l,r,top,bottom])=>
    r>=s.camX && l<=s.camX+C.VIEW_W && y>=top && y<=bottom));
  const lane=lanes[(roll>>>1)%lanes.length] ?? 43;
  const it=newItem(s,C.IT_SORTIE,s.camX+Ops.flightX(0,dir),lane);
  if (type===Ops.RAID || type===Ops.MAIL) {
    it.vz=lane;
    it.y=65;
  }
  it.a=type;
  it.b=type===Ops.STAMPEDE ? [C.K_RAM,C.K_HOUND,C.K_TOAD][(roll>>>8)%3] :
    1+((roll>>>10)%(C.WEAPONS.length-1));
  it.c=Math.min(3,s.rescued);
  it.vx=dir;
  if (type===Ops.MORTAR || type===Ops.PAYROLL) {
    const crawler=newActor(s,C.K_PROP,s.camX+(dir>0 ? -48 : C.VIEW_W+48),lane);
    crawler.sub=type===Ops.MORTAR ? C.PROP_MORTAR : C.PROP_PAYROLL;
    crawler.hp=crawler.maxHp=type===Ops.MORTAR ? 4 : 3;
    crawler.face=dir;
  }
}

function updateCrawler(s:State,a:Actor) {
  const gun=a.sub===C.PROP_MORTAR;
  a.t++;
  if (a.hp<=0) {
    if (a.t===1 && gun) {
      for (const v of targetsOf(s,0)) if (inRadius(a,v,77)) damage(s,v,32,2,v.x<a.x?-1:1,null,a.lastHit);
    }
    if (a.t>34) a.kind=0;
    return;
  }
  if (gun && Ops.GUN_TICKS.includes(a.t) && s.locked && s.phase===C.PH_PLAY) {
    const target=nearestHero(s,a,false);
    if (target) hazard(s,target.x,target.y,0,7,1,65);
  }
  const moving=!gun || a.t<78 || a.t>213;
  a.vx=moving ? a.face*(gun ? 2.5 : 2) : 0;
  a.x+=a.vx;
  if (a.x<s.camX-70 || a.x>s.camX+C.VIEW_W+70 || a.t>420) a.kind=0;
}

function updateSortie(s:State,it:Item) {
  const t=++it.t;
  if (t>Ops.FLY_TICKS) { it.kind=0; return; }
  if (it.a===Ops.STAMPEDE && (t===30 || t===68 || t===106)) {
    const m=newActor(s,it.b,s.camX+(it.vx>0 ? -20 : C.VIEW_W+20),it.y);
    m.sp=t===30 ? 150 : t===68 ? 105 : 60;
    m.face=it.vx;
    return;
  }
  if (it.a!==Ops.RAID && it.a!==Ops.MAIL) return;
  it.x=s.camX+Ops.flightX(t,it.vx);
  it.z=Ops.flightHeight(t);
  const bombs=it.a===Ops.RAID;
  const count=bombs ? 2+it.c : 2+Number(it.c>0);
  const index=(t-51)/Math.floor(92/(count-1));
  if (!Number.isInteger(index) || index<0 || index>=count) return;
  const target=bombs ? targetsOf(s,0).sort((a,b)=>Math.abs(a.x-it.x)-Math.abs(b.x-it.x))[0] : undefined;
  if (bombs && !target) return;
  const cargo=newItem(s,C.IT_AIRDROP,target?.x ?? it.x,target?.y ?? it.vz);
  cargo.a=bombs ? 0 : [C.IT_FLASK,C.IT_WEAPON,C.IT_RUNE][index];
  cargo.b=index===1 ? it.b : 1<<(it.b%4);
  cargo.t=bombs ? Ops.SHELL_TIME : Ops.AIR_TIME;
  cargo.z=it.z;
  cargo.vx=it.x-cargo.x;
  cargo.vz=it.y-cargo.y;
}

function updateItems(s: State, origins: Origins): void {
  for (const it of s.items) {
    switch (it.kind) {
      case C.IT_SORTIE:
        updateSortie(s,it);
        break;
      case C.IT_AIRDROP:
        if (--it.t<=0) {
          if (it.a) {
            // A parachute sets its load down gently, without the random
            // throw of a broken crate or a second trip through the air.
            newItem(s,it.a,it.x,it.y).a=it.b;
          } else {
            for (const v of targetsOf(s,0)) if (inRadius(it,v,58)) damage(s,v,12,1,v.x<it.x?-1:1,null,-1);
          }
          it.kind=0;
        }
        break;
      case C.IT_ARC:
        if (--it.t <= 0) it.kind = 0;
        break;
      case C.IT_FLANK:
        if (--it.t <= 0) {
          spawnFoe(s, it.a, it.vx, it.y, 0, it.b);
          it.kind = 0;
        }
        break;
      case C.IT_FLASK:
      case C.IT_BREAD:
      case C.IT_SHARD:
      case C.IT_RUNE:
      case C.IT_WEAPON:
        it.t++;
        if (it.z > 0 || it.vz > 0) {
          it.x += it.vx;
          it.vz -= C.GRAVITY;
          it.z += it.vz;
          if (it.z <= 0) { it.z = 0; it.vz = 0; it.vx = 0; }
        }
        if (it.x < s.camX + 12) it.x = s.camX + 12;
        if (it.x > s.camX + C.VIEW_W - 12) it.x = s.camX + C.VIEW_W - 12;
        if (it.kind !== C.IT_SHARD && it.t > 1200) it.kind = 0;
        break;
      case C.IT_RITUAL:
        if (--it.t <= 0) {
          it.kind = C.IT_SPELL;
          it.t = C.SPELL_TICKS[it.a];
          it.c = 0;
        }
        break;
      case C.IT_SPELL:
        updateSpell(s, it, origins);
        if (--it.t <= 0) it.kind = 0;
        break;
      case C.IT_MAGMA:
        if (it.t % 15 === 0) {
          for (const v of targetsOf(s, it.c)) {
            const dx = v.x - it.x;
            const dy = (v.y - it.y) * 2;
            if (v.z < 2 && dx * dx + dy * dy < 26 * 26) {
              if (damage(s, v, 3 + it.b, 0, 1, null, it.c === 0 ? it.own : -1)) {
                v.burn = Math.max(v.burn, 90);
                if (it.a) freeze(v, 20);
              }
            }
          }
        }
        if (--it.t <= 0) it.kind = 0;
        break;
      case C.IT_PROJ:
        updateProjectile(s, it, origins);
        break;
      case C.IT_HAZARD:
        if (--it.t <= 0) {
          blast(s, it.x, it.y, 26, it.b, it.c, -1, it.a === 3 ? 60 : 0);
          it.kind = 0;
        }
        break;
    }
  }
}

function endRun(s: State, ending: number, winner: number): void {
  s.phase = C.PH_END;
  s.phaseT = 0;
  s.ending = ending;
  s.winner = winner;
  for (const p of s.players) {
    if (ending === C.END_PACT && p.shards > 0) p.score += 5000;
    if (ending === C.END_FELLOWSHIP) p.score += 2000;
    if (ending === C.END_USURPER && p.slot === winner) p.score += 4000;
  }
}

function applyBoon(s: State, p: Player, boon: number): void {
  const level = boonLevel(p, boon);
  if (level < C.BOON_MAX) {
    const shift = boon * 2;
    p.boons = ((p.boons & ~(3 << shift)) | ((level + 1) << shift)) >>> 0;
  }
  p.picked = 1;
  const a = byId(s, p.actor);
  if (boon === C.BOON_VIGOR && a) {
    a.maxHp += 20;
    a.hp = a.maxHp;
  }
  if (boon === C.BOON_LIFE) p.lives = Math.min(9, p.lives + 1);
}

function offerBoons(s: State): void {
  s.phase = C.PH_BOON;
  s.phaseT = 0;
  for (const p of s.players) {
    if (!p.conn) continue;
    const pool: number[] = [];
    for (let i = 0; i < C.BOON_COUNT; i++) if (boonLevel(p, i) < C.BOON_MAX) pool.push(i);
    let opt = 0;
    for (let k = 0; k < 3; k++) {
      const i = Math.floor(rnd(s) * pool.length);
      opt |= (pool.splice(i, 1)[0] ?? 0) << (k * 5);
    }
    p.opt = opt;
    p.pick = 1;
    p.picked = 0;
  }
}

export function boonOption(p: Player, k: number): number {
  return (p.opt >> (k * 5)) & 31;
}

function stepBoons(s: State): void {
  s.phaseT++;
  let waiting = false;
  for (const p of s.players) {
    if (!p.conn || p.picked) continue;
    const pressed = p.inp & ~p.prev;
    if (pressed & C.IN_LEFT && p.pick > 0) p.pick--;
    if (pressed & C.IN_RIGHT && p.pick < 2) p.pick++;
    if ((pressed & (C.IN_ATTACK | C.IN_JUMP | C.IN_MAGIC) && s.phaseT > 30) || s.phaseT >= C.BOON_TICKS) {
      applyBoon(s, p, boonOption(p, p.pick));
    } else {
      waiting = true;
    }
  }
  if (!waiting) nextStage(s);
}

function nextStage(s: State): void {
  const next = C.followingStage(s.stage);
  if (next === undefined) return;
  s.stage = next;
  s.wave = 0;
  s.locked = 0;
  s.camX = 0;
  s.hazT = 0;
  s.phase = C.PH_PLAY;
  s.phaseT = 0;
  s.items = s.items.filter((it) => it.kind === C.IT_SHARD);
  for (const a of s.actors) {
    if (a.kind !== C.K_HERO) {
      a.kind = 0;
      continue;
    }
    a.mount = 0;
    a.x = 70 + a.slot * 26;
    a.y = 18 + a.slot * 17;
    a.z = 0;
    a.vx = a.vy = a.vz = 0;
    a.st = C.ST_FREE;
    a.frz = a.burn = 0;
    a.hp = Math.min(a.maxHp, a.hp + Math.round(a.maxHp * 0.3));
  }
  s.actors = s.actors.filter((a) => a.kind !== 0);
  for (const it of s.items) {
    it.x = 120;
    it.z = 0;
  }
  for (const p of s.players) {
    if (!p.conn) continue;
    p.flasks = Math.min(C.MAX_FLASKS, p.flasks + boonLevel(p, C.BOON_ALCHEMY));
    if (!p.actor) {
      if (p.lives === 0) p.lives = 1;
      p.respawn = 1;
    }
  }
  spawnProps(s);
}

function director(s: State): void {
  const stage = C.STAGES[s.stage];
  if (s.phase === C.PH_PLAY) {
    const wave = stage.waves[s.wave];
    if (!s.locked) {
      if (wave && s.camX + C.VIEW_W >= wave.x - 1) {
        s.locked = 1;
        launchSortie(s,s.wave===stage.waves.length-1);
        wave.foes.forEach(([kind, side, depth, mountKind], i) => spawnFoe(s, kind, side, depth, i, mountKind ?? 0));
        if (wave.flank) {
          const [delay, ...flank] = wave.flank;
          const mirror = rnd(s) < .5 ? 1 : -1;
          flank.forEach(([kind, side, y, mount], i) => {
            const dir = side * mirror;
            const cue = newItem(s, C.IT_FLANK, s.camX + (dir > 0 ? C.VIEW_W - 12 : 12), y);
            cue.t = delay + 18 * i;
            cue.a = kind;
            cue.b = mount ?? 0;
            cue.vx = dir;
          });
        }
        const rev = s.revs[s.stage];
        if (s.wave === C.revenantWave(s.stage) && rev.cls && !(s.revSlain & (1 << s.stage))) {
          const hunter = rev.style === C.STYLE_MOUNT_HUNTER;
          const r = spawnFoe(s, C.K_REVENANT, 1, C.DEPTH / 2, 5, hunter ? C.K_RAM : 0);
          r.sub = (rev.cls - 1) % C.CLASS_COUNT;
        }
      }
    } else if (!s.actors.some((a) => isFoe(a.kind)) && !s.items.some(it => it.kind === C.IT_FLANK)) {
      s.locked = 0;
      if (wave.crab) {
        const crab = newActor(s, C.K_CRAB, s.camX + C.VIEW_W + 20, C.DEPTH / 2);
        crab.hp = crab.maxHp = 99;
      }
      s.wave++;
      if (s.practiceFoe || s.wave >= stage.waves.length) {
        s.phase = C.PH_CLEAR;
        s.phaseT = 0;
      }
    } else if (!s.practiceFoe && stage.hazard && ++s.hazT >= stage.hazard.every) {
      // The stage itself strikes: telegraphed blasts near a random hero, dangerous to everyone.
      s.hazT = 0;
      const heroes = s.actors.filter((a) => a.kind === C.K_HERO && a.hp > 0);
      if (heroes.length) {
        const h = heroes[Math.floor(rnd(s) * heroes.length)];
        // Distinct patterns leave an escape lane. Keep edge markers apart
        // so a clamped pattern cannot stack several blasts on a corner.
        const x = Math.max(s.camX + 80, Math.min(s.camX + C.VIEW_W - 80, h.x));
        const y = Math.max(19, Math.min(C.DEPTH - 19, h.y));
        const look = C.STAGE_HAZARD[s.stage];
        const mark = (dx: number, dy: number, delay: number) =>
          hazard(s, x + dx, y + dy, look, stage.hazard!.dmg, 2, delay);
        if (s.stage === 1) {
          mark(-31, -8, 62); mark(31, 8, 86);
        } else if (s.stage === 2) {
          const dir = h.face;
          for (let i = -1; i <= 1; i++) mark(i * 52 * dir, i * 16, 68 + i * 15);
        } else if (s.stage === 3) {
          for (const dx of [-60, 60]) mark(dx, 0, 60);
          mark(0, 0, 90);
        } else if (s.stage === C.DUNES) {
          mark(-62,0,45); mark(0,0,62); mark(62,0,79);
        } else if (s.stage === C.MINES) {
          mark(-60,-16,48); mark(60,16,48); mark(0,0,80);
        } else if (s.stage === C.ABBEY) {
          mark(0,0,52);
          for (const side of [-1,1]) {
            mark(48*side,17,81); mark(48*side,-17,81);
          }
        } else if (s.stage === C.QUAY) {
          for (let i = -1; i <= 1; i++) mark(i * 62, 0, 70 + i * 17);
        } else if (s.stage === C.OBSERVATORY) {
          for (const side of [-1, 1]) mark(56 * side, -18, 54);
          mark(0, 18, 72);
          mark(0, -18, 96);
        } else {
          for (const side of [-1, 1]) {
            mark(48 * side, 0, 54);
            mark(0, 17 * side, 84);
          }
        }
      }
    }
  } else if (s.phase === C.PH_CLEAR) {
    if (++s.phaseT >= 240) {
      if (C.followingStage(s.stage) !== undefined) {
        offerBoons(s);
      } else {
        const holders = s.players.filter((p) => p.conn && p.shards > 0 && p.actor);
        if (holders.length >= 2) {
          s.phase = C.PH_DUEL;
          s.phaseT = 0;
          for (const p of s.players) p.duelDmg = 0;
          for (const a of s.actors) if (a.kind === C.K_HERO && a.mount) dismount(s, a);
        } else {
          endRun(s, C.END_FELLOWSHIP, 255);
        }
      }
    }
  } else if (s.phase === C.PH_DUEL) {
    s.phaseT++;
    const holders = s.players.filter((p) => p.conn && p.shards > 0);
    const standing = holders.filter((p) => {
      const a = byId(s, p.actor);
      return a && a.hp > 0;
    });
    const top = (): number => holders.reduce((b, p) => (p.duelDmg > b.duelDmg ? p : b), holders[0]).slot;
    if (standing.length >= 2 && standing.every((p) => p.kneel >= C.KNEEL_TICKS)) {
      endRun(s, C.END_PACT, 255);
    } else if (standing.length <= 1) {
      endRun(s, C.END_USURPER, standing.length ? standing[0].slot : holders.length ? top() : 255);
    } else if (s.phaseT >= C.DUEL_TICKS) {
      if (holders.some((p) => p.duelDmg > 0)) endRun(s, C.END_USURPER, top());
      else endRun(s, C.END_FELLOWSHIP, 255);
    }
  }

  if (s.practiceFoe) return;
  // Camera only scrolls forward, and never past the next wave's gate.
  if (s.phase <= C.PH_CLEAR) {
    let sum = 0;
    let n = 0;
    for (const a of s.actors) {
      if (a.kind === C.K_HERO && a.st !== C.ST_DEAD) { sum += a.x; n++; }
    }
    if (n) {
      const gate = (stage.waves[s.wave]?.x ?? stage.len) - C.VIEW_W;
      const want = Math.min(gate, sum / n - C.VIEW_W / 2);
      if (want > s.camX) {
        const previous = s.camX;
        s.camX = Math.min(want, s.camX + 2.5);
        spawnProps(s, previous);
      }
    }
  }
}

export function step(s: State): void {
  s.tick = (s.tick + 1) >>> 0;
  if (s.phase === C.PH_WIPE || s.phase === C.PH_END) {
    s.phaseT = Math.min(60000, s.phaseT + 1);
    for (const p of s.players) p.prev = p.inp;
    return;
  }
  if (s.phase === C.PH_BOON) {
    stepBoons(s);
    for (const p of s.players) p.prev = p.inp;
    return;
  }

  for (const p of s.players) {
    if (p.conn && !p.actor && p.respawn > 0 && --p.respawn === 0 && p.lives > 0) spawnHero(s, p);
    if (p.chainT > 0 && --p.chainT === 0) p.chain = 0;
    // Resolve hero protection before any enemies or traps can deal damage.
    // Spawn order must not decide whether the first or last frame is safe.
    const hero = byId(s, p.actor);
    if (hero) {
      if (hero.inv > 0) hero.inv--;
      if (wantsRoll(hero, p.inp & ~p.prev)) hero.inv = Math.max(hero.inv, C.ROLL_INVULNERABLE);
      // Capture taps even on hitstop frames. Use the existing snapshot byte
      // only while mounted so the next action survives reconciliation.
      if (hero.mount && hero.st===C.ST_MOUNTATK && !hero.frz) {
        const mount=byId(s,hero.mount);
        const pressed=p.inp & ~p.prev;
        if ((pressed&C.IN_USE) && !(p.inp&C.IN_ATTACK)) hero.buf=C.IN_USE;
        else if (pressed&C.IN_JUMP) hero.buf=C.IN_JUMP;
        else if (!hero.buf && mount && (pressed&C.IN_ATTACK) && hero.t>=steedOf(mount.kind).ticks-FOLLOW_UP)
          hero.buf=C.IN_ATTACK;
      }
    }
  }

  // Compare both ends of a moving target's path against the projectile's
  // sweep. Only piercing attacks need the pre-movement positions.
  const sweep = s.items.some(it => it.kind === C.IT_SPELL && it.a === C.SUNBIRD ||
    it.kind === C.IT_PROJ && (it.a === C.PR_DRILL || it.a === C.PR_SHOT));
  const origins = sweep ? new Map<Actor, number>() : undefined;
  if (origins) for (const a of s.actors) origins.set(a, a.x);
  const n = s.actors.length;
  for (let i = 0; i < n; i++) {
    const a = s.actors[i];
    if (a.kind === 0) continue;
    if (a.flash > 0) a.flash--;
    if (a.kind === C.K_PROP) { updateProp(s, a); continue; }
    if (a.kind !== C.K_HERO && a.inv > 0) a.inv--;
    if (a.hitstop > 0) {
      a.hitstop--;
      continue;
    }
    if (a.burn > 0 && --a.burn % 30 === 0 && a.hp > 0) {
      damage(s, a, 2, 0, a.face, null, a.kind === C.K_HERO ? -1 : a.lastHit);
    }
    if (a.frz > 0 && a.hp > 0 && a.st !== C.ST_DOWN && a.st !== C.ST_FALL) {
      a.frz--;
      continue;
    }
    if (a.kind === C.K_HERO) {
      const p = playerOf(s, a.slot);
      if (p) updateHero(s, a, p);
    } else if (isFoe(a.kind)) {
      updateFoe(s, a);
    } else if (isMount(a.kind)) {
      updateMount(s, a);
    } else {
      updateCrab(s, a);
    }
    if (
      a.kind !== 0 && !isMount(a.kind) && a.kind !== C.K_CRAB && a.z <= 0 && a.z > -1 &&
      a.st !== C.ST_FALL && a.st !== C.ST_DEAD && inPit(s, a.x, a.y)
    ) {
      if (a.mount) dismount(s, a);
      a.st = C.ST_FALL;
      a.t = 0;
      a.vx = a.vy = a.vz = 0;
      a.run = 0;
    }
  }
  // Mounts follow their riders after everyone has moved.
  for (const a of s.actors) {
    if (isMount(a.kind) && a.rider) {
      const r = byId(s, a.rider);
      if (r && r.mount === a.id) { a.x = r.x; a.y = r.y; a.z = r.z; a.face = r.face; }
    }
  }

  collectNearby(s);
  updateItems(s, origins);
  director(s);

  for (const p of s.players) {
    p.prev = p.inp;
    if (p.wpn && !p.uses && byId(s, p.actor)?.st !== C.ST_ATTACK) p.wpn = 0;
  }
  s.actors = s.actors.filter((a) => a.kind !== 0);
  s.items = s.items.filter((it) => it.kind !== 0);

  if (s.phase <= C.PH_CLEAR) {
    const live = s.players.filter((p) => p.conn);
    if (live.length && live.every((p) => !p.actor && p.lives === 0)) {
      s.phase = C.PH_WIPE;
      s.phaseT = 0;
    }
  }
}
