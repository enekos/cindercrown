import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../shared/constants.ts';
import { addPlayer, byId, createState, practiceMount, step } from '../shared/simulation.ts';
import { decodeState, encodeState } from '../shared/protocol.ts';
import { FOLLOW_UP, STOMP_RADIUS, steedOf } from '../shared/riding.ts';
import { advanceRide, mountPose } from '../packages/sprites/src/mount-motion.ts';

const attack=C.IN_ATTACK | C.IN_USE;

function arena(kind:number) {
  const s=createState(23);
  s.actors=[];
  addPlayer(s,0,0);
  practiceMount(s,kind);
  const p=s.players[0];
  const a=byId(s,p.actor)!;
  const m=byId(s,a.mount)!;
  Object.assign(a,{x:135,y:42,z:0,st:C.ST_FREE,inv:0});
  function tick(input=0,n=1) {
    p.inp=input;
    for (let i=0;i<n;i++) step(s);
  }
  // Stationary, multi-hit targets lose one HP per distinct contact.
  function target(dx:number,dy=0) {
    const prop={...a,id:s.nextId++,kind:C.K_PROP,sub:C.PROP_CHEST,mount:0,
      x:a.x+dx,y:a.y+dy,hp:8,maxHp:8};
    s.actors.push(prop);
    return prop;
  }
  return {s,a,m,p,tick,target};
}

test('a ram can steer while charging, hit once per pass and brake immediately',()=>{
  const {a,tick,target}=arena(C.K_RAM);
  const crate=target(40);
  tick(attack);
  tick(C.IN_UP,7);
  assert.ok(a.y<37 && a.vx>4);
  assert.equal(crate.hp,7);
  const x=a.x;
  tick(C.IN_LEFT);
  assert.equal(a.st,C.ST_FREE);
  assert.equal(a.x,x);
  tick(C.IN_LEFT);
  assert.ok(a.x<x);
});

test('the hound can sweep three bursts in different directions without stopping',()=>{
  const {a,tick,target}=arena(C.K_HOUND);
  const right=target(48),left=target(-48);
  tick(attack);
  tick(C.IN_RIGHT,6);
  assert.equal(right.hp,7);
  assert.ok(a.x>135);
  tick(C.IN_LEFT|C.IN_UP,8);
  assert.equal(left.hp,7);
  assert.equal(a.face,-1);
  assert.ok(a.y<42);
  tick(C.IN_RIGHT,8);
  assert.equal(right.hp,6);
  assert.equal(mountPose(C.K_HOUND,a).pulse,1);
  tick(0,8);
  assert.equal(a.st,C.ST_FREE);
});

test('tongue extension matches the exact frame and range of a lash',()=>{
  const {a,tick,target}=arena(C.K_TOAD);
  const {reach,hits}=steedOf(C.K_TOAD);
  const inside=target(reach),outside=target(reach+1);
  tick(attack);
  tick(0,hits[0]-1);
  assert.equal(inside.hp,8);
  tick();
  assert.equal(inside.hp,7);
  assert.equal(outside.hp,8);
  assert.equal(mountPose(C.K_TOAD,a).pulse,1);
});

test('toad dive strikes once on landing, on both sides and only in the same lane',()=>{
  const {a,tick,target}=arena(C.K_TOAD);
  const front=target(STOMP_RADIUS),rear=target(-STOMP_RADIUS),other=target(0,23);
  tick(C.IN_JUMP);
  tick(0,9);
  tick(attack);
  assert.ok(a.vz<=-5.4);
  assert.equal(front.hp,8);
  assert.equal(rear.hp,8);
  tick(0,20);
  assert.equal(a.z,0);
  assert.equal(a.st,C.ST_FREE);
  assert.deepEqual([front.hp,rear.hp,other.hp],[7,7,8]);
});

test('a follow-up survives hitstop and a network snapshot, then fires just once',()=>{
  const {s,a,tick}=arena(C.K_RAM);
  tick(attack);
  tick(0,steedOf(C.K_RAM).ticks-FOLLOW_UP);
  a.hitstop=2;
  tick(attack);
  const copy=decodeState(encodeState(s))!;
  const hero=byId(copy,copy.players[0].actor)!;
  assert.equal(hero.buf,C.IN_ATTACK);
  for (let i=0;i<=FOLLOW_UP;i++) {
    copy.players[0].inp=0;
    step(copy);
    tick();
  }
  assert.equal(hero.st,C.ST_MOUNTATK);
  assert.equal(hero.t,0);
  assert.equal(hero.buf,0);
  assert.equal(copy.players[0].attacks,2);
  assert.deepEqual(encodeState(copy),encodeState(s));
  tick(0,31);
  assert.equal(a.st,C.ST_FREE);
});

test('jumping can cancel after contact, and a tap just before landing starts the next jump',()=>{
  const {a,p,tick}=arena(C.K_TOAD);
  tick(attack);
  tick(C.IN_JUMP);
  assert.equal(a.st,C.ST_MOUNTATK);
  tick(0,8);
  assert.equal(a.st,C.ST_AIR);
  assert.equal(p.jumps,1);
  tick(0,40);
  assert.ok(a.z>0 && a.vz<0);
  tick(C.IN_JUMP);
  tick(0,5);
  assert.equal(p.jumps,2);
  assert.ok(a.vz>0);
});

test('Use dismounts mid-attack and clears both ends of the saddle',()=>{
  const {a,m,tick}=arena(C.K_HOUND);
  tick(attack);
  tick();
  tick(C.IN_USE);
  assert.equal(a.st,C.ST_AIR);
  assert.equal(a.mount,0);
  assert.equal(m.rider,0);
  assert.equal(a.buf,0);
});

test('stride follows ground distance across action changes and suspends in the air',()=>{
  const {a}=arena(C.K_RAM);
  const ride=advanceRide(a,C.K_RAM,0);
  const moving={...a,x:a.x+8,st:C.ST_MOUNTATK,t:0};
  const rush=advanceRide(moving,C.K_RAM,4,{...a,ride});
  assert.equal(rush.phase,8/steedOf(C.K_RAM).stride);
  const air={...moving,z:12,x:moving.x+4};
  const jump=advanceRide(air,C.K_RAM,5,{...moving,ride:rush});
  assert.equal(jump.phase,rush.phase);
  const land=advanceRide(moving,C.K_RAM,6,{...air,ride:jump});
  assert.equal(land.landing,1);
  assert.equal(land.phase,rush.phase);
  assert.equal(advanceRide(a,C.K_RAM,6,{...moving,ride:land}),land);
  assert.equal(advanceRide(a,C.K_HOUND,7,{...moving,ride:land}).phase,0);
});
