import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../shared/constants.ts';
import { CELL, W, H, Flow } from '../packages/sprites/src/flow.ts';
import { FlowArt } from '../packages/sprites/src/flow-art.ts';
import { castSeed, meteor, fissuresFor, turn } from '../packages/sprites/src/casting.ts';
import { SpellFlow } from '../packages/sprites/src/spell-flow.ts';

function center(dye:Float32Array) {
  let total=0,x=0,y=0;
  dye.forEach((v,i)=>{
    total+=v;
    x+=v*(i%W)*CELL;
    y+=v*Math.floor(i/W)*CELL;
  });
  assert.ok(total>0);
  return {x:x/total,y:y/total};
}

test('hot gas rises, ice settles, and mixing them produces a faster updraft',()=>{
  function cloud(mask:number) {
    const f=new Flow();
    for(let i=0;i<20;i++) {
      if(i<4) f.inject(220,120,18,0,0,mask,.68);
      f.step();
    }
    return center(f.dye[mask===C.EL_FROST ? 3 : 1]);
  }
  const fire=cloud(C.EL_FLAME),ice=cloud(C.EL_FROST);
  assert.ok(fire.y<115 && ice.y>125);
  assert.ok(cloud(C.EL_FLAME|C.EL_FROST).y<fire.y);
});

test('a solid column blocks a jet, then the jet moves through the opening',()=>{
  const f=new Flow();
  const downstream=()=>f.dye[1].some((value,k)=>k%W>43 && value>.04);
  const jet=()=>{f.inject(92,135,17,5,0,2,.75);f.step();};
  for(let i=0;i<24;i++) {
    f.obstacle(120,135,9,180,0,0);
    jet();
  }
  assert.ok(!downstream());
  assert.ok(f.dye[1].every((v,k)=>!f.solid[k] || v===0));
  f.solid.fill(0);
  for(let i=0;i<24;i++) jet();
  assert.ok(downstream());
});

test('moving solids leave a wake and camera motion carries existing dye',()=>{
  const f=new Flow();
  f.obstacle(240,150,13,22,4,0);
  f.step();
  assert.ok(f.u.some((v,i)=>!f.solid[i] && v>.1));
  f.reset();
  f.inject(180,120,15,0,0,1,.6);
  f.step(-6,3);
  assert.ok(Math.abs(center(f.dye[0]).x-174)<.1);
  assert.ok(Math.abs(center(f.dye[0]).y-123)<.2);
  f.reset();
  assert.ok(f.u.every(v=>v===0) && f.v.every(v=>v===0));
  assert.ok(f.dye.every(layer=>layer.every(v=>v===0)));
});

test('each ritual and quick spell emits native pixels and lights a nearby surface',()=>{
  const fx=new SpellFlow(),art=new FlowArt();
  const ages=[0,12,16,6,10,101,10,75,12,10,15,5,10,120,10,90,35,22,30,30,28,12,20,20,25,11,9,11];
  for(let id=1;id<C.SPELL_TICKS.length;id++) {
    fx.reset();
    const t=ages[id];
    if(id<C.OAK_WARD) fx.ritual(id,t,C.SPELL_TICKS[id]-t,240,200,240,154,3);
    else fx.quick(id,t,240,200,1,1);
    fx.air.step();
    art.raster(fx.air);
    const k=art.density.findIndex(v=>v>.05);
    assert.ok(k>=0,C.SPELL_NAMES[id]);
    assert.ok(art.light((k%W)*CELL,Math.floor(k/W)*CELL));
    assert.ok(art.pixels.some((v,i)=>i%4===3 && v>0));
  }
  art.clear();
  assert.ok(!art.light(240,200));
  assert.equal(art.pixels.length,C.VIEW_W*C.VIEW_H*4);
});

test('overlapping effects stay finite at screen edges and dissipate after emission stops',()=>{
  const fx=new SpellFlow(),f=fx.air;
  for(let t=0;t<45;t++) {
    f.solid.fill(0);
    f.obstacle(3,180,15,20,-7,4);
    fx.ritual(2,t,60-t,450,205,391,155,8);
    fx.quick(C.CYCLONE,t,18,190,1,-1);
    fx.quick(C.WINTER_STAR,t,4,205,.8,1);
    fx.arc(22,120,-80,175,4,t);
    f.step(-1,0);
    fx.motes.step(f,-1,0);
  }
  for(const field of [f.u,f.v,...f.dye]) {
    assert.equal(field.length,W*H);
    assert.ok(field.every(v=>Number.isFinite(v) && Math.abs(v)<=2.61));
  }
  f.solid.fill(0);
  for(let i=0;i<72;i++) f.step();
  assert.ok(f.dye.every(layer=>layer.every(v=>v===0)));
});

test('spell variations replay by cast and keep every meteor on its impact mark',()=>{
  const traces=new Set<string>();
  const angles=new Set<number>();
  const slopes=new Set<number>();
  for(let id=1;id<=16;id++) {
    const seed=castSeed(41,id);
    const cracks=fissuresFor(seed);
    assert.equal(cracks,fissuresFor(castSeed(41,id)));
    assert.ok(cracks.every(c=>c.delay>=0 && c.delay<8 && c.depth>=18 && c.depth<=90));
    traces.add(JSON.stringify(cracks));
    angles.add(turn(seed,18,.084));
    for(let beat=0;beat<3;beat++) {
      const t=beat*30;
      const shot=meteor(seed,t,1);
      slopes.add(Math.sign(shot.tilt));
      assert.equal(shot.x,-meteor(seed,t,-1).x);
      assert.ok(shot.h>meteor(seed,t+1,1).h);
      const hit=meteor(seed,t+18,1);
      assert.equal(hit.h,0);
      assert.equal(hit.x,0);
      assert.equal(hit.tilt,shot.tilt);
    }
  }
  assert.equal(slopes.size,2);
  assert.ok(traces.size>=10 && angles.size>=14);
});
