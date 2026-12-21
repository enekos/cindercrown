import { test } from 'node:test';
import assert from 'node:assert/strict';
import { refine, DETAIL } from '../packages/sprites/src/refine.ts';

function render(rows: string[]) {
  const size=rows[0].length;
  const source=Uint32Array.from([...rows.join('')],c=>c==='.' ? 0 : c.charCodeAt(0));
  const result=new Uint32Array(size*rows.length*DETAIL**2);
  refine(source,size,rows.length,result,false);
  const read=(x:number,y:number)=>result[y*size*DETAIL+x];
  return { read, result };
}

test('diagonal armour steps follow the contour without losing the source pixel',()=>{
  const {read}=render(['.aa','abb','abb']);
  assert.equal(read(3,3),'a'.charCodeAt(0));
  assert.equal(read(4,4),'b'.charCodeAt(0));
  assert.equal(read(5,5),'b'.charCodeAt(0));
});

test('one-pixel shafts survive in both directions and never wrap across rows',()=>{
  const {read}=render(['....a','a...a','aaaaa','a....','a....']);
  for(let i=0;i<5*DETAIL;i++) {
    assert.ok(read(i,2*DETAIL+1));
    if(i>DETAIL) assert.ok(read(1,i));
  }
  assert.equal(read(0,0),0);
  assert.equal(read(14,14),0);
  assert.deepEqual([...render(['..','..']).result],Array(36).fill(0));
});

test('surface highlights preserve transparency and leave dark ink unchanged',()=>{
  const bytes=new Uint8ClampedArray([0,0,0,0, 20,14,30,255, 96,130,220,255]);
  const out=new Uint8ClampedArray(bytes.length*DETAIL**2);
  refine(new Uint32Array(bytes.buffer),3,1,new Uint32Array(out.buffer));
  assert.deepEqual([...out.slice(0,4)],[0,0,0,0]);
  assert.deepEqual([...out.slice(12,16)],[20,14,30,255]);
  assert.ok(out[24]>96);
  assert.equal(out[27],255);
  assert.equal(out[28],96);
});
