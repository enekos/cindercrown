import * as C from '../../../shared/constants.ts';
import { INK, line, oval, pixels, rect, type Ctx } from './pixels.ts';
import { glint } from './trails.ts';

const blaze = { r:'#bc1941', R:'#ff3431', o:'#ff721a', y:'#ffb627', G:'#ffe565', w:'#fffde6' };
const bird = pixels(blaze,`
  .............yy......G
  ..............GyyG..GwG
  .........ooyyyGwwwGGwwyG
  ......RRooGGwwwGGwwwwwryGG
  ...rooooyyGGGwwwwwwwwwwwwwGy
  rooooryyyGGwwwwwwwwwwwwwGGGGo
  ..RRRooGGGwwwwwwwwGGGGyo
  ....rroooyyGGGGGGyyyyyo
  .......RRoooooooyyRRo
  ..........rrrRRRo..Roo
  .....................y`);
const wing = [`
  .....y
  .....Go
  .r...yGy
  .oR..oyGy
  .ryo..yGGy
  ..oyyR.oyGGy
  r..oyGoyyyGGyo
  Ro..ooGyGGGGGGy
  .oo..oyGyGwwGGGy
  ..oyooyGwwGGwwGGy
  ...oGGyyGwwwGwwGGy
  ....ooyyyGwwwGwwGGy
  .RoooyyGGwwwwwGwwGy
  ...rRoyyyyGGwwwGwwwy
  ......rooyyGGGwwwwwwG
  ..........rooyyGwwwwwG
  .............royyGGwwG`,`
  rro
  .oyyGGy
  ..ryyGGGGy
  ...RooyyGGGGoy
  .rrrooyyGGGGGGyy
  ...RoooyyGGGwwGGGy
  ....royyyGGGGwwwwGy
  ..rroooyyyyGGwwwwwGG
  ......rroooyyGGGwwwwG
  ...........rrooyyGGwwG`,`
  .rrrroooyyyyyGGGyyyy
  royyooyyyGGGGGwwwwwwG
  ....rrooooyyGGGGGwwwww
  .......rooooooyyGGGwwG`].map(rows=>pixels(blaze,rows));

const gem = pixels({ d:'#1c487d', b:'#4199e5', c:'#69f8ff', w:'#ffffff' },`
  ...w
  ...wc
  ..cww
  ..cwwb
  .ccwwb
  .bcwwbc
  bbcwwbcd
  dbccwbbd
  .dbccbd
  ..dbbd
  ...dd`);
const bark = pixels({ d:'#1a3337', b:'#276147', g:'#599744', h:'#bded58', y:'#ffcf56', w:'#fff3ae' },`
  .....h
  ....hgh
  ...hgggh
  ..hgyhygh
  .hgyywybg
  .gbbyyybg
  .gbhbybhg
  .gbbhyhbg
  .gbdbybdg
  .bbdbgbdg
  .dbdbybdb
  .dbbdgbbd
  ddbdbybddb
  dbbbdbddbd
  ddbbdbbbdd`);

function orbit(g: Ctx, t: number, radius: number, n: number, c: string) {
  for (let i=0;i<n;i++) {
    const angle = i*2*Math.PI/n + t*.035;
    const x = Math.round(radius*Math.cos(angle)), y = Math.round(radius*.5*Math.sin(angle));
    rect(g,INK,x-1,y-1,4,3);
    rect(g,i%4===0 ? '#ffffff' : c,x,y,2);
  }
}

// Draw at the simulation's ground mark. The two halves of the orbit pass
// behind and in front of fighters in the depth-sorted playfield.
export function sorcery(g: Ctx, id: number, left: number, facing: number, back: boolean) {
  const age = C.SPELL_TICKS[id] - left;
  const t = Math.max(0,age-6);
  const grow = Math.min(1, age/8, left/10);
  if (id === C.SPRINGWELL) {
    if (back) {
      oval(g,'#37f6bb2b',0,0,62,31);
      orbit(g,t,62,44,'#88f9bd');
      orbit(g,-t,Math.round(62*((age+25)%30)/30),28,'#fff7a4');
    }
    for (let i=0;i<18;i++) {
      const angle = i*2.4 + t*.02;
      const height = (age+i*9)%42;
      const x = Math.round(Math.cos(angle)*(24+2*i));
      const y = Math.round(Math.sin(angle)*(12+i));
      if ((y<0)!==back) continue;
      const c = i%2 ? '#faffab' : '#92ffcc';
      line(g,c,x-2,y-height,x+2,y-height);
      line(g,c,x,y-height-2,x,y-height+2);
      oval(g,'#7cda57',x,y,4,1);
      oval(g,'#ffadd2',x+2,y-2,2,2);
      rect(g,'#ffef9a',x+2,y-3,2,2);
    }
  } else if (id === C.WILDFIRE) {
    const phase = (age + 8)%16;
    if (age < 8) { if (!back) glint(g,facing*24,-5,'#ffaf3f',age); return; }
    if (back) {
      oval(g,'#ff3e293a',0,0,48,24);
      orbit(g,t,48,38,'#ffad38');
    }
    for (let i=-5;i<=5;i++) {
      if ((i%2===0)!==back) continue;
      const x = i*8, y = back ? -4 : 4;
      const h = Math.round((23+(5-Math.abs(i))*9)*Math.sin((phase+1)*Math.PI/17));
      const tip = x+Math.round(Math.sin(t+i)*6);
      line(g,'#dc2644',x,y,tip,y-h,5);
      line(g,'#ff8129',x,y,tip-1,y-h*.78,4);
      line(g,'#fff28d',x,y,x+1,y-h*.53,3);
      rect(g,'#fff4cd',tip,y-h-phase,2,3);
    }
  } else if (id === C.STORM_KITE && !back) {
    const y = -62 + Math.round(4*Math.sin(t*.14));
    for (let i=0;i<3;i++) {
      const span = 15-i*4, lift = Math.round(6*Math.cos(t*.32))+i*3;
      for (const sign of [-1,1]) {
        line(g,'#9266fd',0,y+3+i*3,sign*span,y+lift-3,3);
        line(g,'#e2ecff',0,y+2+i*3,sign*span,y+lift-4);
      }
    }
    g.drawImage(gem,-4,y-5);
    if ((age+28)%36 < 10) glint(g,0,y,'#ffffff',9);
    for (let i=1;i<=5;i++) rect(g,'#b2a1ff',Math.round(3*Math.sin(t*.2-i)),y+7+i*3,2,2);
  } else if (id === C.MOON_SNARE) {
    const radius = Math.round(91*grow);
    if (back) {
      oval(g,'#5274e936',0,0,radius,radius>>1);
      orbit(g,-t,radius,52,'#75ebff');
      orbit(g,t,Math.round(radius*.8),29,'#c9b0ff');
    }
    for (let i=0;i<16;i++) {
      const angle = i*Math.PI/8+t*.012;
      const x = Math.round(Math.cos(angle)*radius), y = Math.round(Math.sin(angle)*radius*.5);
      if ((y<0)!==back) continue;
      const h = Math.round((9+5*Math.sin(i+t*.1)+(age>=64 ? (left/20)*50 : 0))*grow);
      line(g,'#237abf',x,y,x,y-h,3);
      line(g,'#94eaff',x+1,y,x,y-h);
      g.drawImage(gem,x-4,y-h-5);
      if (age>=64) glint(g,x,y-h,'#ffffff',5);
    }
  } else if (id === C.OAK_WARD || id === C.RIME_ORBIT) {
    const stone = id === C.OAK_WARD;
    const radius = stone ? 62 : 47;
    const color = stone ? '#acfc59' : '#71faff';
    if (back) {
      oval(g,stone?'#8cff5c23':'#24cfff25',0,0,radius,radius>>1);
      orbit(g,t,radius,stone?48:32,color);
      if (!stone && (age+35)%45 < 12) orbit(g,-t,Math.round((age+35)%45*4),18,'#ecffff');
    }
    const count = stone ? 10 : 5;
    for (let i=0; i<count; i++) {
      const angle = i*2*Math.PI/count + (stone ? 0 : t*.084);
      const x = Math.round((radius-3)*Math.cos(angle));
      const y = Math.round((radius*.5-2)*Math.sin(angle));
      if ((y<0)!==back) continue;
      if (stone) {
        const rise = Math.round(grow*(13+2*Math.sin(i+t*.1)));
        if (rise) g.drawImage(bark,0,0,10,rise,x-5,y-rise,10,rise);
        rect(g,'#dcff9e',x-2,y-rise-2-(t+i*6)%11,1,2);
      } else {
        const h = Math.round(grow*(24+7*Math.sin(2*angle+t*.06)));
        for (let j=1; j<=6; j++) {
          const prev = angle-j*.07;
          rect(g,j>3?'#3ad9ec88':'#adfaff',Math.round(44*Math.cos(prev)),Math.round(21*Math.sin(prev))-h,3,1);
        }
        g.drawImage(gem,x-4,y-h-5);
        if ((t+i*8)%34 < 6) glint(g,x,y-h,color,5);
      }
    }
  } else if (id === C.SUNBIRD && !back) {
    g.scale(facing*1.6,1.6);
    g.imageSmoothingEnabled = false;
    const y = -16+Math.round(3*Math.sin(.28*t));
    if (age < 6) { glint(g,0,y,'#ffb833',age+1); return; }
    for (let i=0;i<16;i++) {
      const x = -((t*4+i*17)%64);
      const d = Math.round(.2*x*Math.sin(i*.4+t*.16)) + y;
      rect(g,i%3 ? blaze.o : blaze.G,x,d,4-i%3,2);
    }
    for (const sign of [-1,1]) {
      const frame = [0,1,2,1][((t>>1)+(sign===1?0:1))%4];
      const feather = wing[frame];
      g.save();
      g.translate(0,y);
      g.scale(1,sign);
      g.drawImage(feather,-16,-feather.height);
      g.restore();
    }
    g.drawImage(bird,-12,y-5);
  } else if (id === C.CYCLONE) {
    if (back) orbit(g,t,69,32,'#92caff');
    for (let i=0;i<10;i++) {
      const height = (t*2+i*8)%80;
      const r = Math.round((11+height*.48)*grow);
      if (back) oval(g,'#548aff29',0,-height,r,7);
      for (let j=0;j<31;j++) {
        const angle = t*.28+i*2-j*.12;
        if ((Math.sin(angle)<0)!==back) continue;
        const x = Math.round(r*Math.cos(angle)), y = Math.round(r*.25*Math.sin(angle))-height+(j>>2);
        rect(g,j>20?'#6e75dc':'#68c4ff',x,y,5,j>20?1:3);
        if (j<11) rect(g,'#f3ffff',x,y,4,1);
        if (j===0 && (i+t)%6<2) glint(g,x,y,'#adfbff',4);
      }
    }
    if (!back && left<=14) {
      for (const sign of [-1,1]) line(g,'#fffcd2',0,-2,sign*(14-left)*4,-62,2);
    }
  }
}

export function missile(g: Ctx, type: number, tick: number, friendly: boolean) {
  const pulse = tick%4;
  if (type === C.PR_FEATHER) {
    line(g,'#e82731',-18,3,-2,0,2);
    line(g,'#ffae22',-12,-pulse,-1,-1,2);
    line(g,'#ffef9a',-8,0,4,0,2);
    rect(g,'#fffcdd',2,-1,4,2);
  } else if (type === C.PR_SPARK) {
    for (const sign of [-1,1]) {
      line(g,'#a758f8',-24,0,-12,(3+pulse)*sign,2);
      line(g,'#ffc1ff',-12,(3+pulse)*sign,0,0);
    }
    glint(g,0,0,'#ef8aff',5+pulse);
  } else {
    const c = friendly ? '#64f8ff' : '#ff5762';
    if (type === C.PR_DRILL) {
      for (let i=0;i<5;i++) {
        const d = Math.round(Math.sin(i*2+tick)*6);
        line(g,i%2 ? '#f5ffff' : '#44c8ff',-21+i*4,d,-17+i*4,-d,2);
      }
    } else {
      line(g,c,-21,-1,-3,-1,2);
      line(g,'#ffd989',-14,3,-2,2);
    }
    rect(g,c,-6,-3,8,7);
    line(g,c,1,-3,7,0); line(g,c,1,3,7,0);
    line(g,'#fff',-5,0,7,0,2);
  }
}
