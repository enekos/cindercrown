import * as C from '../../../shared/constants.ts';
import { line, pixels, rect, type Ctx } from '../src/pixels.ts';
import { glint } from '../src/trails.ts';
import type { Drawing } from './combos.ts';
import type { Rival } from './rivals.ts';

// Draw the hands up past the face and spread the arms on the release.
// Cels three to five share the same stance so the collar can rise first.
const channel: Drawing[] = [
  ['guard', 0, 3,  9, 10, -47, -8, 10, 162, 0],
  ['plant', 1, 4,  8,  6, -55, -5,  9, 153, 0],
  ['guard',-1, 1, 10,  1, -56,-10,  1, 202, 1],
  ['guard',-1,-1,  8, -8, -70, -9, -6, 221, 1],
  ['guard',-2,-2,  7,-13, -78, -8,-12, 241, 2],
  ['rise', -1,-2, 13,-10, -51,-14, -8, 204, 2],
  ['rise',  1,-1, 18, -4, -26,-17, -2, 182, 2],
  ['guard', 1, 1, 14,  4, -28,-15,  6, 164, 1],
  ['guard', 0, 2, 13,  7, -47,-11,  9, 157, 0],
];
const recoil: Drawing[] = [
  ['guard',-3, 1,10, 6,-52,-12, 8,155,0],
  ['coil', -2, 1, 8, 1,-22,-12, 3,141,1],
  ['coil', -4, 0, 7, 8,  5,-15, 0,165,2],
  ['coil', -2, 3,12,12, 31,-15, 6,166,2],
  ['guard',-4, 6,10,11, 33,-10,10,146,1],
  ['guard',-1, 3,13,10,  4,-10,10,156,0],
];
export function gestures(model: Rival, action: 'cast'|'recoil') {
  const cast = action === 'cast';
  const ticks = cast ? model.kind === C.K_HERO ? [2,2,1,1,3,2,2,3,4] : [3,3,2,2,5,4,4,3,4] : [1,2,3,3,4,3,2];
  return (cast ? channel : [...recoil,model.guard]).map((drawing,i) => {
    const cel: Drawing = model.guard[0] === 'float'
      ? ['float', drawing[1],drawing[2],drawing[3],drawing[4],drawing[5],drawing[6],drawing[7],drawing[8],drawing[9]]
      : drawing;
    return { cel, hold: ticks[i] };
  });
}

// Leaf, feather, lightning bolt and snowflake. Cast at the native scale.
const runes = [
  `
  .......h
  ......hhh
  ....hhwwh
  ..hhwwwmh
  .hwwwwmmh
  hwwwmwmh
  hwwmwmh
  hwmmmhh
  .hmhh
  .h`,`
  .....h
  ....hwh
  ....hwwh
  .h..hwwh
  .whhwwwwh
  hwwwwwmwh
  hwwhmwwwh
  .hwmmmwh
  ..hhhh`,`
  ......www
  .....hww
  ....hww
  ...hww
  ..hwwwwww
  .hhhhwwh
  ....hwh
  ...hwh
  ..hw
  .h`,`
  ....w
  .h..w..h
  ..whwhw
  ...www
  wwwwwwwww
  ...www
  ..whwhw
  .h..w..h
  ....w`,
];
export function sigil(model: Pick<Rival,'kind'|'sub'|'colors'>) {
  const {kind,sub,colors} = model;
  const element = kind === C.K_BOSS ? [1,0,2,3,1,2,3,1,0,1][sub] : sub;
  const hot = kind === C.K_REVENANT ? '#fc64fe' : colors[4];
  const white = '#fffed7';
  const rune = pixels({h:hot,m:colors[1],w:white},runes[element]);
  return (g: Ctx, n: number) => {
    if (n === 0 || n >= 8) return;
    const r = [0,5,9,13,16,20,27,34][n];
    const y = [0,-15,-19,-25,-28,-29,-24,-23][n];
    if (n < 7) {
      glint(g,0,y,hot,n===4 ? 15 : 5);
      g.drawImage(rune,-5,y-5);
    }
    for (const dir of [-1,1]) {
      const bend = dir*(r>>1);
      const x = dir*r;
      if (n>1 && n<7) {
        line(g,hot,x,y,bend,y-r+3,2);
        line(g,white,x,y,bend,y-r+3);
        line(g,hot,x,y,x-dir*4,y+6);
      }
      glint(g,x,y,hot,n===5?5:2);
      for (let j=0;j<4;j++) {
        const u = x+dir*(j*2+3);
        const v = ((22+j*11-n*5)%34+34)%34-27;
        rect(g,j%2 ? white : hot,u,v,1,4-j);
      }
    }
  };
}
