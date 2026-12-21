import * as C from '../../../shared/constants.ts';
import { ELEMENT_COLORS } from './heroes.ts';
import { INK, rect, line, type Ctx } from './pixels.ts';

const white = '#ffffec';
function star(g:Ctx, x:number, y:number, color:string, radius:number) {
  rect(g,color,x-radius,y,2*radius+1);
  rect(g,color,x,y-radius,1,2*radius+1);
  rect(g,white,x-1,y-1,3,3);
}

export function gather(g:Ctx, sub:number, tick:number) {
  const full=tick>=C.CHARGE_TICKS;
  const color=ELEMENT_COLORS[sub];
  const n=Math.min(1,tick/C.CHARGE_TICKS);
  for (let i=0;i<12;i++) {
    const k=(i*5+tick)%16;
    const a=i*2.4+tick*.08;
    const radius=26-k;
    const x=Math.round(Math.cos(a)*radius);
    const y=Math.round(Math.sin(a)*4-k*2*n)-4;
    line(g,color,x,y,x-Math.sign(x),y-2,full ? 2 : 1);
    if (full && k%4===0) star(g,x,y,white,2);
  }
  rect(g,INK,-14,-65,28,5);
  rect(g,color,-13,-64,Math.ceil(n*26),3);
  rect(g,white,-13,-64,Math.ceil(n*26));
  if (full) {
    for (const side of [-1,1]) star(g,side*14,-63,color,3+(tick>>2 & 1));
  }
}

// Draw at the fighter's foot pivot. The game applies the road's perspective
// across the reach of the strike independently of the size of the weapon.
export function discharge(g:Ctx, sub:number, frame:number) {
  const t=frame-C.RELEASE_HIT;
  if (t<0 || frame>=C.RELEASE_TICKS) return;
  const {reach,back}=C.CHARGED[sub];
  const color=ELEMENT_COLORS[sub];
  const fade=Math.max(0,t-6);
  if (sub===C.CLS_WARDEN || sub===C.CLS_RIME) {
    const ice=sub===C.CLS_RIME;
    const shade=ice ? '#396cce' : '#655040';
    for (const dir of [-1,1]) {
      const len=dir>0 ? reach : back;
      for (let x=18;x<=len;x+=12) {
        const k=t-Math.floor(x/32);
        if (k<0 || k>13) continue;
        const h=Math.round((ice ? 32 : 20)*(1-k/14)*(1+.25*Math.sin(x*5)));
        const base=x*dir, y=Math.round(Math.sin(x)*3);
        // Uneven, outward-leaning facets break through the paving.
        for (let j=0;j<h;j++) {
          const left=base+Math.round(dir*j*.28);
          const w=Math.ceil((h-j)*6/h);
          rect(g,shade,left-w,y-j,w*2+1);
          rect(g,color,left-w+1,y-j,w);
          if (j>h*.55) rect(g,white,left-w,y-j,2);
        }
        rect(g,white,base-6,y,13);
        rect(g,color,base+dir*k,y-h-k-4,2,2);
      }
    }
  } else if (sub===C.CLS_DANCER) {
    for (const sign of [-1,1]) {
      let x=15+fade*6, y=-25+Math.round(sign*(x-53)*.54);
      for (let i=x+1;i<=reach;i++) {
        const h=-25+Math.round(sign*(i-53)*.54+Math.sin(i*.08+t*.2)*4);
        const w=Math.max(1,Math.floor((10-fade)*Math.sin(i*Math.PI/reach)));
        line(g,'#b61741',x,y-w/2,i,h-w/2,w);
        rect(g,color,i,Math.round(h)-w,w,w);
        if (t<10) rect(g,t<5 ? white : '#ffcc3d',i,Math.round(h)-1,2,2);
        if ((i+t)%7===0) rect(g,'#ffb439',i,Math.round(h)-t,2,3);
        x=i; y=h;
      }
    }
    if (t<8) star(g,53,-25,color,12-t);
  } else {
    for (const branch of [-1,0,1]) {
      let x=16, y=-22;
      for (let i=1;i<=14;i++) {
        const u=Math.round(16+(reach-16)*i/14);
        const v=-22+Math.round(Math.sin(i*12.7+t*.8)*4+branch*Math.sin(i*Math.PI/14)*12);
        if (i>fade && (branch===0 || t<9)) {
          line(g,'#474ccc',x-1,y-1,u-1,v-1,4);
          line(g,branch ? color : white,x,y,u,v,2);
        }
        x=u; y=v;
      }
    }
    star(g,reach,-22,color,Math.max(2,14-t));
  }
}
