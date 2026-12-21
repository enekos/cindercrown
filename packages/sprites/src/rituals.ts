import * as C from '../../../shared/constants.ts';
import { ELEMENT_COLORS } from './heroes.ts';
import { INK, rect, line, oval, type Ctx } from './pixels.ts';
import { spirit } from './spirits.ts';
import { glint } from './trails.ts';

const ivory='#fff9ce';
const shades=['','#c2ff70','#ff8224','#ff5127','#8ad9ff','#ba94ff','#ff78d7','#ffcf4c',
  '#80fcff','#b3defc','#ffd6b1','#beabff','#91cfff','#86aaff','#71ffdb','#fff1ad'];
const tau=Math.PI*2;
const round=Math.round;
const wave=(x:number)=>Math.sin(Math.PI*Math.max(0,Math.min(1,x)));

// A broken outer ring, a counter-rotating compass and four inscribed seals.
// During the invitation the perimeter unwinds with the remaining join time.
export function seal(g:Ctx,mask:number,t:number,r:number,ratio:number,left=1) {
  const color=shades[mask];
  for(let i=0;i<96;i++) {
    const a=t*.013+i*tau/96;
    const x=round(r*Math.cos(a)),y=round(r*ratio*Math.sin(a));
    if(i%8===7) continue;
    rect(g,INK,x-1,y-1,4,3);
    rect(g,i<96*left ? color : '#695877',x,y,i%4?2:3,i%4?1:2);
  }
  for(let i=0;i<8;i++) {
    const a=i*tau/8-t*.019;
    const x=round(r*.77*Math.cos(a)), y=round(r*.77*ratio*Math.sin(a));
    const u=round(r*.77*Math.cos(a+tau/4)), v=round(r*.77*ratio*Math.sin(a+tau/4));
    line(g,color+'88',x,y,u,v);
    if(i%2) continue;
    const k=i>>1;
    const active=mask&(1<<k);
    const c=active ? ELEMENT_COLORS[k] : '#796685';
    oval(g,INK,x,y,5,5);
    for(const dir of [-1,1]) {
      line(g,c,x,y+dir*5,x+4,y);
      line(g,c,x,y+dir*5,x-4,y);
    }
    if(!k) rect(g,c,x-1,y-1,3,3);
    if(k===1) {line(g,c,x-2,y+1,x,y-2);line(g,c,x+2,y+1,x,y-2);}
    if(k===2) {line(g,c,x+1,y-3,x-1,y);line(g,c,x+1,y,x-1,y+3);}
    if(k===3) {rect(g,c,x-2,y,5);rect(g,c,x,y-2,1,5);}
    if(active) rect(g,ivory,x,y);
  }
}

export function invite(g:Ctx,mask:number,left:number) {
  const t=C.RITUAL_TICKS-left;
  const radius=C.RITUAL_RADIUS;
  oval(g,'#1b103e65',0,0,radius,radius>>1);
  seal(g,mask,t,radius,.5,left/C.RITUAL_TICKS);
  for(let i=0;i<4;i++) {
    if(!(mask&(1<<i))) continue;
    const color=ELEMENT_COLORS[i];
    for(let k=0;k<14;k++) {
      const h=(t+k*5)%70;
      const a=i*1.57+h*.069-t*.015;
      const x=round((radius-h*.49)*Math.cos(a));
      const y=round(Math.sin(a)*8-h);
      rect(g,color,x,y,2,3);
      if(h%7===0) rect(g,ivory,x-1,y,4);
    }
  }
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

// Arcs are stable through hitstop and split at two of their bends.
export function fork(g:Ctx,t:number,x:number,y:number,u:number,v:number,c:string) {
  const dx=u-x,dy=v-y;
  const len=Math.max(1,Math.hypot(dx,dy));
  let a=x,b=y;
  for(let i=1;i<=12;i++) {
    const w=i===12 ? 0 : Math.sin(i*17+(t>>1)*8+u)*9;
    const p=round(x+dx*i/12+dy*w/len),q=round(y+dy*i/12-dx*w/len);
    line(g,c+'88',a-2,b-2,p-2,q-2,5);
    line(g,c,a-1,b-1,p-1,q-1,3);
    line(g,'#ffffff',a,b,p,q);
    if(i===4 || i===8) {
      const s=i===4?1:-1;
      line(g,c,p,q,p+dx*.13+dy*s*.13,q+dy*.13-dx*s*.13);
    }
    a=p;b=q;
  }
}

export function apparition(g:Ctx,mask:number,t:number,left:number,x:number,y:number,hostile:boolean) {
  const color=hostile ? '#ff6276' : shades[mask];
  const core=mask&7;
  const alpha=Math.min(1,(t+1)/7,left/12);
  g.save();
  g.translate(x,y);
  g.globalAlpha=alpha;
  const halo=g.createRadialGradient(0,0,9,0,0,82);
  halo.addColorStop(0,color+'c4');
  halo.addColorStop(.55,color+'65');
  halo.addColorStop(1,color+'00');
  g.fillStyle=halo;
  g.fillRect(-82,-82,164,164);
  oval(g,'#1b133bb6',0,0,38,38);
  seal(g,mask,t,44,1);
  for(let i=0;i<20;i++) {
    const a=i*tau/20+t*.015, r=47+((i*5+t)%19);
    rect(g,color,round(r*Math.cos(a)),round(r*Math.sin(a)),2,2);
  }
  spirit(g,mask,t,left);
  if(core===4 || core===6) {
    const k=core===4 ? (t+5)%15 : (t+10)%20;
    if(k<6) glint(g,0,17,ivory,12-k);
  }
  if(core===5 || core===7) {
    const release=C.RITUAL_IMPACT[core];
    const k=t-release;
    if(k>=0 && k<32) {
      for(let i=0;i<32;i++) {
        const a=i*2.4,r=4*k+10*(i%3);
        line(g,color,r*Math.cos(a),r*Math.sin(a),1.2*r*Math.cos(a),1.2*r*Math.sin(a),2);
      }
    }
  }
  g.restore();
}

// Terrain response for spells that hit the whole field. Stagger the
// columns across the road, with the highest point near the damage tick.
export function field(g:Ctx,mask:number,t:number,horizon:number) {
  const stone=!!(mask&1), fire=!!(mask&2), frost=!!(mask&8), core=mask&7;
  if(core===5 || core===7 || core===4 || core===6) return;
  for(let i=0;i<19;i++) {
    const x=i*27-4, y=horizon+18+(i*41)%73;
    const delay=(i*7)%6;
    if(stone || !core) {
      const h=round((26+i%4*10)*wave((t-delay)/(frost?28:23)));
      if(h) {
        const u=x+round(18*Math.sin(i*4));
        line(g,INK,x-22,y+4,u,y-2,4);
        line(g,fire?'#ff8b38':shades[mask],x-22,y+4,u,y-2,2);
        spire(g,u,y,h,i%2 ? 1 : -1,frost);
        if(fire) inferno(g,t,x,y,h*.64,frost);
      }
    } else if (fire) {
      const age=t-Math.floor(i/2);
      inferno(g,t,x,y,wave(age/28)*(48+(i%4)*13),frost);
      if (frost && age>8 && age<35) oval(g,'#d7faff81',x,y-2*age,8,7);
    }
  }
}


// A vortex shrinks to the caster's feet, then releases a wave of debris.
// Everything is driven by simulation age so replays and hitstop stay in sync.
export function wake(g:Ctx,mask:number,t:number,power:number,x:number,y:number) {
  const color=shades[mask], core=mask&7;
  const age=t-C.RITUAL_IMPACT[core];
  if(mask&8) {
    for(let i=0;i<38;i++) {
      const u=(i*127+800-3*t)%500-10,v=(i*49+t*2)%266;
      line(g,'#adfaff9c',u,v,u+5,v-3);
      if (i%7===0) glint(g,u,v,'#e1ffff',3);
    }
  }
  g.save();
  g.translate(Math.round(x),Math.round(y));
  if((core===5 || core===7) && age<0) {
    for(let i=0;i<26;i++) {
      const r=(i*11-t*2+450)%145;
      const a=i*2.4+r*.04+t*.09;
      const u=round(Math.cos(a)*r), v=round(Math.sin(a)*r*.42-r*.27);
      const n=(i%3)+1;
      rect(g,INK,u-1,v-1,n+2,n+2);
      rect(g,color,u,v,n,n);
      line(g,color+'90',u,v,(r+10)*Math.cos(a+.15),(r+10)*(.42*Math.sin(a+.15)-.27));
    }
    if(age>-22) glint(g,0,-12,ivory,22+age);
  }
  if(age>=0 && age<24) {
    const radius=round(8+Math.sqrt(age)*(17+power*3));
    for(let i=0;i<52;i++) {
      const a=i*tau/52;
      const h=round((i%5)*7*Math.sin(age*Math.PI/24));
      const u=round(radius*Math.cos(a)), v=round(radius*.43*Math.sin(a));
      rect(g,color,u,v,3,1);
      if(i%3===0) line(g,i%2?color:ivory,u,v-h,u*1.12,v*1.12-h,2);
    }
  }
  g.restore();
}
