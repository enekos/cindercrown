import { drawWeapon, WEAPON_SPRITE } from '@cindercrown/sprites';
import { line, makeCanvas, mulberry, oval, pixels, rect, type Ctx } from '@cindercrown/sprites/pixels';
import * as C from '../shared/constants.ts';
import { CROPS, LINKS, STARS, type Home } from './progression.ts';

export const hearthFire = pixels({ d:'#a5263b', o:'#fc5b2b', y:'#ffb632', w:'#fffba7' },`
  .......o
  ......oo
  .....oyoo
  ...o.oyyo
  ...oooyyyo.o
  ..ooyyyyyooo
  ..oyyyywyyyo
  .doyyywwyyyo
  .doyywwwyyood
  .ddoywwwyyod
  ..ddoywyoodd
  ...ddoooddd
  .yooo...oooy
  odd..ooo..ddo`);

export function weaponIcon(id: number) {
  const [canvas,g] = makeCanvas(58,42);
  const scale = [1,1.25,1,1.15,1.4,2.4,2.5,1.48,1.4,1.15,1.4][id];
  g.translate(29,21);
  g.rotate(-.63);
  g.scale(scale,scale);
  g.translate(-[0,12,12,12,7,10,10,13,14,13,12][id],0);
  drawWeapon(g,id===6 ? 'bomb' : WEAPON_SPRITE[id],{st:C.ST_FREE, t:0, kind:0},20);
  return canvas;
}

const sigils = [
  '..w...w../.chhhhhh./.chhhhhh./.ch.w.hh./.chwwwch./..chwch../...chc.../....c....',
  '........w/w..hhhwh./.hcwhhh../..hhhc.../..cwhhhhw/.hhcc..../w..c.....',
  '...hhhh../..w..chh./.h..hc.hh/h..c..ch./w..cchh../.hhhhc..h/...c...h./..h..hh../..hhh....',
  '....w..../.h..h..h./..h.h.h../...hhh.../wwhhwhhww/...hhh.../..h.h.h../.h..h..h./....w....',
  '...w.w.../..hh.hh../...h.h.../.hhwhwhh./..hhwhh../.c..h..c./..c.h.c../...chc.../....c....',
  '....h..../....wh.../..h.whh../.hh.hhh.h/.hwwhhhhh/hhhwwwchh/chhwwwchc/.chhwchc./..ccccc..',
  'w.......w/.hw...wh./.chhwhhc./..hwwwh../...hwh.../....h..../...chc.../..c.h.c../....w....',
  '...hhhw../..hhw..../.hhw..w../.hc..whw./.hc...w../.chh..../..chhhwh./...cchh..',
];
export function sigil(id: number) {
  const n = id-C.OAK_WARD;
  return pixels({ w:'#fffed2', h:['#aef887','#ff9354','#ac92ff','#6aeaff'][n%4],
    c:['#4bcb97','#ff4652','#7366fa','#359ce2'][n%4] },sigils[n].replaceAll('/','\n'));
}

const W = 360, H = 214;
function sky(g: Ctx, colors: string[]) {
  const gradient = g.createLinearGradient(0,0,0,H);
  colors.forEach((c,i) => gradient.addColorStop(i/(colors.length-1),c));
  g.fillStyle = gradient;
  g.fillRect(0,0,W,H);
}

export function starChart(home: Home) {
  const [canvas,g] = makeCanvas(W,H);
  sky(g,['#17112d','#251943','#130e28']);
  const rand = mulberry(104);
  for (let i=0;i<42;i++) {
    const x = rand()*W, y = 173-x*.42+rand()*65;
    oval(g,i%2 ? '#61479914' : '#8840790f', x|0,y|0,55,17);
  }
  for (let i=0;i<460;i++) {
    const x = Math.floor(rand()*W), y = Math.floor(rand()*H);
    rect(g,'#ab9bce70',x,y);
    if (i%24 === 0) {
      rect(g,'#aca6ef96',x-1,y,3);
      rect(g,'#aca6ef96',x,y-1,1,3);
      rect(g,'#fff2cd',x,y);
    }
  }
  for (const r of [34,51,54,94,98,148]) {
    for (let a=0;a<6.29;a+=.005) {
      rect(g,'#aa8dce2e',180+Math.round(r*Math.sin(a)),107+Math.round(r*Math.cos(a)));
    }
  }
  const pos = (id: number) => id ? [Math.round(STARS[id-1].x*W/100), Math.round(STARS[id-1].y*H/100)] : [180,107];
  for (const [a,b] of LINKS) {
    const [x,y] = pos(a), [u,v] = pos(b);
    const lit = Number(home.stars.includes(a))+Number(home.stars.includes(b));
    line(g,'#100d22',x-1,y-1,u-1,v-1,3);
    line(g,['#705781','#e29a50','#ffed9b'][lit],x,y,u,v);
    if (lit) {
      const px = Math.round((x+u)/2), py = Math.round((y+v)/2);
      oval(g,'#ffb84c66',px,py,3,3);
      line(g,'#ffda79',px-2,py,px+2,py);
      line(g,'#ffda79',px,py-2,px,py+2);
      rect(g,'#ffffcd',px,py);
    }
  }
  return canvas;
}

function tree(g: Ctx, x: number, y: number, h: number, shade: string, light: string) {
  rect(g,shade,x-1,y-h,3,h);
  for (let i=0;i<h*.72;i++) {
    const w = Math.ceil(i*.28+(i%6)*.51);
    rect(g,shade,x-w,y-h+i,2*w);
    rect(g,light,x+w-2,y-h+i,2);
  }
}

function plantArt(g: Ctx, x: number, y: number, crop: number, age: number) {
  const growth = (1+age)/(1+CROPS[crop].days);
  const height = Math.round(8 + growth*26);
  const ripe = growth >= 1;
  for (let t=0;t<height;t++) {
    const dx = Math.round(3*Math.sin(t*.16));
    rect(g,'#154735',x+dx-1,y-t,3);
    rect(g,'#9bca48',x+dx+1,y-t);
    if (t%8===4) {
      const side = t%16 > 8 ? -1 : 1;
      for (let j=0;j<10;j++) {
        const h = Math.round(3*Math.sin(j*.33));
        rect(g,'#286045',x+dx+side*j,y-t-h-j*.5,1,2*h+1);
        rect(g,'#8dc242',x+dx+side*j,y-t-h-j*.5,1,h);
      }
    }
  }
  const top = y-height;
  const color = ripe ? CROPS[crop].color : '#a8cf51';
  if (!ripe) { oval(g,color,x,top,3,4); return; }
  for (let i=0;i<5;i++) {
    const dx = Math.round(Math.cos(i*1.257)*5), dy = Math.round(Math.sin(i*1.257)*5);
    oval(g,['#e66427','#b72d59','#4b68c9'][crop],x+dx,top+dy,4,4);
    oval(g,color,x+dx,top+dy-1,3,3);
    rect(g,'#fffccc',x+dx,top+dy-3,2,1);
  }
  oval(g,'#fff899',x,top,3,3);
}

export function garden(home: Home) {
  const [canvas,g] = makeCanvas(W,H);
  const rand = mulberry(179);
  sky(g,['#483a82','#e98383','#ffd583','#7b4251']);
  for (let i=0;i<85;i++) rect(g,'#fff4bf3d',rand()*360,rand()*65,2+rand()*28);
  oval(g,'#ffe19f55',250,49,32,32);
  oval(g,'#fff0a5',250,49,23,23);
  for (let layer=0;layer<3;layer++) {
    for (let x=0;x<W;x++) {
      const y = Math.floor(55+layer*16+15*Math.cos(x*.033+layer*6)+8*Math.sin(x*.087+layer*9)+rand()*3);
      rect(g,['#9c5170','#543f68','#283957'][layer],x,y,1,110);
    }
  }
  for (let i=0;i<49;i++) tree(g,Math.round(rand()*W),109,22+Math.floor(rand()*39),'#203349','#384e57');
  rect(g,'#496344',0,101,W,113);
  for (let i=0;i<790;i++) rect(g,i%3 ? '#738042' : '#283f3a',rand()*W,101+rand()*99,1+rand()*7,2);
  // A lit cottage, chimney, shingle courses and garden rail.
  rect(g,'#562e41',91,41,12,42);
  rect(g,'#f49346',89,39,16,4);
  for (let i=0;i<5;i++) oval(g,'#ffdcb557',98+2*i,32-i*6,4+i,3+i);
  rect(g,'#613440',58,73,74,35);
  for (let y=79;y<106;y+=5) rect(g,'#8a5042',59,y,72,3);
  for (let i=0;i<29;i++) {
    rect(g,i%5 ? '#912d3a' : '#59273c',47+i,78-i,96-i*2,2);
    rect(g,'#fc9855',47+i,78-i,4,2);
    rect(g,'#c24c3b',137-i,78-i,5,2);
  }
  rect(g,'#402639',88,84,14,24);
  for (const x of [65,110]) {
    rect(g,'#351f35',x-2,81,17,17);
    for (const dx of [0,7]) for (const dy of [0,7]) rect(g,'#ffd36d',x+dx,83+dy,5,5);
  }
  tree(g,17,121,96,'#122c36','#597349');
  tree(g,336,116,75,'#183438','#4d694a');
  for (const y of [114,122]) rect(g,'#a56543',0,y,W,3);
  for (let x=1;x<W;x+=19) {
    rect(g,'#573546',x,108,5,22);
    rect(g,'#d49156',x,108,3,19);
  }
  for (let i=0;i<3;i++) {
    const x = 64 + i*116, plot = home.plots[i];
    oval(g,'#233033',x,164,54,15);
    oval(g,'#b06945',x,161,51,14);
    oval(g,'#61323c',x,161,47,11);
    for (let j=0;j<28;j++) rect(g,'#9a4f3e',x-38+rand()*76,154+rand()*13,4,2);
    if (plot.crop < 0) continue;
    for (const d of [-27,0,27]) plantArt(g,x+d,159+(d ? 4 : -1),plot.crop,home.day-plot.planted);
  }
  return canvas;
}
