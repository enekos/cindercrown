import * as C from '../../../shared/constants.ts';
import { INK, rect, line, oval, type Ctx } from './pixels.ts';
import { fork, inferno, spire } from './rituals.ts';
import { wings } from './spirits.ts';
import { glint } from './trails.ts';
import { birdHeight, kiteHeight, meteor, phaseOf, sample, turn } from './casting.ts';

const round=Math.round;
const pearl='#fffcd6', sky='#9ffcff';

function tree(g:Ctx,age:number,grow:number) {
  const sway=round(Math.cos(age*.085)*3);
  const h=round(53*grow);
  for(const sign of [-1,1]) {
    const x=sign*53;
    const u=sign*43+sway;
    line(g,INK,x-4,-8,u-4,-h,9);
    line(g,'#884443',x-3,-8,u-3,-h,7);
    line(g,'#dda148',x,-8,u,-h,2);
    for(let i=0;i<5;i++) {
      const a=i*.84;
      const v=u+sign*round(21*grow*Math.cos(a));
      const y=-h-round((15*Math.sin(a)+5)*grow);
      line(g,'#93463c',u,-h+6,v,y,4);
      line(g,'#edc764',u,-h+6,v,y);
      const r=round((9+2*Math.cos(a+age*.12))*grow);
      oval(g,'#143340',v,y,r+1,r);
      oval(g,'#2d9152',v,y-2,r,r-1);
      oval(g,'#a1cf43',v-2,y-5,round(r*.75),round(r*.45));
      rect(g,'#fff59b',v-4,y-8,4,2);
      const d=(age+i*15)%68;
      rect(g,i%2 ? '#f5ed62' : '#81ea50',v+round(Math.sin(age*.1+i)*7),y+d,3,2);
    }
  }
}

function lotus(g:Ctx,age:number,grow:number) {
  const open=(.82+.18*Math.cos(age*.15))*grow;
  for(let i=-4;i<=4;i++) {
    const u=round(Math.sin(i*.39)*39*open);
    const v=-round((25+Math.cos(i*.39)*25)*grow)-12;
    line(g,'#623d76',-4,-9,u-4,v,8);
    line(g,'#ec75a4',-3,-11,u-3,v-1,6);
    line(g,'#ffc6bb',-2,-14,u-1,v-1,3);
    line(g,pearl,u,v-5,u,v+3,2);
    const d=(age+i*5+64)%49;
    rect(g,'#ffb0dd',u+round(7*Math.sin(d*.14)),-23-d,4,2);
  }
  glint(g,0,-59,'#fffe9c',8);
}

// Extra silhouettes sit behind the fighters. The front layer carries the
// moving blades, projectiles and other hints about the actual damage radius.
export function enchantment(g:Ctx,id:number,age:number,facing:number,grow:number,seed=0) {
  const phase=phaseOf(seed);
  const t=Math.max(0,age-6);
  g.save();
  g.globalAlpha*=grow;
  switch(id) {
    case C.OAK_WARD:
      oval(g,'#8ffe7338',0,-16,57,51);
      tree(g,age+seed%68,grow);
      break;
    case C.SPRINGWELL:
      lotus(g,age+seed%49,grow);
      break;
    case C.SUNBIRD:
      if(age<6) break;
      for(let j=-1;j<=1;j++) for(let i=0;i<35;i++) {
        const h=round(Math.sin(t*.21-i*.22+phase)*i*.32+j*(6+i*.34));
        rect(g,j===0 ? '#ffee7c' : j===1 ? '#f34a30' : '#ffae28',-i*3*facing,round(birdHeight(seed,t))+h,4,4-(i>>4));
      }
      break;
    case C.CYCLONE: {
      for(let i=-4;i<=4;i++) {
        const y=-79-round(4*Math.sin(i+t*.13+phase));
        oval(g,'#344584',i*11,y,14,9);
        oval(g,'#787fdc',i*11,y-4,12,8);
        oval(g,'#bbc7ff',i*11-2,y-7,9,5);
      }
      if(age%18<5) fork(g,age,round(82*sample(seed,Math.floor(age/18))-41),-77,0,-4,sky,seed);
      for(let i=0;i<12;i++) {
        const h=(i*17+t*2)%92;
        const x=round(Math.sin(i+turn(seed,t,.25))*(h*.5+19));
        rect(g,INK,x-1,-h-1,6,5);
        rect(g,i%2 ? '#d99456' : '#959ac0',x,-h,4,3);
      }
      break;
    }
    case C.RIME_ORBIT: {
      const phase=(age+35)%45;
      if(phase<20) for(let i=-3;i<=3;i++) {
        spire(g,i*13,-11,round((Math.abs(i)*7+10+sample(seed,i+3)*11)*Math.sin(phase*Math.PI/20)),i*.42,true);
      }
      break;
    }
    case C.WILDFIRE:
      if(age>=8) {
        const k=(age+8)%16;
        for(const sign of [-1,1]) inferno(g,age,sign*(14+2*k),2,Math.sin((k+1)*Math.PI/17)*(56+sign*16*Math.sin(phase+Math.floor((age+8)/16))));
      }
      break;
    case C.STORM_KITE: {
      const y=kiteHeight(seed,t);
      line(g,'#a9fff995',0,-14,0,y);
      g.translate(0,y);
      wings(g,age,35,true);
      if ((age+28)%36<6) fork(g,age,round(38*Math.sin(phase+age*.02)),-50,0,0,'#e180ff',seed);
      break;
    }
    case C.MOON_SNARE: {
      const fall=Math.max(0,age-64);
      const y=-79+fall*4;
      oval(g,'#775ddf55',0,y,23,23);
      oval(g,'#ffeda1',0,y,16,16);
      oval(g,'#53529d',6,y-5,14,14);
      glint(g,8,y+12,pearl,6);
      for(let i=-3;i<=3;i++) {
        const u=round(i*28*grow);
        const v=round(Math.sin(i+age*.08+phase)*8)-8;
        const m=round(u*.37),n=round(y*.38);
        line(g,'#9b99ec',-6,y+14,m,n);
        line(g,sky,m,n,u,v);
        if(fall>0) spire(g,u,v,round(56*grow),i*.25,true);
      }
      break;
    }
    case C.IRON_HALO:
      for(let i=0;i<32;i++) {
        const a=i*Math.PI/16+turn(seed,t,.105);
        const x=round(Math.cos(a)*49), y=round(Math.sin(a)*24)-25;
        oval(g,'#8d443a',x,y,5,3);
        oval(g,'#ffcf55',x,y,5,2);
        oval(g,INK,x,y,3,1);
        rect(g,pearl,x-2,y-2,3);
      }
      break;
    case C.STARFALL: {
      const k=age%30;
      if(k<18) {
        const m=meteor(seed,age,facing);
        // Fragments peel away from the head, curving into its wake.
        for(let i=0;i<5;i++) {
          const f=(i*8+age*2)%39;
          const side=(i%2 ? 1 : -1)*(5+f*.42)*sample(seed,i);
          const u=m.x+round(m.tilt*f+side),v=-m.h-f;
          line(g,'#ffb044',u,v,u+round(m.tilt*9),v-10,2);
          oval(g,'#ff5028',u,v,4,4);
          oval(g,'#6b3446',u,v,3,3);
          rect(g,'#ffce83',u-2,v,3,2);
        }
      } else {
        for(const sign of [-1,1]) spire(g,sign*36,0,round(45*Math.sin((k-18)*Math.PI/12)),sign*2,false);
      }
      break;
    }
    case C.THUNDER_GATE:
      for(const x of [0,facing*265]) {
        for(const sign of [-1,1]) {
          const u=x+sign*9;
          line(g,'#5e4188',u,-1,u,-52,5);
          line(g,'#db9dfb',u,-1,u,-52,2);
          line(g,'#ffd772',u,-52,x,-64,3);
          for(let i=0;i<4;i++) rect(g,pearl,u-2,-(i*13+age)%52,7,3);
        }
        if((age+12)%20<6) fork(g,age,x,-110,x,-54,'#ad84ff',seed);
      }
      break;
    case C.WINTER_STAR:
      if(age<36) {
        const r=round(18+age*.87);
        oval(g,'#48ceff45',0,-22,r,r);
        for(let i=0;i<6;i++) {
          const a=i*Math.PI/3+turn(seed,t,.036);
          const x=r*Math.cos(a),y=r*Math.sin(a);
          line(g,sky,0,-22,x,y-22,3);
          for(const d of [-.24,.24]) line(g,pearl,x*.58,y*.58-22,x*.78-y*d,y*.78+x*d-22,2);
        }
      } else {
        for(let i=-5;i<=5;i++) {
          const k=age-36-2*Math.abs(i);
          if(k>0) spire(g,i*20,0,round(48*Math.sin(k*Math.PI/22)),i*.34,true);
        }
      }
      break;
  }
  g.restore();
}
