import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { assets } from '@cindercrown/sprites/build';
import { company } from '../packages/sprites/src/company.ts';
import { menagerie } from '../packages/sprites/src/menagerie.ts';
import type { Cut } from '../packages/sprites/src/parts.ts';

function checkAtlas(file:string, pieces:readonly Cut[]) {
  const png = readFileSync(join(assets,file+'.png'));
  const width=png.readUInt32BE(16), height=png.readUInt32BE(20);
  for (const [i,cut] of pieces.entries()) {
    const [x,y,w,h,u,v]=cut;
    const label=file+' piece '+i;
    assert.ok(cut.every(Number.isInteger),label);
    assert.ok(x>=3 && y>=3 && x+w<=width-3 && y+h<=height-3 && w>0 && h>0,label);
    assert.ok(u>=0 && v>=0 && u+w<=390 && v+h<=390,label);
    for(const [a,b,c,d] of pieces.slice(0,i)) {
      assert.ok(x+w+6<=a || a+c+6<=x || y+h+6<=b || b+d+6<=y,label+' overlaps a sampling margin');
    }
  }
}

test('the enemy roster has a front, back and four hinged limbs per actor',()=>{
  assert.deepEqual(company.map(m=>m.id),[
    'husk','raider','brute','archer','shield','hexer','bomber','vesh','ysh','orrik','hald','ember',
  ]);
  const cuts:Cut[]=[];
  for(const model of company) {
    assert.equal(model.limbs.length,4);
    assert.ok(model.top<model.collar[1] && model.collar[1]<model.waist[1] && model.waist[1]<model.floor);
    cuts.push(model.body,model.back);
    for (const limb of model.limbs) {
      const [x,y,a,b,u,v]=limb.joint;
      assert.ok(limb.joint.every(n=>n>=0 && n<=260));
      assert.ok(Math.hypot(x-a,y-b)>0 && Math.hypot(a-u,b-v)>0);
      cuts.push(limb.upper,limb.lower);
    }
  }
  checkAtlas('company',cuts);
});

test('mounts, creatures, equipment and scenery have isolated texture borders',()=>{
  checkAtlas('menagerie',Object.values(menagerie));
  for (const id of ['ram','toad','hound']) {
    for(const key of ['Head','Muzzle','Body','Hind','Back','Front','Fore','Up','UpL','UpR','Down','DownL','DownR']) {
      assert.ok(id+key in menagerie);
    }
  }
});
