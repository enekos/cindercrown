import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as C from '../shared/constants.ts';
import * as Ops from '../shared/sorties.ts';
import { decodeState, encodeState } from '../shared/protocol.ts';
import { addPlayer, byId, createState, isFoe, isMount, step, swingOf } from '../shared/simulation.ts';
import type { State } from '../shared/types.ts';

function advance(s:State, ticks:number) {
  for(let i=0;i<ticks;i++) step(s);
}

function setup(type:number, rescued=0, boss=false) {
  let seed=1;
  while (seed<1000 && Ops.sortie(seed,0,0)!==type) seed++;
  assert.equal(Ops.sortie(seed,0,0),type);
  const s=createState(seed);
  addPlayer(s,0,0);
  const hero=byId(s,s.players[0].actor)!;
  s.actors=[hero];
  s.rescued=rescued;
  s.wave=boss ? C.STAGES[0].waves.length-1 : 0;
  s.camX=C.STAGES[0].waves[s.wave].x-C.VIEW_W;
  hero.x=s.camX+32;
  hero.y=40;
  hero.st=C.ST_FREE;
  hero.z=0;
  hero.inv=250;
  step(s);
  assert.equal(s.locked,1);
  const event=s.items.find(it=>it.kind===C.IT_SORTIE);
  if(!boss) assert.equal(event?.a,type);
  const foes=s.actors.filter(a=>isFoe(a.kind));
  for (const foe of foes) {
    foe.hitstop=250;
    foe.inv=0;
    foe.x=s.camX+240;
    foe.y=40;
    foe.z=0;
  }
  return {s,hero,event,foes};
}

test('each stage shuffles a fresh deck without repeats before its boss',()=>{
  const first=new Set<number>();
  for(let seed=1;seed<128;seed++) {
    first.add(Ops.sortie(seed,0,0));
    C.STAGES.forEach((stage,i)=>{
      const deck=stage.waves.slice(0,-1).map((_,j)=>Ops.sortie(seed,i,j));
      assert.ok(deck.every(id=>id>=Ops.MAIL && id<=Ops.STAMPEDE));
      assert.equal(new Set(deck).size,deck.length);
    });
  }
  assert.equal(first.size,5);
  assert.equal(C.STAGES.flatMap(stage=>stage.props).filter(p=>p[2]===C.PROP_CAGE).length,20);
});

test('parachutes land intact, with a bonus rune for the rescue crew',()=>{
  for (const n of [0,1]) {
    const {s,event}=setup(Ops.MAIL,n);
    advance(s,56);
    const chute=s.items.find(it=>it.kind===C.IT_AIRDROP)!;
    assert.equal(chute.a,C.IT_FLASK);
    assert.ok(chute.z>0);
    const copy=decodeState(encodeState(s))!;
    assert.equal(copy.route,s.route);
    assert.equal(copy.rescued,n);
    for(const state of [s,copy]) advance(state,160);
    assert.deepEqual(encodeState(s),encodeState(copy));
    assert.equal(s.items.filter(it=>it.kind===C.IT_RUNE).length,n);
    assert.ok(s.items.some(it=>it.kind===C.IT_FLASK && it.z===0));
    assert.equal(s.items.find(it=>it.kind===C.IT_WEAPON)?.a,event!.b);
    assert.ok(!s.items.some(it=>it.kind===C.IT_AIRDROP || it.kind===C.IT_SORTIE));
  }
});

test('the first rescue unlocks boss air support, and friendly bombs spare players',()=>{
  assert.equal(setup(Ops.MAIL,0,true).event,undefined);
  for (const count of [1,2,7]) {
    const {s,event,hero,foes}=setup(Ops.MAIL,count,true);
    assert.equal(event?.a,Ops.RAID);
    assert.equal(event?.c,Math.min(3,count));
    advance(s,52);
    const bomb=s.items.find(it=>it.kind===C.IT_AIRDROP)!;
    assert.equal(bomb.a,0);
    hero.inv=0;
    hero.x=bomb.x;
    hero.y=bomb.y;
    const hp=hero.hp;
    advance(s,Ops.SHELL_TIME);
    assert.ok(foes.some(v=>v.hp<v.maxHp));
    assert.equal(hero.hp,hp);
  }
});

test('intercepting payroll drops supplies and breaking a gun cancels its shells',()=>{
  for(const type of [Ops.PAYROLL,Ops.MORTAR]) {
    const {s,hero}=setup(type);
    const cart=s.actors.find(a=>a.kind===C.K_PROP)!;
    const p=s.players[0];
    advance(s,70);
    const hits=type===Ops.PAYROLL ? 3 : 4;
    for(let i=0;i<hits;i++) {
      hero.x=cart.x-24;
      hero.y=cart.y;
      hero.face=1;
      hero.hitstop=0;
      hero.st=C.ST_ATTACK;
      hero.atkN++;
      hero.t=C.heroHitTick(swingOf(p).ticks)-1;
      step(s);
      assert.equal(cart.hp,hits-i-1);
    }
    assert.equal(p.score,type===Ops.PAYROLL ? 500 : 250);
    assert.ok(s.items.some(it=>it.kind===C.IT_WEAPON));
    if(type===Ops.PAYROLL) assert.ok(s.items.some(it=>it.kind===C.IT_RUNE));
    advance(s,40);
    assert.ok(!byId(s,cart.id));
    assert.ok(!s.items.some(it=>it.kind===C.IT_HAZARD));
  }
});

test('the siege crawler gives warning at the targeted lane before each shot',()=>{
  const {s,hero}=setup(Ops.MORTAR);
  let t=0;
  for (const fire of Ops.GUN_TICKS) {
    advance(s,fire-t-1);
    assert.ok(!s.items.some(it=>it.kind===C.IT_HAZARD));
    step(s);
    const warning=s.items.find(it=>it.kind===C.IT_HAZARD)!;
    assert.ok(warning.t>30);
    assert.equal(warning.x,hero.x);
    assert.equal(warning.y,hero.y);
    t=fire;
  }
});

test('all three stampeding animals settle into rideable mounts',()=>{
  const {s,event,hero}=setup(Ops.STAMPEDE);
  advance(s,110);
  const herd=s.actors.filter(a=>isMount(a.kind) && a.sp>0);
  assert.equal(herd.length,3);
  assert.ok(herd.every(a=>a.kind===event!.b));
  advance(s,78);
  assert.ok(herd.every(a=>a.sp===0));
  hero.x=herd[0].x;
  hero.y=herd[0].y;
  s.players[0].inp=C.IN_USE;
  step(s);
  assert.equal(hero.mount,herd[0].id);
});


test('the crew and route survive a stage transition and reset on a new run',()=>{
  const {s}=setup(Ops.MAIL,2);
  s.phase=C.PH_CLEAR;
  s.phaseT=239;
  step(s);
  assert.equal(s.phase,C.PH_BOON);
  const copy=decodeState(encodeState(s))!;
  copy.phaseT=C.BOON_TICKS-1;
  step(copy);
  assert.equal(copy.stage,1);
  assert.equal(copy.phase,C.PH_PLAY);
  assert.equal(copy.rescued,2);
  assert.equal(copy.route,s.route);
  assert.equal(createState(s.route).rescued,0);
});

test('grabbing the reins early cancels the stampede for that mount',()=>{
  const {s,hero}=setup(Ops.STAMPEDE);
  advance(s,72);
  const mount=s.actors.find(a=>isMount(a.kind) && a.sp>0)!;
  hero.x=mount.x;
  hero.y=mount.y;
  s.players[0].inp=C.IN_USE;
  step(s);
  assert.equal(hero.mount,mount.id);
  assert.equal(mount.sp,0);
});
