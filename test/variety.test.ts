import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as C from '../shared/constants.ts';
import { sawOffset, traps } from '../shared/encounters.ts';
import { addPlayer, byId, createState, isFoe, step, useTarget } from '../shared/simulation.ts';
import { decodeState, encodeState } from '../shared/protocol.ts';
import type { State } from '../shared/types.ts';

function advance(s: State, ticks: number, input = 0) {
  s.players[0].inp = input;
  for (let i = 0; i < ticks; i++) step(s);
}

function room(stage = 0, cls = 0) {
  const s = createState(790, stage);
  addPlayer(s, 0, cls);
  const p = s.players[0];
  const hero = byId(s, p.actor)!;
  Object.assign(hero, { st: C.ST_FREE, z: 0, inv: 0, x: 90, y: 44 });
  function foe(x: number, y = 44) {
    const target = { ...hero, id: s.nextId++, slot: -1, kind: C.K_HUSK, x, y, aiT: 200, face: -1 };
    s.actors.push(target);
    return target;
  }
  const prop = (sub: number) => s.actors.find(v => v.kind === C.K_PROP && v.sub === sub)!;
  return { s, p, hero, foe, prop };
}

test('weapon racks grant their stage gear and one flask only once', () => {
  for (let stage = 0; stage < C.STAGES.length; stage++) {
    const { s, p, hero, prop } = room(stage);
    const rack = prop(C.PROP_RACK);
    hero.x = rack.x;
    hero.y = rack.y;
    assert.equal(useTarget(s, hero), rack);
    advance(s, 1, C.IN_USE);
    assert.equal(p.wpn, C.RACK_WEAPON[stage]);
    assert.equal(p.uses, C.WEAPONS[p.wpn].uses);
    assert.equal(p.flasks, 2);
    assert.equal(useTarget(s, hero), undefined);
  }
});

test('fire, saw and pylon hits follow the warning clock and respect jumps and rolls', () => {
  for (const [stage, type] of [[0, C.PROP_VENT], [2, C.PROP_SAW], [4, C.PROP_PYLON]]) {
    for (const dodge of [0, C.IN_EVADE, C.IN_JUMP]) {
      const { s, hero, prop } = room(stage);
      const trap = prop(type);
      hero.x = trap.x + (type === C.PROP_SAW ? sawOffset(50) : 0);
      hero.y = type === C.PROP_PYLON ? 40 : trap.y;
      trap.t = (type === C.PROP_SAW ? 50 : traps[type].live) + 1;
      if (dodge === C.IN_JUMP) { hero.st = C.ST_AIR; hero.z = 46; }
      advance(s, 1, dodge);
      assert.equal(hero.hp < hero.maxHp, !dodge);
      if (!dodge && type === C.PROP_VENT) assert.ok(hero.burn > 0);
    }
  }
  assert.equal(sawOffset(20), sawOffset(52));
  assert.equal(sawOffset(36), 92);
});

test('a bloom draws in ground targets before its bite and lets a runner escape', () => {
  for (const move of [0, C.IN_LEFT]) {
    const { s, hero, prop } = room(1);
    const plant = prop(C.PROP_BLOOM);
    hero.x = plant.x - 42;
    hero.y = plant.y;
    plant.t = traps[plant.sub].live + 55;
    advance(s, 54, move);
    assert.equal(hero.hp, hero.maxHp);
    if (!move) assert.ok(plant.x - hero.x < 29);
    advance(s, 1, move);
    assert.equal(hero.hp < hero.maxHp, !move);
  }
});

test('destroying either pylon removes both ends and releases a single flask', () => {
  for (const end of [0, 1]) {
    const { s, hero } = room(4);
    const pair = s.actors.filter(v => v.sub === C.PROP_PYLON);
    hero.x = pair[end].x - 20;
    hero.y = pair[end].y;
    for (let i = 0; i < 2; i++) {
      advance(s, 1, C.IN_ATTACK);
      advance(s, 19);
    }
    assert.ok(pair.every(v => !byId(s,v.id)));
    assert.equal(s.items.filter(it => it.kind === C.IT_FLASK).length, 1);
  }
});

test('a turned sentry keeps its team and fires twice after a snapshot', () => {
  const { s, hero, prop } = room(3);
  const sentry = prop(C.PROP_SENTRY);
  hero.x = sentry.x - 20;
  hero.y = sentry.y;
  advance(s, 1, C.IN_USE);
  assert.equal(sentry.face, 1);
  const copy = decodeState(encodeState(s))!;
  for (const st of [s, copy]) {
    advance(st, 25);
    const bolts = st.items.filter(it => it.kind === C.IT_PROJ && it.a === C.PR_ICICLE);
    assert.equal(bolts.length, 2);
    assert.ok(bolts.every(it => it.c === 0 && it.own === 0 && it.vx > 0));
  }
  assert.deepEqual(encodeState(s), encodeState(copy));
});

test('quick magic spends a single flask, preserves the rune and leaves rituals available', () => {
  for (let cls = 0; cls < C.CLASS_COUNT; cls++) {
    const { s, p, hero } = room(0, cls);
    p.flasks = 3;
    p.rune = C.EL_STORM;
    advance(s, 1, C.IN_DOWN | C.IN_MAGIC);
    assert.equal(s.items[0].a, C.QUICK_SPELL[cls]);
    assert.equal(s.items[0].kind, C.IT_SPELL);
    assert.equal(hero.st, C.ST_CAST);
    advance(s, 22);
    advance(s, 1, C.IN_DOWN | C.IN_MAGIC);
    assert.equal(p.flasks, 2);
    assert.equal(p.rune, C.EL_STORM);
    advance(s, 1);
    advance(s, 1, C.IN_MAGIC);
    const circle = s.items.find(it => it.kind === C.IT_RITUAL)!;
    assert.equal(circle.a, (1 << cls) | C.EL_STORM);
    assert.equal(circle.b, 2);
  }
});

test('Oak Ward intercepts hostile arrows and halves incoming trap damage', () => {
  const { s, hero, prop } = room();
  const vent = prop(C.PROP_VENT);
  hero.x = vent.x;
  hero.y = vent.y;
  advance(s, 1, C.IN_DOWN | C.IN_MAGIC);
  s.items.push({ id: s.nextId++, x: hero.x+40, y: hero.y, z: 16, vx: -5, vz: 0, t: 0,
    kind: C.IT_PROJ, a: C.PR_ARROW, b: 10, c: 1, own: -1 });
  vent.t = traps[vent.sub].live + 1;
  advance(s, 1);
  assert.equal(hero.hp, hero.maxHp - 4);
  assert.equal(s.items.some(it => it.kind === C.IT_PROJ), false);
});

test('Sunbird burns, Cyclone launches and Rime Orbit follows the caster and freezes', () => {
  for (const cls of [1, 2, 3]) {
    const { s, hero, foe } = room(0, cls);
    const victim = foe(124);
    advance(s, 1, C.IN_DOWN | C.IN_MAGIC);
    advance(s, cls === 2 ? 92 : 20);
    assert.ok(victim.hp < victim.maxHp);
    if (cls === 1) assert.ok(victim.burn > 0);
    if (cls === 2) assert.equal(victim.st, C.ST_DOWN);
    if (cls === 3) {
      assert.ok(victim.frz > 0);
      advance(s, 8, C.IN_LEFT);
      assert.equal(hero.x, s.items[0].x);
    }
  }
});

test('new weapon attacks spread, reel, chain and pierce in either direction', () => {
  for (const dir of [-1, 1]) {
    for (const wpn of [7, 8, 9, 10]) {
      const { s, hero, p, foe } = room();
      s.actors = [hero];
      hero.x = 210;
      hero.face = dir;
      p.wpn = wpn;
      p.uses = 3;
      const targets = [58, 110, 162].map(d => foe(hero.x + dir*d));
      advance(s, 1, C.IN_ATTACK);
      advance(s, 9);
      if (wpn === 7) assert.equal(s.items.filter(it => it.a === C.PR_FEATHER).length, 3);
      advance(s, 9);
      assert.equal(p.uses, 2);
      if (wpn === 7) assert.ok(targets[0].burn);
      if (wpn === 8) assert.ok(Math.abs(targets[0].x - hero.x) < 40);
      if (wpn === 9) {
        assert.equal(s.items.filter(it => it.kind === C.IT_ARC).length, 2);
        assert.ok(targets.every(v => v.hp < v.maxHp));
      }
      if (wpn === 10) {
        advance(s, 20);
        assert.ok(targets.every(v => v.frz > 0));
      }
    }
  }
});

test('the last weapon charge cannot turn into a second strike during recovery', () => {
  const { s, hero, p, foe } = room();
  p.wpn = 1;
  p.uses = 1;
  const target = foe(hero.x + 19);
  advance(s, 1, C.IN_ATTACK);
  advance(s, 5);
  assert.equal(p.uses, 0);
  assert.equal(p.wpn, 1);
  const hp = target.hp;
  advance(s, 15);
  assert.equal(p.wpn, 0);
  assert.equal(hero.st, C.ST_FREE);
  assert.equal(target.hp, hp);
});

test('flank cues survive a snapshot and keep the gate shut until reinforcements arrive', () => {
  for (const [stage, def] of C.STAGES.entries()) {
    for (const [i, wave] of def.waves.entries()) {
      if (!wave.flank) continue;
      const { s, hero } = room(stage);
      s.wave = i;
      s.camX = wave.x - C.VIEW_W;
      hero.x = s.camX + 200;
      s.actors = [hero];
      advance(s, 1);
      const cues = s.items.filter(it => it.kind === C.IT_FLANK);
      assert.equal(cues.length, wave.flank.length - 1);
      s.actors = [hero];
      advance(s, wave.flank[0] - 1);
      assert.equal(s.locked, 1);
      const copy = decodeState(encodeState(s))!;
      for (const state of [s, copy]) {
        advance(state, 1);
        const first = state.actors.find(v => isFoe(v.kind))!;
        assert.equal(first.kind, cues[0].a);
        assert.equal(first.face, -cues[0].vx);
        assert.equal(byId(state,first.mount)?.kind ?? 0, cues[0].b);
      }
      assert.deepEqual(encodeState(s), encodeState(copy));
    }
  }
});
