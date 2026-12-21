import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as C from '../shared/constants.ts';
import { addPlayer, byId, createState, step, swingOf, useTarget } from '../shared/simulation.ts';
import { decodeState, encodeState } from '../shared/protocol.ts';

function arena(cls = 0) {
  const s = createState(11);
  addPlayer(s, 0, cls);
  const p = s.players[0];
  const hero = byId(s, p.actor)!;
  Object.assign(hero, { x: 200, y: 43, z: 0, st: C.ST_FREE, inv: 0 });
  s.actors = [hero];
  function drop(kind: number, x: number, y: number, a = 0) {
    const it = { id: s.nextId++, kind, x: hero.x+x, y: hero.y+y, z: 0, t: 30, vx: 0, vz: 0, a, b: 0, c: 0, own: -1 };
    s.items.push(it);
    return it;
  }
  function foe(x: number, y: number) {
    const target = { ...hero, id: s.nextId++, kind: C.K_HUSK, slot: -1, x: hero.x+x, y: hero.y+y, aiT: 200, hitstop: 2 };
    s.actors.push(target);
    return target;
  }
  return { s, hero, p, drop, foe };
}

test('wide pickups cover both sides and adjacent lanes without reaching across the room', () => {
  const {s, hero, p, drop} = arena();
  hero.hp -= 20;
  drop(C.IT_WEAPON, -43, 0, 4);
  drop(C.IT_BREAD, 0, -21);
  drop(C.IT_FLASK, 30, 15);
  drop(C.IT_RUNE, 15, 20, C.EL_FLAME);
  const far = [drop(C.IT_FLASK, 45, 0), drop(C.IT_FLASK, 0, 23), drop(C.IT_FLASK, 40, 20),
    drop(C.IT_SHARD, 20, 0)];
  step(s);
  assert.equal(p.wpn, 4);
  assert.equal(p.uses, C.WEAPONS[4].uses);
  assert.equal(hero.hp, hero.maxHp);
  assert.equal(p.flasks, 2);
  assert.equal(p.rune, C.EL_FLAME);
  assert.equal(p.shards, 0);
  assert.equal(p.score, 200);
  assert.deepEqual(s.items, far);
});

test('pickups skip full supplies, duplicate elements, rising drops and airborne heroes', () => {
  const {s, hero, p, drop} = arena();
  p.flasks = C.MAX_FLASKS;
  p.rune = C.EL_STORM;
  drop(C.IT_BREAD, 0, 0);
  drop(C.IT_FLASK, 0, 0);
  drop(C.IT_RUNE, 0, 0, C.EL_STONE);
  drop(C.IT_RUNE, 0, 0, C.EL_STORM);
  const weapon = drop(C.IT_WEAPON, 10, 0, 3);
  weapon.vz = 3;
  step(s);
  assert.equal(p.score, 0);
  assert.equal(useTarget(s,hero), undefined);
  hero.z = 40;
  hero.st = C.ST_AIR;
  weapon.z = weapon.vz = 0;
  step(s);
  assert.equal(s.items.length, 5);
  assert.equal(p.wpn, 0);
});

test('the closest weapon equips first, duplicates refill and different gear requires Use', () => {
  const {s, hero, p, drop} = arena();
  const rod = drop(C.IT_WEAPON, 34, 8, 9);
  drop(C.IT_WEAPON, -21, 0, 8);
  step(s);
  assert.equal(p.wpn, 8);
  const extra = drop(C.IT_WEAPON, 10, 0, 8);
  step(s);
  assert.ok(s.items.includes(extra));
  assert.equal(useTarget(s,hero), rod);
  p.uses = 3;
  step(s);
  assert.equal(p.uses, C.WEAPONS[8].uses);
  assert.deepEqual(s.items, [rod]);
  p.inp = C.IN_USE;
  step(s);
  assert.equal(p.wpn, 9);
  assert.equal(p.score, 150);
  assert.equal(s.items.length, 0);
});

test('nearby weapons wait for attack recovery and cannot change a strike mid-swing', () => {
  const {s, p, drop} = arena();
  drop(C.IT_WEAPON, 28, 0, 4);
  p.inp = C.IN_ATTACK;
  step(s);
  p.inp = 0;
  for (let i=1; i<C.HERO[0].atkTicks; i++) {
    step(s);
    assert.equal(p.wpn, 0);
    assert.ok(!s.items.some(it => it.kind === C.IT_PROJ));
  }
  step(s);
  assert.equal(p.wpn, 4);
});

test('co-op awards each drop to the nearest eligible teammate, including after a snapshot', () => {
  const {s, hero, drop} = arena();
  addPlayer(s, 1, 1);
  const ally = byId(s,s.players[1].actor)!;
  Object.assign(ally, { x: hero.x + 36, y: hero.y, z: 0, st: C.ST_FREE });
  s.players[1].flasks = C.MAX_FLASKS;
  drop(C.IT_WEAPON, 30, 0, 10);
  drop(C.IT_FLASK, 30, 0);
  drop(C.IT_RUNE, 18, 0, C.EL_FROST);
  const copy = decodeState(encodeState(s))!;
  for (const state of [s,copy]) {
    step(state);
    assert.equal(state.players[0].flasks, 2);
    assert.equal(state.players[0].rune, C.EL_FROST);
    assert.equal(state.players[1].wpn, 10);
    assert.equal(state.items.length, 0);
    assert.deepEqual(state.players.map(p => p.score), [100, 50]);
  }
  assert.deepEqual(encodeState(s), encodeState(copy));
});

test('every rack equips once from the edge of the pickup area with no input', () => {
  for (let stage=0; stage<C.STAGES.length; stage++) {
    const s = createState(12, stage);
    addPlayer(s,0,0);
    const p = s.players[0], hero = byId(s,p.actor)!;
    const rack = s.actors.find(v => v.kind === C.K_PROP && v.sub === C.PROP_RACK)!;
    Object.assign(hero, {x: rack.x-40, y: rack.y, z: 0, st: C.ST_FREE});
    step(s);
    assert.equal(p.wpn, C.RACK_WEAPON[stage]);
    assert.equal(rack.hp, 0);
    step(s);
    assert.equal(p.flasks, 2);
  }
});

test('strike reach, lane width and Longarm apply at contact in both directions', () => {
  for (const [cls,wpn,reach,depth] of [[0,0,50,17],[1,0,44,17],[2,0,60,15],[3,0,54,23],
    [0,1,50,17],[0,2,72,15],[0,3,54,24],[0,8,88,17]]) {
    for (const face of [-1,1]) {
      const {s, hero, p, foe} = arena(cls);
      p.wpn = wpn;
      p.uses = wpn ? 5 : 0;
      const bonus = face === 1 ? 0 : 6;
      if (bonus) p.boons = 1 << (2*C.BOON_REACH);
      const edge = (reach+bonus)*face;
      const hit = foe(edge, depth);
      const outside = [foe(edge+face,0),foe(edge,depth+1),foe(-10*face,0)];
      Object.assign(hero,{face,st:C.ST_ATTACK,t:C.heroHitTick(swingOf(p).ticks)-1,atkN:1});
      step(s);
      assert.ok(hit.hp < hit.maxHp, 'contact at '+edge);
      for (const miss of outside) assert.equal(miss.hp, miss.maxHp);
    }
  }
});

test('player shots cover the gap between the hero and the weapon tip on release', () => {
  for (const wpn of [4,5,7,9,10]) {
    for (const face of [-1,1]) {
      const {s, hero, p, foe} = arena();
      p.wpn = wpn;
      p.uses = 5;
      const victim = foe(3*face, 12);
      Object.assign(hero, {face,st:C.ST_ATTACK,t:C.heroHitTick(swingOf(p).ticks)-1,atkN:1});
      step(s);
      assert.ok(victim.hp < victim.maxHp,C.WEAPONS[wpn].name);
    }
  }
});

test('air slashes, tackles, spins and all three mounts hit near the new outer edge', () => {
  for (const [st, t, mount, x, y] of [
    [C.ST_AIRATK, 6, 0, 43, 16], [C.ST_TACKLE, 0, 0, 27, 16], [C.ST_SPIN, 5, 0, -43, 20],
    [C.ST_MOUNTATK, 0, C.K_RAM, 37, 15], [C.ST_MOUNTATK, 5, C.K_HOUND, 75, 17],
    [C.ST_MOUNTATK, 8, C.K_TOAD, 101, 16],
  ]) {
    const {s, hero, foe} = arena();
    const victim = foe(x, y);
    if (mount) {
      hero.mount = s.nextId++;
      s.actors.push({ ...hero, id: hero.mount, kind: mount, rider: hero.id, mount: 0, slot: -1 });
    }
    Object.assign(hero, {st, t, atkN: 1, z: st === C.ST_AIRATK ? 12 : 0});
    step(s);
    assert.ok(victim.hp < victim.maxHp, 'state '+st+', mount '+mount);
  }
});

test('a weapon in range does not take the Use prompt away from a nearby mechanism', () => {
  const {s, p, hero, drop} = arena();
  p.wpn = 3;
  p.uses = 20;
  const gear = drop(C.IT_WEAPON, 34, 0, 4);
  const bell = {...hero, id: s.nextId++, slot: -1, kind: C.K_PROP, sub: C.PROP_BELL, x: hero.x+15};
  s.actors.push(bell);
  assert.equal(useTarget(s,hero), bell);
  p.inp = C.IN_USE;
  step(s);
  assert.equal(bell.hp, 0);
  assert.equal(p.wpn, 3);
  assert.equal(useTarget(s,hero), gear);
});
