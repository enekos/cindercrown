import { district } from './districts.ts';
import { loaded, stageFloor, emblem, symbols } from './gallery.ts';
import { STAGES, QUAY, OBSERVATORY, DUNES, MINES, ABBEY } from '../shared/constants.ts';
import { DETAIL, sceneryLayer } from '@cindercrown/sprites';
import { paintSites } from './sites.ts';
import { makeCanvas, line, mulberry, oval, rect, type Ctx } from '@cindercrown/sprites/pixels';
import { carveRifts, paintRifts } from './rifts.ts';
import { MARGIN } from './camera.ts';
import { inlays } from './inlays.ts';

type Rand = () => number;
const int = (r: Rand, n: number) => Math.floor(r() * n);

// Worn edges, seams and chips are drawn once, beneath the active fighting lane.
function masonry(g: Ctx, stage: number, r: Rand): void {
  const kiln = stage === 0;
  const [joint, shadow, lit, ...faces] = kiln
    ? ['#412532', '#543039', '#9d6242', '#714438', '#704039', '#79483c', '#623938']
    : stage === 2
      ? ['#262e4c', '#354364', '#8191af', '#4b5574', '#4f607b', '#4b5c78', '#475372']
      : ['#1b1429', '#24192d', '#655069', '#402d48', '#34283e', '#3f2a40', '#302338'];
  const h = kiln ? 8 : 14;
  const width = g.canvas.width;
  rect(g, joint, 0, 0, width, g.canvas.height);
  for (let y = -3; y < g.canvas.height; y += h) {
    for (let x = -int(r, 18); x < width;) {
      const w = kiln ? 13 + int(r, 17) : 26 + int(r, 16);
      const cut = 1 + int(r, 3);
      rect(g, shadow, x, y + 1, w - 1, h - 1);
      const face = faces[int(r, faces.length)];
      rect(g, face, x + 1, y + 1, w - 2, h - 3);
      rect(g, face, x + cut, y, w - cut - 3);
      rect(g, lit, x + cut, y, int(r, w - 2 * cut));
      rect(g, lit, x + 1, y + 1, 1, int(r, 4));
      for (let i = 0; i < 4; i++) {
        rect(g, i % 3 ? '#130b242c' : '#ffebbf14', x + int(r, w - 5), y + 1 + int(r, h - 2), 1 + int(r, 5));
      }
      if (r() < 0.19) {
        const a = x + w - 8;
        line(g, shadow, a, y, a + 3, y + 3);
        line(g, shadow, a + 1, y + 3, a + 5, y + 7);
        rect(g, joint, a, y, 3);
      }
      x += w;
    }
  }
}

function forge(g: Ctx, r: Rand): void {
  const w = g.canvas.width;
  // Narrow-gauge ore tramway, iron sleepers and drains in the curb.
  for (let x = -3; x < w; x += 17) {
    rect(g, '#321927', x, 6, 8, 24);
    rect(g, '#64342d', x + 1, 6, 6, 23);
    rect(g, '#8a4930', x + 1, 7, 1, 20);
    for (const y of [8, 23]) {
      rect(g, '#402333', x - 1, y, 10, 4);
      rect(g, '#a35c3c', x + 1, y, 2);
    }
  }
  for (const y of [10, 22]) {
    rect(g, '#291e2d', 0, y, w, 4);
    rect(g, '#97604e', 0, y, w, 2);
    for (let x = 0; x < w; x += 34) {
      rect(g, '#d58a55', x + 1, y, int(r, 31));
      rect(g, '#4b2b32', x, y, 1, 2);
    }
  }
  for (let x = 2; x < w; x += 102) {
    rect(g, '#28192b', x, 0, 99, 5);
    rect(g, '#583440', x, 1, 98, 3);
    for (let i = 0; i < 12; i++) {
      rect(g, '#291626', x + i * 4, 1, 2, 3);
      rect(g, r() > 0.6 ? '#d34a25' : '#843733', x + i * 4, 1, 1, 2);
    }
  }
  for (let x = 0; x < w; x += 3) {
    const y = 52 + Math.round(3 * Math.sin(x / 66) + 2 * Math.cos(x / 96));
    for (const d of [0, 16]) {
      rect(g, '#34132650', x, y + d, 3, 2 + int(r, 3));
      rect(g, '#e78f4d45', x, y + d + 4, int(r, 4));
    }
  }
}

function mire(g: Ctx, r: Rand): void {
  const w = g.canvas.width;
  rect(g, '#102c34', 0, 0, w, 98);
  for (let x = 0; x < w; x += 3) {
    const tide = Math.round(Math.sin(x * 0.034) * 4 + Math.sin(x * 0.087) * 2);
    const y = 14 + tide + int(r, 6);
    const h = 47 + int(r, 10) - tide * 2;
    rect(g, '#24473b', x, y - 5, 3, h + 8);
    rect(g, '#495139', x, y, 3, h);
    rect(g, '#70945b', x, y + h, 3, 1);
    rect(g, '#1d4031', x, y + h + 1, 3, 2);
    const glint = r() < 0.1 ? '#66b692' : '#205156';
    rect(g, glint, x, y - 6 - int(r, 12), 3 + int(r, 13));
    rect(g, glint, x, y + h + 4 + int(r, 19), 2 + int(r, 10));
  }
  // Old gangway. The two beams show through gaps in the uneven boards.
  const path = (x: number) => Math.round(41 + 5 * Math.sin(x / 79));
  for (let x = 0; x < w; x++) {
    for (const d of [-11, 12]) rect(g, '#112423', x, path(x) + d, 1, 5);
  }
  for (let x = 0; x < w;) {
    const bw = 8 + int(r, 6);
    const y = path(x) - 18 - int(r, 7);
    const h = 39 + int(r, 8);
    const plank = ['#505039', '#525340', '#5a5340', '#42493a'][int(r, 4)];
    rect(g, '#132825', x, y + 1, bw, h + 2);
    rect(g, plank, x, y, bw - 1, h - 1);
    rect(g, '#807454', x, y, bw - 2);
    rect(g, '#837355', x, y + 1, 1, h - 4);
    for (let k = 0; k < 5; k++) rect(g, '#2235289e', x + 1 + int(r, bw - 2), y + int(r, 30), 1, 3 + int(r, 10));
    for (const d of [-9, 13]) rect(g, '#192528', x + 3, path(x) + d, 2, 2);
    rect(g, '#25613d', x + 2, y + h - 4, int(r, bw), int(r, 5));
    x += bw;
  }
  for (let x = 2; x < w; x += 13 + int(r, 35)) {
    const y = r() > 0.5 ? 7 : 80;
    for (let i = 0; i < 4; i++) {
      const u = x + int(r, 16), v = y + int(r, 8);
      oval(g, '#0c2527', u, v + 1, 5, 2);
      oval(g, '#3f774c', u, v, 5, 2);
      rect(g, '#85a85b', u - 3, v - 2, 5);
      rect(g, '#13333a', u + 2, v, 4);
      if (r() < 0.1) {
        rect(g, '#e06880', u - 2, v - 3, 5, 2);
        rect(g, '#ffb17a', u, v - 4, 1, 3);
      }
    }
  }
}

function bridge(g: Ctx, r: Rand): void {
  const w = g.canvas.width;
  for (const y of [3, 78]) {
    rect(g, '#182039', 0, y, w, 8);
    rect(g, '#57678a', 0, y + 1, w, 4);
    rect(g, '#9aacc6', 0, y + 1, w);
    for (let x = 0; x < w; x += 21) {
      rect(g, '#222b47', x, y + 1, 3, 4);
      rect(g, '#a2abbc', x, y + 1, 2);
    }
  }
  for (let x = 40; x < w; x += 150) {
    rect(g, '#25263b', x, 0, 14, 86);
    rect(g, '#44506a', x + 1, 0, 12, 86);
    for (let y = 2; y <= 84; y += 6) {
      rect(g, '#1e2844', x + 4, y, 6, 4);
      rect(g, '#6d7f92', x + 4, y + 4, 6);
    }
    for (const y of [2, 77]) {
      rect(g, '#18213a', x - 3, y, 20, 10);
      rect(g, '#6a6066', x - 2, y + 1, 18, 7);
      rect(g, '#bf9657', x - 2, y + 1, 18);
      for (const j of [0, 10]) {
        rect(g, '#372a3e', x + j, y + 3, 4, 4);
        rect(g, '#d8b274', x + j, y + 3, 3, 2);
      }
    }
  }
  for (let i = 0; i < w; i++) {
    const x = int(r, w), y = int(r, 86);
    if (Math.sin(x / 29 + y / 16) > 0.55) rect(g, '#bbeaff35', x, y, 3 + int(r, 20));
  }
}

function pass(g: Ctx, r: Rand): void {
  const w = g.canvas.width;
  rect(g, '#b8cfee', 0, 0, w, 98);
  for (let x = 0; x < w; x++) {
    const y = Math.round(13 + 6 * Math.cos(x / 18) + Math.sin(x / 8) * 2);
    const b = Math.round(70 + 7 * Math.cos(x / 14) + Math.sin(x / 6) * 3);
    rect(g, '#deebfd', x, 0, 1, y);
    rect(g, '#94b0d7', x, y, 1, int(r, 4));
    rect(g, '#e4f2ff', x, b, 1, 90 - b);
    rect(g, '#ffffff', x, b, 1, 2);
    const shelf = Math.round(29 + Math.sin(x / 41) * 16 + Math.sin(x / 9) * 3);
    const size = Math.round(Math.sin(x / 55) * 22);
    if (size > 1) {
      rect(g, '#87b3dc', x, shelf, 1, size);
      rect(g, '#6899cb', x, shelf + size, 1, 2);
      rect(g, '#e8ffff', x, shelf + size + 2);
    }
    if (x % 6 === 0) rect(g, '#e9fcff99', x, 2 + int(r, 80), int(r, 24));
  }
  for (let x = 0; x < w; x += 16) {
    const y = Math.round(Math.sin(x / 92) * 8 + 43);
    for (const d of [-8, 9]) {
      const v = y + d;
      const end = Math.round(Math.sin((x + 16) / 92) * 8 + 43) + d;
      line(g, '#7191bb88', x, v, x + 16, end, 2);
      line(g, '#ecfaff', x, v + 2, x + 16, end + 2);
    }
    if (r() < 0.58) {
      rect(g, '#7697c0', x + 1, y + (x % 32 ? 3 : -2), 4, 2);
      rect(g, '#ecfbff', x + 1, y + (x % 32 ? 5 : 0), 5);
    }
  }
}

function palace(g: Ctx): void {
  const w = g.canvas.width;
  rect(g, '#321427', 0, 26, w, 40);
  rect(g, '#741931', 0, 28, w, 36);
  rect(g, '#8c2534', 0, 34, w, 24);
  for (const y of [28, 57]) {
    rect(g, '#c4833f', 0, y, w);
    rect(g, '#e5aa54', 0, y + 6, w);
    for (let x = 0; x < w; x += 8) {
      line(g, '#ce7832', x, y + 5, x + 4, y + 1);
      line(g, '#ce7832', x + 4, y + 1, x + 8, y + 5);
    }
  }
  for (let x = 16; x < w; x += 40) {
    for (let i = -7; i <= 7; i++) {
      const h = 7 - Math.abs(i);
      rect(g, '#ad3a32', x + i, 46 - h, 1, h * 2 + 1);
      rect(g, '#ce653c', x + i, 46 - h);
      rect(g, '#ce653c', x + i, 46 + h);
    }
    rect(g, '#761b2a', x - 4, 45, 9, 3);
    rect(g, '#761b2a', x - 1, 42, 3, 9);
  }
}

// Each strip is a full screen and a half of unique paving. Reflect the
// next repeat at the boundary, keeping cracks and the weave continuous.
// Lighting, wear and the gaps in the road are anchored to world positions.
function paved(stage:number, width:number, height:number, image:HTMLImageElement, row:number) {
  const [canvas,g]=makeCanvas(width*DETAIL,height*DETAIL);
  const w=image.naturalWidth,h=98*DETAIL;
  for (let x=0,i=0;x<canvas.width;x+=w,i++) {
    g.save();
    g.translate(x+(i%2?w:0),0);
    if(i%2) g.scale(-1,1);
    g.drawImage(image,0,h*row,w,h,0,0,w,canvas.height);
    g.restore();
  }
  g.save();
  g.scale(DETAIL,DETAIL);
  g.translate(MARGIN,0);
  const rand=mulberry(75+stage);
  const tint=['#5f212339','#05271c3a','#17244948','#697bc42c','#240c283d','#44203652','#3b1a581a','#4915254d','#061c4025','#48213140'][stage];
  rect(g,tint,-MARGIN,0,width,height);
  for(let x=55,i=0;x<width;x+=296,i++){
    if(stage===0||stage===2) {
      // The spark and glint emitters in shimmer() follow these slots.
      const hot=stage===0;
      const grilles=hot?[[x+134,8,13],...(i%3===2?[]:[[x+36,59,12]])]:[[x+100,47,19]];
      for(const [u,v,n] of grilles) {
        if (district(g,hot?'fireGrate':'steelGrate',u-3,v-2,n*6+6,21)) continue;
        const color=hot?'#ca733e':'#7585a2';
        rect(g,'#1c1425',u-3,v-2,n*6+6,21);
        rect(g,color,u-2,v-1,n*6+4,.65);
        rect(g,color,u-2,v+17,n*6+4,.6);
        for(let j=0;j<n;j++){
          const a=u+6*j;
          rect(g,hot?'#852b19':'#26354e',a,v+1,4,15);
          rect(g,hot?'#de5521':'#46597c',a+.5,v+3,3,11);
          rect(g,hot?'#ffad38':'#8597b2',a+1,v+4+rand()*4,1.8,5);
          rect(g,color,a+4,v+.6,.75,15);
          rect(g,'#fff5d88a',a+4,v+.6,.4,3);
        }
        rect(g,'#211625',u-2,v+7,6*n+4,2);
        rect(g,color,u-2,v+7,6*n+4,.5);
        for(const a of [u-2,u+6*n]) for(const b of [v+1,v+14]) rect(g,'#c9ac83',a,b,1.2,1.2);
      }
    }
    if (stage===MINES) {
      for (const y of [6,84]) {
        for (let j=0;j<296;j+=16) rect(g,'#573636',x+j-167,y-3,4,8);
        rect(g,'#0e1226',x-170,y-1,296,4);
        rect(g,'#938dac',x-170,y-1,296,.7);
      }
    } else if (stage===ABBEY) {
      for (let j=0;j<29;j++) {
        const u=x+rand()*276-60, v=rand()*90;
        g.fillStyle=j%3 ? '#f5a2b9a0':'#b1194da0';
        g.beginPath(); g.ellipse(u,v,1.9,.85,rand()*3,0,7); g.fill();
      }
    } else if(stage!==1 && stage!==3 && stage!==QUAY && i%3!==2) {
      g.save();
      g.translate(x,43);
      g.scale(1,.48);
      g.globalAlpha=stage===4?.42:.57;
      for(const [radius,color] of [[37,'#130e21'],[35,'#b48650'],[34,'#322231'],[31,'#b48650'],[30,'#221b2c']] as const){
        g.fillStyle=color;g.beginPath();g.arc(0,0,radius,0,Math.PI*2);g.fill();
      }
      emblem(g,stage===DUNES?symbols.flame:stage===OBSERVATORY?symbols.spark:stage===4?symbols.crown:stage===2?symbols.paths:symbols.armory,-26,-26,52);
      g.restore();
    }
    const glow=g.createRadialGradient(x+150,4,0,x+150,4,109);
    glow.addColorStop(0,['#f4772049','#84ffb839','#82bdff37','#ebfcff62','#ffab4745','#ffc16d37','#a285ff59','#ffd07948','#36dbee40','#ffa3bb33'][stage]);
    glow.addColorStop(1,'#eee8ff00');
    g.fillStyle=glow;g.fillRect(x+40,0,220,height);
  }
  const shade=g.createLinearGradient(0,0,0,height);
  shade.addColorStop(0,'#100921a4'); shade.addColorStop(.24,'#1c143318');
  shade.addColorStop(.75,'#140c2814'); shade.addColorStop(1,'#130923bb');
  g.fillStyle=shade;g.fillRect(-MARGIN,0,width,height);
  for(const [x,y,type] of STAGES[stage].props) {
    // Scuffs beneath breakables stay put after they have been destroyed.
    const w=type>=6 ? 34:23;
    const scuff=g.createRadialGradient(x,y,1,x,y,w);
    scuff.addColorStop(0,'#190e2590');scuff.addColorStop(1,'#190e2500');
    g.fillStyle=scuff;g.beginPath();g.ellipse(x,y,w,7,0,0,7);g.fill();
    for(let i=0;i<28;i++) {
      const u=x+w*(rand()*2-1),v=y+14*rand()-6;
      rect(g,'#180b2591',u,v,1+3*rand(),.9);
      rect(g,stage===3?'#e6f4ff':'#efd1a181',u,v-.33,1+rand(),.33);
    }
  }
  carveRifts(g,stage,rand,height);
  g.restore();
  return canvas;
}

export function paintTerrain(g: Ctx, stage: number): HTMLCanvasElement {
  const {image,row}=stageFloor(stage);
  if (loaded(image)) return paved(stage,g.canvas.width,g.canvas.height,image,row);
  const r = mulberry(600 + stage);
  const w = g.canvas.width, h = g.canvas.height;
  if (stage === 1) mire(g, r);
  else if (stage === 3) pass(g, r);
  else {
    masonry(g, stage, r);
    if (stage === 0) forge(g, r);
    if (stage === 2) bridge(g, r);
    if (stage === 4) palace(g);
  }
  g.save();
  g.translate(MARGIN,0);
  inlays(g,stage);
  g.restore();
  const shade = g.createLinearGradient(0, 0, 0, h);
  shade.addColorStop(0, '#130a2066');
  shade.addColorStop(0.35, '#180e2210');
  shade.addColorStop(0.72, '#140c2822');
  shade.addColorStop(1, '#0d0a1be0');
  g.fillStyle = shade;
  g.fillRect(0, 0, w, h);
  g.save();
  g.translate(MARGIN,0);
  paintSites(g, stage);
  paintRifts(g, stage, r);
  g.restore();
  const surface = sceneryLayer(g);
  patina(surface.getContext('2d')!, stage, r);
  return surface;
}

// Local scratches are fixed to the paving, including when a camera move
// reveals the same stone twice. Draw these at the final resolution.
function patina(g: Ctx, stage: number, r: Rand) {
  const {width,height}=g.canvas;
  const [lit,shade]=[
    ['#ffbd6650','#32152688'], ['#a7f79962','#09243288'],
    ['#c5e1fc63','#15183788'], ['#f5fffdb0','#5365a088'],
    ['#ffb45658','#120f2277'], ['#ffcd895a','#25132988'], ['#d3b6ff62','#1f143977'],
    ['#ffd57f69','#71351866'], ['#75faff67','#120f2777'], ['#ffc4c173','#692b4977'],
  ][stage];
  for (let i=0;i<width*.65;i++) {
    const x=int(r,width), y=int(r,height), n=int(r,11)+3;
    const dy=int(r,3)-1;
    if (stage===1 && i%4===0) {
      // Reeds poke through the banks, away from the centre of the trail.
      if(y>50 && y<height-50) continue;
      for(let j=-1;j<2;j++) {
        const h=4+int(r,12);
        line(g,shade,x,y,x+j*6,y-h,2);
        line(g,lit,x-1,y-2,x+j*6,y-h);
      }
    } else if (stage===3) {
      line(g,lit,x,y,x+n,y-1);
      rect(g,lit,x+2,y-2,2);
      rect(g,shade,x+n,y+1,4);
    } else if (stage===4 && i%4===0) {
      line(g,lit,x,y,x+n,y-5);
      line(g,lit,x+n,y-5,x+n+6,y-5);
      line(g,shade,x,y+1,x+n,y-4);
    } else {
      line(g,shade,x,y,x+n,y+dy);
      line(g,lit,x,y+1,x+(n>>1),y+1+dy);
      rect(g,lit,x+n+2,y+dy,2);
    }
  }
}
