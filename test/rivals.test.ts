import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as C from '../shared/constants.ts';
import { addPlayer, byId, createState, practiceRival, step } from '../shared/simulation.ts';
import { decodeState, encodeState } from '../shared/protocol.ts';
import { rivalOf, rivals, rollingKeg } from '../shared/rivals.ts';

function encounter(kind:number) {
  const s=createState(23,rivalOf(kind)!.stage);
  addPlayer(s,0,C.CLS_DANCER);
  practiceRival(s,kind);
  const hero=byId(s,s.players[0].actor)!;
  const foe=s.actors.find(a=>a.kind===kind)!;
  const prop=s.actors.find(a=>a.kind===C.K_HOUND || a.kind===C.K_PROP)!;
  function tick(n:number,input=0) {
    for(let i=0;i<n;i++) {
      s.players[0].inp=input;
      step(s);
    }
  }
  return {s,hero,foe,prop,tick};
}

test('an incoming keg hurts a stationary hero and a counter sends it back into the kicker',()=>{
  const direct=encounter(C.K_KEGKICKER);
  direct.tick(165);
  assert.ok(direct.hero.hp<direct.hero.maxHp);
  for(const input of [C.IN_ATTACK,C.IN_USE]) {
    const {hero,foe,prop,tick}=encounter(C.K_KEGKICKER);
    tick(90);
    assert.ok(rollingKeg(prop) && prop.vx<0);
    const reach=input===C.IN_USE ? 25 : 31;
    for(let i=0;i<60 && prop.x-hero.x>reach;i++) tick(1);
    tick(1,input);
    tick(6);
    assert.ok(prop.vx>0 && !rollingKeg(prop));
    tick(45);
    assert.equal(hero.hp,hero.maxHp);
    assert.ok(foe.hp<foe.maxHp);
  }
});

test('a frost wave can be jumped or interrupted by breaking its crystal',()=>{
  const direct=encounter(C.K_RIMECALLER);
  direct.tick(123);
  assert.ok(direct.hero.frz && direct.hero.hp<direct.hero.maxHp);
  const jump=encounter(C.K_RIMECALLER);
  jump.tick(103);
  jump.tick(1,C.IN_JUMP);
  jump.tick(35);
  assert.equal(jump.hero.hp,jump.hero.maxHp);
  const {hero,foe,prop,tick}=encounter(C.K_RIMECALLER);
  tick(49);
  assert.equal(foe.sp,prop.id);
  hero.x=prop.x-21;
  tick(1,C.IN_ATTACK);
  tick(10);
  assert.equal(prop.hp,0);
  assert.equal(foe.sp,0);
  assert.ok(foe.frz>0);
});

test('the loose hound belongs to whoever mounted it first',()=>{
  const direct=encounter(C.K_BINDER);
  direct.tick(130);
  assert.equal(direct.prop.rider,direct.foe.id);
  assert.equal(direct.foe.mount,direct.prop.id);
  const {hero,foe,prop,tick}=encounter(C.K_BINDER);
  tick(96);
  assert.equal(foe.sp,prop.id);
  hero.x=prop.x-10;
  tick(1,C.IN_USE);
  tick(36);
  assert.equal(prop.rider,hero.id);
  assert.equal(hero.mount,prop.id);
  assert.equal(foe.mount,0);
  assert.equal(foe.sp,0);
});

test('a fence absorbs a charge and stuns Ironback, a crate breaks under it',()=>{
  const {hero,foe,prop,tick}=encounter(C.K_IRONBACK);
  tick(125);
  assert.equal(prop.hp,0);
  assert.equal(foe.st,C.ST_HURT);
  assert.equal(hero.hp,hero.maxHp);
  tick(48);
  assert.equal(foe.st,C.ST_HURT);
  tick(16);
  assert.equal(foe.st,C.ST_FREE);
  const through=encounter(C.K_IRONBACK);
  through.prop.sub=C.PROP_CRATE;
  through.prop.hp=through.prop.maxHp=1;
  through.tick(125);
  assert.equal(through.prop.hp,0);
  assert.equal(through.foe.st,C.ST_TACKLE);
  through.tick(30);
  assert.ok(through.hero.hp<through.hero.maxHp);
});

test('rival attacks and object links survive a room snapshot',()=>{
  for(const {kind} of rivals) {
    const {s,foe,tick}=encounter(kind);
    tick(kind===C.K_BINDER ? 94 : 65);
    const copy=decodeState(encodeState(s))!;
    const restored=byId(copy,foe.id)!;
    assert.equal(copy.practiceFoe,undefined);
    assert.equal(restored.kind,kind);
    assert.equal(restored.st,C.ST_WINDUP);
    assert.equal(restored.sp,foe.sp);
    if(foe.sp) assert.ok(byId(copy,restored.sp));
  }
});
