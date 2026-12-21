import { INK, pixels, type Ctx } from '../src/pixels.ts';
import { fill, path } from './ink.ts';
import type { Ramp } from './stances.ts';

export const dyes: Ramp[] = [
  ['#211a29','#422537','#86462b','#21694b','#5dbc52','#ffed95'],
  ['#1e162b','#392338','#5d293a','#a0122a','#f1362c','#ffbe55'],
  ['#17102c','#1b205b','#324491','#235cca','#3d9cff','#d8ffff'],
  ['#111329','#122639','#234363','#155666','#20a39c','#a0f8e6'],
];
export const ghost: Ramp = ['#100c24','#280e42','#4e1858','#75207a','#d137a8','#ffabdb'];

// These are folded side views. The leading shoulder moves past the waist
// while the rear edge of the costume fans out over the back leg.
const leaning = [
  `
  ...........bgGggggg
  .........bgGhhhhgggb
  .......bgGhcchccaggbb
  ......bgGhcaccccaagacb
  ......gGcccccaacaagaac
  .....bggggGGggggbbgack
  ....bgccacaaabbbvgcak
  ...bgaccaaavvvgGGgack
  ...gaaavvvgGGggvvaak
  ..bgavvbgGgbavvvvak
  ..kdbbbbbbbbbggbbk
  ..kdvvvvvvvggGGgbk
  .kdvbbbbbbbgGhhgb
  .kaavaavvaavgggbk
  kaacaavvaaggvaak
  bgggggggggbgggbk
  .bbbbbbbbbb.bbb`,
  `
  ..........krrrooorrrr
  ........kroGGorrrroGGg
  .......kroorrraaarrgb
  .......krrbggGGgggfFs
  ......kafFFsfbbffFFs
  .....kvmffsmvmmmsffk
  .....kmvvbggbvvaagk
  ....kvmamvdvbgGgbk
  ....kvmmvdvvvmgbk
  ...ksffsvmmvdvbk
  ..krrrroorroooork
  .korraarrrrraagg
  .gbgggggggggGggk
  kavvvvrrbrbvvdk
  kmmvdrogrrvmvk
  kvvdrogr.rrvvk
  kddrgrr..rgrk
  ..ogrr....bgk
  .rgbr
  .gb`,
  `
  ............wwhwhww
  ..........wwhahhhwwhg
  .........whcggGGghcbg
  .......gGggGhachgggcb
  ......bgGhhcccaagvcak
  .....bgahccaaaggvggbk
  .....gacaagGGgbbgGak
  ....kgggggbavvgGgvk
  ....kvaacvvgGggvvk
  ...kvvamvgGgvvavgk
  ..kbvvbgGgbbggggbk
  ..kbbbggbbbggGwGb
  .kvvacccacavvgGbk
  kacaaavvaacgvvak
  kacavvvaacgvvaak
  gacvvvvacbgvvaak
  bagvvaaggk.kaaak
  .bgvaggvk..kacgb
  ..gggbvk....gbb
  .gb..gb`,
  `
  ..........w....ww.ww
  ........hwww.whwwwwh
  .......hwhhhwhwhhwhh
  .....hwhhhcchhchhch
  .....hhcccccaacccck
  ....kcccahaaccahhk
  ....kachaaccahhck
  ...kacaaaccaaack
  ...kvvaaccavvak
  ..kvvacccavvak
  ..khchhhhchhck
  .kvvacchwhcak
  .kachcachacak
  kaccaaahahvak
  khcaavchwhvak
  ccavvchhwhcak
  cavvchhwhcacck
  avvchhwhcak.ck
  vvchhwhcak..h
  .chhwhcak
  .chwhrak
  ..hhc`,
];

const hair = [
  `
  ............hhoooorrr
  .........hhoorrrooorroorr
  .......hhoooorrrraarroorr
  .....hooorrrarradrrraaar
  ...hoorrrraraaddddaaaar
  ..oorraaaadaadd..dda
  .orraaarard..d
  oraad.raa
  rrd..rad
  ra..ard
  ad..ad
  .ara
  ..a`,
  `
  ...ohhhoooooorr........orr
  ..oooororroohhoooor..ohhorrr
  .oorrrraarrrrrroooooooooorroorr
  orraaaarrraaddrroorrroorrraaarr
  rra..aaaraarrraaarrrrraaaaarr
  ra..arr...d..aarraaaaaddaa
  r..aarr..ra....aaarr
  ..ard..aar
  .ra...ra
  a`,
  `
  r........r
  .ra......orrr
  ..rrr.....oooorr
  .rooooorrr.roooorrr...r
  ...roohhoooooorrooorrorr
  ...aroooorrroooooooooohoor
  .....aarrrrrraaroorrrooohorrr
  ..aaaaarraaaarrraaroorrroorr
  arrrrraaa....aaarraarrrrraaar
  a.....aaaarrrraaaaaaaaaddaa
  ....arrraaa...aaaar
  ...aar...........a`,
];

export function costume(ramp: Ramp, sub: number) {
  const [d, v, m, a, c, h] = ramp;
  const colors = { k: INK, d, v, m, a, c, h, r: '#ee2c21', o: '#ff7221', g: '#ffbd45', G: '#fff494',
    b: '#9a4031', f: '#f67b46', F: '#ffbf78', s: '#ab3d33', w: '#fffde9' };
  return pixels(colors, leaning[sub]);
}

export const plume = hair.map(rows => pixels({ h: '#ffed89', o: '#ff8424', r: '#f52f1c', a: '#ac1030', d: '#571535' }, rows));

// The dancer's heavier, gold-bound coat lags behind the neck scarf.
export function coatTails(g: Ctx, colors: Ramp, lift: number) {
  const [, shadow, mid, light, edge, trim] = colors;
  if (lift === 0) {
    fill(g,shadow,0,0,-12,3,-23,10,-16,11,-19,16,-7,11,0,6);
    fill(g,mid,-2,2,-14,6,-18,14,-4,9);
    fill(g,light,-2,0,-12,2,-21,6,-26,12,-27,18,-20,11,-13,9,-2,3);
    fill(g,edge,-5,1,-17,4,-24,9,-19,8,-14,6);
    path(g,trim,-27,17,-22,11,-13,8,-5,4);
  } else {
    const y = lift === 1 ? 2 : -7;
    fill(g,shadow,-2,0,-19,y,-28,y+4,-34,y+10,-21,y+8,-10,y+10,-2,5);
    fill(g,mid,-2,1,-16,y+2,-29,y+8,-20,y+6,-9,y+8);
    fill(g,light,-3,-1,-18,y-2,-26,y,-34,y-1,-29,y+4,-19,y+3,-2,4);
    path(g,edge,-4,-1,-18,y-2,-26,y,-32,y-1);
    path(g,trim,-33,y,-29,y+4,-18,y+3,-11,y+4,-4,4);
  }
}

// Three separate drawings for the cloth lifting, snapping straight and settling.
export function train(g: Ctx, ramp: Ramp, lift: number, scarf: boolean): void {
  const [, shadow, mid, light, edge] = ramp;
  if (scarf) {
    if (lift === 0) {
      fill(g, mid,-2,0,-12,1,-17,5,-25,4,-21,8,-14,8,-7,4,-2,4);
      fill(g, light,-2,0,-12,1,-17,5,-25,4,-20,6,-14,6,-10,3,-2,1);
      path(g, edge,-2,0,-11,1,-17,5,-22,4);
    } else if (lift === 1) {
      fill(g, mid,-2,0,-12,-2,-18,0,-35,-3,-30,1,-34,3,-17,4,-12,2,-3,4);
      fill(g, light,-2,0,-12,-2,-18,0,-35,-3,-27,1,-18,2,-11,0,-6,2);
      path(g, edge,-5,0,-12,-2,-17,0,-26,-1);
    } else {
      fill(g, shadow,-2,0,-12,0,-25,-7,-37,-6,-26,-4,-19,1,-28,3,-14,3,-2,5);
      fill(g, light,-2,0,-11,-1,-25,-7,-35,-6,-22,-4,-14,1,-5,2);
      path(g, edge,-2,0,-12,-1,-23,-7,-30,-7);
    }
    return;
  }
  if (lift === 0) {
    fill(g, shadow,-3,0,-12,6,-18,17,-24,24,-15,21,-4,23,1,7);
    fill(g, mid,-4,2,-10,7,-22,23,-12,17,-7,20);
    fill(g, light,-5,3,-10,9,-14,18,-8,12);
    path(g, edge,-22,22,-14,19,-7,21,-5,20);
  } else if (lift === 1) {
    fill(g, shadow,-1,0,-15,3,-22,8,-38,11,-28,15,-32,19,-19,16,-7,20);
    fill(g, mid,-2,1,-12,4,-20,8,-36,11,-27,13,-12,8,-18,15,-8,17);
    fill(g, light,-3,1,-13,4,-22,9,-31,10,-16,10,-5,4);
    path(g, edge,-35,12,-27,14,-30,17,-19,14,-11,17);
  } else {
    fill(g, shadow,-1,0,-21,-7,-31,-4,-44,-6,-34,2,-41,5,-25,9,-13,7,-4,13);
    fill(g, mid,-1,1,-21,-6,-29,-3,-42,-5,-33,0,-21,-1,-11,4,-26,2,-37,5,-26,7,-13,6);
    fill(g, light,-4,1,-22,-4,-34,-2,-20,-2);
    path(g, edge,-40,-4,-32,1,-37,4,-24,7,-16,6);
  }
}
