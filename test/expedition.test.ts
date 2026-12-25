import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../shared/constants.ts';
import { addPlayer, createState, step } from '../shared/simulation.ts';
import { decodeState, encodeState } from '../shared/protocol.ts';
import { newHome, loadout, Journey } from '../client/progression.ts';
import { packRun, unpackRun } from '../client/expedition.ts';

test('a suspended encounter retains its exact state without paying rewards twice', () => {
  const home = newHome();
  const state = createState(1234,C.ABBEY,true);
  const run = new Journey();
  addPlayer(state,0,2,loadout(home,2));
  state.players[0].score=12345;
  for (let i=0;i<120;i++) {
    step(state);
    run.observe(home,state);
  }
  const paid=structuredClone(home);
  const saved=unpackRun(packRun(state,run,'Ari'))!;
  assert.equal(saved.name,'Ari');
  assert.deepEqual(saved.state,state);
  saved.run.observe(home,saved.state);
  assert.deepEqual(home,paid);
  for (let i=0;i<160;i++) {
    step(state);
    step(saved.state);
  }
  assert.deepEqual(saved.state,state);
});

test('reject invalid, multiplayer and finished saves', () => {
  const state=createState(2);
  const run=new Journey();
  addPlayer(state,0,1);
  assert.equal(unpackRun(packRun(state,run,'Ari')),undefined);
  state.players[0].solo=loadout(newHome(),1);
  const raw=packRun(state,run,'Ari');
  assert.ok(unpackRun(raw));
  assert.equal(unpackRun(raw.slice(0,-1)),undefined);
  assert.equal(unpackRun(raw.replace('"actors"','"missing"')),undefined);
  state.phase=C.PH_END;
  assert.equal(unpackRun(packRun(state,run,'Ari')),undefined);
});

test('the snapshot retains slain revenants in the new districts', () => {
  const state=createState(546,C.ABBEY);
  state.revSlain=(1<<C.ABBEY)|(1<<C.MINES)|1;
  assert.equal(decodeState(encodeState(state))?.revSlain,state.revSlain);
});
