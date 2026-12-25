import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../shared/constants.ts';
import { addPlayer, byId, step, createState, boonLevel, swingOf } from '../shared/simulation.ts';
import { decodeInput, encodeInput, decodeState, encodeState } from '../shared/protocol.ts';
import {
  newHome, readHome, light, canCast, loadout, forge, levelOf, harvest, plant, ready,
  Journey, STARS, CROPS, MAX_RANK, LAST_LEVEL, xpAt, DAY_SCORE, VEIL, awaken, gate,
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

test('a scoreless defeat and the starter harvest leave the first level just within reach',()=>{
  const {s,run,home} = setup();
  assert.equal(run.observe(home,s),false);
  assert.equal(home.day,1);
  s.phase = C.PH_WIPE;
  run.observe(home,s);
  const save = JSON.stringify(home);
  assert.equal(home.xp,67);
  assert.equal(levelOf(home),1);
  assert.equal(home.sparks,1);
  assert.equal(home.ore,1);
  assert.ok(ready(home,0));
  for (let i=0;i<600;i++) { step(s); assert.equal(run.observe(home,s),false); }
  assert.equal(JSON.stringify(home),save);
  const reloaded = readHome(save);
  assert.deepEqual(reloaded,home);
  assert.ok(harvest(reloaded,0));
  assert.equal(reloaded.xp,97);
  assert.equal(levelOf(reloaded),1);
  const next = setup(reloaded);
  next.p.score = DAY_SCORE;
  next.run.observe(reloaded,next.s);
  assert.equal(levelOf(reloaded),2);
  assert.equal(reloaded.sparks,2);
  for (let cls=0; cls<4; cls++) {
    const {a,p} = setup(reloaded,cls);
    assert.equal(a.maxHp,C.HERO[cls].hp+18);
    assert.equal(p.flasks,2);
    assert.ok(canCast(reloaded,C.OAK_WARD,cls));
  }
});

test('solo levels start at 100 XP and cost 15 more at every step',()=>{
  const home = newHome();
  assert.equal(xpAt(1),0);
  for (let lv=1;lv<LAST_LEVEL;lv++) {
    assert.equal(xpAt(lv+1)-xpAt(lv),100+15*(lv-1));
    home.xp=xpAt(lv+1)-1;
    assert.equal(levelOf(home),lv);
    home.xp++;
    assert.equal(levelOf(home),lv+1);
  }
});

test('older saves keep their level, partial progress and spent sparks across reloads',()=>{
  const oldXpAt = (level:number) => (level-1)*(40+5*(level-1));
  for (let lv=1;lv<=LAST_LEVEL;lv++) {
    const cost=oldXpAt(lv+1)-oldXpAt(lv);
    for (const progress of [0,Math.floor(cost/2),cost-1]) {
      const saved = readHome(JSON.stringify({ xp:oldXpAt(lv)+progress, sparks:0, stars:[0,1] }));
      assert.equal(levelOf(saved),lv);
      if (lv<LAST_LEVEL) {
        const distance=(saved.xp-xpAt(lv))/(xpAt(lv+1)-xpAt(lv));
        assert.ok(Math.abs(distance-progress/cost)<=.005);
      }
      assert.equal(saved.sparks,0);
      assert.deepEqual(saved.stars,[0,1]);
      assert.deepEqual(readHome(JSON.stringify(saved)),saved);
    }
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
  assert.equal(a.maxHp,start);
  p.score = 220*(xpAt(2)-12);
  run.observe(home,s);
  assert.ok(a.maxHp>start);
  assert.equal(a.hp,a.maxHp);
  assert.equal(home.ore,3);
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
  assert.equal(home.stages,10);
  assert.equal(home.day,2);
  assert.deepEqual(run.finds,[7]);
  assert.equal(home.ore,23);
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

test('old saves keep their paths and the Veil only accepts consecutive unlocks',()=>{
  const old = newHome();
  old.sparks = 36;
  const {veil, ...legacy} = old;
  const h = readHome(JSON.stringify(legacy));
  assert.deepEqual(h,old);
  assert.equal(awaken(h,0),false);
  assert.equal(awaken(h,-1),false);
  assert.equal(awaken(h,12),false);
  assert.equal(h.sparks,36);
  for (const n of STARS) assert.ok(light(h,n.id));
  for (let i=0;i<VEIL.length;i++) {
    if (i%3===0) assert.equal(awaken(h,i+1),false);
    assert.ok(awaken(h,i));
    assert.equal(awaken(h,i),false);
    if (i%3===2) {
      const spell=C.IRON_HALO+Math.floor(i/3);
      assert.ok(canCast(h,spell,0));
      h.spell=spell;
      assert.equal(loadout(readHome(JSON.stringify(h)),3).spell,spell);
    }
  }
  assert.equal(h.sparks,0);
  assert.equal(h.veil,4095);
  assert.deepEqual(readHome(JSON.stringify(h)),h);
  const broken=readHome(JSON.stringify({...h,stars:[0,1],veil:4094}));
  assert.equal(broken.veil,0);
  assert.equal(broken.spell,0);
});

function unlocked() {
  const h=newHome();
  h.sparks=16;
  VEIL.forEach((_,i)=>{
    if (i%3===0) assert.ok(light(h,gate(i)));
    assert.ok(awaken(h,i));
  });
  return setup(h);
}

test('the four Veil spells follow the caster, mark foes, pierce a lane and freeze at range',()=>{
  for (const spell of [C.IRON_HALO,C.STARFALL,C.THUNDER_GATE,C.WINTER_STAR]) {
    const {p,play,s,a,other} = unlocked();
    p.solo!.spell=spell;
    const target=other(spell===C.IRON_HALO ? 30 : 100);
    const second=other(190);
    const hp=a.hp;
    const flasks=p.flasks;
    play(C.IN_DOWN|C.IN_MAGIC);
    assert.equal(p.flasks,flasks-1);
    const it=s.items.find(t=>t.kind===C.IT_SPELL && t.a===spell)!;
    if (spell===C.IRON_HALO) {
      a.x+=8;
      s.items.push({id:s.nextId++,kind:C.IT_PROJ,a:C.PR_ARROW,b:50,c:1,own:-1,
        x:a.x+6,y:a.y,z:16,vx:-6,vz:0,t:0});
      play(0,10);
      assert.equal(it.x,a.x);
      assert.equal(a.hp,hp);
      assert.ok(!s.items.some(t=>t.kind===C.IT_PROJ));
    } else if (spell===C.STARFALL) {
      assert.equal(it.x,target.x);
      play(0,20);
      assert.equal(second.hp,second.maxHp);
    } else if (spell===C.THUNDER_GATE) {
      const behind=other(-15);
      play(0,10);
      assert.ok(second.hp<second.maxHp);
      assert.equal(behind.hp,behind.maxHp);
    } else {
      play(0,38);
      assert.ok(target.frz>0 && second.frz>0);
    }
    assert.ok(target.hp<target.maxHp);
  }
});

test('Skybound, Earthshaker and Cold Snap add a second leap, a landing shock and a freezing spin',()=>{
  const {a,p,play,other}=unlocked();
  play(C.IN_JUMP);
  play(0,8);
  play(C.IN_JUMP);
  assert.equal(p.jumps,2);
  play(0,6);
  play(C.IN_JUMP);
  assert.equal(p.jumps,2);
  Object.assign(a,{st:C.ST_AIRATK,t:20,z:0,vz:0});
  const target=other(-50);
  play();
  assert.ok(target.hp<target.maxHp);
  const spin=unlocked();
  const foe=spin.other(22);
  spin.play(J|C.IN_JUMP);
  spin.play(0,8);
  assert.ok(foe.frz>0);
});

test('Cinderstep burns, Kindling pays every sixth kill and Echo Edge fires on a combo finish',()=>{
  const {s,p,play,other}=unlocked();
  const foe=other(8);
  play(C.IN_EVADE);
  play(0,2);
  assert.ok(foe.burn>0);
  assert.ok(s.items.some(it=>it.kind===C.IT_MAGMA));
  const finisher=unlocked();
  finisher.play(J);
  finisher.a.combo=2;
  finisher.play(0,C.heroHitTick(swingOf(finisher.p).ticks)+1);
  assert.ok(finisher.s.items.some(it=>it.kind===C.IT_PROJ && it.a===C.PR_SPARK));
  const before=p.flasks;
  p.solo!.kills=5;
  foe.hp=1;
  play(0,15);
  assert.equal(p.solo!.kills,6);
  assert.equal(p.flasks,before+1);
});

test('Winter Feast works at full HP and Last Stand can save a life only once',()=>{
  const {s,p,a,play}=unlocked();
  const before=p.flasks;
  a.burn=100;
  const drop={id:s.nextId++,kind:C.IT_BREAD,a:0,b:0,c:0,own:-1,x:a.x,y:a.y,z:0,vx:0,vz:0,t:30};
  s.items.push(drop);
  play();
  assert.equal(a.burn,0);
  assert.equal(p.flasks,before+1);
  const shoot=()=>{
    s.items.push({...drop,id:s.nextId++,kind:C.IT_PROJ,a:C.PR_ARROW,b:500,c:1,
      x:a.x+6,z:16,vx:-6,t:0});
    play();
  };
  shoot();
  assert.equal(a.hp,1);
  assert.ok(a.inv>0 && p.solo!.saved);
  Object.assign(a,{inv:0,hitstop:0,st:C.ST_FREE});
  shoot();
  assert.equal(a.hp,0);
});
