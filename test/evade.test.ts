import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as C from '../shared/constants.ts';
import { decodeInput, decodeState, encodeInput, encodeState } from '../shared/protocol.ts';
import { addPlayer, byId, createState, step } from '../shared/simulation.ts';

function arena(stage = 0) {
  const s = createState(12, stage);
  addPlayer(s, 0, 0);
  const player = s.players[0];
  const hero = byId(s, player.actor)!;
  const advance = (input: number, ticks = 1) => {
    player.inp = input;
    for (let i = 0; i < ticks; i++) step(s);
  };
  advance(0, 125);
  assert.equal(hero.inv, 0);
  const fire = () => s.items.push({
    id: s.nextId++, kind: C.IT_PROJ, a: C.PR_ARROW, b: 10, c: 1, own: -1,
    x: hero.x + 6, y: hero.y, z: 16, vx: -6, vz: 0, t: 0,
  });
  return { s, player, hero, advance, fire };
}

test('evade can be mixed with all eight existing inputs in any tick of a packet', () => {
  const inputs = [C.IN_EVADE, 0, 255, C.IN_EVADE | 255];
  const buf = encodeInput(73192, inputs);
  assert.equal(buf.byteLength, 12);
  assert.deepEqual(decodeInput(buf), { seq: 73192, inputs });
});

test('a roll avoids incoming arrows until the recovery frames', () => {
  const { hero, advance, fire } = arena();
  const hp = hero.hp;
  fire();
  advance(C.IN_EVADE | C.IN_RIGHT);
  assert.equal(hero.hp, hp);
  assert.equal(hero.st, C.ST_ROLL);
  advance(0, C.ROLL_INVULNERABLE - 2);
  fire();
  advance(0);
  assert.equal(hero.hp, hp);
  fire();
  advance(0);
  assert.equal(hero.hp, hp - 10);
});

test('neutral evade retreats, and a held button cannot roll twice through reconciliation', () => {
  const { hero, player, s, advance } = arena();
  const { x, face } = hero;
  advance(C.IN_EVADE, 4);
  const copy = decodeState(encodeState(s))!;
  assert.equal(copy.players[0].inp, C.IN_EVADE);
  assert.equal(copy.players[0].prev, C.IN_EVADE);
  for (let i = 0; i < 30; i++) { step(s); step(copy); }
  assert.deepEqual(encodeState(s), encodeState(copy));
  assert.equal(hero.face, face);
  assert.ok((hero.x - x) * face < -30);
  assert.equal(hero.st, C.ST_FREE);
  advance(0);
  advance(C.IN_EVADE | C.IN_RIGHT | C.IN_DOWN);
  assert.equal(hero.st, C.ST_ROLL);
  assert.ok(hero.vx > 0 && hero.vy > 0);
  assert.equal(player.attacks, 0);
});

test('rolling still respects solid barricades and open pits', () => {
  const { hero, s, advance } = arena();
  const fence = s.actors.find(v => v.kind === C.K_PROP && v.sub === C.PROP_BARRIER)!;
  hero.x = fence.x - 26;
  hero.y = fence.y;
  advance(C.IN_EVADE | C.IN_RIGHT, C.ROLL_TICKS);
  assert.equal(hero.x, fence.x - 16);
  const bog = arena(1);
  bog.s.camX = 660;
  bog.hero.x = 898;
  bog.hero.y = 70;
  bog.advance(C.IN_EVADE | C.IN_RIGHT);
  assert.equal(bog.hero.st, C.ST_FALL);
});

test('the first protected frame applies even when a trap acts before the hero', () => {
  const { s, hero, advance } = arena(2);
  const trap = s.actors.find(v => v.kind === C.K_PROP)!;
  Object.assign(trap, { x: hero.x, y: hero.y, sub: C.PROP_SPIKES, t: C.SPIKE_ACTIVE });
  advance(C.IN_EVADE);
  assert.equal(hero.hp, hero.maxHp);
  assert.equal(hero.st, C.ST_ROLL);
});

test('evade cannot cancel a jump or hit stop', () => {
  const { hero, advance } = arena();
  advance(C.IN_JUMP);
  advance(C.IN_EVADE);
  assert.equal(hero.st, C.ST_AIR);
  advance(0, 100);
  hero.hitstop = 2;
  advance(C.IN_EVADE, 3);
  assert.equal(hero.st, C.ST_FREE);
  assert.equal(hero.inv, 0);
});
