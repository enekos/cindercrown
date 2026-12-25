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

test('later bosses regroup sooner but keep the full attack tell', () => {
  // The Hall is district 4 in storage and chapter 10 in the campaign.
  for (const [stage, cooldown, special] of [[0,60,330], [1,57,314], [C.QUAY,56,310], [4,54,297]]) {
    const s = createState(12,stage,true);
    addPlayer(s,0,0);
    step(s);
    const hero = byId(s,s.players[0].actor)!;
    const boss = s.actors.find(a=>a.kind===C.K_BOSS)!;
    Object.assign(hero,{x:s.camX+190,y:43,z:0,st:C.ST_FREE,inv:200});
    Object.assign(boss,{x:hero.x+35,y:43,z:0,face:-1,st:C.ST_TACKLE,t:45});
    s.actors=[hero,boss];
    step(s);
    assert.equal(boss.aiT,cooldown);
    Object.assign(boss,{st:C.ST_FREE,aiT:0,sp:0,x:hero.x+25});
    step(s);
    assert.equal(boss.st,C.ST_WINDUP);
    for (let i=1;i<C.FOE[C.K_BOSS].windup;i++) step(s);
    assert.equal(boss.st,C.ST_WINDUP);
    step(s);
    assert.equal(boss.st,C.ST_ATTACK);
    Object.assign(boss,{st:C.ST_FREE,aiT:30,sp:special-2});
    step(s);
    assert.equal(boss.st,C.ST_FREE);
    step(s);
    assert.equal(boss.st,C.ST_CAST);
    assert.ok(s.items.some(i=>i.kind===C.IT_HAZARD));
  }
});

test('the demo party can approach a hexer across the last mine pit', () => {
  const s = createState(3,C.MINES);
  addPlayer(s,0,0);
  const hero=byId(s,s.players[0].actor)!;
  Object.assign(hero,{x:2080,y:82,z:0,st:C.ST_FREE});
  const hexer={...hero,id:s.nextId++,kind:C.K_HEXER,x:2241,y:86};
  s.actors=[hero,hexer];
  assert.equal(botInput(s,0),C.IN_UP);
  hero.y=48;
  assert.equal(botInput(s,0),C.IN_RIGHT);
  hero.x=2150;
  assert.equal(botInput(s,0),C.IN_RIGHT);
  hero.x=2206;
  assert.ok(botInput(s,0)&C.IN_DOWN);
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
