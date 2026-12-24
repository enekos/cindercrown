import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../shared/constants.ts';
import { addPlayer, byId, createState, step } from '../shared/simulation.ts';
import { botInput } from '../shared/bot.ts';
import { decodeState, encodeState } from '../shared/protocol.ts';

test('the campaign visits each saved district once and leaves the crown for last', () => {
  assert.deepEqual([...C.CAMPAIGN].sort(), C.STAGES.map((_, i) => i));
  assert.equal(C.followingStage(4), undefined);
  assert.equal(C.SMITHS, 20);
  assert.ok(C.STAGES.length <= 16, 'slain revenants fit in the snapshot mask');
  for (const [id, stage] of C.STAGES.entries()) {
    assert.equal(stage.props.filter(p => p[2] === C.PROP_CAGE).length, 2);
    assert.ok(C.WEAPONS[C.RACK_WEAPON[id]]);
    assert.equal(stage.waves.at(-1)?.x, stage.len);
    assert.equal(stage.waves.at(-1)?.foes[0][0], C.K_BOSS);
  }
});

test('a four-player combo cannot carry a living boss out of the arena', () => {
  for (const stage of [C.QUAY, C.OBSERVATORY, C.DUNES, C.MINES, C.ABBEY]) {
    const s = createState(3,stage);
    for (let i=0; i<4; i++) addPlayer(s,i,i);
    let fighting = 0;
    while (s.phase === C.PH_PLAY && s.tick < 15000) {
      for (const p of s.players) { p.inp = botInput(s,p.slot); p.lives = 3; }
      step(s);
      const boss = s.actors.find(a => a.kind === C.K_BOSS);
      if (!boss || !boss.hp || boss.hp===boss.maxHp) continue;
      fighting++;
      const x = boss.x-s.camX;
      assert.ok(x>=30 && x<=C.VIEW_W-30, `boss ${stage} at ${x} on tick ${s.tick}`);
    }
    assert.ok(fighting > 100);
    assert.equal(s.phase, C.PH_CLEAR);
  }
});

test('boss practice spawns the last wave with only the local props in view', () => {
  for (const id of C.CAMPAIGN) {
    const s = createState(12,id,true);
    addPlayer(s,0,1);
    step(s);
    assert.equal(s.camX+C.VIEW_W,C.STAGES[id].len);
    assert.equal(s.actors.find(a=>a.kind===C.K_BOSS)?.sub,id);
    assert.ok(s.actors.every(a=>a.x>=s.camX-80));
    assert.equal(s.locked,1);
    const hero=byId(s,s.players[0].actor)!;
    assert.ok(!s.actors.some(a=>a.kind===C.K_PROP && Math.abs(a.x-hero.x)<30 && Math.abs(a.y-hero.y)<18));
  }
});

test('Brine sweeps a lane and Astra leaves time to escape the collapsing ring', () => {
  for (const stage of [C.QUAY,C.OBSERVATORY]) {
    const s = createState(12,stage,true);
    addPlayer(s,0,0);
    step(s);
    const hero = byId(s,s.players[0].actor)!;
    const boss = s.actors.find(a=>a.kind===C.K_BOSS)!;
    hero.x = s.camX+240;
    hero.y = 43;
    boss.hp = Math.floor(boss.hp*.45);
    boss.z = 0;
    boss.st = C.ST_FREE;
    step(s);
    const marks=s.items.filter(i=>i.kind===C.IT_HAZARD);
    assert.ok(marks.every(i=>i.t>=40 && i.c===1 && i.x>s.camX && i.x<s.camX+C.VIEW_W));
    if (stage===C.QUAY) {
      assert.equal(marks.length,9);
      assert.ok(marks.every(i=>i.a===C.BROADSIDE && i.y===hero.y));
      assert.equal(marks[0].x-marks[8].x,416);
      assert.equal(marks[8].t-marks[0].t,56);
    } else {
      assert.equal(marks.length,7);
      assert.ok(marks.every(i=>i.a===C.FALLING_STAR));
      assert.equal(marks[6].x,hero.x);
      assert.equal(marks[6].y,hero.y);
      assert.ok(marks.slice(0,6).every(i=>i.t===marks[6].t-41));
    }
    const copy=decodeState(encodeState(s))!;
    for(let i=0;i<100;i++) { step(s); step(copy); }
    assert.deepEqual(encodeState(s),encodeState(copy));
  }
});
