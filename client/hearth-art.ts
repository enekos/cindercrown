import { DETAIL, drawWeapon, WEAPON_SPRITE } from '@cindercrown/sprites';
import { line, makeCanvas, mulberry, oval, pixels, rect, type Ctx } from '@cindercrown/sprites/pixels';
import { emblem, icon, loaded, sceneImage, symbols } from './gallery.ts';
import { rune } from './observatory.ts';
import * as C from '../shared/constants.ts';
import { CROPS, type Home } from './progression.ts';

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
  const [canvas,g] = makeCanvas(58*DETAIL,42*DETAIL);
  g.scale(DETAIL,DETAIL);
  const scale = [1,1.25,1,1.15,1.4,2.4,2.5,1.48,1.4,1.15,1.4][id];
  g.translate(29,21);
  g.rotate(-.63);
  g.scale(scale,scale);
  g.translate(-[0,12,12,12,7,10,10,13,14,13,12][id],0);
  drawWeapon(g,WEAPON_SPRITE[id],{st:C.ST_FREE, t:0, kind:0},20);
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
  const hue=['#aef887','#ff9354','#ac92ff','#6aeaff'][n%4];
  const fallback=id>=C.IRON_HALO ? rune((id-C.IRON_HALO)*3+2,hue) :
    pixels({w:'#fffed2',h:hue,c:['#4bcb97','#ff4652','#7366fa','#359ce2'][n%4]},sigils[n].replaceAll('/','\n'));
  return icon(symbols.spell+n,fallback);
}

const W = 360, H = 214;
function sky(g: Ctx, colors: string[]) {
  const gradient = g.createLinearGradient(0,0,0,H);
  colors.forEach((c,i) => gradient.addColorStop(i/(colors.length-1),c));
  g.fillStyle = gradient;
  g.fillRect(0,0,W,H);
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
  const growth=Math.min(1,(1+age)/(1+CROPS[crop].days));
  const height=Math.round(8+growth*26);
  const top=y-height;
  const color=CROPS[crop].color;
  g.save();
  g.translate(x,y);
  g.fillStyle='#271125ab';
  g.beginPath(); g.ellipse(0,0,10,2,0,0,7); g.fill();
  const stem=new Path2D();
  stem.moveTo(0,0); stem.bezierCurveTo(-7,-height*.4,6,-height*.6,0,-height);
  g.strokeStyle='#123332'; g.lineWidth=3.5; g.stroke(stem);
  g.strokeStyle='#a5d752'; g.lineWidth=1.3; g.stroke(stem);
  for(let i=0;i<6;i++) {
    g.save();
    const d=i%2 ? -1 : 1, t=.13+.12*i;
    g.translate(21*t*(1-t)*(2*t-1),-height*t);
    g.scale(d*(1.12-.07*i),.6+growth*.4);
    g.rotate(-.08*i);
    const leaf=new Path2D('M0 0 Q4 -11 14 -5 Q10 -4 9 -1 Q5 3 0 0Z');
    g.fillStyle='#31704d'; g.fill(leaf);
    g.strokeStyle='#173b35'; g.lineWidth=.85; g.stroke(leaf);
    g.fillStyle='#7dab39'; g.fill(new Path2D('M1 -1 Q5 -9 13 -5 Q9 -6 1 -1'));
    g.strokeStyle='#c1e757'; g.lineWidth=.55;
    g.stroke(new Path2D('M1 0 Q5 -4 12 -5 M5 -3 L6 -5 M7 -4 L9 -3'));
    g.restore();
  }
  g.restore();
  if (growth<1) {
    g.fillStyle='#294536'; g.beginPath(); g.ellipse(x,top,3.8,4.6,0,0,7); g.fill();
    g.fillStyle=color; g.beginPath(); g.ellipse(x,top-1,2.9,3.5,.4,0,7); g.fill();
    rect(g,'#fffaad',x-.5,top-4,1.3,1.7);
    return;
  }
  if (emblem(g,symbols.crop+crop,x-12,top-12,24)) return;
  for (let i=0;i<5;i++) {
    const dx = Math.round(Math.cos(i*1.257)*5), dy = Math.round(Math.sin(i*1.257)*5);
    oval(g,['#e66427','#b72d59','#4b68c9'][crop],x+dx,top+dy,4,4);
    oval(g,color,x+dx,top+dy-1,3,3);
    rect(g,'#fffccc',x+dx,top+dy-3,2,1);
  }
  oval(g,'#fff899',x,top,3,3);
}

function meadow(g:Ctx,rand:()=>number) {
  sky(g,['#090f29','#604579','#d97988','#754464']);
  for (let i=0;i<85;i++) rect(g,'#fff4bf3d',rand()*360,rand()*65,2+rand()*28);
  oval(g,'#ffe19f55',250,49,32,32);
  oval(g,'#fff0cf',250,49,23,23);
  oval(g,'#4e3868',243,44,21,21);
  for(let i=0;i<97;i++) rect(g,'#ffe19f',rand()*360,rand()*56);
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
}

export function garden(home: Home) {
  const [canvas,g]=makeCanvas(W*DETAIL,H*DETAIL);
  g.scale(DETAIL,DETAIL);
  const rand=mulberry(179);
  const scene=sceneImage('garden');
  if (loaded(scene)) g.drawImage(scene,0,0,W,H);
  else meadow(g,rand);
  for (let i=0;i<3;i++) {
    const x = 64 + i*116, plot = home.plots[i];
    // Each bed is centred under its button, with grain fixed to the
    // soil so planting one row never changes the other two.
    g.save();
    g.translate(x,161);
    g.scale(1/DETAIL,1/DETAIL);
    oval(g,'#130f26a6',0,10,163,43);
    oval(g,'#391e30',0,3,155,44);
    oval(g,'#bc7347',0,-2,153,42);
    oval(g,'#68343a',0,-3,142,36);
    for(let j=0;j<90;j++){
      const a=j*Math.PI/45, v=rand()*4;
      oval(g,j%3?'#df9f5a':'#905242',Math.round(147*Math.cos(a)),Math.round(39*Math.sin(a))-3,3+Math.floor(v),2);
    }
    for(let j=0;j<220;j++) {
      const a=rand()*Math.PI*2, r=Math.sqrt(rand());
      const px=Math.round(133*r*Math.cos(a)),py=Math.round(33*r*Math.sin(a))-5;
      rect(g,j%3?'#492434':'#ac5e40',px,py,2+Math.floor(rand()*7),2);
    }
    g.restore();
    if (plot.crop < 0) continue;
    for (const d of [-27,0,27]) plantArt(g,x+d,159+(d ? 4 : -1),plot.crop,home.day-plot.planted);
  }
  rect(g,'#1710441f',0,102,W,112);
  for(let i=0;i<55;i++){
    const x=rand()*W|0,y=70+rand()*90|0;
    oval(g,'#60fee32b',x,y,3,3);
    rect(g,'#afffe9',x,y,1,2);
  }
  return canvas;
}
