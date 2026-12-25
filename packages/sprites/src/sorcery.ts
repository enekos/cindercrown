import * as C from '../../../shared/constants.ts';
import { fill, path } from '../art/ink.ts';
import { DETAIL, INK, line as pixelLine, makeCanvas, oval, rect, type Ctx } from './pixels.ts';
import { enchantment } from './enchantments.ts';
import { birdHeight, kiteHeight, meteor, phaseOf, sample, spinOf, turn } from './casting.ts';
import { band, burst, jewel } from './runes.ts';
import { feather, floret, haloBlade, meteorCore, thread as line } from './spell-art.ts';
import { fork } from './rituals.ts';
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
  // Sunbird is drawn at 1.85x. Paint the crest and pinions on a
  // double-width source so the eye and the beak keep separate outlines.
  const [canvas,g]=makeCanvas(168,72);
  fill(g,'#761e38',2,38,34,25,11,7,82,16,104,4,126,13,149,2,144,21,166,35,142,40,130,48,93,54,72,67,75,53,9,65,41,43);
  fill(g,'#c82b23',5,38,46,26,19,10,75,17,99,10,126,16,144,6,140,26,142,36,116,48,78,56,22,61,52,40);
  fill(g,'#ff7320',13,36,62,27,32,14,79,22,109,9,122,20,140,11,135,33,119,42,87,46,42,56,63,38);
  fill(g,'#ffc035',49,37,96,23,75,22,103,16,122,23,137,19,130,36,101,43,71,49);
  fill(g,'#fff78a',63,39,107,26,123,32,109,37,95,37,74,45);
  for(let i=0;i<5;i++) {
    const x=41+i*12,y=27+i%2*4;
    path(g,'#e94d1a',x+5,y,x-5,y+5,x-16,y+6);
    path(g,'#fff6aa',x+7,y-1,x-5,y+3,x-11,y+3);
    path(g,'#ffbe31',x+12,44,x-1,50,x-10,52);
  }
  path(g,'#fffde4',71,35,90,30,108,20,127,23);
  fill(g,'#872035',107,23,123,26,135,21,132,30,123,34);
  pixelLine(g,'#fffddf',111,22,125,25,2);
  oval(g,'#ffce3c',126,28,5,4);
  oval(g,INK,127,28,3,3);
  rect(g,'#fff',125,26,3,2);
  fill(g,'#ff9b26',136,26,147,29,164,34,146,36,137,40,141,34);
  path(g,'#fff59c',137,27,144,30,161,34,141,34);
  path(g,'#a12822',137,35,147,34,160,35);
  path(g,'#fff2a1',111,42,129,36,121,41,101,46,79,61);
  return canvas;
}

const gem=crystal(), bark=ward(), bird=plumage();
const drawGem=(g:Ctx,x:number,y:number)=>g.drawImage(gem,x,y,8,11);

function orbit(g:Ctx,seed:number,t:number,radius:number,n:number,c:string) {
  if(radius<2) return;
  const a=turn(seed,t,.035);
  const lobes=n>=40 ? 8 : 6;
  band(g,c,radius,.5,a,4.8/lobes,lobes);
  for(let i=0;i<lobes;i++) {
    const theta=a+(i*2*Math.PI-.72)/lobes;
    const x=Math.round(DETAIL*radius*Math.cos(theta)),y=Math.round(DETAIL*radius*.5*Math.sin(theta));
    g.save();
    g.scale(1/DETAIL,1/DETAIL);
    g.translate(x,y);
    fill(g,INK,-8,0,0,-6,8,0,0,6);
    fill(g,c,-6,0,0,-4,6,0,0,4);
    path(g,'#fff9ce',-5,0,0,-3,3,0);
    rect(g,'#fff',-1,-2,3,4);
    g.restore();
  }
}

// Five nested, stepped facets point along the trajectory. The tail shears
// as the stone picks up speed, with a bright edge on the leading face.
function comet(g:Ctx,seed:number,age:number,facing:number) {
  const {x,h,tilt}=meteor(seed,age,facing);
  const phase=phaseOf(seed);
  const colors=['#7b2548','#d53532','#ff7d21','#ffd64f','#fffad5'];
  g.save();
  g.translate(x,-h);
  g.scale(1/DETAIL,1/DETAIL);
  for(let j=46*DETAIL;j>=0;j--) {
    const f=j/(46*DETAIL);
    const u=Math.round(j*tilt+f*4*DETAIL*Math.sin(j*.24/DETAIL-age*.53+phase));
    const r=Math.round(DETAIL*(11*(1-f)+f*3*Math.cos(.3*j/DETAIL+age)));
    for(let i=0;i<colors.length;i++) {
      const w=r-2*i*DETAIL;
      if(w>0) rect(g,colors[i],u-w,-j,2*w+1);
    }
  }
  g.restore();
  meteorCore(g,x,-h,age*.23+phase);
  glint(g,x,-h,'#ffffff',7+age%3);
}

// Draw at the simulation's ground mark. The two halves of the orbit pass
// behind and in front of fighters in the depth-sorted playfield.
export function sorcery(g: Ctx, id: number, left: number, facing: number, back: boolean, seed=0, still=false) {
  const phaseOffset=phaseOf(seed), spin=spinOf(seed);
  const age = C.SPELL_TICKS[id] - left;
  const t = Math.max(0,age-6);
  const grow = Math.min(1, age/8, left/10);
  g.imageSmoothingEnabled=false;
  if (back) {
    enchantment(g,id,age,facing,grow,seed);
    if (!still && age<18) {
      const el=(id-C.OAK_WARD)%4;
      const r=9+Math.round(Math.sqrt(age)*6);
      g.save();
      g.globalAlpha*=Math.min(grow,(18-age)/7);
      band(g,'#ffdc84',r,.48,turn(seed,age,.1),1.2,4);
      for(const d of [-1,1]) jewel(g,d*r,-Math.round(17*Math.sin(age*Math.PI/18)),el,true);
      g.restore();
    }
  }
  if (id === C.IRON_HALO) {
    if (back) orbit(g,seed,t,56,36,'#ffe196');
    for (let i=0;i<6;i++) {
      const a=i*Math.PI/3+turn(seed,t,.105);
      if ((Math.sin(a)<0)!==back) continue;
      for (let j=9;j>=0;j--) {
        const x=Math.round(48*Math.cos(a-spin*j*.075));
        const y=Math.round(24*Math.sin(a-spin*j*.075)-25+Math.cos(t*.17)*5);
        if (j) rect(g,j>4?'#64ffa544':'#ffff9999',x,y,4,3);
        else {
          haloBlade(g,x,y,a+spin*.47);
          if (age%30<12) glint(g,x,y,'#ffffff',4);
        }
      }
    }
  } else if (id === C.STARFALL) {
    const phase=age%30;
    if (back) {
      oval(g,'#ef4e2938',0,0,52,26);
      orbit(g,seed,t,52,38,'#ffb052');
      if(phase<18) orbit(g,seed,-t,52-phase*2,22,'#fff7b2');
    } else if (phase<18) {
      comet(g,seed,age,facing);
    } else {
      const k=phase-18;
      const shot=seed+Math.floor(age/30);
      if(!still) burst(g,2,shot,k*2,57);
      for(let i=-6;i<=6;i++){
        const h=Math.round(Math.sin((k+1)*.24)*(38+sample(shot,i+6)*19-Math.abs(i)*5));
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
      if (age%20>=6 && age%20<15) {
        const beat=seed+Math.floor(age/20);
        const y=-24+Math.round(10*Math.sin(age*.46+phaseOffset));
        fork(g,age,0,y,265,-48-y,'#b67cff',beat);
        if(!still && age%20<11) fork(g,age,265,y,0,-48-y,'#75eaff',beat+7);
      }
    }
  } else if (id === C.WINTER_STAR) {
    if (back) orbit(g,seed,t,age<36 ? 20 : 108,42,'#97ffff');
    const distance=Math.max(0,age-36)*5;
    for (let i=0;i<16;i++) {
      const a=i*Math.PI/8+turn(seed,Math.min(36,age),.13);
      if((Math.sin(a)<0)!==back) continue;
      const r=distance+(i%2?10:21)+Math.round(5*sample(seed,i));
      const x=Math.round(r*Math.cos(a)), y=Math.round(r*Math.sin(a)*(distance?.5:1))-22;
      line(g,'#459dff',x*.5,y*.5-11,x,y,3);
      line(g,'#cfffff',x*.5,y*.5-11,x,y);
      drawGem(g,x-4,y-5);
    }
    if (!back) glint(g,0,-22,'#ffffff',Math.round(grow*12));
  } else if (id === C.SPRINGWELL) {
    if (back) {
      oval(g,'#37f6bb2b',0,0,62,31);
      orbit(g,seed,t,62,44,'#88f9bd');
      orbit(g,seed,-t,Math.round(62*((age+25)%30)/30),28,'#fff7a4');
    }
    for (let i=0;i<18;i++) {
      const angle = i*2.4 + turn(seed,t,.02);
      const height = (age+Math.floor(42*sample(seed,i)))%42;
      const x = Math.round(Math.cos(angle)*(24+2*i));
      const y = Math.round(Math.sin(angle)*(12+i));
      if ((y<0)!==back) continue;
      const c = i%2 ? '#faffab' : '#92ffcc';
      line(g,c,x-2,y-height,x+2,y-height);
      line(g,c,x,y-height-2,x,y-height+2);
      floret(g,x,y);
    }
  } else if (id === C.WILDFIRE) {
    const phase = (age + 8)%16;
    if (age < 8) { if (!back) glint(g,facing*24,-5,'#ffaf3f',age); return; }
    if (back) {
      oval(g,'#ff3e293a',0,0,48,24);
      orbit(g,seed,t,48,38,'#ffad38');
    }
    if(!back && phase<7) glint(g,0,-12,'#fff6ab',14-phase);
    if(!still && !back) burst(g,2,seed+Math.floor((age+8)/16),phase*1.5,46);
  } else if (id === C.STORM_KITE && !back) {
    const y = kiteHeight(seed,t);
    for (let i=0;i<3;i++) {
      const span = 15-i*4, lift = Math.round(6*Math.cos(t*.32+phaseOffset))+i*3;
      for (const sign of [-1,1]) {
        line(g,'#9266fd',0,y+3+i*3,sign*span,y+lift-3,3);
        line(g,'#e2ecff',0,y+2+i*3,sign*span,y+lift-4);
      }
    }
    drawGem(g,-4,y-5);
    if ((age+28)%36 < 10) glint(g,0,y,'#ffffff',9);
    for (let i=1;i<=5;i++) rect(g,'#b2a1ff',Math.round(5*Math.sin(t*.2-i+phaseOffset)),y+7+i*3,2,2);
  } else if (id === C.MOON_SNARE) {
    const radius = Math.round(91*grow);
    if (back) {
      oval(g,'#5274e936',0,0,radius,radius>>1);
      orbit(g,seed,-t,radius,52,'#75ebff');
      orbit(g,seed,t,Math.round(radius*.8),29,'#c9b0ff');
    }
    for (let i=0;i<16;i++) {
      const angle = i*Math.PI/8+turn(seed,t,.012);
      const x = Math.round(Math.cos(angle)*radius), y = Math.round(Math.sin(angle)*radius*.5);
      if ((y<0)!==back) continue;
      const h = Math.round((9+5*Math.sin(i+t*.1+phaseOffset)+(age>=64 ? (left/20)*50 : 0))*grow);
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
      orbit(g,seed,t,radius,stone?48:32,color);
      if (!stone && (age+35)%45 < 12) orbit(g,seed,-t,Math.round((age+35)%45*4),18,'#ecffff');
    }
    const count = stone ? 10 : 5;
    for (let i=0; i<count; i++) {
      const angle = i*2*Math.PI/count + (stone ? phaseOffset : turn(seed,t,.084));
      const x = Math.round((radius-3)*Math.cos(angle));
      const y = Math.round((radius*.5-2)*Math.sin(angle));
      if ((y<0)!==back) continue;
      if (stone) {
        const rise = Math.round(grow*(13+2*Math.sin(i+t*.1)));
        if (rise) g.drawImage(bark,0,0,bark.width,rise*DETAIL,x-5,y-rise,10,rise);
        rect(g,'#dcff9e',x-2,y-rise-2-(t+i*6+seed%11)%11,1,2);
      } else {
        const h = Math.round(grow*(24+7*Math.sin(2*angle+t*.06)));
        for (let j=1; j<=6; j++) {
          const prev = angle-spin*j*.07;
          rect(g,j>3?'#3ad9ec88':'#adfaff',Math.round(44*Math.cos(prev)),Math.round(21*Math.sin(prev))-h,3,1);
        }
        drawGem(g,x-4,y-h-5);
        if ((t+i*8)%34 < 6) glint(g,x,y-h,color,5);
      }
    }
  } else if (id === C.SUNBIRD && !back) {
    g.scale(facing*1.85,1.85);
    const y=birdHeight(seed,t)/1.85;
    if (age < 6) { glint(g,0,y,'#ffb833',age+1); return; }
    for (const sign of [-1,1]) {
      for (let i=0;i<7;i++) {
        const beat=.5+.5*Math.cos(t*.32-i*.11+phaseOffset);
        g.save();
        g.translate(5-i*.76,y-sign*i*.43);
        g.scale(1,sign);
        g.rotate(.32+beat*.88-i*.105);
        feather(g,false,0,0,-21+i*1.55,-2,5-i*.29);
        g.restore();
      }
    }
    g.drawImage(bird,-12,y-6,28,12);
  } else if (id === C.CYCLONE) {
    if (back) orbit(g,seed,t,69,32,'#92caff');
    for(let i=0;i<7;i++) {
      const height=(t*2+i*12)%84;
      const r=(11+height*.48)*grow;
      const start=turn(seed,t,.28)+i*2;
      let x=r*Math.cos(start),y=r*.25*Math.sin(start)-height;
      for(let j=1;j<=20;j++) {
        const a=start-spin*j*.11;
        const u=r*Math.cos(a),v=r*.25*Math.sin(a)-height+j*.44;
        if((Math.sin(a)<0)===back) {
          line(g,j>9?'#88c3ff80':'#defcff',x,y,u,v,1.42-j*.05);
          if(j===1 && (t+i)%5===0) glint(g,x,y,'#ffffff',4);
        }
        x=u;y=v;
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
  g.scale(1/DETAIL, 1/DETAIL);
  if (type === C.PR_FEATHER) {
    for (const [dy, reach, color] of [[-5, 46, '#e82731'], [6, 52, '#ffae22'], [0, 60, '#ffef9a']] as const)
      pixelLine(g, color, -reach + pulse*3, dy, -12, Math.round(dy*.3), 2);
    bolt(g, '#e4481f', ['#fffbd0', '#ffd85c', '#ff9427', '#c43a1e'], 20, 26, 6);
    pixelLine(g, '#fffcdd', -30, 0, 14, 0);
  } else if (type === C.PR_SPARK) {
    for (const sign of [-1,1]) {
      pixelLine(g,'#a758f8',-72,0,-36,(9+pulse*3)*sign,4);
      pixelLine(g,'#ffc1ff',-36,(9+pulse*3)*sign,0,0,2);
    }
    glint(g,0,0,'#ef8aff',14+pulse*3,1);
  } else {
    const rim = friendly ? '#2c9fd0' : hostile;
    if (type === C.PR_DRILL) {
      for (let i=0;i<10;i++) {
        const d = Math.round(Math.sin(i+tick)*13);
        pixelLine(g,i%2 ? '#f5ffff' : '#44c8ff',-64+i*5,d,-58+i*5,-d,2);
      }
    } else {
      for (const [dy, reach] of [[-6, 50], [5, 58], [0, 68]] as const)
        pixelLine(g, dy ? rim : '#c9f6ff', -reach + pulse*3, dy, -18, Math.round(dy*.5), 2);
    }
    bolt(g, rim, ['#ffffff', '#c4f4ff', '#6fc9f0', '#2f6cad'], 24, 20, 8);
  }
  g.restore();
}
