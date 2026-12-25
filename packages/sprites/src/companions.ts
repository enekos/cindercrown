import * as C from '../../../shared/constants.ts';
import { steedOf } from '../../../shared/riding.ts';
import { menagerie as art } from './menagerie.ts';
import { rigTicks, type DepthView } from './motion.ts';
import { mountPose, type Rider } from './mount-motion.ts';
import { part, type Point } from './parts.ts';
import type { Ctx } from './pixels.ts';

// Bind points in the unscaled art. Each leg runs from its joint to the
// contact point on the sole, with the far legs a little higher in the lane.
const mounts = {
  [C.K_RAM]: {name:'ram', seat:17, floor:236, center:104, width:.245, height:.178, neck:[161,113],
    Hind:[64,157,49,234], Back:[80,166,83,227], Fore:[142,148,133,240], Front:[179,156,182,233]},
  [C.K_HOUND]: {name:'hound', seat:16, floor:232, center:112, width:.248, height:.171, neck:[163,106],
    Hind:[63,147,60,232], Back:[97,164,108,223], Fore:[145,139,145,240], Front:[181,158,179,231]},
  [C.K_TOAD]: {name:'toad', seat:14, floor:235, center:103, width:.235, height:.17, neck:[151,142],
    Hind:[67,161,56,232], Back:[96,203,96,221], Fore:[132,163,148,238], Front:[187,179,198,231]},
} as const;

function breath(g:Ctx, t:number, pulse:number, reach:number) {
  const length=(reach-28)*pulse;
  for (const [layer,color] of ['#9b2031','#ed4521','#ff9223','#ffdd55','#fff9bd'].entries()) {
    g.fillStyle=color;
    for (let i=0;i<20-layer;i++) {
      const u=i/20;
      const r=pulse*(2.5+u*6+Math.sin(i*1.6-t)*u)*(1-layer*.18);
      const y=-21-u*(2+3*Math.sin(i*.62-t*.85));
      g.beginPath();
      g.ellipse(28+u*length,y,r*1.38,r,-.13,0,Math.PI*2);
      g.fill();
      if (layer===2) g.fillRect(28+u*length,y+(i%2?-1:1)*(r*1.9+Math.sin(i+t)),1.6,1);
    }
  }
}

function tongue(g:Ctx,t:number,pulse:number,reach:number) {
  const length=(reach-26)*pulse;
  const tip=-14+2*Math.sin(t*.64);
  g.lineCap='round';
  for(const [k,color] of ['#652045','#ef4078','#ffb4bc'].entries()) {
    g.lineWidth=4.5-1.7*k;
    g.strokeStyle=g.fillStyle=color;
    g.beginPath();
    g.moveTo(24,-15);
    g.quadraticCurveTo(26+length*.5,-12+6*Math.sin(t*.64)-k*.6,26+length,tip-k*.45);
    g.stroke();
    g.beginPath();
    g.ellipse(26+length,tip-k*.48,5-k*1.45,3.8-k*1.38,-.3,0,Math.PI*2);
    g.fill();
  }
}

export function steed(g:Ctx, image:CanvasImageSource, kind:number, view:DepthView|undefined,
  rider:Rider, muzzle=false):number {
  const rig=mounts[kind as keyof typeof mounts];
  const {name,seat,floor,center,width,height,neck}=rig;
  const {phase,bob,pitch,weight,neck:nod,kick,lift,pulse,squash}=mountPose(kind,rider);
  const toad=name==='toad';
  const hound=name==='hound';
  const cycle=phase*Math.PI*2;
  const {stride,reach}=steedOf(kind);
  g.save();
  g.imageSmoothingEnabled=true;
  // Match the rider's single bilinear sample at final screen resolution.
  g.imageSmoothingQuality='low';
  g.translate(0,bob);
  if (view) {
    const key=`${name}${view.startsWith('up')?'Up':'Down'}` as const;
    const diagonal=view.endsWith('right');
    g.transform(diagonal ? .214 : .18,0,diagonal?-.028:0,.169,0,0);
    const pivot:Point=[130,243];
    if (muzzle) {
      part(g,image,art[`${name}Muzzle`],pivot,[0,0]);
    } else {
      for (const side of ['L','R'] as const) {
        const d=side==='L' ? -1 : 1;
        const depth=toad ? kick : d*Math.cos(cycle)*weight*(view.startsWith('up')?-1:1);
        const tuck=lift*17+(toad?0:Math.max(0,d*Math.sin(cycle))*weight*23);
        part(g,image,art[`${key}${side}`],pivot,[diagonal?depth*12:d*lift*9,depth*8-tuck-squash*4]);
      }
      part(g,image,art[key],pivot,[0,0]);
    }
  } else {
    g.save();
    g.scale(width,height);
    g.translate(-center,-floor);
    const anchor:Point=[center,floor-seat/height];
    function leg(which:'Hind'|'Back'|'Fore'|'Front') {
      const [x,y,fx,fy]=rig[which];
      const rear=which==='Hind' || which==='Back';
      const far=which==='Back' || which==='Front';
      let dx=0,dy=0;
      if (toad) {
        dx=(rear?-1:1)*kick*6;
        dy=lift*(rear?2.8:1.9)+Math.max(0,bob);
      } else {
        // The trot pairs opposite corners. The gallop brings each pair of
        // paws through together, with a slight lead on the near side.
        const offset=hound ? (rear?.5:0)+(far?.14:0) : rear===far ? 0 : .5;
        const u=(phase+offset)%1;
        const support=hound?.39:.55;
        const swing=Math.max(0,(u-support)/(1-support));
        const along=u<support ? .5-u/support : swing*swing*(3-2*swing)-.5;
        dx=along*stride*support*weight;
        dy=bob+Math.sin(swing*Math.PI)*weight*4.5+lift*3;
        if (rider.z) { dx=(rear?4:-5)*lift; dy=lift*5; }
      }
      const ox=fx-x,oy=fy-y;
      const tx=ox+dx/width,ty=oy-dy/height;
      const turn=Math.atan2(ty,tx)-Math.atan2(oy,ox);
      const stretch=Math.max(.65,Math.min(1.17,Math.hypot(tx,ty)/Math.hypot(ox,oy)));
      part(g,image,art[`${name}${which}`],[x,y],[x,y],turn,1,stretch);
    }
    leg('Back');
    leg('Front');
    part(g,image,art[`${name}Body`],anchor,anchor,pitch,1+squash*.015,1-squash*.025);
    leg('Hind');
    leg('Fore');
    const head:Point=[neck[0]-(neck[1]-anchor[1])*pitch,neck[1]+(neck[0]-center)*pitch];
    part(g,image,art[`${name}Head`],neck,head,pitch+nod);
    g.restore();
    const hero=rider.kind===C.K_HERO;
    if (pulse && hound) breath(g,rider.t,pulse,hero?reach:58);
    if (pulse && toad) tongue(g,rider.t,pulse,hero?reach:84);
  }
  g.restore();
  return seat-bob;
}

export function scuttle(g:Ctx,image:CanvasImageSource,t:number,flash:number,escape:boolean,vy=0) {
  const phase=2*Math.PI*t/(escape ? rigTicks.escape : rigTicks.scuttle);
  const bob=Math.cos(phase*2)*4-flash*3;
  g.save();
  g.imageSmoothingEnabled=true;
  g.scale(.135,.119);
  g.translate(-130,-234+bob);
  for (const side of ['L','R'] as const) {
    const d=side==='L'?-1:1;
    const claw:Point=[130+d*59,156];
    part(g,image,art[`pincer${side}`],claw,claw,d*(flash?-.32:.18*Math.sin(phase+d)));
    const leg:Point=[130+d*65,175];
    part(g,image,art[`feet${side}`],leg,[leg[0],leg[1]-bob*.6],
      .21*Math.sin(phase)*d+Math.sign(vy)*d*.1,1,1-.23*Math.max(0,d*Math.cos(phase)));
  }
  part(g,image,art.crab,[130,161],[130,161],.045*Math.sin(phase));
  g.restore();
}

export function familiar(g:Ctx,image:CanvasImageSource,t:number,id:number,tint:number,
  vy:number,burst:boolean,recoil:boolean,color:string) {
  const key=(['spark','sprite','owl'] as const)[tint];
  const clock=t*4*Math.PI/rigTicks.hover+id;
  const flap=Math.sin(clock);
  g.save();
  g.imageSmoothingEnabled=true;
  g.translate(0,-7+1.15*Math.sin(clock*.5));
  g.rotate(recoil?-.36:Math.sign(vy)*.11+.045*Math.cos(clock*.5));
  if (burst) {
    g.beginPath();
    g.arc(0,0,7+.35*Math.cos(clock),0,Math.PI*2);
    g.strokeStyle=color;
    g.lineWidth=.85;
    g.stroke();
  }
  g.scale(.107,recoil ? .069 : .088);
  g.translate(-130,-131);
  for (const side of ['L','R'] as const) {
    const d=side==='L'?-1:1;
    const root:Point=[130+d*32,127];
    part(g,image,art[`${key}${side}`],root,root,d*(burst?-.45:flap*.32),1,1-.11*flap);
  }
  part(g,image,art[key],[130,130],[130,130],.049*flap);
  g.restore();
}
