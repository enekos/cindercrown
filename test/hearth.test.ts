import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../shared/constants.ts';
import { addPlayer, byId, step, createState, boonLevel, swingOf } from '../shared/simulation.ts';
import { decodeInput, encodeInput, decodeState, encodeState } from '../shared/protocol.ts';
import {
  newHome, readHome, light, canCast, loadout, forge, levelOf, harvest, plant, ready,
  Journey, STARS, CROPS, MAX_RANK, LAST_LEVEL, xpAt, DAY_SCORE,
} from '../client/progression.ts';

const J = C.IN_ATTACK | C.IN_USE;
function setup(home = newHome(), cls = 0) {
  const s = createState(123);
  addPlayer(s,0,cls,loadout(home,cls));
  const p = s.players[0];
  const a = byId(s,p.actor)!;
  Object.assign(a,{st:C.ST_FREE,x:230,y:42,z:0,inv:0});
  s.actors = [a];
  const run = new Journey();
  function play(input = 0, ticks = 1) {
    p.inp = input;
    for (let i=0;i<ticks;i++) {
      step(s);
      run.observe(home,s);
    }
  }
  function other(dx: number, kind = C.K_HUSK) {
    const v = {...a, x:a.x+dx, id:s.nextId++, slot:-1, kind, aiT:300, face:-1};
    s.actors.push(v);
    return v;
  }
  return {s,p,a,home,run,play,other};
}

test('J travels in an input packet, uses a nearby mechanism once, then strikes and chains',()=>{
  const {p,a,other,play} = setup();
  const bell = other(15,C.K_PROP);
  bell.sub = C.PROP_BELL;
  a.hp -= 50;
  const j = decodeInput(encodeInput(4,[J,0,J,0]))!.inputs[0];
  play(j);
  assert.equal(a.hp,a.maxHp-25);
  assert.equal(p.attacks,0);
  play();
  play(j);
  assert.equal(a.st,C.ST_ATTACK);
  play();
  play(j);
  assert.equal(a.buf,1);
});

test('J can ride and attack while mounted, Down + J dismounts, jump + J still spins',()=>{
  const {a,other,play} = setup();
  const ram = other(2,C.K_RAM);
  play(J);
  assert.equal(a.mount,ram.id);
  play();
  play(J);
  assert.equal(a.st,C.ST_MOUNTATK);
  play(0,32);
  play(J|C.IN_DOWN);
  assert.equal(a.mount,0);
  const next = setup();
  next.play(J|C.IN_JUMP);
  assert.equal(next.a.st,C.ST_SPIN);
});

test('a zero-score defeat pays once, levels every hero and grows the starter crop',()=>{
  const {s,run,home} = setup();
  assert.equal(run.observe(home,s),false);
  assert.equal(home.day,1);
  s.phase = C.PH_WIPE;
  run.observe(home,s);
  const save = JSON.stringify(home);
  assert.equal(levelOf(home),2);
  assert.equal(home.sparks,2);
  assert.equal(home.ore,1);
  assert.ok(ready(home,0));
  for (let i=0;i<600;i++) { step(s); assert.equal(run.observe(home,s),false); }
  assert.equal(JSON.stringify(home),save);
  const reloaded = readHome(save);
  assert.deepEqual(reloaded,home);
  for (let cls=0; cls<4; cls++) {
    const {a,p} = setup(reloaded,cls);
    assert.equal(a.maxHp,C.HERO[cls].hp+18);
    assert.equal(p.flasks,2);
    assert.ok(canCast(reloaded,C.OAK_WARD,cls));
  }
});

test('day, XP, equipment and stage rewards are incremental across checkpoints and victory',()=>{
  const {s,p,a,run,home} = setup();
  p.wpn = 7;
  p.score = DAY_SCORE;
  run.observe(home,s);
  assert.equal(home.day,2);
  assert.equal(home.ranks[7],1);
  assert.equal(home.ore,1);
  const start = a.maxHp;
  p.score = 8600;
  run.observe(home,s);
  assert.ok(a.maxHp>start);
  assert.equal(a.hp,a.maxHp);
  assert.equal(home.ore,2);
  s.phase = C.PH_CLEAR;
  run.observe(home,s);
  const banked = JSON.stringify(home);
  s.phase = C.PH_BOON;
  run.observe(home,s);
  s.stage++;
  s.phase = C.PH_PLAY;
  run.observe(home,s);
  assert.equal(JSON.stringify(home),banked);
  s.stage = 4;
  s.phase = C.PH_END;
  run.observe(home,s);
  assert.equal(home.wins,1);
  assert.equal(home.stages,5);
  assert.equal(home.day,2);
  assert.deepEqual(run.finds,[7]);
  assert.equal(home.ore,12);
  assert.equal(run.observe(home,s),false);
});

test('paths require neighbors and sparks, connect across routes and have no unreachable stars',()=>{
  const h = newHome();
  assert.equal(light(h,5),false);
  assert.ok(light(h,1));
  assert.equal(light(h,1),false);
  assert.equal(light(h,2),false);
  assert.equal(canCast(h,C.SPRINGWELL,0),false);
  h.sparks = STARS.length-1;
  for (const id of [3,15,4,5]) assert.ok(light(h,id));
  for (const n of STARS) light(h,n.id);
  assert.equal(h.stars.length,STARS.length+1);
  assert.equal(h.sparks,0);
  h.spell = C.SPRINGWELL;
  const {p,a} = setup(readHome(JSON.stringify(h)),2);
  assert.equal(p.solo?.spell,C.SPRINGWELL);
  for (let i=0;i<C.BOON_COUNT;i++) assert.equal(boonLevel(p,i),2);
  assert.equal(p.lives,C.START_LIVES+2);
  assert.equal(a.maxHp,C.HERO[2].hp+55);
  assert.equal(p.flasks,4);
});

test('forging, tempering, full reloads, auto-refills and respawns use the same weapon rank',()=>{
  const home = newHome();
  assert.equal(forge(home,1),false);
  home.ore = 60;
  for (let i=0;i<MAX_RANK;i++) assert.ok(forge(home,1));
  assert.equal(forge(home,1),false);
  assert.equal(home.ore,35);
  home.weapon = 1;
  const {s,p,play} = setup(readHome(JSON.stringify(home)));
  assert.equal(p.wpn,1);
  assert.equal(p.uses,72);
  assert.equal(swingOf(p).dmg[0],C.HERO[0].dmg[0]+C.WEAPONS[1].dmg+3);
  p.uses = 20;
  s.items.push({id:s.nextId++,kind:C.IT_WEAPON,a:1,x:230,y:42,z:0,vz:0,vx:0,t:30,b:0,c:0,own:-1});
  play();
  assert.equal(p.uses,72);
  s.actors = [];
  p.actor = p.wpn = 0;
  p.respawn = 1;
  play();
  assert.equal(p.wpn,1);
  assert.equal(p.uses,72);
});

test('plots unlock by level, ripen by days played and cannot pay twice',()=>{
  const h = newHome();
  assert.equal(plant(h,1,1),false);
  assert.equal(harvest(h,0),false);
  h.xp = xpAt(6);
  assert.ok(plant(h,1,1));
  assert.ok(plant(h,2,2));
  for (let i=0;i<CROPS.length;i++) {
    assert.equal(ready(h,i),false);
    h.day++;
    assert.ok(harvest(h,i));
    assert.equal(harvest(h,i),false);
  }
  assert.equal(h.ore,5);
  assert.equal(h.sparks,3);
  assert.equal(h.xp,xpAt(6)+30);
  assert.ok(plant(h,0,2));
  assert.equal(plant(h,0,1),false);
  assert.deepEqual(readHome(JSON.stringify(h)),h);
});

test('invalid equipment, disconnected nodes and plot values cannot break the next run',()=>{
  const h = readHome(JSON.stringify({xp:1e8,ore:-2,stars:[5,5,9,1000],ranks:[4,-1,88],weapon:2,
    spell:C.MOON_SNARE,plots:[{crop:91,planted:2}]}));
  assert.equal(h.ore,0);
  assert.deepEqual(h.stars,[0]);
  assert.equal(levelOf(h),LAST_LEVEL);
  assert.equal(h.weapon,0);
  assert.equal(h.spell,0);
  assert.equal(h.plots[0].crop,-1);
  assert.equal(setup(h).p.solo?.spell,C.OAK_WARD);
});

test('local bonuses never enter rooms or their snapshots',()=>{
  const s = createState(1);
  addPlayer(s,0,1);
  const p = s.players[0];
  assert.equal(p.solo,undefined);
  assert.equal(byId(s,p.actor)!.maxHp,C.HERO[1].hp);
  assert.equal(p.flasks,1);
  p.score = 10000;
  assert.equal(new Journey().observe(newHome(),s),false);
  const normal = encodeState(s);
  p.solo = loadout(newHome(),1);
  assert.deepEqual(encodeState(s),normal);
  assert.equal(decodeState(encodeState(s))!.players[0].solo,undefined);
});

test('new quick spells heal, burst down a lane, arc to nearby foes and shatter frozen targets',()=>{
  for (const spell of [C.SPRINGWELL,C.WILDFIRE,C.STORM_KITE,C.MOON_SNARE]) {
    const {p,a,other,play,s} = setup();
    p.solo!.spell = spell;
    const target = other(24);
    const second = other(118);
    a.hp -= 60;
    if (spell===C.SPRINGWELL) a.burn=100;
    p.rune=C.EL_FLAME;
    play(C.IN_DOWN|C.IN_MAGIC);
    assert.equal(p.flasks,1);
    assert.equal(p.rune,C.EL_FLAME);
    play(0,10);
    if (spell===C.SPRINGWELL) {
      assert.equal(a.burn,0);
      assert.equal(a.hp,a.maxHp-53);
    } else if (spell===C.WILDFIRE) {
      assert.ok(target.burn>0);
      play(0,47);
      assert.ok(second.burn>0);
    } else if (spell===C.STORM_KITE) {
      assert.ok(s.items.some(it=>it.kind===C.IT_ARC));
      assert.ok(target.hp<target.maxHp && second.hp<second.maxHp);
    } else {
      assert.ok(target.frz>0 && !second.frz);
      const hp = target.hp;
      play(0,55);
      assert.ok(target.hp<hp && !target.frz);
    }
  }
});
