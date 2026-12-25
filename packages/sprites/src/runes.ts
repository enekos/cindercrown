import { INK, line, oval, pixels, rect, type Ctx } from './pixels.ts';
import { ELEMENT_COLORS } from './heroes.ts';
import { phaseOf, sample, spinOf } from './casting.ts';

const {round,cos,sin}=Math;
const ivory='#fff9ce';
const tau=2*Math.PI;

// Leaf, flame, fork and cut ice. The same small enamel inlays mark the
// spell boundary, the co-op sockets and the debris thrown off at impact.
const symbols=[
  `......gg.
   ...gggvg.
   ..ggvvvg.
   .gvvvvg..
   .gvvggg..
   .gvg.g...
   .gggg....
   g........`,
  `....g....
   ...gg....
   ..ggvg...
   .ggvvg.g.
   .gvvgggg.
   .gvvvvg..
   ..gwwg...
   ...gg....`,
  `....ggg..
   ...ggg...
   ..gwg....
   .ggggggg.
   ....gwg..
   ...ggg...
   ..gg.....
   .g.......`,
  `....g....
   ...gwg...
   ..gwgvg..
   .gwggvvg.
   ..ggvvg..
   ...gvg...
   ....g....
   ....g....`,
].map((art,i)=>pixels({g:ELEMENT_COLORS[i],w:ivory,v:['#4aa454','#ffce46','#6a51bd','#397fce'][i]},art));

export function jewel(g:Ctx,x:number,y:number,element:number,lit:boolean) {
  oval(g,INK,x,y,6,6);
  for(const d of [-1,1]) {
    const c=lit ? d<0 ? '#fff1aa' : '#dd913d' : '#7b6282';
    line(g,c,x-6,y,x,y+d*6);
    line(g,c,x+6,y,x,y+d*6);
  }
  if(lit) g.drawImage(symbols[element],x-4,y-4);
  else rect(g,'#81678a',x-1,y-1,3,3);
}

// Inked arcs taper to a point. Use a single pixel grid for all elements,
// including the depth-compressed ellipses on the road.
export function band(g:Ctx,c:string,r:number,ratio:number,start:number,span:number,parts:number) {
  for(let i=0;i<parts;i++) {
    const a=start+i*tau/parts;
    let x=round(cos(a)*r),y=round(sin(a)*r*ratio);
    for(let j=1;j<=6;j++) {
      const t=a+span*j/6;
      const u=round(cos(t)*r),v=round(sin(t)*r*ratio);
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
    if(i%3===0 && f<.72) g.drawImage(symbols[el],x-4,y-4);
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
    if(f>4 && f<42) g.drawImage(symbols[i],x-4,y-4);
    else rect(g,ivory,x,y,2,2);
  }
}
