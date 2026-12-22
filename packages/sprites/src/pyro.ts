import { rect, type Ctx } from './pixels.ts';

// Each tongue bends around the same centreline from its red edge to the
// white core. Callers control reach and timing independently of the art.
export function jets(g:Ctx, tick:number, hot:boolean, armed:boolean) {
  g.save();
  g.translate(0,-7);
  const height=hot ? 40 : armed ? 10 : 3;
  const light=g.createRadialGradient(0,-height*.35,0,0,-height*.35,height*.5+11);
  light.addColorStop(0,'#ffb530ab'); light.addColorStop(1,'#ff561000');
  g.fillStyle=light;
  g.fillRect(-34,-height-12,68,height+18);
  for (let i=-2;i<=2;i++) {
    const t=tick*.21+i*4;
    const h=height*(1-.14*Math.abs(i)+.08*Math.sin(t));
    const bend=Math.sin(t*.84)*h*.16;
    const tip=Math.sin(t*.67+1.6)*h*.18;
    const x=i*5;
    for(const [j,color] of ['#fb4015','#ff8d12','#ffe251','#ffffcd'].entries()) {
      const w=4.1-.94*j, y=-h*(1-j*.21);
      g.fillStyle=color;
      g.beginPath();
      g.moveTo(x-w,0);
      g.bezierCurveTo(x-w*1.35,y*.36,x+bend-w,y*.52,x+tip,y);
      g.bezierCurveTo(x+bend+.5*w,y*.66,x+w*1.4,y*.28,x+w,0);
      g.quadraticCurveTo(x,2,x-w,0);
      g.fill();
    }
    if (!armed) continue;
    for(let n=0;n<3;n++) {
      const p=((tick+11*n+3*i+32)%32)/32;
      rect(g,n===0?'#fff5b6':'#ffb931',x+Math.sin(t*.5+n)*8*p,-(h+11)*p,1-p*.6,2.4-p*1.8);
    }
  }
  g.restore();
}

// Hue rolls continuously from the hot heart of a blast towards soot.
// The small lobes keep their relative angles as each cloud expands.
const fireRamp = ['#23182d','#432538','#71383a','#ae3023','#ed4519','#ff8b16','#ffd342','#fff4a8','#fffef0'];
function heat(value:number) {
  return fireRamp[Math.min(8,Math.max(0,Math.floor(value)))];
}

export function plume(g:Ctx, x:number, y:number, age:number, radius:number) {
  g.save();
  g.translate(x,y);
  const opacity=g.globalAlpha;
  for(let i=0;i<9;i++) {
    const t=age*1.39-i%5*.083;
    if(t<=0 || t>=1) continue;
    const u=Math.sin(i*5)*radius*(.21+t*.75);
    const v=-radius*(.39+t*(1.3+i%3));
    const r=radius*(i%2?.54:.73)*Math.sin(Math.sqrt(t)*Math.PI);
    g.globalAlpha=opacity*Math.min(1,(1-t)*4);
    for(let j=0;j<4;j++) {
      const a=r*(1-j*.2);
      const ox=u+.16*j*r*Math.sin(i), oy=v+.11*j*r;
      g.fillStyle=heat(4.6-t*7+j*1.55);
      g.beginPath();
      g.arc(ox,oy,a*.87,0,7);
      for(let k=0;k<8;k++) {
        const angle=i+k*Math.PI/4+t*(i%2?-1:1);
        const size=a*(.21+.08*Math.sin(i+k*5)+.07*j);
        const cx=ox+a*.73*Math.cos(angle),cy=oy+a*.73*Math.sin(angle);
        g.moveTo(cx+size,cy);
        g.arc(cx,cy,size,0,7);
      }
      g.fill();
    }
  }
  g.globalAlpha=opacity;
  if(age<.55) {
    const r=radius*(.7+age*2.7);
    const flare=g.createRadialGradient(0,-radius*.4,0,0,-radius*.4,r);
    flare.addColorStop(0,'#fff9b8'); flare.addColorStop(.4,'#ffbf43bd'); flare.addColorStop(1,'#ff571800');
    g.globalAlpha=opacity*(1-age/.55);
    g.fillStyle=flare; g.fillRect(-r,-r-radius*.4,2*r,2*r);
  }
  for(let i=0;i<27;i++) {
    const t=age*(1.2+(i*3%7)*.09);
    if(t>=1) continue;
    const angle=Math.PI*(.04+(i*17%27)/29);
    const reach=radius*(.27+Math.sqrt(t)*(2+i%4*.28));
    g.globalAlpha=opacity*(1-t);
    g.strokeStyle=i%3?'#ffe766':'#fffdeb'; g.lineWidth=i%4===0?1.4:.75;
    const u=Math.cos(angle),v=-Math.sin(angle);
    const lift=radius*(1.1*t*t-.22),tail=radius*.48*(1-t);
    g.beginPath(); g.moveTo(u*reach,v*reach+lift);
    g.lineTo(u*(reach-tail),v*(reach-tail)+lift-t*tail); g.stroke();
  }
  g.restore();
}
