import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RoadCamera, MARGIN } from '../client/camera.ts';
import { DEPTH, VIEW_W, VIEW_H, GROUND_TOP, STAGES } from '../shared/constants.ts';

test('every projected road covers the viewport and maps feet to the right scanline',()=>{
  const lens = new RoadCamera();
  for (let stage=0; stage<STAGES.length; stage++) {
    for (let cam=0; cam<3500; cam+=97) {
      lens.follow(stage,cam,cam%DEPTH,cam);
      assert.equal(lens.y(0),lens.horizon);
      assert.ok(Math.abs(lens.y(DEPTH)-(VIEW_H-12))<1e-8);
      for (let row=lens.horizon;row<VIEW_H;row++) {
        const y=lens.lane(row);
        assert.ok(y>=0 && Math.round(y)<VIEW_H-GROUND_TOP);
        assert.ok(Math.abs(lens.y(y)-row)<1e-8);
        assert.ok(lens.lane(row+1)>y);
        assert.ok(lens.x(-MARGIN,y)<=0 && lens.x(VIEW_W+MARGIN,y)>=VIEW_W);
        assert.ok(lens.x(12,y)>0 && lens.x(VIEW_W-12,y)<VIEW_W);
      }
    }
    assert.ok(lens.width(0)<lens.width(DEPTH));
    assert.ok(lens.height(0)<lens.height(DEPTH));
  }
});

test('the camera tracks depth once per tick and stays level with reduced motion',()=>{
  const lens = new RoadCamera();
  lens.follow(2,0,0,1);
  const start=lens.horizon;
  lens.follow(2,0,DEPTH,1);
  assert.equal(lens.horizon,start);
  lens.follow(2,0,DEPTH,9);
  assert.ok(lens.horizon>start);
  lens.reset();
  lens.follow(2,100,DEPTH,1,true);
  const far=[lens.x(10,0),lens.y(10)];
  lens.follow(2,600,0,40,true);
  assert.deepEqual([lens.x(10,0),lens.y(10)],far);
});

test('depth changes cannot jump a whole display pixel in a single quarter-lane step',()=>{
  const lens=new RoadCamera();
  lens.follow(0,0,0,1);
  for(let y=.25;y<=DEPTH;y+=.25) {
    // At 3x a 60-unit hero is 180 pixels tall before projection.
    assert.ok(180*(lens.height(y)-lens.height(y-.25)) < 1);
  }
  for(let tick=2;tick<=24;tick++) {
    const horizon=lens.horizon;
    lens.follow(0,0,DEPTH,tick);
    assert.ok(Math.abs(lens.horizon-horizon)<=2/3+1e-8);
  }
});

test('each planted step counters the local road projection at both edges and in both facings',()=>{
  const lens=new RoadCamera();
  for(let stage=0;stage<STAGES.length;stage++) for(const y of [2,DEPTH/2,DEPTH-2]) {
    lens.follow(stage,250,y,10);
    for(const x of [40,VIEW_W-40]) for(const face of [-1,1]) {
      for(const [across,depth] of [[1,0],[1,-1],[0,1],[0,-1]]) {
        const [u,v]=lens.stepVector(x,y,face,across,depth);
        const scale=lens.height(y);
        const nextY=y+depth*.6;
        assert.ok(Math.abs(lens.x(x+face*across,nextY)-u*scale*face-lens.x(x,y))<1e-8);
        assert.ok(Math.abs(lens.y(nextY)-v*scale-lens.y(y))<1e-8);
      }
    }
  }
});
