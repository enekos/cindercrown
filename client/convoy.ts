import { district } from './districts.ts';
import { decoration, detail, fixtures, wheel } from '@cindercrown/sprites';
import * as C from '../shared/constants.ts';
import * as Ops from '../shared/sorties.ts';
import type { Actor, Item } from '../shared/types.ts';
import { pips } from './kit.ts';
import { INK, oval, pixels, rect, line, type Ctx } from '@cindercrown/sprites/pixels';
import type { RoadCamera } from './camera.ts';

const steel = {
  k:INK, d:'#34223f', m:'#59516a', s:'#92869a', S:'#e6c6b0', w:'#fff4c4',
  b:'#804134',g:'#ed8e2e',G:'#ffce53',r:'#971d3a',R:'#ee4430',h:'#ff9853',
  v:'#22404f',t:'#287b89',a:'#58c3bc',A:'#a5fbec',p:'#ef9474',
};
const hull=pixels(steel,`
  .kkkkkk
  krRRRgk....................kkkkkk
  .krRRgk.................kkkAAwatmk
  .krRRgGk...............kAAwAtvtvtmk
  ..krRRgk..............kwwAtvvtvvtmk
  ..krRrgGkkkkkkkkkkkkkkAAatvvtvvvmkk
  ..kggGgGgggGGGGGGGGGggggGGGGgggggggkkkk
  kkhhRRRRRRRRRhhhhhhhhRRRRRRRrrRRRRRhhGGgk
  .krRRRrrrrRRRRrrrrrRRRrrrkkRRRrrRrRrrrGgGk
  ..kkkrrrrrrrkkkkkkkrrrrrkwGkrrrrrrrkrkgbgk
  .....kkkkkkkgbbbbbbgkkrrrkGkrrkwkwkwkkgbbk
  ...........kgGggGGGGggkrrrkrrrkwkwkkkbgkk
  ..........kbbggggggbbbbkkbbbrrrkkkbbbkkk
  .........krRRRRRRRrrrkkkddddddddkkkkk
  ........krRRrrrkkkkkk..kkkkkkkkk
  .......krrrkkkk
  ........kkk`);
const gun=pixels(steel,`
  ....kkk......kkk
  ...ksSmkkkkkksmk
  ...kmmSSSSSSSmsk
  ...kmmssmsmsmmdk
  ....kkgGGGGggkk
  ...kkmssssssmmkk
  ..kssmmsmmsmmsmsk
  .kmmsmmdkddkdmmmsk
  .kmmmmdkgGGgkdmmdk
  kdmmdmdkgwwgkdmmmdk
  kdddmdmdkggkdmddddk
  krrRRRrrrkkrrRRRrrk
  kkkkkkkkkkkkkkkkkkk`);
const crate=pixels(steel,`
  .kkkkkkkkkkkkk
  kGGGGggggggGGgk
  kgbbbbbbbbbbgGk
  kgGbrrrrrrbgGgk
  kggbgGGGGGgbbgk
  kgGbgGwwGGgbbgk
  kggbgGGwGGgbbgk
  kggbggGGgggbbgk
  kgGbrbbbbbrgGgk
  kgGGGggggggGggk
  .kkkkkkkkkkkkk`);
const pilot=pixels(steel,`
  ...rrRRrr
  ..rRhRRrrr
  .rrgGGggggb
  .kgkwwtkwtk
  .kkkAatkatk
  .kppkkppkk
  ..kgpwwwpk
  ..krrpppk`);

function smoke(g:Ctx,x:number,y:number,t:number) {
  for (let i=0;i<5;i++) {
    const k=(i*5+t)%25;
    const r=1+(k>>2), u=x-(k>>1), v=y-k;
    g.globalAlpha=(25-k)/27;
    oval(g,'#504459',u,v,r+1,r);
    oval(g,'#bf9887',u+1,v-1,r,r-1);
  }
  g.globalAlpha=1;
}

export function magpie(g:Ctx,t:number) {
  g.save();
  g.translate(0,1.5*Math.sin(t*.2));
  for (let i=0;i<2;i++) {
    const x=-39+((t+i*6)%12);
    rect(g,'#e3323288',x-5,-3+i*5,9,2/3);
    rect(g,'#e33232',x,-3+i*5-1/3,14,4/3);
    rect(g,'#ffb83c',x+6,-3+i*5,11,2/3);
  }
  if (decoration(g,'magpie',-27,-16,54,32)) {
    decoration(g,'pip',-4,-11,9,9);
    const reach=11*Math.cos(t*.61);
    // Blades and spinner on the same texel grid as the painted airframe.
    const span=Math.round(Math.abs(reach)*3)/3;
    rect(g,'#c8d3ea33',22+1/3,-13,4/3,22);
    rect(g,steel.k,22,-2-span-1/3,2,span*2+2/3);
    rect(g,steel.s,22+1/3,-2-span,4/3,span*2);
    rect(g,steel.w,22+1/3,-2-span,1/3,span*2);
    for (let v=-5;v<=5;v++) {
      const w=Math.round(Math.sqrt(30-v*v));
      rect(g,steel.k,23-1/3,-2+v/3,(w+1)/3+1/3,1/3);
      if (Math.abs(v)<5) rect(g,v<-1?steel.w:v<2?steel.G:steel.g,23,-2+v/3,w/3,1/3);
    }
    g.restore();
    return;
  }
  detail(g, hull,-22,-9);
  detail(g, pilot,0,-13);
  for (let i=0;i<15;i++) {
    const bob=Math.round(Math.sin(i*.55+t*.33)*2);
    rect(g,i%6===0?steel.G:steel.R,1-i,-7+bob,2,2);
  }
  for(const s of [-1,1]) {
    const y=s*Math.round(10*Math.cos(t*1.1));
    line(g,steel.s,20,-1,22,y-1,2);
    rect(g,steel.w,22,y-1,1,2);
    line(g,steel.b,4,0,-9,12*s,4);
    line(g,steel.g,4,-1,-9,12*s-1,3);
    line(g,steel.G,4,0,-9,12*s);
    rect(g,steel.R,-10,12*s,6,2);
  }
  oval(g,steel.G,21,-1,2,2);
  rect(g,steel.w,22,-2);
  g.restore();
}

export function crawler(g:Ctx,a:Actor) {
  const t=a.t, mortar=a.sub===C.PROP_MORTAR;
  g.save();
  g.scale(a.face,1);
  if (!a.hp) {
    for(let i=0;i<12;i++){
      const x=Math.round(Math.cos(i*13)*t*1.2);
      const y=Math.round(-13-Math.sin(t*.09)*(21+i*2));
      rect(g,i%2 ? steel.m : steel.g,x,y,4,3);
      rect(g,steel.S,x,y,2);
    }
    g.restore();
    return;
  }
  const bounce=a.vx ? Math.sin(t*.42)*.55 : 0;
  if (mortar) {
    const shot=Ops.GUN_TICKS.find(n=>t>=n-24 && t<n+12);
    const age=shot===undefined ? 99 : t-shot;
    const kick=age>=0 && age<8 ? 2*(1-age/8)**2:0;
    if (district(g,'mortar',-26-kick,-39+bounce+kick,52,40)) {
      if(age<10) {
        const radius=age<0 ? 6+1.6*Math.cos(t*.55):18-age*1.6;
        const x=17-kick+Math.max(0,age)*.5,y=-36+kick-Math.max(0,age);
        const flare=g.createRadialGradient(x,y,0,x,y,radius);
        flare.addColorStop(0,'#fffde4'); flare.addColorStop(.4,'#ffb534'); flare.addColorStop(1,'#ff531500');
        g.fillStyle=flare;g.fillRect(x-radius,y-radius,2*radius,2*radius);
      }
      if(a.hp<3) smoke(g,-11,-29,t+9);
      pips(g,a.hp,a.maxHp,3);
      g.restore();
      return;
    }
  }
  if (!mortar && decoration(g,'cart',-27,-40+bounce,54,41)) {
    pips(g,a.hp,a.maxHp,3);
    g.restore();
    return;
  }
  g.fillStyle=INK;
  g.beginPath(); g.roundRect(-26,-13,52,14,7); g.fill();
  g.strokeStyle=steel.s; g.lineWidth=.65; g.stroke();
  g.imageSmoothingEnabled=true;
  for(let i=-2;i<=2;i++) {
    g.save();
    g.translate(i*9,-6);
    if (a.vx) g.rotate(t*.19);
    g.drawImage(wheel,-4.6,-4.6,9.2,9.2);
    g.restore();
  }
  const motion=a.vx ? t%4 : 0;
  for(let i=-4;i<=5;i++) {
    const x=i*4-motion;
    rect(g,steel.m,x,-1.7,3.3,1.8);
    rect(g,steel.s,x,-1.7,2.4,.65);
  }
  g.translate(0,bounce);
  smoke(g,-19,-21,t);
  rect(g,INK,-20,-22,6,10);
  rect(g,steel.s,-19,-22,4,8);
  rect(g,INK,-23,-15,47,7);
  rect(g,steel.b,-22,-14,45,5);
  rect(g,steel.G,-22,-14,45,1);
  rect(g,steel.d,-18,-20,36,9);
  rect(g,steel.R,-17,-19,34,6);
  rect(g,steel.h,-16,-19,32);
  for(let i=-2;i<=2;i++) rect(g,steel.G,7*i-1,-16,2,2);
  rect(g,steel.G,20,-15,3,3);
  if(mortar) {
    const shot=Ops.GUN_TICKS.find(n=>t>=n-24 && t<n+12);
    const age=shot===undefined ? 99 : t-shot;
    g.save();
    g.translate(3,-23);
    if(age>=0 && age<6) g.translate(-3,2);
    g.save();
    g.rotate(-.53);
    rect(g,INK,0,-5,25,11);
    for (const [j,c] of [steel.s,steel.S,steel.m,steel.m,steel.d,steel.b,steel.d,steel.s].entries())
      rect(g,c,1,j-4,22);
    for (const x of [6,12,19]) {
      rect(g,INK,x,-6,3,13); rect(g,steel.g,x+.3,-5,2,10); rect(g,steel.G,x+.3,-5,2,2);
    }
    g.fillStyle=INK; g.beginPath(); g.ellipse(24,0,4,7,0,0,7); g.fill();
    g.strokeStyle=steel.g; g.lineWidth=1.1; g.stroke();
    if(age<0) {
      g.fillStyle=steel.G; g.globalAlpha=.6+.35*Math.cos(age*.58);
      g.beginPath(); g.ellipse(24,0,2.6,5,0,0,7); g.fill();
    }
    g.restore();
    if (age>=0 && age<10) {
      oval(g,steel.R,25+age,-10-age,10-age,10-age);
      oval(g,steel.w,25+age,-10-age,7-(age>>1),7-(age>>1));
    }
    g.restore();
    detail(g, gun,-12,-30);
    if(a.hp<3) smoke(g,-4,-27,t+9);
  } else {
    detail(g, crate,-16,-29);
    detail(g, crate,-1,-29);
    detail(g, crate,-8,-39);
    rect(g,steel.G,-7,-37,13,2);
  }
  pips(g,a.hp,a.maxHp,3);
  g.restore();
}

// The moving shell and the stationary landing mark share a destination.
// Keep the arc in world space until after interpolating both lane and height.
export function airDrop(g:Ctx,it:Item,cam:number,lens:RoadCamera) {
  const f=it.t/(it.a ? Ops.AIR_TIME : Ops.SHELL_TIME);
  const lane=it.y+it.vz*f;
  const x=lens.x(it.x-cam+it.vx*f,lane);
  const y=lens.y(lane)-it.z*f;
  const dx=lens.x(it.x-cam,it.y), dy=lens.y(it.y);
  g.save();
  g.translate(dx,dy);
  const radius=(it.a?16:56)*lens.width(it.y);
  g.lineWidth=1.15; g.strokeStyle=it.a?steel.G:steel.A;
  for(let i=0;i<20;i++){
    const a=it.t*.06+i*Math.PI/10;
    g.beginPath();g.ellipse(0,0,radius,radius*.45,0,a,a+.18);g.stroke();
  }
  g.restore();
  g.save();
  g.translate(x,y);
  if (it.a) {
    const drift=5*Math.sin(it.t*.12)*f;
    g.save();
    g.rotate(drift*.025);
    const painted=district(g,'parachute',-18,-43,36,44);
    g.restore();
    if (painted) {
      if (it.a===C.IT_FLASK) rect(g,steel.A,-1,-8,3,6);
      g.restore();
      return;
    }
    g.strokeStyle=steel.S; g.lineWidth=.55;
    for(const i of [-1,0,1]) {
      g.beginPath();g.moveTo(i*4,-6);g.lineTo(i*16+drift,-18);g.stroke();
    }
    g.save();
    g.translate(drift,-18);
    g.strokeStyle=INK;g.lineWidth=.8;
    const silk=new Path2D('M-18 1 C-17 -20 17 -20 18 1 Q13 -4 7 0 Q0 -4 -7 0 Q-13 -4 -18 1Z');
    g.fillStyle=steel.R;g.fill(silk);g.stroke(silk);
    g.fillStyle=steel.G;g.fill(new Path2D('M-7 0 Q-6 -14 0 -15 Q6 -14 7 0 Q0 -4 -7 0'));
    g.fillStyle=steel.h;g.fill(new Path2D('M-17 -3 Q-12 -14 -2 -14 Q-9 -10 -10 -4Z'));
    g.fillStyle=steel.w;g.fill(new Path2D('M-5 -6 Q-3 -14 0 -14 L-2 -7Z'));
    g.restore();
    if (!district(g,'crates',-8,-13,16,14)) g.drawImage(fixtures[C.PROP_CRATE],-7,-12,14,13);
    if (it.a===C.IT_FLASK) rect(g,steel.A,-1,-8,3,6);
  } else {
    for(let j=1;j<8;j++) rect(g,j%2 ? steel.G : steel.R,Math.round(it.vx*j/30),-j*3,3,5);
    oval(g,INK,0,-4,5,7);
    oval(g,steel.t,0,-5,4,5);
    rect(g,steel.w,-3,-7,2,5);
    rect(g,steel.G,-4,-4,9,2);
  }
  g.restore();
}
