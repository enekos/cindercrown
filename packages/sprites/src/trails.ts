import type { Cut } from '../art/combos.ts';
import { DETAIL, rect, type Ctx } from './pixels.ts';
import { blit, spin } from './sheets.ts';
import type { Pose } from './motion.ts';

const rad = Math.PI / 180;

// Taper both rays to a single texture pixel. Missile art already draws
// in texture space, while spell and weapon pivots are in world units.
export function glint(g: Ctx, x: number, y: number, color: string, radius: number, density = DETAIL): void {
  const r=Math.max(2,Math.round(radius*density));
  const arm=Math.round(r*.62), core=Math.min(6,Math.round(r*.32));
  g.save();
  g.translate(Math.round(x*density)/density,Math.round(y*density)/density);
  g.scale(1/density,1/density);
  rect(g,color,-r,0,2*r+1);
  rect(g,color,0,-r,1,2*r+1);
  rect(g,color,-arm,-1,2*arm+1,3);
  rect(g,color,-1,-arm,3,2*arm+1);
  for(let i=-core;i<=core;i++) {
    const w=core-Math.abs(i);
    rect(g,color,-w-1,i,2*w+3);
    rect(g,'#fffde7',-w,i,2*w+1);
  }
  rect(g,'#ffffff',0,-arm,1,2*arm+1);
  g.restore();
}

// Sample a tapered stroke at the same density as the assembled figure.
// The reflected edge is narrower than the coloured wake, leaving the
// weapon, fingers and face visible through even a large overhead arc.
function ribbon(g:Ctx, radius:number, start:number, end:number, width:number, color:string, mid:string) {
  const count=Math.max(2,Math.ceil(Math.abs(end-start)*radius));
  function edge(from:number, to:number, inset:number, span:number, tint:string, alpha:number) {
    g.save();
    g.fillStyle=tint;
    g.globalAlpha*=alpha;
    g.beginPath();
    for (const outer of [true,false]) {
      for (let i=0;i<=count;i++) {
        const f=outer ? i/count : 1-i/count;
        const t=from+(to-from)*f;
        const a=start+(end-start)*t;
        const w=Math.sin(f*2.35)*span*width;
        const r=radius+inset*width-(outer ? 0 : w)-width*.36*(1-t);
        g.lineTo(r*Math.cos(a),r*Math.sin(a));
      }
    }
    g.closePath();
    g.fill();
    g.restore();
  }
  edge(0,1,0,1.22,mid,.39);
  edge(.08,1,.04,.86,color,.86);
  edge(.26,1,.045,.30,'#ffffe9',.98);
  edge(.12,.59,.32,.073,color,.8);
  edge(.61,.92,.3,.085,'#fffbea',.93);
  edge(.3,.85,-1.23,.09,color,.82);
  for (let i=0;i<7;i++) {
    const a=start+(end-start)*(.27+.099*i);
    const r=radius+width*(i%2 ? .54 : -1.4);
    rect(g,i%2 ? '#fffff4' : color,r*Math.cos(a),r*Math.sin(a),.8,.8);
  }
}

function thrust(g:Ctx,tip:number,color:string,power:number) {
  g.save();
  g.globalAlpha*=power;
  for (const d of [-1,1]) {
    const sheen=g.createLinearGradient(tip-27,0,tip+2,0);
    sheen.addColorStop(0,'transparent');
    sheen.addColorStop(.7,color);
    sheen.addColorStop(1,'#ffffeb');
    g.fillStyle=sheen;
    g.beginPath();
    g.moveTo(tip-28,d*5);
    g.lineTo(tip-10,d*6);
    g.lineTo(tip+3,0);
    g.lineTo(tip-9,d*3.5);
    g.fill();
    rect(g,color,tip-19,d*7,8,.45);
    rect(g,'#ffffec',tip-12,d*4.8,6,.45);
  }
  glint(g,tip+2,0,color,4);
  g.restore();
}

export function strikeLight(g:Ctx,cut:Cut,n:number,color:string,mid:string) {
  if (n<3 || n>6) return;
  g.save();
  g.globalAlpha*=[.48,1,.83,.44][n-3];
  if (cut==='thrust') {
    thrust(g,[21,33,36,39][n-3],color,1);
  } else {
    g.translate(-3,-2);
    const start=[-2.27,-2.61,-1.38,-.24][n-3];
    const end=[-1.11,.16,.99,1.19][n-3];
    ribbon(g,32,start,end,[3,7,5,2][n-3],color,mid);
    if (cut==='cross') ribbon(g,33,2.4,-.54,4,color,mid);
    if (cut==='bolt' || cut==='frost') {
      for (let i=0;i<5;i++) {
        const a=end-i*.19;
        const r=34+i%3*3;
        glint(g,r*Math.cos(a),r*Math.sin(a),color,i===0?4:1.6);
      }
    }
  }
  g.restore();
}

/** Draw at the same hand pivot and native resolution as the weapon. */
export function trail(g: Ctx, pose: Pose, tick: number, tip: number, color: string): void {
  if (!pose.trail) return;
  const [x, y, angle] = pose.key;
  g.save();
  if (pose.trail === 'spin') {
    blit(g, spin, tick - 6, 0, 6);
  } else if (pose.trail === 'pierce') {
    g.translate(x, y);
    g.rotate(angle * rad);
    thrust(g,tip,color,pose.power);
  } else if (pose.trail === 'hex') {
    glint(g, x + Math.round(tip * Math.cos(angle * rad)), y + Math.round(tip * Math.sin(angle * rad)), color, 7);
  } else {
    g.translate(x,y);
    g.globalAlpha*=pose.power;
    ribbon(g,tip+1,pose.arc*rad,angle*rad,Math.min(5,tip*.22),color,color);
  }
  g.restore();
}
