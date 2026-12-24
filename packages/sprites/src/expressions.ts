import * as C from '../../../shared/constants.ts';
import { ELEMENT_COLORS, FRONT_HEADS, HERO_HEADS, LEAD_HEADS, WRAITH } from './heroes.ts';
import { portrait } from './dress.ts';
import { costumeTexture } from './sheets.ts';
import type { Actor } from '../../../shared/types.ts';
import { INK, pixels, rect, type Ctx } from './pixels.ts';

type Expression = 'rest' | 'blink' | 'cry' | 'recoil' | 'channel';
const dye = {
  k: INK, g: '#ffac35', G: '#ffed89', w: '#fff9df', b: '#9e4034', r: '#ee3946',
  v: '#184346', l: '#3e8450', L: '#8dd34f', j: '#dfff85', h: '#ffffff',
  a: '#4c57c3', A: '#5dcaff', f: '#ffad42', i: '#8bdfea', I: '#65ffea',
  p: '#833ca5', P: '#ff9bff', m: '#b5c5d6', s: '#56657d',
};

// Silhouettes extend past the cheek and crown. Only the loose ends move.
const antler = pixels(dye, `
  .....G
  .G..Gg
  .gb.Gb...G
  .Gg.Gg..Gb
  ..gggGg.Gb
  b..bgGGggg
  .gggggbggGGg
  ...bb...bbggGg
  ...........bgGg
  .............bb`);
const sprig = pixels(dye, `
  ....j....L
  .j..Lj..jL
  .Lj.LjlLLl
  ..lLjLLllv
  .jLjlvlvg
  Llllv..b
  l..v`);
const pin = pixels(dye, `
  G.......G
  gG.....Gg
  .gG..gGg
  ..gGggg
  GgggGwb
  ..bgwrg
  .gGggb
  Ggb`);
const bolt = pixels(dye, `
  .......hA
  .....hAA
  ...hAha
  ..hAh
  .AwhAAAa
  ...aAha
  ..Aha
  .Aha
  Aa`);
const crescent = pixels(dye, `
  ..h
  .hi
  .hms...h
  .ihms.hi
  ..ihhhi
  ..sihis
  ...sIs
  ....i`);
const fang = pixels(dye, `
  .w
  .ww
  .mwm
  ..mww
  ...sm`);
const plume = pixels(dye, `
  .j
  Ljl..jL
  .LjLjL
  ..lLjLl
  ....lLjl
  ...vvlLLl
  ......vvl`);
const fuse = pixels(dye, `
  ....wm
  ..mwsm
  .mm..ms
  .m....sgg
  .s....bGG`);

// Anchors in the native pixel drawings. A patch covers Brakka's far eye.
type Eyes = [x: number, y: number, farX?: number];
const guard: Eyes[] = [[5,9],[4,8,11],[8,9,13],[8,10,13]];
const profile: Eyes[] = [[10,9],[9,8],[10,9],[11,10]];
const portraits: Eyes[] = [[6,10],[6,10,13],[8,11,15],[10,12,15]];
const lids = ['#d4713b','#ed8c46','#ad533d','#f7b19e'];
const foes: Record<number, Eyes> = {
  [C.K_HUSK]: [4,7,10], [C.K_RAIDER]: [5,8,11], [C.K_BRUTE]: [6,7,13],
  [C.K_ARCHER]: [5,8], [C.K_SHIELD]: [3,10,9], [C.K_HEXER]: [7,8], [C.K_BOMBER]: [6,4,12],
};
const crowns: Eyes[] = [[5,11,11],[7,11,12],[5,11,9],[6,11,12],[4,12,12],[10,10],[10,10,15],[11,8],[9,9,14],[10,9,15]];
const cries = [
  pixels(dye,`
  kwwwkk
  kkkkkk
  .krrk`),
  pixels(dye,`
  .kwwwk
  kkkkk
  .krrk`),
  pixels(dye,`
  kwwk
  kkkk
  .krk`),
  pixels(dye,`
  .kk
  krrk
  .kk`),
];

// Each fallen hero's mask bears a broken version of their class emblem.
const brands = [
  pixels(dye,`
  P.....P
  .kP.Pk
  ..pwp
  ...P`),
  pixels(dye,`
  ....P
  .P.Pp
  .pPwp
  ..pP`),
  pixels(dye,`
  ....wP
  ..wPp
  .pPPw
  ..wP
  .P`),
  pixels(dye,`
  ..w
  .P
  .w..P
  ..PP`),
];

export function heroIcon(sub:number) {
  const face=document.createElement('canvas');
  const image=costumeTexture();
  const g=face.getContext('2d')!;
  face.width=face.height=72;
  face.style.imageRendering='auto';
  g.scale(3,3);
  if (image) portrait(g,image,sub,12,11,false);
  else g.drawImage(HERO_HEADS[sub],0,0,24,24);
  return face;
}

export function partyFace(g:Ctx, sub:number, x:number, y:number, a:Actor|undefined, tick:number) {
  const head=HERO_HEADS[sub];
  const [near,row,far]=portraits[sub];
  const pain=!a || a.st===C.ST_DOWN || a.st===C.ST_HURT || a.hp<=0;
  const casting=a && (a.st===C.ST_CAST || a.st===C.ST_CHARGE && a.t>=C.CHARGE_TICKS);
  const shout=a?.st===C.ST_RELEASE || a?.st===C.ST_SPIN;
  const blink=(tick+sub*41)%193<5;
  const texture=costumeTexture();
  if (texture) {
    portrait(g,texture,sub,x,y,blink || pain,casting || shout ? ELEMENT_COLORS[sub] : undefined);
    return;
  }
  g.save();
  g.translate(x-Math.ceil(head.width/2),y-Math.floor(head.height/2));
  g.drawImage(head,0,0);
  if (pain || casting || blink || shout) {
    for (const u of [near,far]) {
      if (u===undefined) continue;
      const w=u===near && (sub===1 || sub===2) ? 4 : 3;
      if (pain || blink && !casting && !shout) {
        rect(g,lids[sub],u,row,w,2);
        rect(g,INK,u,row+1,w);
        if (pain) rect(g,INK,u+(u===near ? 0 : w-1),row);
      } else {
        rect(g,ELEMENT_COLORS[sub],u-1,row,w+2,2);
        rect(g,'#ffffed',u,row,w);
      }
    }
    if (shout || casting) g.drawImage(cries[sub],[8,10,11,12][sub],[16,15,16,16][sub]);
    if (pain) rect(g,INK,[8,10,11,12][sub],[16,15,16,16][sub],sub===0 ? 6 : 5);
  }
  g.restore();
}

export function drawHead(g:Ctx, head:HTMLCanvasElement, x:number, y:number, kind:number, sub:number,
  expression:Expression, frame:number, back=false) {
  g.save();
  g.translate(x,y);
  const lift = [0,-1,-1,0,1,1,0,0][frame & 7];
  const hit = expression === 'recoil';
  const power = expression === 'channel' || expression === 'cry';
  const hero = kind === C.K_HERO || kind === C.K_REVENANT;
  const lead = hero && head === LEAD_HEADS[sub];
  if (hero && sub === C.CLS_WARDEN) {
    // The tines are rigid. Only the oak leaves sway against the crown.
    g.drawImage(antler,-7,-5);
    g.save();
    g.translate(head.width+5,-5);
    g.scale(-1,1);
    g.drawImage(antler,0,0);
    g.restore();
  }
  g.drawImage(head,0,0);
  if (hero) {
    switch (sub) {
      case C.CLS_WARDEN: g.drawImage(sprig,-4,1+lift); break;
      case C.CLS_DANCER: g.drawImage(pin,-4,lift); break;
      case C.CLS_SPEAR: g.drawImage(bolt,lead ? 6 : 8,-1); break;
      case C.CLS_RIME: g.drawImage(crescent,-2,2+lift); break;
    }
  } else if (kind === C.K_BRUTE) {
    g.drawImage(fang,-1,-2);
  } else if (kind === C.K_ARCHER) {
    g.drawImage(plume,-4,-1+lift);
  } else if (kind === C.K_BOMBER) {
    g.drawImage(fuse,-1,-3);
    rect(g,'#ff4329',-1,-3+lift,3,3);
    rect(g,'#fff484',-1,-2+lift,3);
    rect(g,'#ffffdd',0,-4+lift,1,4);
  } else if (kind === C.K_BOSS && sub === 1) {
    for (const i of [1,19]) {
      rect(g,'#ac8632',i,6,1,4+lift);
      rect(g,'#cbff57',i-1,9+lift,3,2);
      rect(g,'#fff3ce',i,9+lift);
    }
  }
  if (!back && kind === C.K_REVENANT) {
    const x = lead ? 4 : head === FRONT_HEADS[sub] ? 1 : 2;
    g.drawImage(WRAITH,x,guard[sub][1]-6);
    g.drawImage(brands[sub],x+4,guard[sub][1]-6+lift);
    if (power || hit) for (const i of [x+3,x+9]) rect(g,hit ? INK : '#fff3ff',i,guard[sub][1],3,2);
  } else if (!back && expression !== 'rest') {
    const [near, row, far] = hero ? (lead ? profile : guard)[sub] : kind === C.K_BOSS ? crowns[sub] : foes[kind];
    const eye = (u:number, width:number) => {
      if (hit || expression === 'blink') {
        rect(g,hero ? lids[sub] : INK,u,row,width,2);
        rect(g,INK,u,row+1,width);
        if (hit) rect(g,INK,u,row);
      } else if (!hero || expression === 'channel') {
        const color = hero ? ELEMENT_COLORS[sub] : kind === C.K_HEXER ? '#ff65ff' : '#ff872f';
        rect(g,color,u,row,width,2);
        rect(g,'#fffbe6',u-1,row,width+2);
        rect(g,'#fffbe6',u+1,row-1,1,3);
      }
    };
    eye(near,hero && sub===1 ? 4 : 3);
    if (far !== undefined) eye(far,hero && sub!==1 ? 2 : 3);
    if (hero && (power || hit)) {
      const mx = (lead ? [9,8,10,10] : [7,7,10,10])[sub];
      const my = row + (sub===0 ? 4 : 3);
      if (hit) {
        rect(g,INK,mx,my,4,2);
        rect(g,'#fff4c4',mx+1,my,3);
      } else g.drawImage(cries[sub],mx,my);
    }
    if (!hero && power && (kind === C.K_BRUTE || kind === C.K_HUSK)) {
      g.drawImage(cries[0],kind === C.K_BRUTE ? 7 : 5,12);
    }
  }
  g.restore();
}
