import { DETAIL, sceneryLayer, wheel } from '@cindercrown/sprites';
import { district, districtReady, type Piece } from './districts.ts';
import { mulberry } from '@cindercrown/sprites/pixels';
import { emblem, symbols } from './gallery.ts';
import { cable, foundry, cottage, watchtower, sentinel } from './landmarks.ts';
import { GROUND_TOP, VIEW_W, QUAY, OBSERVATORY, DUNES, MINES, ABBEY } from '../shared/constants.ts';

type Brush = CanvasRenderingContext2D;
const ink = '#190f23';
const iron = '#523249';
const rust = '#903e39';
const glint = '#d37545';

function box(g: Brush, c: string, x: number, y: number, w = 1, h = 1): void {
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
}

function chain(g: Brush, x: number, y: number, links: number): void {
  for (let i = 0; i < links; i++) {
    const top = y + i * 6;
    box(g, ink, x - 1, top, 4, 5);
    box(g, iron, x, top + 1, 2, 3);
    box(g, glint, x + 2, top + 1, 1, 2);
    box(g, ink, x, top + 4, 2, 3);
  }
}

function winch(g: Brush): void {
  for (let i = 0; i < 36; i++) {
    box(g, ink, 5 + i, -43 - i, 8, 7);
    box(g, '#8e3b38', 12 + i, -38 - i, 2, 1);
  }
  box(g, ink, -6, -88, 16, 88);
  box(g, '#462137', -4, -86, 6, 86);
  box(g, '#874339', 8, -82, 2, 82);
  box(g, ink, -15, -81, 80, 10);
  box(g, '#843335', -14, -80, 78, 3);
  box(g, glint, -11, -81, 66);
  for (const y of [-69, -62, -24, -16, -6]) {
    box(g, ink, -9, y, 22, 6);
    box(g, iron, -8, y, 20, 2);
    box(g, rust, 7, y + 1, 2, 2);
  }
  for (const x of [1, 52]) {
    for (let i = -10; i <= 10; i++) {
      const w = Math.round(Math.sqrt(106 - i * i));
      box(g, ink, x - w, i - 76, 2 * w);
      if (w > 2) box(g, rust, x - w + 2, i - 76, 2 * w - 4);
      if (w > 4) box(g, '#30172c', x - w + 3, i - 76, 2 * w - 6);
    }
    box(g, rust, x - 1, -84, 2, 16);
    box(g, rust, x - 8, -77, 16, 2);
    box(g, '#bd6038', x - 3, -79, 6, 6);
    box(g, ink, x - 2, -78, 4, 4);
  }
  chain(g, 58, -69, 4);
  for (let i = 0; i < 12; i++) {
    for (const d of [-1, 1]) box(g, ink, 57 + d * i, -46 + i, 3, 3);
  }
  for (let i = 0; i < 19; i++) {
    const w = 15 - (i >> 2);
    box(g, ink, 58 - w, -35 + i, w * 2);
    box(g, '#70303a', 60 - w, -35 + i, w * 2 - 4);
    box(g, '#381a2e', 60 - w, -35 + i, w - 2);
  }
  box(g, '#f14d1b', 42, -36, 32, 4);
  box(g, '#ffbe50', 43, -36, 30, 2);
  box(g, '#431931', 40, -32, 36, 4);
  box(g, '#ad4b2a', 41, -32, 34, 1);
  for (const x of [44, 49, 60, 67, 69]) {
    box(g, '#cf3f1e', x, -35, 2, x % 9 + 3);
    box(g, '#ffac28', x, -35, 1, x % 7 + 1);
  }
}

function fungus(g: Brush, x: number, h: number, r: number): void {
  g.save();
  g.translate(x, -h);
  g.rotate(x === 22 ? .07 : -.15);
  g.fillStyle = '#0c2830';
  g.fill(new Path2D('M-3 0 Q1 14 -8 50 H8 Q1 32 4 0Z'));
  for (let i=-2; i<=3; i++) {
    g.strokeStyle = ['#22504b','#468370','#265557'][(i+2)>>1];
    g.lineWidth = 1;
    g.beginPath(); g.moveTo(i,1); g.quadraticCurveTo(i+1,19,i*3,50); g.stroke();
  }
  g.scale(r/20,r/20);
  g.fillStyle='#063036'; g.beginPath(); g.ellipse(0,0,20,5,0,0,7); g.fill();
  for(let i=-17;i<=17;i++) {
    g.strokeStyle= i%3 ? '#58ae84':'#a0f1a4';
    g.lineWidth=.6;
    g.beginPath(); g.moveTo(i,0); g.lineTo(i*.66,4-Math.abs(i)*.1); g.stroke();
  }
  const cap=g.createRadialGradient(-5,-11,0,2,-5,19);
  cap.addColorStop(0,'#87b957'); cap.addColorStop(.52,'#31875d'); cap.addColorStop(1,'#0c3940');
  g.fillStyle=cap;
  const shape=new Path2D('M-20 1 C-21 -10 -4 -16 3 -14 Q18 -12 20 1 Q8 3 2 1 Q-6 0 -20 1Z');
  g.fill(shape); g.strokeStyle='#83d887'; g.lineWidth=.8; g.stroke(shape);
  for (let i=0;i<16;i++) {
    const u=(i*17%33)-16, v=-(1+i*3%10)*(1-u*u/310)-1;
    const size=.6+i%4*.39;
    g.fillStyle= i%3 ? '#bbf58f':'#eef8c6';
    g.beginPath(); g.ellipse(u,v,size,size*.6,u*.04,0,7); g.fill();
  }
  g.restore();
}

function standard(g: Brush, palace: boolean): void {
  const edge = palace ? '#d88a2b' : '#8298c2';
  const base = palace ? '#881d36' : '#243873';
  const light = palace ? '#bb2e32' : '#385292';
  box(g, ink, -2, -76, 4, 76);
  box(g, edge, 0, -76, 1, 70);
  box(g, ink, -19, -64, 38, 4);
  box(g, edge, -17, -64, 34);
  box(g, edge, -2, -74, 5, 6);
  for (let i = -13; i <= 13; i++) {
    const h = 45 - Math.abs(i) - (!palace && i % 5 === 0 ? 5 : 0);
    box(g, Math.abs(i) === 13 ? edge : Math.abs(i) < 8 ? light : base, i, -60, 1, h);
    box(g, edge, i, -63 + h, 1, 2);
  }
  if (palace) {
    for (let i = 0; i < 8; i++) {
      box(g, edge, -i, -51 + i, 1, 4);
      box(g, edge, i, -51 + i, 1, 4);
    }
    box(g, edge, -7, -50, 2, 9);
    box(g, edge, 6, -50, 2, 9);
    box(g, edge, -6, -42, 13, 4);
    box(g, edge, -6, -37, 13);
  } else {
    for (let i = 0; i < 9; i++) {
      box(g, edge, 2 - i, -51 + i, 6, 2);
      box(g, edge, 1 - i, -43 + i, 5, 2);
    }
    box(g, edge, -6, -43, 12, 2);
  }
}

function camp(g: Brush): void {
  if (district(g,'snowman',-29,-54,58,56)) return;
  // A retired soldier's helm on the snowman.
  g.save();
  g.lineCap='round';
  for (const d of [-1,1]) {
    g.save(); g.scale(d,1);
    const branch=new Path2D('M8 -13 L17 -20 L23 -25 M18 -21 L19 -27 M16 -20 L22 -21');
    g.strokeStyle='#352134'; g.lineWidth=2; g.stroke(branch);
    g.strokeStyle='#98615b'; g.lineWidth=.6; g.stroke(branch); g.restore();
  }
  for(const [cy,r] of [[-5,14],[-18,10],[-30,8]]) {
    const ice=g.createRadialGradient(3,cy-4,1,1,cy,r);
    ice.addColorStop(0,'#fffdf4'); ice.addColorStop(.61,'#d7efff');
    ice.addColorStop(.87,'#acc4e7'); ice.addColorStop(1,'#7292bf');
    g.fillStyle=ice; g.beginPath(); g.arc(0,cy,r,0,7); g.fill();
    g.lineWidth=.7; g.strokeStyle='#3f5584'; g.stroke();
  }
  g.fillStyle='#841d3c';
  g.fill(new Path2D('M-9 -25 Q1 -22 9 -26 L10 -22 Q16 -23 20 -19 L17 -18 L20 -16 Q14 -20 8 -19 L6 -9 L2 -10 L4 -20 Q-4 -18 -9 -21Z'));
  g.strokeStyle='#e65b47'; g.lineWidth=1.3;
  g.stroke(new Path2D('M-8 -24 Q-2 -21 9 -25 M5 -19 L4 -12 M10 -21 Q15 -22 17 -20'));
  for (const [x,y] of [[0,-6],[0,-11],[0,-16],[-2,-30],[5,-30]]) {
    g.fillStyle=ink; g.beginPath(); g.arc(x,y,1.3,0,7); g.fill();
    box(g,'#dbe1ff',x,y-.8,.6,.6);
  }
  g.fillStyle='#d06027'; g.fill(new Path2D('M1 -30 L12 -28 L1 -27Z'));
  box(g,'#ffb44c',2,-29,5,.65);
  g.fillStyle='#222343';
  g.fill(new Path2D('M-11 -33 Q-10 -43 0 -43 Q9 -42 10 -33 L8 -32 H-10Z'));
  g.fillStyle='#426393'; g.fill(new Path2D('M-6 -35 Q-6 -42 0 -42 Q6 -41 7 -35Z'));
  box(g,'#bb773a',-10,-35,20,2); box(g,'#ffdc84',-9,-35,18,.65);
  box(g,'#e3ac60',0,-43,2,10);
  for(let x=-8;x<=8;x+=4) box(g,'#59343e',x,-34,1,.65);
  g.fillStyle='#e6f4ff'; g.fill(new Path2D('M-9 -39 Q-4 -47 5 -42 L7 -40 Q6 -39 3 -40 Q-1 -38 -3 -40Z'));
  g.restore();
}

function wreckage(g: Brush, stage: number, r: () => number): void {
  // Old blades left in a drift, in thirds of a world unit like the painted props.
  const n = (k: number) => Math.floor(r() * k);
  const frost = stage === 3;
  g.save();
  g.scale(1/3, 1/3);
  for (let i = 0; i < 4; i++) {
    const h = 34 + n(50);
    g.save();
    g.translate(i * 30, 0);
    g.rotate((r() - .5) * 1.1);
    box(g, ink, -5, -h, 11, h);
    box(g, '#565674', -4, -h, 9, h);
    box(g, '#8f91b4', -4, -h, 4, h);
    box(g, '#c9d0e8', -4, -h, 1, h);
    box(g, '#3f3f5c', 0, -h, 1, h);
    for (let v = 8; v < h; v += 7 + n(9)) box(g, '#7a4a44', n(6) - 3, -v, 2, 2);
    box(g, ink, -17, -h - 8, 35, 9);
    box(g, '#8a5a38', -16, -h - 7, 33, 7);
    box(g, '#d39a59', -16, -h - 7, 33, 2);
    for (const x of [-16, 14]) box(g, '#e8bd78', x, -h - 7, 3, 7);
    box(g, ink, -4, -h - 28, 9, 21);
    box(g, '#503042', -3, -h - 27, 7, 19);
    for (let v = 10; v < 27; v += 4) box(g, '#86566a', -3, -h - v, 7, 1);
    box(g, ink, -6, -h - 35, 13, 9);
    box(g, '#c98146', -5, -h - 34, 11, 7);
    box(g, '#f0c07c', -5, -h - 34, 11, 2);
    if (frost) { box(g, '#dcebfb', -16, -h - 10, 12 + n(12), 3); box(g, '#dcebfb', -5, -h - 37, 9, 3); }
    g.restore();
  }
  // The heap they stand in: a rounded bank with a lit crest.
  const [deep, body, lit] = frost ? ['#6f8fbd', '#a9c5e6', '#f0f8ff'] : [ink, iron, '#916071'];
  let jag = 0;
  for (let x = -48; x < 138; x++) {
    if (x % 5 === 0) jag = n(frost ? 3 : 7);
    const k = (x - 45) / 93;
    const top = Math.round(27 * Math.sqrt(Math.max(0, 1 - k * k)) * (.8 + .2 * Math.sin(x * .09))) + jag;
    box(g, ink, x, -top - 1, 1, top + 1);
    box(g, body, x, -top, 1, top);
    box(g, lit, x, -top, 1, 3);
    box(g, deep, x, -Math.floor(top * .42), 1, Math.floor(top * .42));
    if ((x + jag) % 3 === 0) box(g, deep, x, -Math.floor(top * .55), 1, 2);
  }
  g.restore();
}

// Fine metalwork is stamped after the silhouette pass. It stays registered
// with its own building, even where placement varies from district to district.
function machinery(g:Brush) {
  for(const x of [1,52]) {
    g.drawImage(wheel,x-10,-87,21,21);
    box(g,'#f1bc64',x-1,-78,2,1.3);
  }
  for(const y of [-69,-62,-24,-16,-6]) {
    for(let i=0;i<5;i++) {
      box(g,ink,-8+4*i,y+1,2.4,2.3);
      box(g,'#cc7045',-8+4*i,y+1,1.7,.8);
    }
  }
  for(let i=0;i<5;i++) box(g,'#f9a462',48+i*5,-28,.7,9);
  box(g,'#f6b543',44,-27,28,.65);
  box(g,'#e06d33',46,-21,25,.7);
}

function dial(g:Brush) {
  for(const [r,color] of [[17,'#16203e'],[16,'#a17243'],[15,'#2d4269'],[12,'#191833']] as const) {
    g.fillStyle=color; g.beginPath(); g.arc(0,-40,r,0,7); g.fill();
  }
  for(let i=0;i<24;i++) {
    const a=i*Math.PI/12;
    box(g,i%3?'#ae885e':'#ffe6ad',13*Math.cos(a)-.5,-40.5+13*Math.sin(a),1,i%3?1:1.6);
  }
  emblem(g,symbols.paths,-11,-51,22);
}

function regalia(g:Brush) {
  for (const dir of [-1,1]) {
    g.save(); g.scale(dir,1);
    for(let n=0;n<3;n++) {
      const y=-57+n*8;
      g.strokeStyle='#aa4b31'; g.lineWidth=.85;
      g.beginPath(); g.moveTo(6,y); g.lineTo(22,y-6); g.stroke();
      for(let x=9;x<23;x+=4) box(g,'#b66f43',x,y-x*.35,1,1);
    }
    for(let i=0;i<4;i++) {
      const w=42-i*5;
      box(g,'#da8b42',0,-7-8*i,w,.65);
      for(let x=4;x<w;x+=5) box(g,'#974125',x,-5-8*i,1.5,2);
    }
    box(g,'#ffde81',3,-63,.7,28);
    g.strokeStyle='#f28a42'; g.lineWidth=.8;
    g.beginPath(); g.arc(25,-90,11,Math.PI,2*Math.PI); g.stroke();
    emblem(g,symbols.flame,18,-98,15);
    g.restore();
  }
  emblem(g,symbols.crown,-13,-137,26);
  emblem(g,symbols.eye,-8,-73,16);
}

function brocade(g:Brush,palace:boolean) {
  const edge=palace?'#e7a34f':'#9aafdc';
  box(g,palace?'#971f34':'#2e447b',-9,-56,19,23);
  for(let i=-12;i<=12;i++) {
    const h=44-Math.abs(i)-(!palace && i%5===0?5:0);
    box(g,'rgba(23,7,30,'+(.17+.16*Math.cos(i*.86))+')',i,-60,1,h);
    if(i%3===0) box(g,edge,i,-65,.7,6);
  }
  for(const d of [-1,1]) {
    box(g,edge,d*10,-60,.5,30);
    box(g,edge,d*8,-57,.5,20);
    for(let y=-55;y<=-30;y+=5) box(g,edge,d*11.4,y,.8,.8);
  }
  box(g,edge,-9,-57,19,.6);
  emblem(g,palace?symbols.crown:symbols.storm,-9,-55,19);
}

function treasurePile(g:Brush) {
  const r=mulberry(52);
  for(let i=0;i<160;i++) {
    const x=r()*74;
    const y=-(22-Math.abs(x-37)*.5)*r();
    box(g,'#703332',x,y,5,2);
    box(g,i%3?'#d67827':'#ad4b21',x,y,4.6,1.4);
    box(g,i%4?'#ffbf43':'#fff79a',x+.3,y,3.8,.7);
  }
  emblem(g,symbols.trophy,30,-32,23);
}

// Bake the street once at the same density as the cast. Use a single
// horizon for all feet, cables and the moving sparks from the ladles.
function street(source:Brush,stage:number,r:()=>number) {
  const width=source.canvas.width;
  const near=sceneryLayer(source);
  const g=near.getContext('2d')!;
  g.scale(DETAIL,DETAIL);
  g.translate(0,GROUND_TOP);
  const ladles:number[]=[];
  const place=(piece:Piece,x:number,w:number,h:number,flip=false,base=0)=>{
    g.save();
    g.translate(x,base);
    if(flip) g.scale(-1,1);
    district(g,piece,-w/2,-h,w,h);
    g.restore();
  };
  if(stage===4) {
    for(let x=96;x<width;x+=210) place('brazier',x,25,39);
  }
  for(let x=0,i=0;x<width;i++,x+=stage===QUAY?448:stage===MINES?456:stage===4?420:403+Math.round(r()*72)) {
    const flip=i%2===1;
    g.save();
    if(stage===0) {
      const centre=x+(flip?173:218), crane=x+(flip?325:61);
      cable(g,x-36,-51,centre-x+36,-41,37);
      cable(g,centre,-89,420-(centre-x),37,41);
      cable(g,centre,-92,420-(centre-x),40,54);
      const h=flip?117:139;
      place('kiln',centre,h*1.07,h,flip);
      place('crane',crane,90,100,flip);
      ladles.push(crane+(flip?-33:33));
      place('mill',x+(flip?48:342),43,45,flip);
      place('cart',x+(flip?233:392),39,33,flip);
    } else if(stage===1 || stage===3) {
      const snow=stage===3, home=x+(flip?165:271), edge=x+(flip?331:85);
      if(snow) {
        place('fir',home-78,55,83,flip);
        place('fir',home+84,43,59,!flip);
        place('drift',edge-47,49,32);
        place('drift',edge+43,63,38,true);
      } else {
        for(let j=0;j<7;j++) {
          const h=14+r()*18;
          place(j%3===0?'fern':'reeds',x+j*68+r()*37,h,h,j%2===0,3);
        }
      }
      for(const d of [-1,1]) {
        const post=home+d*129;
        box(g,ink,post-2,-43,4,43);
        box(g,snow?'#6c7792':'#4c4531',post-1,-42,1,42);
        box(g,snow?'#c3d5ec':'#906639',post-3,-43,6,2);
      }
      cable(g,home-129,-41,95,-19,16,true);
      cable(g,home+30,-59,99,18,14,true);
      place(snow?'chalet':'hut',home,snow?141:115,snow?121:123,flip,5);
      if(!snow) place('fungus',edge,55,73,flip);
      else {
        g.translate(edge,0);
        if(flip) wreckage(g,stage,r); else camp(g);
      }
    } else if(stage===2) {
      const pier=x+184+Math.round(r()*53);
      for(const d of [-1,1]) {
        g.save();
        g.translate(pier,0); g.scale(d,1);
        cable(g,6,-109,179,93,26);
        cable(g,6,-102,179,91,24);
        for(let j=24;j<170;j+=18) {
          const t=j/179;
          const h=109-93*t-104*t*(1-t);
          box(g,'#121329',6+j,-h,1,h);
        }
        // The cables come down to a stone block at the kerb.
        if (district(g,'pier',175,-25,23,26)) { g.restore(); continue; }
        g.save();
        g.translate(186,0); g.scale(1/3,1/3);
        for (const [w,h,face,lit] of [[36,22,'#3d4058','#6f7189'],[26,58,'#4a4c66','#8a8ba2'],[34,66,'#0000','#a3a2b4']] as const) {
          if (h<66) { box(g,ink,-w/2-2,-h-2,w+4,h+2); box(g,face,-w/2,-h,w,h); box(g,'#2b2c44',w/2-7,-h,7,h); box(g,lit,-w/2,-h,w,2); }
          else { box(g,ink,-w/2-2,-h-2,w+4,12); box(g,'#5a5b76',-w/2,-h,w,8); box(g,lit,-w/2,-h,w,2); }
        }
        box(g,ink,-7,-46,14,14); box(g,'#a5713f',-5,-44,10,10); box(g,'#ecc079',-5,-44,10,2); box(g,ink,-2,-41,4,4);
        g.restore();
        g.restore();
      }
      place('tower',pier,90,142,flip,3);
      place('navy',pier+(flip?-97:94),46,77,flip);
    } else if (stage===QUAY) {
      // Low ropes leave open water around the ship silhouettes.
      for (let j=0;j<4;j++) {
        const post=x+j*112;
        cable(g,post,-17,112,0,9);
        box(g,ink,post-3,-22,7,23);
        box(g,'#88482d',post-2,-21,4,21);
        box(g,'#d09551',post-2,-21,1,18);
        for (const y of [-20,-17,-14]) box(g,'#e1ae6e',post-3,y,7,1);
      }
      place('mast',x+(flip?350:49),84,116,flip,2);
      place('lantern',x+211,34,74,flip);
      place('anchor',x+(flip?93:320),56,51,!flip,2);
    } else if (stage===DUNES) {
      const centre=x+(flip?254:155);
      place('palm',centre-85,89,101,flip,2);
      place('stall',centre,104,84,flip,3);
      place('obelisk',x+(flip?49:370),70,91,!flip,2);
      place('urn',centre+(flip?-55:57),17,23,flip,4);
    } else if (stage===MINES) {
      // Lanterns hang behind the miners' track on the rear ledge.
      cable(g,x,-79,456,0,29,true);
      box(g,ink,x,-6,490,7);
      box(g,'#787496',x,-5,490,1);
      place('timber',x+48,117,105,flip);
      place('amethyst',x+(flip?275:395),69,64,flip,2);
      place('cartOre',x+(flip?152:265),52,38,!flip,3);
    } else if (stage===ABBEY) {
      const tree=x+(flip?310:63);
      place('cherry',tree,137,129,flip,2);
      place('belfry',x+(flip?102:311),76,104,!flip);
      place('roses',tree+58,63,41,flip,4);
    } else if (stage===OBSERVATORY) {
      box(g,ink,x,-9,490,10);
      box(g,'#73608a',x,-8,490,6);
      box(g,'#e9b565',x,-8,490,1);
      place('column',x+73,50,125,flip,1);
      if (flip) place('telescope',x+278,69,94,flip);
      else place('orrery',x+337,64,114);
    } else {
      place('statue',x+174,73,146,flip);
      box(g,ink,x+249,-89,3,89);
      box(g,'#aa7242',x+250,-89,.7,89);
      place('crimson',x+250,52,81,false,-8);
      place('hoard',x+377,68,42,flip,2);
    }
    g.restore();
  }
  // Recede behind the fighters without darkening the sky in the gaps.
  g.globalCompositeOperation='source-atop';
  const shade=g.createLinearGradient(0,-140,0,0);
  shade.addColorStop(0,['#7423353b','#07363942','#182c5766','#2c478639','#641c2147','#6c334322','#47268129','#66353522','#060e3744','#61143818'][stage]);
  shade.addColorStop(1,['#260c277a','#04202866','#151b3d8c','#2032594d','#240e2388','#22153080','#1c134780','#491b326e','#130b3297','#42183c82'][stage]);
  g.fillStyle=shade;g.fillRect(0,-GROUND_TOP,width,GROUND_TOP);
  g.globalCompositeOperation='source-over';
  g.resetTransform();
  return {near,ladles};
}

export function paintRoadside(source: Brush, stage: number, r: () => number) {
  if(districtReady()) return street(source,stage,r);
  const width=source.canvas.width;
  // Villages draw directly into the dense layer. Ironwork and ramparts
  // keep their contour pass before the final decorative work.
  const village=stage===1 || stage===3;
  const g=village ? sceneryLayer(source).getContext('2d')! : source;
  if (village) g.scale(DETAIL,DETAIL);
  const inlays: {x:number,paint:(g:Brush)=>void}[]=[];
  const place=(paint:(g:Brush)=>void)=>inlays.push({x:g.getTransform().e,paint});
  const ladles: number[] = [];
  let index = 0;
  for (let x = 0; x < width; x += stage === 4 ? 420 : 408 + Math.round(68 * r()), index++) {
    g.save();
    g.translate(x, GROUND_TOP);
    if (stage === 0) {
      const kiln = index % 2 ? 195 : 211;
      const crane = index % 2 ? 335 : 42;
      g.translate(kiln, 0);
      foundry(g, r, index % 2 === 0);
      g.translate(crane - kiln, 0);
      winch(g);
      place(machinery);
      ladles.push(x + crane + 58);
      g.translate((index % 2 ? 22 : 356) - crane, 0);
    } else if (stage === 1 || stage === 3) {
      g.translate(index % 2 ? 158 : 270, 0);
      cottage(g, r, stage === 3);
      g.translate(index % 2 ? 148 : -179, 0);
      if (stage === 1) {
        fungus(g, 0, 25, 16);
        fungus(g, 22, 46, 22);
        fungus(g, 45, 16, 12);
      } else if (index % 2 === 0) camp(g);
      else wreckage(g, stage, r);
    } else if (stage === 2) {
      g.translate(200 + Math.floor(r() * 56), 0);
      watchtower(g, r);
      place(dial);
      g.translate(index % 2 ? -92 : 87, 0);
      standard(g, false);
      place(ctx=>brocade(ctx,false));
      g.translate(index % 2 ? 224 : -260, 0);
      wreckage(g, stage, r);
    } else if (stage>=QUAY) {
      g.translate(90,0);
      if (stage===QUAY) wreckage(g,stage,r);
      else { standard(g,false); place(ctx=>brocade(ctx,false)); }
    } else {
      g.translate(164, 0);
      sentinel(g);
      place(regalia);
      g.translate(88, 0);
      standard(g, true);
      place(ctx=>brocade(ctx,true));
      g.translate(73, 0);
      place(treasurePile);
      for (let j = 0; j < 65; j++) {
        const dx = Math.round(r() * 76);
        const h = Math.round(r() * (21 - Math.abs(dx - 38) / 2));
        box(g, '#823729', dx, -h, 6, h);
        box(g, '#c4652c', dx, -h, 5, 2);
        box(g, '#f5af3e', dx, -h, 4);
      }
    }
    if (stage === 0) {
      // A low stack of pig iron leaves the skyline open behind the works.
      for (let i = 0; i < 16; i++) {
        const col = i % 6;
        const row = Math.floor(i / 6);
        const dx = col * 15 + row * 7;
        const dy = -6 * (row + 1);
        box(g, ink, dx, dy, 16, 6);
        box(g, iron, dx + 2, dy + 1, 13, 4);
        box(g, '#75343d', dx + 2, dy + 2, 8, 3);
        box(g, col % 2 ? '#f28435' : '#b14b27', dx + 2, dy, 10);
      }
    }
    g.restore();
  }
  const near=village ? g.canvas : sceneryLayer(g);
  const context=near.getContext('2d')!;
  for(const {x,paint} of inlays) {
    context.setTransform(DETAIL,0,0,DETAIL,x*DETAIL,GROUND_TOP*DETAIL);
    paint(context);
  }
  context.resetTransform();
  return {near,ladles};
}

export function slag(g: Brush, cam: number, frame: number, positions: number[]): void {
  for (const worldX of positions) {
    const x = worldX - cam;
    if (x < -40 || x > VIEW_W + 40) continue;
    g.save();
    g.translate(x,GROUND_TOP);
    const hot=g.createRadialGradient(0,-4,1,0,-4,22);
    hot.addColorStop(0,'#ffb74686');hot.addColorStop(1,'#ff340400');
    g.fillStyle=hot;g.fillRect(-22,-26,44,26);
    for(let i=0;i<5;i++){
      const t=(frame+i*17)%46;
      if(t>26) continue;
      const dx=(i*13%21)-10, y=-31+t*t/24;
      box(g,'#ff6f1a',dx,y,1,.6+t*.1);
      box(g,'#ffdf67',dx,y+1,.65,1);
    }
    for(const [w,h,color] of [[17,3,'#54243a'],[15,2.1,'#cf4321'],[11,1.3,'#ff9832'],[7,.65,'#fff686']] as const) {
      g.fillStyle=color;
      g.beginPath();g.ellipse(0,-3,w+.65*Math.sin(frame*.1),h,0,0,7);g.fill();
    }
    g.restore();
  }
}
