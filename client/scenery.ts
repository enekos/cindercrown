import { costumeTexture } from '@cindercrown/sprites/sheets';
import { decoration, detail, fixtures, wheel } from '@cindercrown/sprites';
import * as C from '../shared/constants.ts';
import { swingOf, useTarget } from '../shared/simulation.ts';
import { traps } from '../shared/encounters.ts';
import { paintMachine } from './machines.ts';
import type { Actor, State } from '../shared/types.ts';
import { INK, line, oval, pixels, rect, type Ctx } from '@cindercrown/sprites/pixels';

const palette = {
  k: INK, d: '#352039', m: '#554766', s: '#86829b', S: '#d3d5d9', w: '#fffbd5',
  b: '#773435', a: '#b75830', A: '#ea954b', g: '#ffac28', G: '#ffe275',
  r: '#ee2832', R: '#931134', h: '#ff7040', v: '#22588a', l: '#2aaace', L: '#6cfff7',
  p: '#236259', P: '#51d97e', j: '#caff98',
};

const keg = pixels(palette, `
  .........ddGG
  ........daG
  .......ggAg
  ..AAAAAbbbbaAAAA
  .ggGGGGggggggggga
  .abbRRRbbbbRRRRba
  .rhrRrrrRrrrRrhrr
  .rhrRrrrRrrrRrhrr
  sSssmmsssssmmssSSs
  mmmkkmmmmmmmkmmmmd
  RrhrRrwwwwwwRrhrrR
  RrhrRwwwwwwwwrhrrR
  RrhrRwkwwwkkwrhrrR
  RrhrRwkkwwkkwrhrrR
  RrhrRrwwwkwwRrhrrR
  RrhrRrRwkwkwRrhrrR
  RrhrRrrrRrrrRrhrrR
  sSssmmsssssmmssSSs
  mmkkmdmmmddmkmmmmd
  .RrrRrrrRrrrRrrrR
  .RRRRRrrRrrRRRRRR
  ..bbbbbbbbbbbbbb`);

const crystal = pixels(palette, `
  ...........w
  ..........wwL
  .........wwLLl
  ........wwLLLlv
  .......wwLLLllv
  .......wLwLlLlv
  .......wLwLlllv
  .......LwwLlllv
  ..w....LLwLlllv....w
  ..wL...LLwLllvv...wL
  .wwwLl.LLwLllvv..wwLl
  .LLwLllLLwLlwvv.LwLlv
  ..LLwLllLwLwLvvLwLllv
  ..lLLwLllLwLLvLwLllv
  ...lLLwLllLLvLwLllv
  ...vlLLwLlLvLwLllvv
  ....vllLwllLwlllvv
  .L..vvllLllLllvvv..L
  .lLLvvvvllllvvvvvLLl
  ..vlLLvvvvvvvvvLLlv
  ..vmdslLLlllLLlsdmv
  .mmssmdvllllvmmmsmm
  ddmmmdmmdvvddmmdmddd`);

const stake = pixels(palette, `
  ...G
  ..wGA
  ..GGg
  .wGGga
  .GAgaa
  GAAgabb
  Aaaabbk
  aAaaabk
  aAaaabk
  aAaabbk
  aAbaabk
  aAbaabk
  aAbaabk
  aAbaabk
  aAaaabk
  aAaabbk
  aAbaabk
  aAbaabk
  aAbaabk
  aAaabbk
  aAaaabk
  aAaaabk
  aaabbbk
  abbbbbk`);

const smith = pixels(palette, `
  .....gga
  ....gGGgb
  ...gGgggag
  .aAAgGggAAAa
  agggGGGGGggga
  bbabbbbbbbbaa
  .bsskkAkkssb
  .bswkAGwksab
  ..bAGGGGAab
  .sSSwwSSwSsm
  .smSsskssSsm
  ..pSwwwSSmp
  .pPpSSSSpPPp
  .pPApsmpaPPp
  .aAppaaaappA
  ..ppbaaaapp
  ..kkkgGgkkk
  ..pppbbpppp
  ..pppp.pppp`);

const barrel = pixels(palette, `
  ............................GGGG
  ........gg...........gg....Gggggb
  ....ssSGGGgSSSSSSSSSGGGgsssGgaggb
  ..sSSSSggggssssssssssgggsssgaaaak
  .msSSssgggassssssssssggasssgaakkd
  msmmsssgggammmmmmmmmmggammmgaakkk
  smmmmmmgggammmmmmmmmmggammmgaakkk
  mmmmmmmagadmmmmmmmmmmagbdmmgaakkd
  dmmddddagbdmmmdmmdmmmagbdddagabbk
  .dddmddabbdddddddddddabbdddabbabb
  ...ddddabbdkkkkkkkkkkabbbbbbbbbbb
  ......kbb.............bb....bbbb`);
const bell = pixels(palette, `
  .....gggg
  ....gGGggb
  ...gGwwGGgb
  ..gGwGGGggab
  ..gGwGggggab
  ..gGGgPPggab
  ..gGgPjjPgab
  ..gGgPjjPgab
  .gGgggPPgggab
  .gGgggggggaab
  gGwwGGGGGGGggb
  GGgggggggggaaa
  bbbbbbbbbbbbbb
  .....gGga
  .....bggb`);

const shield = pixels(palette, `
  .......G
  ....GGGwgGG
  .GGGggrRrrggGg
  gggRrrrrrRRRrag
  gArRrrrGrrrRrag
  gArrGrGGGrGRrag
  gArGGGGwGGGGraA
  gArrGggGggGRraA
  gAarrRrGrRRRraA
  .gArgGGwGGgRaA
  .gAaRRrgrRRaag
  ..gAaRRrRRbam
  ...gAabRbbam
  ....gAabbaa
  .....bAAab
  .......b`);

const dragon = pixels(palette, `
  Gg
  .GGA.......G....wGGGGG
  ..wGGg....GG...wGGAaabg
  ...gGGGGGGGGGggGGaaddbb
  ....bgaGGGGGGGGGaaaakkk
  ..gGgggaggGGGaaaaabkkkk
  GGGaakkkabbaggabbbkkkkk
  ..ggabRwwrkbgaaggGgakkk
  ...gggabRRkaaggGGaabkkk
  .gGGagggggggGGbaabbkkkk
  GgaagAagGGGaaaaawGbbkkk
  ...ggAbbbaaaabbGwdbbkkk
  ..gaabbbbbbbkbbwdddakkk
  .gbbaaadddkGkkkGkkkakkk
  ...bbaaakkkwkkkkkkaakkk
  .....bbaakkkaGGagagggab
  .......bbaaaaaaggggaab
  .........bbbbbbbbbb`);

function pennant(g: Ctx, x: number, y: number, tick: number): void {
  rect(g, '#8a513b', x, y, 2, 28);
  rect(g, '#ffbe55', x - 1, y - 2, 4, 4);
  for (let i = 0; i < 17; i++) {
    const v = y + 3 + Math.round(1.7 * Math.sin(i / 4 - tick / 8));
    const h = 12 - (i >> 1);
    rect(g, i > 7 ? '#b62131' : '#f03b25', x - i, v, 1, h);
    rect(g, '#ff963f', x - i, v);
    rect(g, '#88142d', x - i, v + h - 2, 1, 2);
    if (i > 2 && i < 10) rect(g, '#ffdd6c', x - i, v + 3, 1, 2);
  }
}

function howitzer(g: Ctx, a: Actor, tick: number): void {
  const kick = Math.max(0, a.t - 22);
  if (a.hp) pennant(g, -17, -46, tick);
  if (decoration(g,'cannon',-28-kick,-41,56,42)) {
    if (!a.hp && a.t) {
      for (let i=0;i<5;i++) {
        const age=(32-a.t+i*7)%31;
        g.save();
        g.globalAlpha*=Math.max(0,1-age/31);
        oval(g,age<10?'#ffddb1':'#aa92a3',25-kick+age/3,-27-age/2,4,4);
        g.restore();
      }
    }
    return;
  }
  line(g, '#552335', -29, -4, -2, -15, 5);
  line(g, '#f18838', -29, -5, -2, -16, 2);
  rect(g, '#522338', -23, -10, 44, 8);
  rect(g, '#a83e28', -21, -11, 40, 6);
  rect(g, '#ff9938', -21, -11, 40, 2);
  for (let x = -21; x < 20; x += 6) rect(g, '#eab378', x, -8, 2, 2);
  g.save();
  g.translate(-kick, -1);
  oval(g, '#3c293e', -10, -20, 10, 11);
  oval(g, '#a46042', -11, -21, 8, 9);
  oval(g, '#ffcd70', -13, -25, 4, 3);
  detail(g, barrel, -17, -29, 42, 17);
  detail(g, dragon, 4, -34);
  rect(g, '#ffed87', -11, -32, 4, 2);
  rect(g, '#a45a39', -9, -34, 3, 3);
  if (!a.hp && a.t) {
    for (let i = 0; i < 5; i++) {
      const t = (32 - a.t + i * 7) % 31;
      oval(g, t < 10 ? '#ffddb1' : '#aa92a3', 26 + Math.floor(t / 3), -21 - (t >> 1), 4, 4);
    }
  }
  g.restore();
  g.drawImage(wheel, 7, -13, 14, 14);
  g.drawImage(wheel, -18, -20, 22, 22);
  for (let i = -1; i < 2; i++) {
    rect(g, '#fdc157', -8 + 7 * i, -10, 2, 2);
    rect(g, '#fdc157', -8, -10 + 7 * i, 2, 2);
  }
}

function rampart(g: Ctx, hp: number, stage: number): void {
  const height=26+4*hp;
  if (decoration(g,'wall',-23,1-height,46,height)) {
    for (let i=0;i<3;i++) rect(g,i<hp?'#ffda4e':INK,-5+i*4,-5,3,3);
    return;
  }
  for (let i = -2; i <= 2; i++) {
    const x = 7 * i, h = [28, 36, 31, 39, 29][i + 2];
    const broken = (hp < 3 && i > 0) || (hp === 1 && i < 0);
    if (broken) {
      line(g, '#652639', x, -3, x + 3 * i, -14, 5);
      line(g, '#ed9444', x + 1, -3, x + 3 * i, -16, 2);
      continue;
    }
    g.save();
    g.translate(x, 0);
    g.transform(1, 0, -i * .11, 1, 0, 0);
    detail(g, stake, -3, -h, 8, h);
    rect(g, '#352336', -3, -h + 9, 8, 4);
    rect(g, '#897892', -3, -h + 9, 7, 2);
    rect(g, '#ffe2ac', -1, -h + 9, 2, 2);
    if (stage === 3) rect(g, '#efffff', -4, -h + 7, 9, 3);
    g.restore();
  }
  for (const dir of [-1, 1]) {
    const end = dir * (hp > 1 ? 21 : 14);
    line(g, '#31192c', -end, -7, end - 3, -23, 5);
    line(g, '#a34829', -end, -7, end - 3, -23, 3);
    line(g, '#ef9952', -end, -7, end - 3, -23);
    for (let i = 0; i < 3; i++) {
      line(g, '#612435', dir * 16, -14 + i * 3, dir * 10, -10 + i * 3, 2);
      line(g, '#e29949', dir * 16, -14 + i * 3, dir * 10, -10 + i * 3);
    }
  }
  rect(g, '#4b2531', -18, -7, 36, 7);
  rect(g, '#bb663a', -18, -7, 36, 2);
  detail(g, shield, -7, -23 + (3 - hp) * 2);
  if (hp < 3) line(g, INK, 4, -21, 0, -15);
  for (let i = 0; i < 3; i++) rect(g, i < hp ? '#ffda4e' : INK, -5 + i * 4, -5, 3, 3);
}

function shrine(g: Ctx, a: Actor, tick: number, stage: number): void {
  if (decoration(g,'shrine',-24,-48,48,48)) {
    g.save();
    g.translate(0,-29);
    g.rotate(Math.min(.7,a.t*.018)*Math.sin(a.t*.52));
    decoration(g,'bell',-5,0,10,10);
    g.restore();
    if (a.hp) {
      oval(g,'#17404a',0,-43,6,6);
      rect(g,'#b0ff8b',-4,-44,9,3);
      rect(g,'#b0ff8b',-1,-47,3,9);
    }
    return;
  }
  for (const x of [-14, 10]) {
    rect(g, '#792537', x, -36, 5, 36);
    rect(g, '#db4932', x + 1, -32, 2, 28);
    rect(g, '#ffb34b', x, -31, 1, 28);
    for (const y of [-26, -9]) {
      rect(g, '#732935', x - 1, y, 7, 5);
      rect(g, '#ffc14c', x - 1, y, 7, 2);
    }
    rect(g, '#77607a', x - 2, -5, 9, 5);
    rect(g, '#c2b9ae', x - 2, -5, 9, 2);
  }
  for (let x = -21; x <= 21; x++) {
    const d = Math.abs(x), y = -44 + Math.round(Math.sqrt(d) * 3) - Math.max(0, d - 17);
    rect(g, '#261c36', x, y, 1, 7);
    rect(g, d % 4 === 1 ? '#507789' : '#224b62', x, y, 1, 5);
    rect(g, stage === 3 ? '#ffffff' : '#70bbb0', x, y);
    rect(g, '#f8ae39', x, y + 5);
  }
  for (const x of [-19, 18]) {
    const shift = Math.round(Math.sin(tick / 13) * 2);
    line(g, '#ffa248', x, -30, x + shift, -22);
    rect(g, '#ff5939', x + shift - 1, -22, 3, 6);
    rect(g, '#ffe375', x + shift - 1, -21, 3);
  }
  rect(g, '#8c3424', -15, -33, 31, 5);
  rect(g, '#ffa231', -15, -33, 31, 2);
  g.save();
  g.translate(0, -29);
  g.rotate(a.t * 0.018 * Math.sin(a.t * 0.52));
  detail(g, bell, -9, 0, 19, 22);
  g.restore();
  if (a.hp) {
    oval(g, '#17404a', 0, -40, 6, 6);
    rect(g, '#b0ff8b', -4, -41, 9, 3);
    rect(g, '#b0ff8b', -1, -44, 3, 9);
  }
}

function cage(g: Ctx, a: Actor, tick: number): void {
  if (costumeTexture('menagerie')) {
    const running=!a.hp && a.t<65;
    const stride=running?Math.sin(tick*.46):0;
    const jump=a.hp ? 10 : running ? Math.abs(stride)*2 : Math.max(0,8*Math.sin((110-a.t)*.22));
    g.save();
    g.translate(0,-jump);
    g.rotate(running ? -.15 : .045*Math.sin(tick*.12));
    decoration(g,'bootL',-7-stride*3,-6-Math.max(0,stride)*3,6,6);
    decoration(g,'bootR',1+stride*3,-6+Math.min(0,stride)*3,6,6);
    decoration(g,'smith',-10,-29,20,25);
    g.restore();
    if (!a.hp) return;
    decoration(g,'cage',-22,-47,44,48);
    for (let i=0;i<a.maxHp;i++) rect(g,i<a.hp?'#ffda4e':INK,-5+i*4,-7,3,2);
    helpBubble(g,tick);
    return;
  }
  if (a.hp) {
    rect(g, '#2b1632', -19, -36, 38, 29);
    for (let i = 0; i < 8; i++) rect(g, '#59405b', -18 + i * 5, -35, 2, 27);
    line(g, '#93503d', -29, -7, 0, -13, 3);
    oval(g, '#3f2a42', 0, -37, 19, 9);
    for (const dir of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const x = dir * (i * 6 + 5);
        line(g, '#977580', x, -38, Math.floor(x * .5), -45, 2);
        line(g, '#f3aa54', x, -38, Math.floor(x * .5), -45);
      }
    }
    rect(g, '#a26545', -6, -47, 13, 3);
    rect(g, '#ffd471', -5, -47, 11);
    for (const x of [-21, 7]) g.drawImage(wheel, x, -13, 14, 14);
  }
  const running = a.hp === 0 && a.t < 65;
  const wave = a.hp === 0 && !running;
  const step = Math.round(Math.sin(tick * 0.46) * 3);
  const hop = running ? Math.abs(step) : wave ? Math.max(0, Math.round(8 * Math.sin((110 - a.t) * 0.22))) : 11;
  g.save();
  g.translate(0, -hop);
  g.scale(running ? -1 : 1, 1);
  for (const dir of [-1, 1]) {
    const x = dir * (3 + (running ? step : 0));
    rect(g, '#451f2d', x - 2, -4, 4, 4);
    rect(g, '#aa5030', x - 2, -2, 5, 2);
    const hand = (wave || (a.hp && tick % 110 < 35)) ? -16 + step : -9;
    rect(g, '#267767', dir * 7 - 1, Math.min(-12, hand), 3, 5);
    rect(g, '#ffc366', dir * 8 - 1, hand - 1, 3, 3);
  }
  detail(g, smith, -6, -22);
  g.restore();
  if (!a.hp) return;
  for (const x of [-19, -13, -7, 5, 11, 17]) {
    const broken = a.hp === 1 && (x === 5 || x === 11);
    rect(g, '#544967', x, -36, 3, broken ? 10 : 24);
    rect(g, '#aca1a7', x, -35, 1, broken ? 8 : 22);
    if (broken) line(g, '#928699', x, -14, x + 3, -19, 2);
  }
  for (const y of [-40, -15]) {
    rect(g, '#342d47', -21, y, 43, 6);
    rect(g, '#8e8da4', -21, y, 43, 2);
    rect(g, '#d6c6ab', -20, y, 40, 1/3);
    rect(g, '#59536d', -20, y+4, 40, 1/3);
    for (let x = -19; x < 21; x += 8) {
      rect(g, INK, x-1/3, y+1, 8/3, 3);
      rect(g, '#ffb34e', x, y+1, 2, 2);
      rect(g, '#fff3bb', x, y+1, 4/3, 2/3);
    }
  }
  for (let i = -4; i <= 4; i++) {
    const y = -17 - Math.abs(i) * 2;
    rect(g, INK, i * 5 - 2, y, 6, 4);
    rect(g, '#d08b52', i * 5 - 2, y, 5);
    rect(g, '#d08b52', i * 5 - 2, y + 2, 5);
  }
  g.save();
  g.translate(0, -7);
  rect(g, '#ab6d3e', -4, -11, 9, 8);
  rect(g, '#ffca40', -3, -11, 7, 6);
  rect(g, '#fff3aa', -3, -11, 7);
  rect(g, INK, -1, -10, 3, 2);
  rect(g, INK, 0, -8, 1, 2);
  if (a.hp === 1) rect(g, INK, -3, -7, 5);
  g.restore();
  helpBubble(g,tick);
}

function helpBubble(g:Ctx,tick:number) {
  if (tick % 96 < 64) {
    const y = -60 - Math.round(Math.sin(tick * 0.15));
    rect(g, '#fff7cd', -6, y, 13, 9);
    rect(g, '#fff7cd', -4, y + 9, 3, 2);
    for (const x of [-3, 1]) {
      rect(g, '#c4212c', x, y + 1, 2, 4);
      rect(g, '#c4212c', x, y + 6, 2, 2);
    }
  }
}

function spikes(g: Ctx, t: number): void {
  const active = t < C.SPIKE_ACTIVE;
  const warning = t <= C.SPIKE_ACTIVE + C.SPIKE_WARNING;
  const glow = active ? '#ff4b23' : warning ? '#ff9944' : '#873247';
  rect(g, '#403347', -20, -9, 40, 14);
  rect(g, '#b9a2a3', -20, -9, 40, 2);
  for (const x of [-20, 17]) {
    rect(g, '#74617c', x, -10, 4, 14);
    rect(g, '#ffe08a', x, -9, 3, 2);
    rect(g, glow, x, -4, 3, 4);
  }
  rect(g, INK, -16, -6, 33, 6);
  for (let x = -13; x <= 13; x += 5) {
    const h = active ? 20 + x % 4 : 5;
    rect(g, glow, x - 1, 2, 3, 2);
    rect(g, '#af3346', x - 1, -h, 4, h - 1);
    rect(g, '#ffc994', x - 1, -h, 2, h - 1);
    rect(g, '#fff9b7', x, -h - 5, 1, 6);
    rect(g, '#ee7363', x + 1, -h - 3, 1, 4);
    if (warning && !active) rect(g, glow, x - 1, -10 - (t % 9), 2, 2);
  }
}

export function paintProp(g: Ctx, a: Actor, tick: number, stage: number): void {
  if (traps[a.sub] || a.sub === C.PROP_RACK) return paintMachine(g, a, tick, stage);
  switch (a.sub) {
    case C.PROP_CAGE: return cage(g, a, tick);
    case C.PROP_SPIKES: return spikes(g, a.t);
    case C.PROP_KEG:
      g.save();
      g.translate(0, -11);
      if (a.vx) g.rotate(a.t * -0.3 * Math.sign(a.vx));
      if (decoration(g,'keg',-10,-18,20,29)) {
        const flare=1.6+.5*Math.sin(tick*.37);
        oval(g,'#ffec9c',5,-15,flare,flare);
        g.restore();
        return;
      }
      detail(g, keg, -9, -11);
      rect(g, '#ff531c', 2, -14, 5, 4);
      rect(g, tick & 4 ? '#fff7a4' : '#ffb42c', 4, -16, 1, 6);
      rect(g, '#fff7a4', 2, -13, 5);
      g.restore();
      return;
    case C.PROP_CRYSTAL:
      if (decoration(g,'quartz',-18,-36,36,36)) {
        const size=1.6+1.4*Math.sin(tick*.11);
        rect(g,'#ebffff',-1-size,-27,2*size,.7);
        rect(g,'#ebffff',-1,-27-size,.7,2*size);
        return;
      }
      for (const dir of [-1, 1]) {
        g.save();
        g.translate(dir * 7, -1);
        g.rotate(dir * 0.53);
        detail(g, crystal, -8, -24, 16, 24);
        g.restore();
      }
      detail(g, crystal, -13, -36, 26, 36);
      rect(g, '#fff', -2, -36 + (tick % 42 >> 1), 4);
      rect(g, '#fff', 0, -38 + (tick % 42 >> 1), 1, 5);
      return;
    case C.PROP_BARRIER: return rampart(g, a.hp, stage);
    case C.PROP_CANNON: return howitzer(g, a, tick);
    case C.PROP_BELL: return shrine(g, a, tick, stage);
    case C.PROP_CRATE:
      g.drawImage(fixtures[a.sub], -12, -32, 22, 21);
      g.drawImage(fixtures[a.sub], 0, -20, 20, 20);
      g.drawImage(fixtures[a.sub], -19, -18, 19, 19);
      for (let x = -14; x < 5; x++) {
        const edge = x < -8;
        rect(g, x % 5 ? '#206265' : '#1a4351', x, -33, 1, edge ? 13 + x % 4 : 5);
        rect(g, '#76bb89', x, -33);
      }
      if (stage === 3) rect(g, '#edffff', -13, -34, 24, 3);
      return;
    case C.PROP_BARREL:
      g.drawImage(fixtures[a.sub], 1, -25, 20, 23);
      g.drawImage(fixtures[a.sub], -15, -20, 20, 21);
      rect(g, '#ffb452', -10, -21, 10, 2);
      return;
    default: {
      const sprite = fixtures[a.sub];
      const w = a.sub === C.PROP_CHEST ? 32 : 22;
      const h = a.sub === C.PROP_CHEST ? 24 : 30;
      g.drawImage(sprite, -w / 2, -h, w, h);
      if (a.sub === C.PROP_CHEST) {
        for (let i = 0; i < 3; i++) rect(g, i < a.hp ? '#ffffb9' : INK, i * 4 - 5, -5, 3, 2);
      }
    }
  }
}

const fallingSlag = pixels(palette, `
  ...h.........h
  ...hh..hh...h
  ...hgg.hh..hh
  ..hggg.gh.hgh
  ..hgggGGgggggh
  .hggGGGGGGgggh
  .hgGAaaaaAGggh
  hggAabbbaaaAggh
  hgGaabbbGgaAggh
  gGaabbggbbbagGh
  gAabbggabbbaaGh
  gabggabbbdbaagh
  gaggabbdggbbaah
  agabbddgAbbbaah
  .abbddggbbbbah
  ..bbbggaabbba
  ...bbbbbbbba
  .....aaaaa`);

const icicle = pixels(palette, `
  ..w........L
  ..wL...w..wL.
  ..wLL.wwL.wL
  .wwLLLwwLLwLl
  .wLLLlwwLlwLl
  wwLLllwLLllLlv
  wLLllwwLLlvllv
  .wLllwwLllvlv
  .wLlvwLLllvlv
  ..LlvwLLllvv
  ..LvvwLlllvv
  ..LvvwLlllvv
  ...lvwLllvv
  ...lvwLllv
  ....vwLllv
  ....vwLllv
  .....wLlv
  .....wLlv
  .....wLl
  ......wl
  ......w
  ......w`);

/** The outer rim is the damage radius. The bright fill reaches it at impact. */
export function dangerZone(g: Ctx, x: number, y: number, kind: number, ticks: number): string {
  const color = ['#ff8a2a', '#9dff7a', '#eaf2ff', '#88ebff', '#ff6a2a', '#d08aff'][kind] ?? '#fff';
  const fill = Math.max(0, 1 - ticks / 60);
  const flash = ticks < C.ROLL_INVULNERABLE && (ticks & 4);
  const u = Math.round(x), v = Math.round(y);
  oval(g, '#130a1dbb', u, v, 27, 14);
  oval(g, flash ? '#fff' : color, u, v, 26, 13);
  oval(g, '#341932', u, v, 24, 12);
  g.globalAlpha = .32 + fill * .3;
  oval(g, color, u, v, Math.round(24 * fill), Math.round(12 * fill));
  g.globalAlpha = 1;
  for (const dir of [-1, 1]) {
    const d = u + dir * (17 - Math.floor(fill * 8));
    for (let i = 0; i < 5; i++) {
      rect(g, color, d + dir * i, v - i, 2, 2);
      rect(g, color, d + dir * i, v + i, 2, 2);
    }
  }
  rect(g, '#fff4bd', u - 1, v - 6, 3, 7);
  rect(g, '#fff4bd', u - 1, v + 3, 3, 3);
  if (kind === 0 || kind === 3) {
    const sprite = kind === 0 ? fallingSlag : icicle;
    detail(g, sprite, u - (sprite.width >> 1), v - ticks * 5 - sprite.height);
  }
  return color;
}

export function interactionHint(s: State, hero: Actor): { x: number; y: number; action: string; use: boolean } | undefined {
  if (hero.st !== C.ST_FREE || hero.mount || hero.frz || s.phase === C.PH_DUEL) return;
  const target = useTarget(s, hero);
  if (target) {
    const action = 'own' in target ? 'Swap to ' + C.WEAPONS[target.a].name : target.kind !== C.K_PROP ? 'Ride'
      : target.sub === C.PROP_RACK ? 'Take ' + C.WEAPONS[C.RACK_WEAPON[s.stage]].name + ' + flask'
      : target.sub === C.PROP_SENTRY ? 'Turn sentry'
      : target.sub === C.PROP_CANNON ? 'Fire cannon' : target.sub === C.PROP_BELL ? 'Heal party' : 'Kick keg';
    return { x: target.x, y: target.y, action, use: true };
  }
  const p = s.players.find(player => player.actor === hero.id);
  if (!p) return;
  const swing = swingOf(p);
  for (const v of s.actors) {
    const dx = (v.x - hero.x) * hero.face;
    if (v.kind !== C.K_PROP || v.hp <= 0 || Math.abs(v.y - hero.y) > swing.depth || dx < -6 || dx > swing.reach) continue;
    if (v.sub === C.PROP_SENTRY && v.face > 0) continue;
    const action = traps[v.sub]?.hint ?? (v.sub === C.PROP_BARRIER ? 'Break fence' : v.sub === C.PROP_CAGE ? 'Free smith'
      : v.sub === C.PROP_MORTAR ? 'Wreck mortar' : v.sub === C.PROP_PAYROLL ? 'Raid payroll'
      : v.sub === C.PROP_CRYSTAL ? 'Freeze' : v.sub === C.PROP_SPIKES ? 'Disarm' : '');
    if (action) return { x: v.x, y: v.y, action, use: false };
  }
}

// A hot core, several overlapping fireballs and a rising column of cooled soot.
export function plume(g: Ctx, x: number, y: number, age: number, radius: number): void {
  for (let i = 0; i < 10; i++) {
    const t = age * 1.4 - (i % 5) * 0.085;
    if (t <= 0 || t >= 1) continue;
    const cx = x + Math.round(Math.sin(i * 5) * radius * (0.25 + t * 0.65));
    const cy = y - Math.round(radius * (0.45 + t * (i % 3 + 1.3)));
    const size = Math.round(radius * (i % 2 ? 0.55 : 0.74) * Math.sin(Math.sqrt(t) * Math.PI));
    const colors = t < 0.3 ? ['#d73317', '#ff9428', '#ffed81', '#fffde6']
      : t < 0.53 ? ['#591d32', '#c43620', '#ff7921', '#ffd442']
      : ['#2a192a', '#503045', '#764048', '#985245'];
    for (let j = 0; j < 4; j++) {
      const r = Math.round(size * (1 - 0.23 * j));
      const d = Math.round(r * 0.65);
      const top = cy - j;
      rect(g, colors[j], cx - d, top - r, 2 * d, 2 * r);
      rect(g, colors[j], cx - r, top - d, 2 * r, 2 * d);
      if (r > 5) rect(g, colors[j], cx - r + 2, top - r + 2, 2 * r - 4, 2 * r - 4);
    }
  }
}
