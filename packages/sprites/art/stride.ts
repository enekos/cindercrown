import { INK, makeCanvas, pixels } from '../src/pixels.ts';
import { fill, path } from './ink.ts';
import type { Ramp } from './stances.ts';
import { guards, type Drawing } from './combos.ts';
import { CLS_SPEAR } from '../../../shared/constants.ts';

// Contact, compression, passing, toe-off. A run adds a flight drawing.
// Coordinates are relative to the ground directly below the pelvis.
type Step = [hip: number, kneeX: number, kneeY: number, heelX: number, heelY: number, boot: 'flat'|'toe'|'heel'|'kick'];
const walk: Step[] = [
  [-20, 7,-12, 9,-1,'heel'], [-18, 8,-10, 5,-1,'flat'],
  [-20, 3,-11, 0,-1,'flat'], [-22,-1,-12,-5,-1,'flat'],
  [-20,-5,-12,-10,-1,'toe'], [-18,0,-10,-8,-4,'toe'],
  [-20, 6,-12,-1,-6,'toe'], [-22,8,-14,5,-4,'heel'],
];
const run: Step[] = [
  [-21,10,-16,13,-3,'heel'], [-18,10,-11, 9,-1,'flat'],
  [-16, 7, -9, 2,-1,'flat'], [-18, 1,-10,-6,-1,'toe'],
  [-20,-5,-11,-13,-2,'toe'], [-21,-7,-13,-16,-7,'kick'],
  [-18,-3,-10,-12,-11,'kick'], [-16, 5,-10,-5,-12,'kick'],
  [-18,10,-14, 3,-9,'toe'], [-20,11,-16,10,-7,'heel'],
];
const shoes = {
  flat: `
  .kvmack
  .kvmaakkk
  kvmmaaachk
  kdvaaaaaack
  kddvvmmvvvk
  .kkkkkkkkk`,
  toe: `
  ..kvack
  .kvmack
  kvmmaack
  kdvaaaack
  .kdvvmack
  ...kvdvkk
  ....kkk`,
  heel: `
  .kvmak..kkk
  .kvmaakkachk
  .kvmaaacmmk
  kdvmaammvk
  kddvvvkkk
  .kkkkk`,
  kick: `
  ...kkk
  .kkmakk
  kvmaack
  kvmmack
  kdvmmack
  .kdvmaakk
  ..kdvmack
  ....kkkk`,
};

export type Gait = 'walk'|'run';
export function paceDrawing(guard: Drawing, gait: Gait, n: number): Drawing {
  const [pose,dx,dy,x,y,angle,u,v,off] = guard;
  const sprint = gait === 'run';
  const sweep = (sprint ? [-4,-5,-3,1,4,5,4,2,0,-2] : [-3,-2,0,2,3,2,0,-2])[n];
  const lift = (sprint ? [2,2,1,1,2] : [1,1,0,1])[n%(sprint ? 5 : 4)];
  const polearm = guard === guards[CLS_SPEAR] || pose === 'float';
  const carry = sprint ? (polearm ? -23 : angle+12) : angle;
  return [pose, dx, dy, x+sweep, y-Math.round(sweep/2), carry-sweep*3,
    u-sweep, v+sweep, off+sweep*4+(sprint ? 19 : 0), lift];
}

export function stride(colors: Ramp, gait: Gait, n: number) {
  const sprint = gait === 'run';
  const cycle = sprint ? run : walk;
  const [art,g] = makeCanvas(48,27);
  g.translate(24,27);
  const [hipY] = cycle[n];
  const [d,v,m,a,c,h] = colors;
  function leg([hip,k,l,x,y,boot]: Step, near: boolean) {
    const mid = near ? a : m, high = near ? c : a;
    const dx = near ? -1 : 1;
    const ax = x + (boot === 'toe' ? 1 : 0);
    const ay = y - (boot === 'kick' ? 5 : boot === 'toe' ? 4 : 3);
    // Calf, heel, thigh, overlapping knee guard and its brass lip.
    fill(g,INK,k-3,l-1,k+3,l-1,ax+3,ay+1,ax-3,ay+1);
    fill(g,v,k-2,l,k+2,l,ax+2,ay,ax-2,ay);
    fill(g,mid,k,l,k+2,l,ax+2,ay,ax,ay);
    path(g,high,k+2,l,ax+2,ay);
    const shoe = pixels({k:INK,d,v,m:near?m:v,a:mid,c:high,h:near?h:c},shoes[boot]);
    g.drawImage(shoe,x-3,y-shoe.height+1);
    fill(g,INK,dx-4,hip-2,dx+3,hip-2,k+4,l-2,k+3,l+2,k-3,l+2);
    fill(g,v,dx-3,hip-2,dx+2,hip-2,k+3,l-2,k+2,l+1,k-2,l+1);
    fill(g,mid,dx-1,hip-2,dx+2,hip-2,k+3,l-2,k,l);
    path(g,high,dx+2,hip-2,k+2,l-3,k-1,l-2);
    path(g,d,k-2,l-2,k+1,l-1,k+3,l-2);
    path(g,near?'#ffb547':'#a55836',k-2,l-1,k+1,l,k+3,l-1);
    path(g,near?'#ffefa8':high,k+1,l,k+2,l-1);
  }
  leg(cycle[(n+cycle.length/2)%cycle.length],false);
  leg(cycle[n],true);
  return { art, left:-24, hipX:0, hipY, x:sprint ? 6 : 2, y:hipY-(sprint ? 13 : 15) };
}
