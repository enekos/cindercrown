import { steed } from './companions.ts';
import { costumeTexture, customCreature } from './sheets.ts';
import * as C from '../../../shared/constants.ts';
import { HOUND, RAM, TOAD } from './details.ts';
import { depthView, type DepthView, type Figure } from './motion.ts';
import { INK, line, oval, pixels, rect, type Ctx } from './pixels.ts';

const fleece = { k: INK, d:'#5c2935', b:'#9d5338', a:'#c1834e', c:'#e9bb71', g:'#ffcd50', w:'#fff6c1', r:'#c32b2c' };
const horn = pixels(fleece,`
  ..wwwww
  .wggccgw
  wgcaabccg
  wcabggbbc
  gcbgwcdbc
  gcbbgbdac
  .gabbdac
  ..gcacc
  ...bb`);
const ram = pixels(fleece,`
  ..wwcwcwcww
  .wccwcccwccw
  .ccacwgwcacc
  .aacccgcccaa
  bbaabgggbaabb
  .dkkbagabkkd
  .bkwkgagkwkb
  ..bkacgcakb
  ..dbaacaabd
  ...bcaaacb
  ...dkbbbkd
  ....dbbbd
  .....dkd`);
const fire = {k:INK, d:'#50132b', b:'#8a1733', r:'#c42a29', a:'#ff571d', g:'#ffba31', w:'#fff4bb'};
const hound = pixels(fire,`
  a.............a
  ar....a.a....ra
  arbr.agaga.rbra
  .arbrrgagrrbra
  .arbbrgggrbbra
  .brkbrbgbrbkrb
  .drkwgbrbgwkrd
  .dbbkkrrrkkbbd
  .dbrrragarrrbd
  ..dbawkkkwabd
  ...dkwbrbwkd
  ....dkkwkkd
  .....ddkdd`);
const green = {k:INK, d:'#19433f', b:'#276748', a:'#489952', c:'#92d74e', g:'#ffbc32', w:'#ebfba6'};
const toad = pixels(green,`
  ...ccc.......ccc
  ..cgggc..c..cgggc
  .cgkwkgacccagkwkgc
  .agkkkgaacaagkkkga
  .bcgggcaaaaacgggcb
  .aacccaabcbaacccaa
  aabaaaaacccaaaaabaa
  abddbbbaaaaabbbddba
  .bwwwwbbbbbbbwwwwb
  ..acwwwwwwwwwwwca
  ...baacccccccaab
  .....bbbaaabbb`);

export function bounce(kind: number, phase: number): number {
  return (kind === C.K_TOAD ? [1,2,0,-3,-5,-4,-2,0] : [0,1,0,-1,0,1,0,-1])[phase];
}

function head(g: Ctx, kind: number, diagonal: boolean, n: number) {
  const wool = kind === C.K_RAM, dog = kind === C.K_HOUND;
  const bob = bounce(kind,n) + [1,0,-1,0,1,0,-1,0][n];
  if (diagonal) {
    g.drawImage(wool ? RAM : dog ? HOUND : TOAD, 3, (wool ? -22 : dog ? -21 : -16)+bob);
  } else {
    const face = wool ? ram : dog ? hound : toad;
    g.save();
    g.translate([0,1,1,0,0,-1,-1,0][n],bob + (wool ? -19 : dog ? -18 : -14));
    if (wool) for (const sign of [-1,1]) {
      g.save(); g.scale(sign,1); g.drawImage(horn,3,0); g.restore();
    }
    g.drawImage(face,-Math.floor(face.width/2),0);
    g.restore();
  }
}

export function quarterMount(g: Ctx, kind: number, view: DepthView, n: number) {
  const back = view.startsWith('up'), diagonal = view.endsWith('right');
  const dog = kind === C.K_HOUND, wool = kind === C.K_RAM;
  const pal = dog ? fire : wool ? fleece : green;
  const light = dog ? fire.a : wool ? fleece.c : green.c;
  const dir = back ? -1 : 1;
  const sway = [0,1,2,1,0,-1,-2,-1][n];
  const y = bounce(kind,n) - (wool ? 12 : dog ? 11 : 9);
  const x = diagonal ? -4 : 0;
  if (back) {
    if (diagonal) g.drawImage(wool ? RAM : dog ? HOUND : TOAD,4,y-15);
    else if (wool) {
      for (const sign of [-1,1]) {
        g.save(); g.scale(sign,1); g.drawImage(horn,5,y-12); g.restore();
      }
    } else if (dog) {
      for (const sign of [-1,1]) line(g,light,4*sign,y-4,9*sign,y-13,3);
    } else {
      for (const sign of [-1,1]) oval(g,green.c,sign*6,y-8,4,4);
    }
  }
  for (const far of [true,false]) {
    const side = far ? -1 : 1;
    const dx = diagonal ? side*dir*8 : 0;
    for (const sign of [-1,1]) {
      const i = (n+(sign>0 ? 4 : 0)+(far ? dog ? 3 : 4 : 0))%8;
      const push = [4,2,0,-2,-4,-3,0,3][i];
      const hip = sign*(diagonal ? 4 : 6) + dx;
      const lift = [0,0,0,0,1,3,4,2][i];
      const foot = hip + (diagonal ? push : sign);
      const ground = side*3 - 1 + Math.round(push*.4)*dir-lift + Math.min(0,bounce(kind,n));
      const kx = hip+(wool || dog ? sign : sign*4);
      const ky = Math.min(ground-3,y+5);
      line(g,INK,hip-3,y,kx-3,ky-3,6);
      line(g,INK,kx-2,ky-2,foot-2,ground-3,5);
      line(g,far ? pal.d : pal.b,hip-2,y,kx-2,ky-2,5);
      line(g,far ? pal.b : pal.a,kx-1,ky,foot-1,ground-2,3);
      rect(g,INK,foot-2,ground-1,6,3);
      rect(g,far ? pal.b : light,foot-1,ground-1,4,2);
      if (!dog && !wool) oval(g,green.a,kx,ky,4,3);
    }
    if (!far) break;
    oval(g,INK,0,y,diagonal ? 16 : 12,9);
    oval(g,pal.b,0,y-1,diagonal ? 15 : 11,8);
    oval(g,pal.a,x,y,10,7);
    for (let k=-2;k<=2;k++) {
      const dy = (k*k)%3;
      oval(g,light,x+k*4,y-3+dy,2,3);
      oval(g,pal.b,x+k*4,y+2+dy,2,2);
    }
    for (const sign of [-1,1]) {
      for (let i=0;i<4;i++) {
        const dx = (8+i)*sign+x, edge = y-4+i*2;
        if (wool) {
          oval(g,i%2 ? fleece.b : fleece.c,dx,edge,2,2);
          rect(g,fleece.w,dx-1,edge-1,2);
        } else if (dog) {
          line(g,fire.r,dx,edge,dx+sign*2,edge-4,2);
          line(g,fire.g,dx,edge-2,dx+sign*2,edge-5);
        } else {
          oval(g,green.b,dx,edge,2,2);
          rect(g,green.c,dx-1,edge-1,2);
        }
      }
    }
    rect(g,'#7b1530',-8,y-8,16,6);
    rect(g,'#eb4a2d',-7,y-7,14,2);
    rect(g,'#ffd56d',-7,y-4,14);
    rect(g,'#884240',-2,y-8,4,7);
    rect(g,'#ffb840',-1,y-6,2,3);
  }
  if (!back) head(g,kind,diagonal,n);
  if ((dog || wool) && (diagonal || back)) {
    const tail = !diagonal ? sway : -13;
    const tip = tail + (diagonal ? -8 : sway*2);
    line(g,pal.d,tail-2,y,tip-2,y-3+sway,5);
    line(g,light,tail-1,y,tip-1,y-3+sway,3);
    line(g,pal.w,tip-1,y-3+sway,tip-2,y-5+sway,2);
    if (dog) line(g,fire.g,tip,y-3+sway,tip-3,y-9+sway,2);
  }
}

// The muzzle must overlap the rider's boots on the approach.
export function bridle(g: Ctx, kind: number, rider: Figure) {
  const view = depthView(rider);
  if (!view?.startsWith('down')) return;
  g.save();
  g.scale(rider.face,1);
  const image=costumeTexture('menagerie');
  if (image && !customCreature(kind,'walk-'+view)) {
    steed(g,image,kind,view,rider.t,rider.z>0,true,false,false,true);
  } else {
    if (rider.z > 0) g.translate(0,-2);
    head(g,kind,view.endsWith('right'),(rider.t>>1)%8);
  }
  g.restore();
}
