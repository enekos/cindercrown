import { fill, path } from '../art/ink.ts';
import { tile, thread as line } from './spell-art.ts';
import { DETAIL, INK, line as stroke, oval, rect, type Ctx } from './pixels.ts';
import { ELEMENT_COLORS } from './heroes.ts';
import { phaseOf, sample, spinOf } from './casting.ts';

const {round,cos,sin}=Math;
const ivory='#fff9ce';
const tau=2*Math.PI;

// Leaf, flame, fork and cut ice. The same small enamel inlays mark the
// spell boundary, the co-op sockets and the debris thrown off at impact.
const symbols=ELEMENT_COLORS.map((c,i)=>tile(27,27,13,13,g=>{
  if(i===0) {
    fill(g,'#388254',-9,7,-10,0,-6,-6,10,-11,8,2,2,8);
    fill(g,c,-9,4,-8,-1,-4,-6,9,-10,5,0,-3,6);
    path(g,ivory,-10,11,0,-1,8,-9);
    path(g,'#286246',-5,-3,-5,4,4,3);
  } else if(i===1) {
    fill(g,'#bb2932',-10,3,-7,-5,-5,-1,1,-12,6,-3,9,-6,10,4,6,9,-5,10);
    fill(g,c,-8,3,-5,1,1,-9,4,1,8,-2,7,5,3,9,-5,8);
    fill(g,'#ffb32f',-5,6,-4,2,-2,4,2,-5,5,5,1,9);
    fill(g,ivory,-2,7,1,1,3,6,1,9);
  } else if(i===2) {
    fill(g,'#6539ad',-2,-10,8,-10,2,-2,11,-2,-6,12,-2,2,-10,2);
    fill(g,c,-2,-10,7,-11,0,-1,9,-1,-6,12,0,1,-9,1);
    path(g,ivory,4,-10,-4,0,5,0,-4,9);
  } else {
    fill(g,'#3774bf',0,-12,9,0,0,12,-9,0);
    fill(g,c,0,-11,6,0,0,9,-6,0);
    fill(g,'#528fdd',0,-10,5,0,0,5);
    path(g,ivory,0,-10,-5,0,0,2,6,0);
    stroke(g,ivory,0,-9,0,9);
  }
}));

export function jewel(g:Ctx,x:number,y:number,element:number,lit:boolean) {
  g.save();
  g.translate(x,y);
  g.scale(1/DETAIL,1/DETAIL);
  oval(g,INK,0,0,18,18);
  for(const d of [-1,1]) {
    const c=lit ? d<0 ? '#fff1aa' : '#dd913d' : '#7b6282';
    path(g,c,-19,0,0,d*19,19,0);
    path(g,c,-16,0,0,d*16,16,0);
    stroke(g,c,-4,d*16,4,d*16);
    rect(g,lit ? ivory : c,d*16-1,-1,3,3);
  }
  if(lit) symbols[element](g,0,0,0,DETAIL);
  else fill(g,'#81678a',-3,0,0,-4,3,0,0,4);
  g.restore();
}

// Inked arcs taper to a point. Use a single pixel grid for all elements,
// including the depth-compressed ellipses on the road.
export function band(g:Ctx,c:string,r:number,ratio:number,start:number,span:number,parts:number) {
  for(let i=0;i<parts;i++) {
    const a=start+i*tau/parts;
    let x=cos(a)*r,y=sin(a)*r*ratio;
    for(let j=1;j<=6;j++) {
      const t=a+span*j/6;
      const u=cos(t)*r,v=sin(t)*r*ratio;
      if(j<5) line(g,INK,x,y+1,u,v+1);
      line(g,j===1 ? ivory : c,x,y,u,v);
      x=u;y=v;
    }
  }
}

export function burst(g:Ctx,mask:number,seed:number,t:number,radius:number) {
  const active=[];
  for(let i=0;i<4;i++) if(mask&(1<<i)) active.push(i);
  if(!active.length) return;
  const count=12+seed%7;
  for(let i=0;i<count;i++) {
    const roll=sample(seed,i*3);
    const age=t-Math.floor(roll*5);
    const life=14+Math.floor(7*sample(seed,i*3+1));
    if(age<0 || age>=life) continue;
    const f=age/life, lift=sample(seed,i*3+2);
    const a=phaseOf(seed)+(i+roll)*tau/count;
    const r=radius*(.38+.62*roll)*(1-(1-f)**2);
    const el=active[i%active.length];
    const x=round(r*cos(a)), y=round(.43*r*sin(a)-(11+35*lift)*4*f*(1-f));
    const dx=round((1-f)*cos(a)*9),dy=round((1-2*f)*6);
    const c=ELEMENT_COLORS[el];
    if(f<.8) {
      line(g,c+'bf',x-dx,y+dy,x,y,2);
      line(g,ivory,x-dx/2,y+dy/2,x,y);
    }
    if(i%3===0 && f<.72) symbols[el](g,x,y);
    else rect(g,f<.4 ? ivory : c,x,y,2,2);
  }
}

export function spiral(g:Ctx,seed:number,t:number,r:number,i:number) {
  const dir=spinOf(seed);
  const c=ELEMENT_COLORS[i];
  for(let j=0;j<2;j++) {
    const f=(t+Math.floor(sample(seed,i)*46)+j*23)%46;
    let x=0,y=0;
    for(let k=9;k>=0;k--) {
      const h=(f-k)/46;
      if(h<0) continue;
      const a=i*tau/4+phaseOf(seed)+dir*(h*4+t*.024);
      const u=round(r*(1-h)*cos(a)),v=round(r*(1-h)*.46*sin(a)-h*65);
      if(k<9 && f>k) line(g,k>4 ? c+'91' : c,x,y,u,v,k<3 ? 2 : 1);
      x=u;y=v;
    }
    if(f>4 && f<42) symbols[i](g,x,y);
    else rect(g,ivory,x,y,2,2);
  }
}
