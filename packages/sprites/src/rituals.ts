import * as C from '../../../shared/constants.ts';
import { fissuresFor, phaseOf, sample, spinOf, turn } from './casting.ts';
import { band, burst, jewel, spiral } from './runes.ts';
import { INK, rect, line, oval, type Ctx } from './pixels.ts';
import { spirit } from './spirits.ts';
import { spikeHeight } from './spell-flow.ts';
import { glint } from './trails.ts';

const ivory='#fff9ce';
const shades=['','#c2ff70','#ff8224','#ff5127','#8ad9ff','#ba94ff','#ff78d7','#ffcf4c',
  '#80fcff','#b3defc','#ffd6b1','#beabff','#91cfff','#86aaff','#71ffdb','#fff1ad'];
const tau=Math.PI*2;
const round=Math.round;

// A broken outer ring, a counter-rotating compass and four inscribed seals.
// During the invitation the perimeter unwinds with the remaining join time.
export function seal(g:Ctx,mask:number,t:number,r:number,ratio:number,left=1,seed=0) {
  const color=shades[mask];
  const phase=turn(seed,t,.013);
  const lobes=4+2*(seed%3);
  band(g,color,r-4,ratio,phase,tau*.76/lobes,lobes);
  for(let i=0;i<96;i++) {
    const a=phase+i*tau/96;
    const x=round(r*Math.cos(a)),y=round(r*ratio*Math.sin(a));
    if(i%8===7) continue;
    rect(g,INK,x-1,y-1,4,3);
    rect(g,i<96*left ? color : '#695877',x,y,i%4?2:3,i%4?1:2);
  }
  for(let i=0;i<8;i++) {
    const a=i*tau/8-turn(seed,t,.019);
    const x=round(r*.77*Math.cos(a)), y=round(r*.77*ratio*Math.sin(a));
    const u=round(r*.77*Math.cos(a+tau/4)), v=round(r*.77*ratio*Math.sin(a+tau/4));
    line(g,color+'88',x,y,u,v);
    if(i%2) continue;
    const k=i>>1;
    jewel(g,x,y,k,!!(mask&(1<<k)));
  }
}

export function invite(g:Ctx,mask:number,left:number,seed=0) {
  const t=C.RITUAL_TICKS-left;
  const radius=C.RITUAL_RADIUS;
  oval(g,'#1b103e65',0,0,radius,radius>>1);
  seal(g,mask,t,radius,.5,left/C.RITUAL_TICKS,seed);
  for(let i=0;i<4;i++) if(mask&(1<<i)) spiral(g,seed,t,radius,i);
  if(left<42) {
    const r=round(11+(42-left)*.6);
    for(let i=0;i<10;i++) {
      const a=t*.11+i*tau/10;
      const x=round(Math.cos(a)*r),y=round(Math.sin(a)*r)-56;
      line(g,shades[mask],x,y,x*1.2,y+(y+56)*.2,2);
    }
  }
}

export function spire(g:Ctx,x:number,y:number,h:number,dir:number,ice:boolean) {
  if(h<2) return;
  const width=Math.min(11,Math.ceil(h*.23));
  const edge=ice?'#cdffff':'#ffd070', side=ice?'#658cea':'#78403b';
  for(let j=0;j<h;j++) {
    const n=Math.ceil(width*(1-j/h)),u=x+round(j*dir*.24);
    rect(g,ice?'#333894':'#482944',u-n-1,y-j,n*2+2);
    rect(g,side,u-n,y-j,n*2);
    rect(g,ice?'#70edff':'#b37641',u-n,y-j,n);
    const ridge=round(n*(.33+.23*Math.sin(j*.14+x)));
    rect(g,ice?'#97ffff':'#e5a84e',u-ridge,y-j,Math.max(1,ridge));
    if(j%13<3) rect(g,ice?'#899dfa':'#562638',u+1,y-j,Math.max(1,n-2));
    if(j>h*.55 || j%7===0) rect(g,edge,u-n,y-j,2);
  }
  for(let i=-1;i<=1;i++) {
    const u=x+i*width;
    oval(g,ice?'#4e6bca':'#59273b',u,y,5,3);
    oval(g,ice?'#83feff':'#bc7544',u-1,y-2,3,2);
    rect(g,edge,u-3,y-3,3);
  }
  rect(g,ivory,x+round(h*dir*.24)-1,y-h,3,2);
}

export function inferno(g:Ctx,t:number,x:number,y:number,height:number,steam=false) {
  const h=round(height);
  if(h<2) return;
  const palette=steam ? ['#6c86bf','#a6deff','#c3fcff',ivory] : ['#ae1748','#ff5821','#ffbe27',ivory];
  for(let j=-1;j<=1;j++) {
    const u=x+j*8, l=round(h*(j ? .62+.17*Math.sin(j+t*.35+x) : 1));
    for(let i=0;i<l;i+=2) {
      const k=i/l;
      const dx=round(k*(7*Math.sin(t*.28+u*.36+i*.14)+4*j));
      const r=round((1-k)*(j ? 6 : 9))+1;
      rect(g,palette[0],u+dx-r,y-i-1,r*2+1,2);
      rect(g,palette[1],u+dx-r+1,y-i-1,r*2-1,2);
      if(r>2) rect(g,palette[2],u+dx-r+2,y-i-1,r*2-4,2);
      if(k<.48) rect(g,palette[3],u+dx-1,y-i-1,3,2);
    }
    const b=(t*2+u+87)%23;
    rect(g,palette[2],u+round(Math.sin(t*.2+j)*6),y-l-b,2,b<14 ? 4 : 2);
  }
}

// A bolt forks at two scales. Its main bends persist for three ticks,
// while the thin corona crawls along the trunk. Both ends stay attached.
export function fork(g:Ctx,t:number,x:number,y:number,u:number,v:number,c:string,cast=0) {
  const dx=u-x,dy=v-y,len=Math.max(1,Math.hypot(dx,dy));
  const n=Math.max(6,Math.ceil(len/5));
  const seed=Math.floor(t/3)*2.71+u*.013+v*.041+phaseOf(cast);
  const normalX=dy/len, normalY=-dx/len;
  let a=x,b=y;
  for(let i=1;i<=n;i++) {
    const f=i/n;
    const bend=Math.sin(f*13+seed)*7+Math.sin(f*37-seed)*4+Math.sin(i*17+t*4)*3;
    const w=bend*Math.min(1,f*7,(1-f)*7,len/45);
    const p=round(x+dx*f+normalX*w),q=round(y+dy*f+normalY*w);
    if((i+cast%5)%5===3 && f<.9) {
      const sign=spinOf(cast)*(i%2===0 ? -1 : 1);
      const ox=dx/len*.64+normalX*sign,oy=dy/len*.64+normalY*sign;
      let ex=p,ey=q;
      const branches=3+Math.floor(sample(cast,i)*4);
      for(let j=1;j<=branches;j++) {
        const d=Math.sin(seed+i*11+j*7.9)*4;
        const bx=round(p+ox*j*4+normalX*d),by=round(q+oy*j*4+normalY*d);
        line(g,c,ex,ey,bx,by,j<3 ? 2 : 1);
        if(j<3) line(g,'#ecffff',ex,ey,bx,by);
        if(j===3) line(g,c,bx,by,bx+normalX*sign*8-dx/len*4,by+normalY*sign*8-dy/len*4);
        ex=bx;ey=by;
      }
    }
    line(g,c+'54',a-3,b-3,p-3,q-3,7);
    line(g,c,a-1,b-1,p-1,q-1,3);
    line(g,'#ffffff',a,b,p,q,i%6===1 ? 2 : 1);
    a=p;b=q;
  }
  glint(g,round(u),round(v),ivory,4+t%4);
}

export function apparition(g:Ctx,mask:number,t:number,left:number,x:number,y:number,hostile:boolean,seed=0,still=false) {
  const color=hostile ? '#ff6276' : shades[mask];
  const core=mask&7;
  const alpha=Math.min(1,(t+1)/7,left/12);
  g.save();
  g.translate(x,y);
  g.globalAlpha=alpha;
  const impact=t-C.RITUAL_IMPACT[core];
  const flare=still ? 0 : Math.max(0,1-Math.abs(impact)/13);
  const r=44+round(6*flare);
  const count=8+2*(seed%4);
  const phase=turn(seed,t,.019);
  oval(g,color+'18',0,0,r+10,r+10);
  oval(g,color+'34',0,0,r+3,r+3);
  oval(g,'#1b133bb6',0,0,r-4,r-4);
  // A corona of tapered, gilded rays fans out on the impact beat.
  for(let i=0;i<count;i++) {
    const a=phase+i*tau/count;
    const dx=Math.cos(a),dy=Math.sin(a);
    const reach=r+6+(i%2 ? 3 : 12)+sample(seed,i)*6+flare*14;
    const x=round(dx*reach),y=round(dy*reach);
    for(const d of [-1,1]) {
      const u=round(dx*r-d*dy*5),v=round(dy*r+d*dx*5);
      line(g,INK,u-1,v-1,x-1,y-1,3);
      line(g,d===1 ? color : '#ffc266',u,v,x,y);
    }
    if(i%2===0) line(g,ivory,r*dx,r*dy,dx*(reach-6),dy*(reach-6));
    if(!still && (i*13+t)%39<4) glint(g,x,y,ivory,3);
  }
  band(g,color,r+8,1,-phase,tau*.16,4);
  seal(g,mask,t,r,1,1,seed);
  spirit(g,mask,t,left);
  if(core===4 || core===6) {
    const k=core===4 ? (t+5)%15 : (t+10)%20;
    if(k<6) glint(g,0,17,ivory,12-k);
  }
  if(!still && (core===5 || core===7)) {
    const release=C.RITUAL_IMPACT[core];
    const k=t-release;
    if(k>=0 && k<32) {
      for(let i=0;i<32;i++) {
        const a=i*2.4+phaseOf(seed),r=k*(3+sample(seed,i)*2)+10*(i%3);
        line(g,color,r*Math.cos(a),r*Math.sin(a),1.2*r*Math.cos(a),1.2*r*Math.sin(a),2);
      }
    }
  }
  g.restore();
}

// Terrain response for spells that hit the whole field. Stagger the
// columns across the road, with the highest point near the damage tick.
export function field(g:Ctx,mask:number,t:number,horizon:number,seed=0) {
  const fire=!!(mask&2), frost=!!(mask&8), core=mask&7;
  if(core!==0 && core!==1 && core!==3) return;
  for(const [i,{x,tip,depth,delay,height,dir}] of fissuresFor(seed).entries()) {
    const y=horizon+depth;
    const h=spikeHeight(t-delay,height,frost);
    if(!h) continue;
    line(g,INK,x-22,y+4,tip,y-2,4);
    line(g,fire?'#ff8b38':shades[mask],x-22,y+4,tip,y-2,2);
    if(h>12) {
      spire(g,tip-8*dir,y-2,round(h*.56),-dir*1.6,frost);
      spire(g,tip+6*dir,y+1,round(h*.45),dir*2.7,frost);
    }
    spire(g,tip,y,h,dir,frost);
    if(frost && h>22 && (i+t)%6<2) glint(g,tip+round(h*dir*.24),y-h,ivory,4);
  }
}

// A vortex shrinks to the caster's feet, then releases a wave of debris.
// Everything is driven by simulation age so replays and hitstop stay in sync.
export function wake(g:Ctx,mask:number,t:number,power:number,x:number,y:number,seed=0,still=false) {
  const color=shades[mask], core=mask&7;
  const age=t-C.RITUAL_IMPACT[core];
  if(!still && (mask&8)) {
    for(let i=0;i<38;i++) {
      const u=(i*127+800+(seed%500)-3*t)%500-10,v=(i*49+t*2)%266;
      line(g,'#adfaff9c',u,v,u+5,v-3);
      if (i%7===0) glint(g,u,v,'#e1ffff',3);
    }
  }
  g.save();
  g.translate(Math.round(x),Math.round(y));
  if((core===5 || core===7) && age<0) {
    for(let i=0;i<26;i++) {
      const r=(i*11-t*2+450)%145;
      const a=i*2.4+phaseOf(seed)+spinOf(seed)*(r*.04+t*.09);
      const u=round(Math.cos(a)*r), v=round(Math.sin(a)*r*.42-r*.27);
      const n=(i%3)+1;
      rect(g,INK,u-1,v-1,n+2,n+2);
      rect(g,color,u,v,n,n);
      line(g,color+'90',u,v,(r+10)*Math.cos(a+spinOf(seed)*.15),(r+10)*(.42*Math.sin(a+spinOf(seed)*.15)-.27));
    }
    if(age>-22) glint(g,0,-12,ivory,22+age);
  }
  if(age>=0 && age<24) {
    const radius=round(8+Math.sqrt(age)*(17+power*3));
    g.globalAlpha*=Math.min(1,(24-age)/10);
    const phase=phaseOf(seed)+spinOf(seed)*age*.023;
    band(g,color,radius,.43,phase,.78,6);
    if(!still) {
      band(g,ivory,radius*.79,.43,-phase,.45,6);
      burst(g,mask,seed,age,94+power*9);
    }
  }
  g.restore();
}
