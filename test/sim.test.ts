import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as C from '../shared/constants.ts';
import { decodeInput, decodeState, encodeInput, encodeState } from '../shared/protocol.ts';
import { addPlayer, byId, cloneState, createState, isFoe, step } from '../shared/simulation.ts';
import { botInput } from '../shared/bot.ts';
import type { State } from '../shared/types.ts';

const bot = botInput;

const LAST = C.CAMPAIGN[C.CAMPAIGN.length - 1];

function run(seed: number, classes: number[], maxTicks: number, onTick?: (s: State) => void): State {
  const s = createState(seed);
  classes.forEach((cls, slot) => addPlayer(s, slot, cls));
  for (let i = 0; i < maxTicks && s.phase !== C.PH_END && s.phase !== C.PH_WIPE; i++) {
    for (const p of s.players) p.inp = bot(s, p.slot);
    step(s);
    onTick?.(s);
    for (const a of s.actors) {
      assert.ok(Number.isFinite(a.x) && Number.isFinite(a.y) && Number.isFinite(a.z), 'finite position');
    }
    assert.ok(s.actors.length < 200 && s.items.length < 200, 'entity counts stay bounded');
  }
  return s;
}

test('input packet round trip is 12 bytes', () => {
  const buf = encodeInput(70000, [1, 2, 4, 255]);
  assert.equal(buf.byteLength, 12);
  assert.deepEqual(decodeInput(buf), { seq: 70000, inputs: [1, 2, 4, 255] });
  assert.equal(decodeInput(new ArrayBuffer(5)), null);
});

test('state snapshot round trip keeps the simulation in step', () => {
  const s = run(7, [0, 1, 3], 1500);
  const copy = decodeState(encodeState(s))!;
  assert.equal(copy.actors.length, s.actors.length);
  assert.equal(copy.tick, s.tick);
  assert.equal(copy.players[1].score, s.players[1].score);
  assert.equal(decodeState(encodeState(s).slice(0, 40)), null);
  for (let i = 0; i < 120; i++) { step(copy); }
  assert.ok(copy.tick === s.tick + 120);
});

test('simulation is deterministic for equal seeds and inputs', () => {
  const a = run(1234, [3, 2], 4000);
  const b = run(1234, [3, 2], 4000);
  assert.deepEqual(a, b);
  const c = cloneState(a);
  step(a); step(c);
  assert.deepEqual(a, c);
});

test('a three-hero party of bots reaches an ending or a wipe, and stages advance', () => {
  let maxStage = 0;
  let spells = 0;
  let mounted = 0;
  const kinds = new Set<number>();
  let boons = 0;
  const s = run(99, [0, 1, 2, 3], 60 * 60 * 30, (st) => {
    for (const a of st.actors) kinds.add(a.kind);
    boons = Math.max(boons, st.players[0].boons);
    maxStage = Math.max(maxStage, st.stage);
    spells += st.items.filter((it) => it.kind === C.IT_SPELL && it.t === C.SPELL_TICKS[it.a]).length;
    mounted += st.actors.some((a) => a.kind === C.K_HERO && a.mount) ? 1 : 0;
  });
  console.log(`phase=${s.phase} ending=${s.ending} stage=${s.stage} wave=${s.wave} tick=${s.tick} spells=${spells} mountedTicks=${mounted} scores=${s.players.map((p) => p.score)} lives=${s.players.map((p) => p.lives)}`);
  assert.ok(s.phase === C.PH_END || s.phase === C.PH_WIPE);
  assert.ok(maxStage >= 1, 'bots clear at least the first stage');
  assert.ok(boons > 0, 'a boon was picked between stages');
  console.log('kinds seen:', [...kinds].sort((a, b) => a - b).join(','));
});

test('a revenant ambushes its stage and drops a shard', () => {
  const s = createState(5);
  s.revs[0] = { cls: 2, style: C.STYLE_BERSERKER, flasks: 3 };
  [0, 1, 2].forEach((cls, slot) => addPlayer(s, slot, cls));
  let seen = false;
  for (let i = 0; i < 60 * 60 * 6 && s.stage === 0 && s.phase <= C.PH_CLEAR; i++) {
    for (const p of s.players) { p.inp = bot(s, p.slot); p.lives = 3; }
    step(s);
    seen ||= s.actors.some((a) => a.kind === C.K_REVENANT);
  }
  assert.ok(seen, 'revenant spawned');
  assert.equal(s.revSlain & 1, 1);
  assert.ok(s.players.some((p) => p.shards > 0) || s.items.some((it) => it.kind === C.IT_SHARD));
});

test('shard holders who kneel together break the curse', () => {
  const s = createState(3);
  addPlayer(s, 0, 0);
  addPlayer(s, 1, 1);
  s.stage = LAST;
  s.wave = C.STAGES[LAST].waves.length;
  s.phase = C.PH_CLEAR;
  for (const p of s.players) p.shards = 1;
  for (let i = 0; i < 1000 && s.phase !== C.PH_END; i++) {
    for (const p of s.players) p.inp = s.phase === C.PH_DUEL ? C.IN_USE : 0;
    step(s);
  }
  assert.equal(s.ending, C.END_PACT);
});

test('a duel with one hero left standing crowns a usurper', () => {
  const s = createState(3);
  addPlayer(s, 0, 0);
  addPlayer(s, 1, 1);
  s.stage = LAST;
  s.wave = C.STAGES[LAST].waves.length;
  s.phase = C.PH_CLEAR;
  for (const p of s.players) p.shards = 1;
  for (let i = 0; i < 3000 && s.phase !== C.PH_END; i++) {
    const [a, b] = s.players.map((p) => byId(s, p.actor));
    if (s.phase === C.PH_DUEL && a && b) {
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      let inp = Math.abs(dx) > 20 ? (dx > 0 ? C.IN_RIGHT : C.IN_LEFT) : 0;
      if (Math.abs(dy) > 4) inp |= dy > 0 ? C.IN_DOWN : C.IN_UP;
      if (s.tick % 6 < 3) inp |= C.IN_ATTACK;
      s.players[0].inp = inp;
    }
    step(s);
  }
  assert.equal(s.ending, C.END_USURPER);
  assert.equal(s.winner, 0);
});

test('immortal bots can finish the full campaign in order', () => {
  const s = createState(42);
  [0, 1, 2, 3].forEach((cls, slot) => addPlayer(s, slot, cls));
  const visited = [s.stage];
  const stageTicks: number[] = [];
  for (let i = 0; i < 60 * 60 * 40 && s.phase !== C.PH_END; i++) {
    for (const p of s.players) { p.inp = bot(s, p.slot); p.lives = 3; }
    const before = s.stage;
    step(s);
    if (s.stage !== before) { stageTicks.push(s.tick); visited.push(s.stage); }
    assert.ok(s.actors.length < 250 && s.items.length < 250);
  }
  assert.deepEqual(visited, [0, 1, 5, 7, 2, 8, 3, 6, 9, 4]);
  console.log(`finished: phase=${s.phase} ending=${s.ending} tick=${s.tick} stage ticks=${stageTicks} scores=${s.players.map((p) => p.score)}`);
  assert.equal(s.phase, C.PH_END);
});

test('weapons, runes and rolls work', () => {
  const s = createState(9);
  addPlayer(s, 0, 0);
  const p = s.players[0];
  for (let i = 0; i < 60; i++) step(s);
  const me = byId(s, p.actor)!;
  s.items.push({ id: 900, kind: C.IT_WEAPON, x: me.x, y: me.y, z: 0, vx: 0, vz: 0, t: 30, a: 4, b: 0, c: 0, own: -1 });
  s.items.push({ id: 901, kind: C.IT_RUNE, x: me.x, y: me.y, z: 0, vx: 0, vz: 0, t: 30, a: C.EL_FLAME, b: 0, c: 0, own: -1 });
  p.inp = C.IN_USE; step(s); p.inp = 0; step(s);
  assert.equal(p.wpn, 4);
  assert.equal(p.rune, C.EL_FLAME);
  p.inp = C.IN_ATTACK; step(s); p.inp = 0;
  for (let i = 0; i < 10; i++) step(s);
  assert.ok(s.items.some((it) => it.kind === C.IT_PROJ), 'the bow looses an arrow');
  for (let i = 0; i < 30; i++) step(s);
  p.inp = C.IN_MAGIC; step(s); p.inp = 0; step(s);
  const ritual = s.items.find((it) => it.kind === C.IT_RITUAL)!;
  assert.equal(ritual.a, C.EL_STONE | C.EL_FLAME, 'a rune adds its element to a solo ritual');
  for (let i = 0; i < 30; i++) step(s);
  const y0 = me.y;
  for (const inp of [C.IN_DOWN, 0, C.IN_DOWN, 0]) { p.inp = inp; step(s); }
  assert.equal(me.st, C.ST_ROLL);
  assert.ok(me.inv > 0 && me.y > y0);
});
