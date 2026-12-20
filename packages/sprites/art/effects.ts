import { line, rect, type Ctx } from '../src/pixels.ts';
import { fill, path } from './ink.ts';
import type { Cut } from './combos.ts';

const white = '#ffffef';
function shard(g: Ctx, x: number, y: number, c: string, lean: number): void {
  fill(g, c,x,y,x+lean-2,y-5,x+lean*2,y-12,x+lean+2,y-5);
  path(g, white,x+lean*2,y-12,x+lean+1,y-5,x,y);
}

function flare(g: Ctx, x: number, y: number, c: string, size: number): void {
  fill(g, c, x-size,y+1,x-1,y-1,x,y-size,x+2,y-1,x+size,y-1,x+1,y+1,x,y+size,x-1,y+1);
  line(g, white,x-2,y,x+2,y);
  line(g, white,x,y-2,x,y+2);
}

// Each stroke is drawn from the hand, at native resolution. Leave the torso
// clear in the centre and separate the outer edge into shorter glints.
export function effect(g: Ctx, cut: Cut, n: number, c: string, mid: string): void {
  if (n < 3 || n > 6) return;
  if (cut === 'loose' || cut === 'detonate') {
    if (n === 4) flare(g, 9, 0, c, 7);
    return;
  }
  if (cut === 'thrust' || cut === 'claw') {
    const w = cut === 'claw' ? 8 : 32;
    if (n === 3) { path(g, c, 0,4,w-2,2); return; }
    if (n === 6) { rect(g, c, w+2,1,6); return; }
    for (const sign of [-1, 1]) {
      const y = sign * (n === 4 ? 1 : 2);
      fill(g, mid,-6,3*y,11,6*y,w+4,y,14,4*y);
      fill(g, c,3,6*y,15,6*y,w+4,y,w-6,4*y);
      path(g, white,4,6*y,14,6*y,w+4,y);
      line(g, c,10,8*y,19,7*y);
    }
    flare(g,w+2,0,c,n === 4 ? 7 : 3);
    return;
  }
  if (n === 3) {
    fill(g, mid,-19,-17,-8,-21,3,-18,11,-12,1,-16,-7,-18);
    path(g, c,-18,-17,-7,-21,2,-19,8,-15);
  } else if (n === 4) {
    fill(g, mid,-30,-24,-17,-32,0,-34,11,-31,21,-24,26,-13,27,3,21,6,16,-11,11,-19,0,-26,-13,-29);
    fill(g, c,-23,-29,-10,-34,0,-35,12,-32,21,-25,27,-15,28,5,24,7,21,-11,15,-23,6,-29,-7,-32);
    fill(g, white,-12,-34,0,-36,12,-33,22,-26,28,-15,29,4,27,7,25,-12,20,-24,11,-31,-2,-34);
    path(g, c,-6,-38,3,-38,16,-34,24,-28);
    path(g, white,30,-15,31,-10,31,-6);
    path(g, c,-9,-25,2,-22,9,-16);
    rect(g, white,20,-31,2,2);
  } else if (n === 5) {
    fill(g, mid,9,-30,18,-23,26,-9,26,10,20,20,10,24,18,14,20,5,20,-9,17,-20);
    fill(g, c,17,-24,24,-15,27,-5,27,8,22,18,12,25,19,16,24,5,23,-8);
    path(g,white,21,-19,26,-11,28,-4,28,8,23,18,14,25);
    path(g,c,31,-3,31,5,29,11);
    rect(g, white,26,18,2,2);
  } else {
    path(g,c,27,1,24,11,19,17,13,20);
    path(g,white,28,6,26,11);
    rect(g,c,19,19,2,2);
  }
  if (cut === 'cross' && (n === 4 || n === 5)) {
    fill(g,c,-28,18,-10,18,6,13,17,6,26,-6,31,-18,29,-5,22,6,9,14,-7,19);
    path(g,white,-21,20,-5,19,10,14,23,6,30,-5,31,-17);
    flare(g,24,1,c,8);
  }
  if (cut === 'bolt' && n >= 4) {
    path(g,white,-10,-23,5,-12,2,-7,23,1,31,9,39,7);
    path(g,c,5,-13,8,-8,3,-7,19,2,31,12,29,8);
    flare(g,31,7,c,8);
  }
  if (cut === 'frost' && n >= 4) {
    shard(g,29,4+n,c,3);
    shard(g,17,-12+n,c,1);
    shard(g,9,17,c,-3);
  }
}

export function rubble(g: Ctx, n: number, c: string): void {
  if (n < 4 || n > 6) return;
  const d = n - 4;
  for (const sign of [-1, 1]) {
    const x = sign * (7 + 7 * d);
    const y = [-3,-9,-6][d];
    fill(g, '#8e4937', x-3,y,x-1,y-4,x+2,y-3,x+3,y,x,y+2);
    fill(g, c,x-3,y,x-1,y-4,x+2,y-3,x,y-2);
    rect(g,white,x-1,y-4,2,1);
    line(g,c,x,-1,sign*(14+6*d),-1);
    line(g,white,x*2,y-3,x*2+sign*2,y-5);
  }
}
