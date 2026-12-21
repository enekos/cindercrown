import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as C from '../shared/constants.ts';
import { decodeState, encodeState } from '../shared/protocol.ts';
import { addPlayer, byId, createState, inPit, isFoe, step, useTarget } from '../shared/simulation.ts';
import type { State } from '../shared/types.ts';

function advance(s: State, ticks: number, input = 0): void {
  for (const p of s.players) p.inp = input;
  for (let i = 0; i < ticks; i++) step(s);
}

function setup(stage = 0, players = 1) {
  const s = createState(12, stage);
  for (let i = 0; i < players; i++) addPlayer(s, i, i);
  advance(s, 125);
  const hero = byId(s, s.players[0].actor)!;
  const prop = (sub: number) => s.actors.find(v => v.kind === C.K_PROP && v.sub === sub)!;
  return { s, hero, prop };
}

test('the first cannon hits an arriving foe and both powder kegs, with one shot per party', () => {
  const { s, hero, prop } = setup(0, 2);
  const gun = prop(C.PROP_CANNON);
  const ally = byId(s, s.players[1].actor)!;
  hero.y = ally.y = gun.y;
  hero.x = ally.x = gun.x - 18;
  advance(s, 60);
  assert.equal(s.locked, 1);
  assert.equal(useTarget(s, hero), gun);
  const foes = s.actors.filter(v => isFoe(v.kind));
  const kegs = s.actors.filter(v => v.kind === C.K_PROP && v.sub === C.PROP_KEG);
  assert.equal(kegs.length, 2);
  advance(s, 1, C.IN_USE);
  assert.equal(s.items.filter(it => it.a === C.PR_SHOT).length, 1);
  assert.equal(useTarget(s, ally), undefined);
  advance(s, 40);
  assert.ok(kegs.every(v => !byId(s, v.id)));
  assert.ok(foes.some(v => v.hp < v.maxHp && v.lastHit === 0));
  assert.equal(s.players[1].score, 0);
});

test('lighting one keg chains into the next and survives a mid-fuse snapshot', () => {
  const { s, hero } = setup();
  const [first, second] = s.actors.filter(v => v.kind === C.K_PROP && v.sub === C.PROP_KEG);
  first.x = hero.x + 23;
  second.x = first.x + 53;
  hero.y = first.y;
  advance(s, 8, C.IN_ATTACK);
  assert.ok(first.t > 0 && second.t === 0);
  const copy = decodeState(encodeState(s))!;
  for (const state of [s, copy]) {
    advance(state, 16);
    assert.equal(byId(state, first.id), undefined);
    assert.equal(byId(state, second.id)?.lastHit, 0);
    advance(state, 16);
    assert.equal(byId(state, second.id), undefined);
    assert.equal(byId(state, hero.id)?.hp, hero.maxHp);
  }
  assert.deepEqual(encodeState(s), encodeState(copy));
});

test('use kicks the keg in the direction the hero faces', () => {
  const { s, hero, prop } = setup();
  const keg = prop(C.PROP_KEG);
  keg.x = hero.x - 18;
  hero.y = keg.y;
  advance(s, 8, C.IN_LEFT | C.IN_USE);
  assert.ok(keg.x < hero.x - 25 && keg.t > 0);
  advance(s, 33);
  assert.equal(byId(s, keg.id), undefined);
});

test('barriers stop walking and arrows, allow jumping and break after three hits', () => {
  const { s, hero, prop } = setup();
  const wall = prop(C.PROP_BARRIER);
  hero.y = wall.y;
  hero.x = wall.x - 25;
  advance(s, 30, C.IN_RIGHT);
  assert.equal(hero.x, wall.x - 16);
  s.items.push({ id: s.nextId++, kind: C.IT_PROJ, a: C.PR_ARROW, b: 10, c: 1, own: -1,
    x: wall.x + 12, y: wall.y, z: 16, vx: -6, vz: 0, t: 0 });
  advance(s, 1);
  assert.equal(wall.hp, 2);
  assert.equal(s.items.length, 0);
  advance(s, 40, C.IN_RIGHT | C.IN_JUMP);
  assert.ok(hero.x > wall.x);
  for (let i = 0; i < 2; i++) {
    advance(s, 1, C.IN_LEFT | C.IN_ATTACK);
    advance(s, 19);
  }
  assert.equal(byId(s, wall.id), undefined);
});

test('a rescued smith drops one weapon that equips automatically before he escapes', () => {
  const { s, hero, prop } = setup();
  const cage = prop(C.PROP_CAGE);
  hero.x = cage.x - 23;
  hero.y = cage.y;
  for (let i = 0; i < 3; i++) {
    advance(s, 1, C.IN_ATTACK);
    advance(s, 20);
  }
  assert.equal(cage.hp, 0);
  assert.equal(s.items.filter(it => it.kind === C.IT_WEAPON).length, 0);
  assert.ok(s.players[0].wpn > 0);
  assert.equal(s.players[0].score, 350); // rescue and one pickup
  advance(s, 120);
  assert.equal(byId(s, cage.id), undefined);
  assert.equal(s.rescued, 1);
});

test('the bell heals the party once and caps health', () => {
  const { s, hero, prop } = setup(1, 2);
  const bell = prop(C.PROP_BELL);
  const ally = byId(s, s.players[1].actor)!;
  hero.x = bell.x;
  hero.hp -= 40;
  ally.hp -= 10;
  advance(s, 1, C.IN_USE);
  advance(s, 1);
  advance(s, 1, C.IN_USE);
  assert.equal(hero.hp, hero.maxHp - 15);
  assert.equal(ally.hp, ally.maxHp);
});

test('a broken frost crystal freezes foes in range and spares the player', () => {
  const { s, hero, prop } = setup(1);
  const crystal = prop(C.PROP_CRYSTAL);
  hero.x = 365;
  advance(s, 52);
  const foe = s.actors.find(v => v.kind === C.K_HUSK)!;
  hero.x = crystal.x - 22;
  hero.y = crystal.y;
  foe.x = crystal.x + 48;
  foe.y = crystal.y;
  advance(s, 19, C.IN_ATTACK);
  assert.ok(foe.frz > 0);
  assert.equal(hero.frz, 0);
});

test('spikes warn before hitting, can be jumped and can be disarmed', () => {
  for (const action of [0, C.IN_JUMP, C.IN_ATTACK]) {
    const { s, hero, prop } = setup(4);
    const trap = prop(C.PROP_SPIKES);
    hero.x = trap.x - 10;
    hero.y = trap.y;
    trap.t = C.SPIKE_ACTIVE + 11;
    advance(s, 10, action);
    assert.equal(hero.hp, hero.maxHp);
    advance(s, 18);
    assert.equal(hero.hp, hero.maxHp - (action ? 0 : 12));
    if (action === C.IN_ATTACK) assert.equal(byId(s, trap.id), undefined);
  }
});

test('roadside objects stream in once per site, outside pits and within a small snapshot window', () => {
  for (let stage = 0; stage < C.STAGES.length; stage++) {
    const { s, hero } = setup(stage);
    const sites = new Map<number, number>();
    const def = C.STAGES[stage];
    s.wave = def.waves.length;
    for (let i = 0; i < def.len; i++) {
      hero.x = s.camX + 330;
      hero.y = 35;
      hero.inv = 60;
      const props = s.actors.filter(v => v.kind === C.K_PROP);
      assert.ok(props.length < 13);
      for (const v of props) {
        assert.ok(!inPit(s, v.x, v.y));
        sites.set(v.id, v.x);
      }
      step(s);
      if (s.camX + C.VIEW_W >= def.len) break;
    }
    assert.deepEqual([...sites.values()], def.props.map(([x]) => x));
  }
});
