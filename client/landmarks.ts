import { district } from './districts.ts';
import { line, oval, rect, type Ctx } from '@cindercrown/sprites/pixels';

type Random = () => number;
const iron = '#201327';

export function cable(g: Ctx, x: number, y: number, length: number, dy: number, sag: number, lamps = false): void {
  const height=(t:number)=>y+dy*t+4*t*(1-t)*sag;
  g.save();
  g.lineWidth=1.4; g.strokeStyle=iron;
  g.beginPath(); g.moveTo(x,y); g.quadraticCurveTo(x+length/2,y+dy/2+2*sag,x+length,y+dy); g.stroke();
  if (lamps) for (let i=15;i<length;i+=28) {
    g.save();
    g.translate(x+i,height(i/length));
    rect(g,iron,-.5,0,1,7);
    const halo=g.createRadialGradient(0,10,1,0,10,14);
    halo.addColorStop(0,'#ffb22b8c'); halo.addColorStop(1,'#ff6d2200');
    g.fillStyle=halo; g.fillRect(-14,-4,28,28);
    if (district(g,'lamp',-5,3,10,14)) { g.restore(); continue; }
    g.fillStyle='#321c31'; g.fill(new Path2D('M-5 7 L0 3 L5 7 H4 L3 15 H-3 L-4 7Z'));
    rect(g,'#ca7036',-4,6,8,.7); rect(g,'#ff662b',-2.7,7,5.4,6);
    rect(g,'#ffdc62',-2,8,4,5); rect(g,'#fff5b2',-.7,9,1.4,3);
    rect(g,'#aa412b',-.35,7,.7,6); rect(g,'#dc833b',-3,14,6,.7);
    g.restore();
  }
  g.restore();
}

function band(g: Ctx, x: number, y: number, w: number): void {
  rect(g, iron, x, y, w, 7);
  rect(g, '#713142', x + 1, y + 1, w - 2, 4);
  rect(g, '#ba5840', x + 1, y + 1, w - 2);
  for (let i = 3; i < w - 2; i += 8) {
    rect(g, '#371934', x + i, y + 2, 3, 3);
    rect(g, '#ce7245', x + i, y + 2, 2, 1);
  }
}

function pipe(g: Ctx, x: number, y: number, w: number, h: number): void {
  for (const [i, c] of [iron, '#723246', '#b3523c', '#70303a', '#472037', '#321a32', iron].entries()) {
    rect(g, c, x + i, y + 5, 1, h - 5);
    rect(g, c, x + 5, y + i, w - 5, 1);
    line(g, c, x + i, y + 5 + Math.floor(i / 2), x + 5 + Math.floor(i / 2), y + i);
  }
  for (let dx = 10; dx < w; dx += 19) {
    rect(g, iron, x + dx, y - 2, 4, 11);
    rect(g, '#ba6948', x + dx, y - 1, 1, 8);
    rect(g, '#9d4b42', x + dx + 1, y, 2, 3);
  }
  for (let dy = 14; dy < h; dy += 20) band(g, x - 2, y + dy, 11);
}

export function foundry(g: Ctx, r: Random, tall: boolean): void {
  const height = tall ? 132 : 108;
  rect(g, iron, -193, -84, 6, 84);
  rect(g, '#753043', -189, -80, 2, 80);
  band(g, -196, -86, 13);
  band(g, -196, -52, 13);
  cable(g, -191, -80, 171, -16, 29);
  cable(g, -191, -78, 171, -22, 42);
  cable(g, -12, -height + 24, 127, 60, 12);
  rect(g, iron, 113, -height + 81, 5, height - 81);
  // Pressure vessel and the two return pipes behind the furnace.
  pipe(g, -58, -89, 46, 80);
  pipe(g, -47, -79, 45, 50);
  for (let x = -24; x <= 24; x++) {
    const cap = Math.round(13 * Math.sqrt(1 - (x / 24) ** 2));
    const c = ['#27172e', '#482038', '#61233b', '#8e3841', '#5d2439', '#351930', '#28142a', '#5b2639'][Math.floor((x + 24) * 8 / 49)];
    rect(g, c, x, -height + 13 - cap, 1, height - 23);
    rect(g, '#cf6244', x, -height + 13 - cap);
  }
  for (let y = -height + 14; y < -58; y += 22) band(g, -27, y, 55);
  rect(g, iron, -12, -height - 13, 24, 16);
  band(g, -15, -height - 13, 30);
  for (let i = -10; i < 10; i += 5) rect(g, '#dc4625', i, -height - 5, 2, 5);
  for (let i = 0; i < 15; i++) {
    oval(g, '#2b18303c', 3 + i * 4, -height - 17 - i * 3, 8 + i, 5 + (i >> 1));
  }
  pipe(g, 14, -height + 28, 54, 72);
  pipe(g, 24, -height + 39, 50, 67);
  rect(g, iron, 63, -height + 22, 15, height - 22);
  rect(g, '#713440', 64, -height + 22, 5, height - 22);
  for (let y = -height + 21; y < 0; y += 19) band(g, 60, y, 21);
  // Firebrick face and stepped shoulders.
  for (let course = 0; course < 12; course++) {
    const w = 61 - Math.max(0, course - 6) * 6;
    const y = -course * 6 - 6;
    rect(g, iron, -w, y, w * 2, 6);
    for (let x = -w + (course % 2) * 4; x < w - 5; x += 13) {
      rect(g, r() < .5 ? '#5d283b' : '#472139', x, y + 1, 12, 5);
      rect(g, '#883b39', x + 1, y + 1, 9);
      rect(g, '#392036', x + 3, y + 3, 4);
    }
  }
  for (let i = 0; i < 5; i++) band(g, -63 + i * 7, -47 - i * 7, 126 - i * 14);
  for (const dir of [-1, 1]) {
    const x = dir * 43;
    rect(g, iron, x - 10, -37, 20, 32);
    for (let j = -6; j <= 6; j += 6) {
      rect(g, '#b3402c', x + j - 1, -33, 3, 21);
      rect(g, '#ff962e', x + j - 1, -25, 2, 14);
    }
    band(g, x - 12, -14, 24);
  }
  for (let x = -30; x <= 30; x++) {
    const h = Math.round(Math.sqrt(900 - x * x)) + 18;
    rect(g, iron, x, -h, 1, h);
    rect(g, '#8a3935', x, -h, 1, 3);
    if (Math.abs(x) > 22) continue;
    const opening = Math.round(Math.sqrt(484 - x * x)) + 13;
    rect(g, '#a02c27', x, -opening, 1, opening);
    rect(g, '#dd411d', x, -opening + 5, 1, opening - 5);
    rect(g, '#ff8b23', x, -12 - Math.round(r() * 5), 1, 15);
    rect(g, '#ffcf51', x, -6, 1, 6);
    if ((x + 24) % 6 < 2) rect(g, iron, x, -opening, 1, opening - 7);
  }
  for (let x = -24; x < 25; x += 6) {
    const y = -Math.round(Math.sqrt(900 - x * x)) - 18;
    rect(g, '#682a34', x - 3, y, 5, 6);
    rect(g, '#c05733', x - 3, y + 4, 5, 2);
  }
  const heat = g.createRadialGradient(0, -13, 1, 0, -13, 57);
  heat.addColorStop(0, '#ff962678');
  heat.addColorStop(1, '#fa311000');
  g.fillStyle = heat;
  g.fillRect(-57, -70, 114, 70);
  pipe(g, -81, -28, 45, 28);
  pipe(g, 53, -23, 69, 23);
  band(g, -68, -6, 136);
}

export function cottage(g: Ctx, r: Random, snow: boolean): void {
  const dark = snow ? '#151931' : '#0b2129', wall = snow ? '#413048' : '#304037';
  const rim = snow ? '#8ba5cc' : '#5d8844';
  const peak = 85 + Math.round(r() * 24);
  // Crooked stilts, diagonal braces and a timber balcony.
  for (const x of [-43, -20, 5, 36]) {
    line(g, dark, x, -34, x - 5, -4, 6);
    line(g, wall, x, -34, x - 5, -1, 2);
    line(g, dark, x, -2, x + 21, -25, 3);
  }
  rect(g, dark, -43, -60, 88, 39);
  for (let i = 0; i < 7; i++) {
    rect(g, wall, -43, -57 + i * 5, 86, 4);
    rect(g, snow ? '#68516a' : '#506049', -45, -57 + i * 5, 77);
    for(let n=0;n<11;n++) rect(g,n%2?'#160f235e':'#ffce9226',-40+(i*19+n*17)%72,-56+5*i+n%3,4+n,.4);
  }
  rect(g, dark, -11, -52, 23, 33);
  for (let i=-9;i<10;i+=3) {
    rect(g,wall,i,-48,2.4,26);
    rect(g,'#ffaf733d',i,-48,.5,26);
  }
  for(const y of [-44,-29]) rect(g,dark,-10,y,19,2);
  rect(g,'#e1ac58',5,-34,1.5,1.5);
  for (const x of [-44,-15,13,40]) {
    rect(g,dark,x,-54,4,32);
    rect(g,wall,x+.6,-53,2,31);
    rect(g,'#ffcd883d',x+1,-53,.5,31);
  }
  for (const x of [-37, 18]) {
    rect(g, dark, x, -51, 20, 22);
    for (let i = 0; i < 3; i++) {
      rect(g, '#ca6838', x + i * 6 + 2, -49, 4, 17);
      rect(g, '#ffbd5b', x + i * 6 + 2, -43, 4, 11);
      rect(g, '#ffdf93', x + i * 6 + 2, -36, 4, 4);
    }
    rect(g, dark, x, -43, 21, 2);
    rect(g, rim, x - 1, -31, 23, 3);
    for(let i=0;i<3;i++) {
      rect(g,'#fff5aa',x+2.3+6*i,-48,.7,4);
      rect(g,'#8e3d31',x+2+6*i,-38,4,.65);
    }
    const light=g.createRadialGradient(x+10,-40,1,x+10,-40,21);
    light.addColorStop(0,'#ffbb3350'); light.addColorStop(1,'#ff702300');
    g.fillStyle=light; g.fillRect(x-11,-61,42,42);
    rect(g,snow?'#edfaff':'#94ac6c',x,-31,20,.75);
  }
  rect(g, dark, -56, -22, 114, 7);
  rect(g, rim, -54, -22, 110, 2);
  for (let i = 0; i < 5; i++) {
    rect(g, dark, -13 - i, -19 + i * 4, 30, 4);
    rect(g, snow ? '#a4bfda' : '#675434', -13 - i, -19 + i * 4, 30, 2);
  }
  rect(g, dark, 20, -peak + 3, 14, peak - 55);
  rect(g, wall, 23, -peak + 5, 6, peak - 57);
  rect(g, rim, 17, -peak + 3, 20, 4);
  for (let y=-peak+10;y<-55;y+=4) {
    rect(g,dark,20,y,14,.7); rect(g,dark,y%8< -3?25:29,y,.7,4);
  }
  const ridge=(x:number)=>{
    const t=Math.abs(x)/59;
    return -(54+(peak-54)*(1-t)**(snow?1:2)+10*t**10);
  };
  // Cut courses of staggered tiles against the sloping roof line.
  g.save();
  g.beginPath(); g.moveTo(-59,-51);
  for(let x=-59;x<=59;x++) g.lineTo(x,ridge(x));
  g.lineTo(59,-51); g.closePath(); g.clip();
  rect(g,dark,-59,-peak,118,peak-51);
  for (let n=0;n<12;n++) for(let i=-9;i<10;i++) {
    const x=i*7+(n%2)*3, y=-57-n*5;
    rect(g,wall,x,y,6.6,4.3);
    rect(g,snow?'#705163':'#4a6249',x+.6,y+3,5.4,1);
    rect(g,(i+n)%3?'#1b112746':'#fee4a62a',x+1,y+1,3,.6);
  }
  g.restore();
  for (let i=-177;i<177;i++) {
    const x=i/3,y=Math.round(ridge(x)*3)/3;
    const lip=Math.sin(x*.45)+Math.cos(x*.17);
    rect(g,dark,x,y,.34,9);
    rect(g,rim,x,y,.34,6+lip);
    rect(g,snow?'#d9edff':'#8ba153',x,y-1,.34,4+lip);
    rect(g,snow?'#fffaff':'#c3be78',x,y-1.6,.34,2+.4*lip);
    if(Math.abs(x)>22 && r()<.09) {
      const h=3+Math.floor(r()*12);
      for(let j=0;j<h;j++) rect(g,j%3?rim:snow?'#cee7ff':'#9db85d',x,-53+j,1.8-1.4*j/h,1);
    }
  }
  for (const [radius,color] of [[9,dark],[8,rim],[7,dark],[5.7,'#e98043'],[4,'#ffcf6a']] as const) {
    g.fillStyle=color; g.beginPath(); g.arc(0,-67,radius,0,7); g.fill();
  }
  rect(g, dark, -.7, -73, 1.4, 12); rect(g, dark, -6, -67.7, 12, 1.4);
  for (const dir of [-1,1]) {
    g.save(); g.scale(dir,1);
    for(let x=19;x<=49;x+=6) {
      rect(g,dark,x,-32,2.6,10); rect(g,wall,x+.6,-31,1,9);
    }
    rect(g,dark,17,-34,37,3); rect(g,rim,17,-34,36,.7);
    if(snow) rect(g,'#deeeff',18,-35,31,1);
    g.restore();
  }
  cable(g, -129, -42, 75, -16, 12, true);
  cable(g, 53, -57, 91, 23, 11, true);
  for (const x of [-129, 142]) {
    rect(g, dark, x, -45, 5, 45);
    rect(g, rim, x, -45, 6, 3);
  }
  for (let i = 0; i < 14; i++) {
    const x = (i % 2 ? 1 : -1) * (26 + Math.round(r() * 51));
    const y = -Math.round(r() * 12);
    oval(g, dark, x, y, 10, 7);
    oval(g, snow ? '#b9c9e6' : '#284d39', x, y - 2, 9, 5);
    rect(g, rim, x - 4, y - 7, 9);
  }
}

export function watchtower(g: Ctx, r: Random): void {
  const dark = '#0b1024', face = '#263352', edge = '#526586';
  for (const dir of [-1, 1]) {
    g.save();
    g.scale(dir, 1);
    // Stays and counterweights running through the pier.
    for (let x = 14; x < 166; x++) {
      const y = -Math.round(20 + 81 * ((166 - x) / 152) ** 2);
      if (x % 18 === 0) rect(g, dark, x, y, 2, -y);
      rect(g, dark, x, y, 1, 5);
      rect(g, edge, x, y, 1, 1);
      if (x % 6 < 3) rect(g, face, x, y + 2, 1, 2);
    }
    rect(g, dark, 161, -27, 8, 27);
    rect(g, edge, 160, -27, 10, 2);
    for (let x = 18; x < 90; x += 16) {
      const h = Math.round(r() * 22);
      rect(g, dark, x, -h, 15, h);
      rect(g, face, x, -h, 11, h);
      rect(g, edge, x, -h, 14, 2);
    }
    g.restore();
  }
  rect(g, dark, -25, -124, 51, 124);
  for (let y = -122; y < 0; y += 7) {
    for (let x = -24; x < 21; x += 12) {
      rect(g, x < -12 ? face : '#192440', x, y, 11, 6);
      rect(g, x < -12 ? edge : '#304163', x, y, 9);
    }
  }
  for (const x of [-21, -3, 15]) {
    rect(g, dark, x, -96, 7, 23);
    rect(g, '#b86942', x + 1, -95, 4, 20);
    rect(g, '#ffbe63', x + 2, -88, 2, 13);
    rect(g, dark, x - 1, -86, 9, 2);
  }
  for (const y of [-122, -106, -67, -21, -11]) {
    rect(g, dark, -32, y, 64, 10);
    rect(g, face, -30, y, 45, 6);
    rect(g, edge, -31, y, 62, 2);
    for (let x = -26; x < 30; x += 11) rect(g, '#927152', x, y + 3, 2, 2);
  }
  for (let i = 0; i < 5; i++) {
    const x = -31 + i * 13, h = 8 + Math.floor(r() * 12);
    rect(g, dark, x, -122 - h, 11, h);
    rect(g, face, x + 1, -122 - h, 6, h);
    rect(g, edge, x, -122 - h, 11, 2);
  }
  oval(g, dark, 0, -40, 19, 19);
  oval(g, '#826547', 0, -40, 16, 16);
  oval(g, face, 0, -40, 13, 13);
  for (let i = -10; i <= 10; i++) {
    const w = 10 - Math.abs(i);
    rect(g, '#a4814b', i, -40 - w, 1, 2 * w + 1);
    if (w > 4) rect(g, '#b7dfec', i, -36 - w, 1, w * 2 - 7);
  }
}

// The throne room's silent, brass-clad guard. A mirrored half keeps the
// helmet, pauldrons and hands aligned around the point of the sword.
export function sentinel(g: Ctx): void {
  const dark = '#201023', shade = '#462032', bronze = '#87402e', gold = '#c9823c';
  for (const dir of [1, -1]) {
    g.save();
    g.scale(dir, 1);
    for (let i = 0; i < 4; i++) {
      const w = 44 - i * 5;
      rect(g, dark, 0, -8 * i - 8, w, 8);
      rect(g, shade, 0, -8 * i - 7, w - 4, 4);
      rect(g, bronze, 0, -8 * i - 8, w, 2);
    }
    rect(g, dark, 0, -92, 26, 61);
    for (let x = 0; x < 26; x++) {
      const y = -86 - (x >> 1);
      rect(g, x % 8 < 3 ? '#5d1b27' : '#401629', x, y, 1, -y - 32);
      for (let i = 0; i < 3; i++) {
        rect(g, shade, x, y + 11 * i, 1, 9);
        rect(g, bronze, x, y + 11 * i, 1, 2);
      }
    }
    oval(g, dark, 25, -88, 16, 14);
    oval(g, bronze, 25, -91, 14, 10);
    oval(g, shade, 25, -88, 13, 10);
    line(g, gold, 32, -98, 43, -108, 2);
    line(g, dark, 27, -84, 23, -66, 12);
    line(g, shade, 27, -83, 23, -66, 9);
    line(g, bronze, 34, -83, 30, -66, 2);
    line(g, dark, 23, -68, 0, -77, 10);
    line(g, bronze, 24, -67, 0, -76, 5);
    for (let x = 0; x < 15; x++) {
      rect(g, dark, x, -123 + (x >> 1), 1, 31);
      rect(g, bronze, x, -123 + (x >> 1), 1, 4);
      rect(g, shade, x, -120 + (x >> 1), 1, 10);
      rect(g, bronze, x, -106 - (x >> 2), 1, 14 - (x >> 1));
      if (x > 2 && x < 11) rect(g, '#ff9e38', x, -109 - (x >> 2), 1, 2);
      if (x % 4 < 2) rect(g, dark, x, -104, 1, 8);
    }
    for (let j = 0; j < 3; j++) {
      line(g, bronze, 12, -112 + j * 4, 20 + j * 3, -132 + j * 8, 3);
      line(g, gold, 12, -112 + j * 4, 20 + j * 3, -132 + j * 8);
    }
    rect(g, gold, 0, -131, 2, 34);
    rect(g, dir > 0 ? '#a47759' : gold, 0, -64, 4, 31);
    line(g, bronze, 0, -65, 16, -61, 3);
    rect(g, gold, 0, -79, 2, 15);
    for (let y = -78; y < -67; y += 3) {
      rect(g, gold, 2, y, 7, 2);
      rect(g, shade, 2, y + 1, 4);
    }
    g.restore();
  }
}
