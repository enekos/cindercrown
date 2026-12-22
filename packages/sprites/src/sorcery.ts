import * as C from '../../../shared/constants.ts';
import { fill, path } from '../art/ink.ts';
import { DETAIL, INK, line, makeCanvas, oval, rect, type Ctx } from './pixels.ts';
import { enchantment } from './enchantments.ts';
import { glint } from './trails.ts';

// The orbiting pieces are immutable. Paint them once on the same
// three-pixel grid as the fighters and rotate them at the ground pivot.
function crystal() {
  const [canvas,g]=makeCanvas(24,33);
  fill(g,'#112651',10,0,23,20,12,32,8,32,0,21);
  fill(g,'#2074b7',10,2,21,20,11,30,2,20);
  fill(g,'#52cef8',10,2,17,14,14,22,4,19);
  fill(g,'#abf7fe',10,3,11,19,4,18);
  fill(g,'#1671ab',13,8,21,20,15,21);
  fill(g,'#77d5fa',12,29,15,22,20,21);
  fill(g,'#edffff',10,4,14,13,12,21,9,16);
  path(g,'#ffffff',2,19,10,1,13,6);
  path(g,'#91fbff',3,20,14,22,21,20);
  return canvas;
}

function ward() {
  const [canvas,g]=makeCanvas(30,45);
  fill(g,'#0e333b',0,44,4,15,15,0,26,13,29,44);
  fill(g,'#36744d',3,43,6,16,14,4,24,14,19,41);
  fill(g,'#192e33',8,44,11,23,17,14,19,44);
  fill(g,'#8dc34a',4,24,7,13,15,3,23,12,8,20);
  for(const d of [-1,1]) {
    const x=15+d*8;
    path(g,'#6c9c4a',x+d*5,42,x,31,x+d,18,14,9);
    path(g,'#d0e25e',x+d,31,x-d*4,25,x,18);
    path(g,'#ffaa30',15,10,x,18,15,26);
    path(g,'#c7ff72',15,40,15+d*3,33,15,25);
  }
  fill(g,'#ffe04e',15,12,19,18,15,24,11,18);
  fill(g,'#fffaaf',15,13,17,18,14,20,13,17);
  return canvas;
}

function plumage() {
  const [canvas,g]=makeCanvas(84,36);
  fill(g,'#ad2033',0,19,18,12,10,6,47,8,55,2,66,8,72,2,72,11,83,17,71,22,54,22,39,33,35,27,5,30,19,22);
  fill(g,'#ff7123',2,19,36,13,17,7,55,12,64,7,75,16,61,23,38,27,15,27,24,20);
  fill(g,'#ffbe25',14,17,35,16,49,10,60,11,70,6,68,17,47,23,24,25);
  fill(g,'#ffeb69',25,20,51,13,65,10,71,17,59,19,48,18,36,23);
  fill(g,'#fffada',31,18,55,15,65,9,64,16,42,19);
  fill(g,'#ffef87',69,14,82,17,72,19);
  line(g,'#852137',60,11,66,15,2);
  rect(g,'#fff',64,14,2,2);
  path(g,'#ffed7d',50,21,58,27,63,26);
  path(g,'#ff9730',12,29,29,29,39,26);
  return canvas;
}

function primary() {
  const [canvas,g]=makeCanvas(63,15);
  fill(g,'#ba2145',0,1,32,2,61,7,56,13,32,14,13,8);
  fill(g,'#ff6823',2,2,29,3,60,7,54,12,27,11);
  fill(g,'#ffb32a',11,4,42,5,59,9,42,11);
  fill(g,'#fff397',15,5,47,6,58,9,38,9);
  line(g,'#ffffe6',23,6,56,9);
  return canvas;
}

const gem=crystal(), bark=ward(), bird=plumage(), feather=primary();
const drawGem=(g:Ctx,x:number,y:number)=>g.drawImage(gem,x,y,8,11);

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
  if (back) enchantment(g,id,age,facing,grow);
  if (id === C.IRON_HALO) {
    if (back) orbit(g,t,56,36,'#ffe196');
    for (let i=0;i<6;i++) {
      const a=i*Math.PI/3+t*.105;
      if ((Math.sin(a)<0)!==back) continue;
      for (let j=9;j>=0;j--) {
        const x=Math.round(48*Math.cos(a-j*.075));
        const y=Math.round(24*Math.sin(a-j*.075)-25+Math.cos(t*.17)*5);
        if (j) rect(g,j>4?'#64ffa544':'#ffff9999',x,y,4,3);
        else {
          g.save(); g.translate(x,y); g.rotate(a+.47);
          line(g,'#54314f',-2,-10,-2,7,5);
          line(g,'#96ffc6',-1,-11,-1,4,3);
          line(g,'#fffada',0,-13,0,4);
          rect(g,'#ffb949',-5,4,11,2); rect(g,'#ffe494',0,6,2,4);
          g.restore();
          if (age%30<12) glint(g,x,y,'#ffffff',4);
        }
      }
    }
  } else if (id === C.STARFALL) {
    const phase=age%30;
    if (back) {
      oval(g,'#ef4e2938',0,0,52,26);
      orbit(g,t,52,38,'#ffb052');
      if(phase<18) orbit(g,-t,52-phase*2,22,'#fff7b2');
    } else if (phase<18) {
      const h=(18-phase)*9;
      const x=Math.round(h*.43*facing);
      oval(g,'#af2634',x,-h,10,10);
      oval(g,'#ff912e',x,-h,9,9);
      oval(g,'#fff8b6',x,-h,7,7);
      glint(g,x,-h,'#ffffff',10);
    } else {
      const k=phase-18;
      for(let i=-6;i<=6;i++){
        const h=Math.round(Math.sin((k+1)*.24)*(51-Math.abs(i)*6));
        line(g,'#fd5135',i*6,0,i*8,-h,5);
        line(g,'#ffe280',i*6,0,i*8,-h+6,3);
        rect(g,'#fffebb',i*9,-h-k,2,3);
      }
    }
  } else if (id === C.THUNDER_GATE) {
    if(back) {
      for(const d of [-22,22]) for(let x=0;x<265;x+=9) rect(g,'#a294ff99',x*facing,d,5,1);
    } else {
      g.scale(facing,1);
      for (const x of [0,265]) {
        oval(g,'#9979ec55',x,-26,9,32);
        line(g,'#ba8bff',x,0,x,-52,3);
        drawGem(g,x-4,-56);
      }
      if (age%20>=6 && age%20<15) for(let d=-1;d<=1;d++) {
        let last=-24+d*11;
        for(let x=0;x<265;x+=10){
          const y=Math.round(-24+d*11+Math.sin(x*5+age*2+d)*8);
          line(g,'#a965ed',x,last,x+10,y,4);
          line(g,'#ebffff',x+1,last+1,x+11,y+1,2);
          last=y;
        }
      }
    }
  } else if (id === C.WINTER_STAR) {
    if (back) orbit(g,t,age<36 ? 20 : 108,42,'#97ffff');
    const distance=Math.max(0,age-36)*5;
    for (let i=0;i<16;i++) {
      const a=i*Math.PI/8+Math.min(36,age)*.13;
      if((Math.sin(a)<0)!==back) continue;
      const r=distance+(i%2?10:21);
      const x=Math.round(r*Math.cos(a)), y=Math.round(r*Math.sin(a)*(distance?.5:1))-22;
      line(g,'#459dff',x*.5,y*.5-11,x,y,3);
      line(g,'#cfffff',x*.5,y*.5-11,x,y);
      drawGem(g,x-4,y-5);
    }
    if (!back) glint(g,0,-22,'#ffffff',Math.round(grow*12));
  } else if (id === C.SPRINGWELL) {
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
    if(!back && phase<7) glint(g,0,-12,'#fff6ab',14-phase);
  } else if (id === C.STORM_KITE && !back) {
    const y = -62 + Math.round(4*Math.sin(t*.14));
    for (let i=0;i<3;i++) {
      const span = 15-i*4, lift = Math.round(6*Math.cos(t*.32))+i*3;
      for (const sign of [-1,1]) {
        line(g,'#9266fd',0,y+3+i*3,sign*span,y+lift-3,3);
        line(g,'#e2ecff',0,y+2+i*3,sign*span,y+lift-4);
      }
    }
    drawGem(g,-4,y-5);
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
      drawGem(g,x-4,y-h-5);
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
        if (rise) g.drawImage(bark,0,0,bark.width,rise*DETAIL,x-5,y-rise,10,rise);
        rect(g,'#dcff9e',x-2,y-rise-2-(t+i*6)%11,1,2);
      } else {
        const h = Math.round(grow*(24+7*Math.sin(2*angle+t*.06)));
        for (let j=1; j<=6; j++) {
          const prev = angle-j*.07;
          rect(g,j>3?'#3ad9ec88':'#adfaff',Math.round(44*Math.cos(prev)),Math.round(21*Math.sin(prev))-h,3,1);
        }
        drawGem(g,x-4,y-h-5);
        if ((t+i*8)%34 < 6) glint(g,x,y-h,color,5);
      }
    }
  } else if (id === C.SUNBIRD && !back) {
    g.scale(facing*1.85,1.85);
    g.imageSmoothingEnabled=true;
    const y=-16+3*Math.sin(.28*t);
    if (age < 6) { glint(g,0,y,'#ffb833',age+1); return; }
    for (const sign of [-1,1]) {
      for (let i=0;i<7;i++) {
        const beat=.5+.5*Math.cos(t*.32-i*.11);
        g.save();
        g.translate(5-i*.76,y-sign*i*.43);
        g.scale(1,sign);
        g.rotate(.22+beat*.88-i*.053);
        g.drawImage(feather,-21+i*1.35,-3,21-i*1.35,5);
        g.restore();
      }
    }
    g.drawImage(bird,-12,y-6,28,12);
  } else if (id === C.CYCLONE) {
    if (back) orbit(g,t,69,32,'#92caff');
    for(let i=0;i<7;i++) {
      const height=(t*2+i*12)%84;
      const r=(11+height*.48)*grow;
      for(let j=0;j<20;j++) {
        const a=t*.28+i*2-j*.11;
        if((Math.sin(a)<0)!==back) continue;
        const x=Math.round(r*Math.cos(a)), y=Math.round(r*.25*Math.sin(a)-height+j*.44);
        rect(g,j>9?'#88c3ff80':'#defcff',x,y,3,1);
        if(!j && (t+i)%5===0) glint(g,x,y,'#ffffff',4);
      }
    }
    if (!back && left<=14) {
      for (const sign of [-1,1]) line(g,'#fffcd2',0,-2,sign*(14-left)*4,-62,2);
    }
  }
}

// A bolt in texture pixels: a tapering head, four bands of light and an inked rim.
function bolt(g: Ctx, rim: string, [light, mid, base, shade]: readonly string[], nose: number, tail: number, girth: number) {
  const half = (x: number) => x > 0 ? girth * (1 - x / nose) ** .8 : girth * (1 + x / tail) ** .7;
  for (const [grow, color] of [[2, INK], [1, rim]] as const)
    for (let x = -tail - grow; x < nose + grow; x++) {
      const h = Math.round(half(Math.max(-tail, Math.min(nose - .01, x)))) + grow;
      rect(g, color, x, -h, 1, 2 * h + 1);
    }
  for (let x = -tail; x < nose; x++) {
    const h = Math.round(half(x));
    rect(g, shade, x, -h, 1, 2 * h + 1);
    rect(g, base, x, -h, 1, Math.max(1, Math.round(h * 1.5)));
    rect(g, mid, x, -h, 1, Math.max(1, h));
    rect(g, light, x, -Math.round(h * .55), 1, Math.max(1, Math.round(h * .45)));
  }
}

export function missile(g: Ctx, type: number, tick: number, friendly: boolean) {
  const pulse = tick%4;
  const hostile = '#ff4d5c';
  g.save();
  g.scale(1/3, 1/3);
  if (type === C.PR_FEATHER) {
    for (const [dy, reach, color] of [[-5, 46, '#e82731'], [6, 52, '#ffae22'], [0, 60, '#ffef9a']] as const)
      line(g, color, -reach + pulse*3, dy, -12, Math.round(dy*.3), 2);
    bolt(g, '#e4481f', ['#fffbd0', '#ffd85c', '#ff9427', '#c43a1e'], 20, 26, 6);
    line(g, '#fffcdd', -30, 0, 14, 0);
  } else if (type === C.PR_SPARK) {
    for (const sign of [-1,1]) {
      line(g,'#a758f8',-72,0,-36,(9+pulse*3)*sign,4);
      line(g,'#ffc1ff',-36,(9+pulse*3)*sign,0,0,2);
    }
    glint(g,0,0,'#ef8aff',14+pulse*3);
  } else {
    const rim = friendly ? '#2c9fd0' : hostile;
    if (type === C.PR_DRILL) {
      for (let i=0;i<10;i++) {
        const d = Math.round(Math.sin(i+tick)*13);
        line(g,i%2 ? '#f5ffff' : '#44c8ff',-64+i*5,d,-58+i*5,-d,2);
      }
    } else {
      for (const [dy, reach] of [[-6, 50], [5, 58], [0, 68]] as const)
        line(g, dy ? rim : '#c9f6ff', -reach + pulse*3, dy, -18, Math.round(dy*.5), 2);
    }
    bolt(g, rim, ['#ffffff', '#c4f4ff', '#6fc9f0', '#2f6cad'], 24, 20, 8);
  }
  g.restore();
}
