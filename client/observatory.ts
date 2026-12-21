import { line, makeCanvas, mulberry, oval, pixels, rect, type Ctx } from '@cindercrown/sprites/pixels';
import { CLASS_COLORS } from '@cindercrown/sprites';
import { STARS, LINKS, gate, type Home } from './progression.ts';

const glyphs = [
  '....w..../...whh.../..whhhc../...chc.../.ww.h.ww./.hh.h.hh./.chhhhc../...chc.../....c....',
  '...www.../.wwhhhww./whchhhchw/hchhwhhch/chhwwwhhc/.chhwhhc./..chhhc../...chc.../....c....',
  '....w..../.w..h..w./..hcwch../..c...c../whw...whw/..c...c../..hcwch../.w..h..w./....w....',
  '....w..../...hw..h./..hwh.hc./.hwhchh../.hhhhhc../..cchc.../....hw..h/..cwwwhh./.ccchhc..',
  '....w..../...whh.../..hwwhh../.hhhwhch./.hwwwwwh./.chhwhhc./..chhhc../...ccc...',
  '.......hw/....h.hwh/...h.hwh./.hhhwwch./.hwwwch../whwwwch../.whhhc.../.cccc....',
  'ww.....ww/.hww.wwh./.chhwhhc./..chhhc../.h..h..h./.chw.whc./..chhhc../....c....',
  '....w...w/...wh..wh/..wh..wh./.wh..wh../.c..ch.../.h.ww..../..hc...../.hc......',
  'wh....w.h/wh...wh.h/wh..wh..h/wh.hwwwhh/wh..wwh.h/wh..wh..h/wh.hc...h/wh.c....h',
  '....w..../...whh.../.h..h..h./.chhhwhc./whwwwwwch/hhhhwhhhc/.chhhchc./..ccccc..',
  '....w..../.hc.h.ch./..wchcw../chhwhwhhc/..cwhwc../.hwwwwwh./..cwhwc../.ch.h.hc./....c....',
  '....w..../....wh.../..h.wh.h./..hhwwhc./wwwwwwwww/.chwwhh../.h.hw..h./...hw..../....c....',
  '....w..../....h..../.w..h..w./..whhhw../whhwwwhhc/..whhhw../.w..h..w./....h..../....c....',
  '....w..../...whh.../..whchh../.whchchh./whchwhchh/.hhchchc./..hhchc../...hhc.../....c....',
  '...ww..../.whhhhww./whhhhwhhc/hhhw.hhhh/whchhhchw/.hhhhhhh./..hwhch../..chhhc../...ccc...',
  '.....w.../....wh.../..h.hhw../.chhwwh../.hhwhwhh./hhwhwwwhc/chhwwwhhc/.chhwhhc./..ccccc..',
  '....w..../...whh.../...hhc.../..hhhc.../..hhhc.../.chhhhc../whhhhhhhw/....h..../...chc...',
];
export function rune(i:number, color:string) {
  return pixels({w:'#fff5cc',h:color,c:'#756094'},glyphs[i].replaceAll('/','\n'));
}

export function eye() {
  return pixels({w:'#fff8ca',g:'#f0b467',s:'#9c594c',c:'#79ffe8',b:'#4587a6',k:'#231636'},`
    ..........w
    ......g...g...g
    .......g..g..g
    ...s....ssgss....s
    ....ggsgwwwwwgsgg
    ...sgggkkccckkgggs
    .sgwkkkccwkcckkkwgs
    wggkkkbcckkkccbkggggw
    ..sggkkbcckccbkgggs
    ....sggkbbccbkggs
    ......sgggwgggs
    ........sgggs
    .........sgs
    ..........g
    ..........w`);
}

const TAU=Math.PI*2;
function ring(g:Ctx, x:number,y:number,r:number,c:string, dash=0) {
  for (let i=0;i<8*r;i++) {
    if (dash && i%dash>dash*.58) continue;
    const a=TAU*i/(8*r);
    rect(g,c,x+Math.round(r*Math.cos(a)),y+Math.round(r*Math.sin(a)));
  }
}

function shrine(g:Ctx,x:number,y:number, tall:number) {
  for (const dir of [-1,1]) {
    const u=x+dir*11;
    rect(g,'#0c0b21',u-4,y-tall,9,tall);
    rect(g,'#5c477e',u-4*dir,y-tall,1,tall);
    for(let i=0;i<19;i++) rect(g,'#100d28',u-(i>>2),y-tall-19+i,1+(i>>2)*2);
    rect(g,'#fdc58b',u,y-tall-23,1,4);
    for(let i=0;i<3;i++) rect(g,'#eaa571',u-2+2*i,y-tall+3,1,4);
    for(let i=0;i<9;i++) rect(g,'#0c0b21',x+dir*i,y-tall+6+i,3,y-(y-tall+6+i));
  }
  rect(g,'#9b69af',x-3,y-9,7,9);
  rect(g,'#f1b3b0',x-2,y-8,5,8);
  rect(g,'#fff2ad',x-1,y-10,3,10);
}

export function locationOf(i:number) {
  const branch=Math.floor(i/3), order=i%3;
  const x = [35,21,8][order], y=[34,24,12][order];
  return {x:branch%2?100-x:x, y:branch<2?y:100-y, branch};
}

// Two astronomical maps share a horizon and use a different eclipse phase.
export function observatory(h:Home, veil:boolean) {
  const [canvas,g]=makeCanvas(360,214);
  const r=mulberry(veil?300:599);
  const grad=g.createLinearGradient(0,0,0,214);
  ['#07081b','#141539','#3d2860','#ad6181','#16122d'].forEach((c,i)=>grad.addColorStop(i/4,c));
  g.fillStyle=grad; g.fillRect(0,0,360,214);
  for (let i=0;i<120;i++) {
    const x=r()*360, y=105+Math.cos(x*.023)*39+r()*60;
    oval(g,i%2 ? '#0bd1c408' : '#dd92f309',x|0,y|0,25+r()*27|0,4+r()*17|0);
  }
  for (let i=0;i<670;i++) {
    const x=r()*360|0, y=r()*162|0;
    rect(g,i%4?'#b9add771':'#fece9d',x,y);
    if(i%27===0) {
      rect(g,'#ffecbcaa',x-2,y,5); rect(g,'#ffecbcaa',x,y-2,1,5);
      rect(g,'#ffffe8',x,y);
    }
  }
  for(let i=1;i<4;i++) {
    for(let x=0;x<360;x++) {
      const y=Math.floor(119+22*i-31*Math.abs(Math.cos(x*.024+i*.43))+(Math.sin(x*.09+i)*9)+r()*3);
      rect(g,['','#382458','#201a44','#0b0c23'][i],x,y,1,214-y);
    }
  }
  for (let i=0;i<67;i++) {
    const x=r()*360|0, y=175+(r()*22|0);
    rect(g,'#110f28',x,y-21,6,75);
    if(i%2) rect(g,'#c7816988',x+1,y-18,1,3);
  }
  if(veil) {
    for(const dir of [-1,1]) {
      shrine(g,180+dir*80,179,35);
      shrine(g,180+dir*132,172,49);
    }
    shrine(g,180,180,45);
    for(let i=0;i<12;i++){
      rect(g,'#100d26',158-i*2,180+i*3,45+i*4,3);
      rect(g,'#926390',158-i*2,180+i*3,45+i*4);
    }
  }
  for (const dir of [-1,1]) {
    const x=dir===1 ? 2 : 356;
    for(let i=0;i<12;i++){
      const u=x+dir*(6+i*5), v=15+Math.round(11*Math.sin(i*.27));
      line(g,'#161129',u,v,u+dir*5,15+Math.round(11*Math.sin((i+1)*.27)),2);
      rect(g,'#ecb166',u,v,2);
    }
    for (const d of [0,5,11]) {
      rect(g,'#0a0a1e',x+dir*d-3,0,7,214);
      rect(g,'#64517a',x+dir*d,10,1,172);
    }
    for (let i=0;i<42;i++) {
      const v=38-Math.round(Math.sqrt(42*42-(42-i)**2));
      rect(g,'#0b0a1c',x+dir*(i+6),0,1,v+6);
      rect(g,'#b07455',x+dir*(i+6),v+6);
    }
    for(const y of [8,36,39,165,168,201]) rect(g,'#95604b',dir===1?0:345,y,15,2);
  }
  // An engraved astrolabe, warm penumbra and an eclipsed moon.
  const cy=veil ? 92 : 107;
  for (const rad of [42,46,74,78,101,103,145]) ring(g,180,cy,rad,'#ffcf912f');
  for(let i=0;i<84;i++){
    const a=i/84*TAU;
    line(g,'#f1bb775a',180+Math.cos(a)*72,cy+Math.sin(a)*72,180+Math.cos(a)*(i%7?76:80),cy+Math.sin(a)*(i%7?76:80));
  }
  const glow=g.createRadialGradient(180,cy,13,180,cy,64);
  glow.addColorStop(0,veil?'#ff8b38ee':'#a976faac'); glow.addColorStop(1,'#bd409700');
  g.fillStyle=glow; g.fillRect(116,cy-64,128,128);
  if(veil) {
    ring(g,180,cy,37,'#ffdb98',7);
    oval(g,'#d2603e',180,cy,31,31);
    oval(g,'#ffca65',180,cy,29,29);
    oval(g,'#fffacc',180,cy,28,28);
    oval(g,'#0b081e',177,cy-2,27,27);
    g.drawImage(eye(),168,cy-8);
  }
  const pos=(i:number) => {
    const n=veil ? locationOf(i) : STARS[i-1];
    return n ? [Math.round(n.x*3.6), Math.round(n.y*2.14)] : [180,cy];
  };
  const links=veil ? Array.from({length:12},(_,i)=>[i%3?i-1:-1,i]) : LINKS;
  const lit=(i:number,to:number)=>veil ? (i<0?h.stars.includes(gate(to)):!!(h.veil & (1<<i))) : h.stars.includes(i);
  for (const [a,b] of links) {
    if(veil && a<0) {
      const n=locationOf(b);
      const x=180+(n.branch%2 ? 26:-26),y=cy+(n.branch<2?-12:15);
      const [u,v]=pos(b);
      line(g,lit(a,b)?'#f7be7e':'#8c649f',x,y,u,v,2);
      continue;
    }
    const [x,y]=pos(a),[u,v]=pos(b);
    const count=Number(lit(a,b))+Number(lit(b,a));
    line(g,'#100c25',x-1,y-1,u-1,v-1,4);
    line(g,['#62588d','#ba895c','#ffe28c'][count],x,y,u,v,count===2?2:1);
    const px=Math.round((x+u)/2),py=Math.round((y+v)/2);
    oval(g,count?'#d8813877':'#292146',px,py,3,3);
    rect(g,count?'#ffd282':'#77659a',px-2,py,5);
    rect(g,count?'#ffd282':'#77659a',px,py-2,1,5);
    rect(g,count?'#fffbd3':'#ae9dd1',px,py);
  }
  return canvas;
}

export function seal(icon: HTMLCanvasElement, branch:number) {
  const [c,g]=makeCanvas(72,54);
  const ink=CLASS_COLORS[branch];
  for(let i=0;i<32;i++){
    const a=i*TAU/32, r=i%4?22:27;
    line(g,'#ae815a',36+16*Math.cos(a),27+16*Math.sin(a),36+r*Math.cos(a),27+r*Math.sin(a));
  }
  for(const d of [-1,1]) for(let i=0;i<4;i++) {
    line(g,'#e2af6c',36+d*17,27+i*2,36+d*(35-i*4),18+i*5,2);
  }
  oval(g,'#120d26',36,27,18,18);
  ring(g,36,27,18,'#ffdb91'); ring(g,36,27,21,'#b58b6c',9);
  ring(g,36,27,15,ink+'80');
  const scale = 23/Math.max(icon.width,icon.height);
  const w=Math.round(scale*icon.width), h=Math.round(scale*icon.height);
  g.imageSmoothingEnabled=false;
  g.drawImage(icon,36-(w>>1),27-(h>>1),w,h);
  return c;
}
