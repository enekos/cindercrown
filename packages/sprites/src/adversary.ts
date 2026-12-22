import * as C from '../../../shared/constants.ts';
import { fill, path } from '../art/ink.ts';
import { company } from './company.ts';
import { armament, buckler } from './armory.ts';
import type { Look } from './costumes.ts';
import { depthView, guards, rigTicks, strideTicks, type Figure, type Pose } from './motion.ts';
import { part, type Point } from './parts.ts';
import { trail } from './trails.ts';
import type { Ctx } from './pixels.ts';

const rank = [C.K_HUSK,C.K_RAIDER,C.K_BRUTE,C.K_ARCHER,C.K_SHIELD,C.K_HEXER,C.K_BOMBER];
const rad=Math.PI/180;
type Limb = typeof company[number]['limbs'][number];

function plus(a:Point,x:number,y:number):Point {return [a[0]+x,a[1]+y];}
function angle(a:Point,b:Point) {return Math.atan2(b[1]-a[1],b[0]-a[0]);}
function length(a:Point,b:Point) {return Math.hypot(b[0]-a[0],b[1]-a[1]);}

// Solve against the painted proportions. Bias planted knees and bent
// elbows to the same side of the joint throughout a stride.
function articulate(g:Ctx, image:HTMLImageElement, limb:Limb, root:Point, tip:Point,
  bend:number, width:number, fabric:string, rest:boolean) {
  const [x,y,a,b,u,v]=limb.joint;
  const from:Point=[x,y], hinge:Point=[a,b], to:Point=[u,v];
  const upper=length(from,hinge), lower=length(hinge,to);
  const reach=Math.max(.01,length(root,tip));
  const cos=(upper*upper+reach*reach-lower*lower)/(2*upper*reach);
  const theta=angle(root,tip)+bend*Math.acos(Math.max(-1,Math.min(1,cos)));
  const mid=rest ? plus(root,a-x,b-y) : plus(root,upper*Math.cos(theta),upper*Math.sin(theta));
  g.beginPath();
  g.moveTo(...root);
  g.lineTo(...mid);
  g.lineTo(...tip);
  g.strokeStyle=fabric;
  g.lineJoin=g.lineCap='round';
  g.lineWidth=width;
  g.stroke();
  part(g,image,limb.upper,from,root,angle(root,mid)-angle(from,hinge));
  part(g,image,limb.lower,to,tip,angle(tip,mid)-angle(to,hinge));
}

// The front-view painting hides fabric under the near elbow. Continue
// those folds behind the independent arm and thigh so a lunge cannot
// separate the visible hem from the shoulder.
function mantle(g:Ctx, id:typeof company[number]['id']) {
  if (id==='ember') {
    fill(g,'#25131f',95,77,132,107,99,172,54,211,45,190,20,207,48,141);
    fill(g,'#601e25',95,79,115,128,95,170,56,201,57,177,22,203);
    fill(g,'#822622',92,87,87,129,36,186);
    path(g,'#9b3327',82,134,74,158,49,185);
  } else if (id==='archer') {
    fill(g,'#172322',95,96,132,146,78,188,47,181,54,151);
    fill(g,'#36432a',98,107,106,131,55,176);
  } else if (id==='hexer') {
    fill(g,'#261930',93,87,142,145,86,195,40,192,60,146);
    fill(g,'#412040',104,94,85,157,48,185);
  }
}

export function adversary(g:Ctx, image:HTMLImageElement, a:Figure, look:Look, p:Pose, mounted:boolean) {
  const boss=a.kind===C.K_BOSS;
  const model=company[boss ? rank.length+a.sub : rank.indexOf(a.kind)];
  if (!model) return false;
  const {id,waist,collar,floor,top,limbs}=model;
  const unit=(floor-top)/(look.head+look.torso+look.leg);
  const [x,y,degrees,shift,drop,tilt]=p.key;
  const guard=a.st===C.ST_FREE;
  const walking=guard && p.moving && !mounted;
  const direction=depthView(a);
  const away=!!direction?.startsWith('up');
  const straight=direction==='down'||direction==='up';
  const cycle=walking ? 2*Math.PI*a.t/strideTicks(a,!!a.run) : 0;
  const clock=walking ? cycle : 2*Math.PI*(a.t+11*a.id)/rigTicks.guard;
  const breath=guard ? (walking ? .75 : 2.2)*Math.sin(clock) : 0;
  const swing=walking ? Math.cos(cycle) : 0;
  const lean=guard ? (walking ? .065 : 0) : tilt*rad*.82;
  const bob=walking ? 3*Math.cos(2*cycle) : 0;
  const float=p.hover ? 3+.92*Math.sin(clock) : 0;
  const offset=guard ? 0 : drop*unit;
  const hip=plus(waist,guard?0:shift*unit,offset+bob+(mounted?21:0));
  const follow=([u,v]:Point):Point=>plus(hip,
    (u-waist[0])*Math.cos(lean)-(v-waist[1])*Math.sin(lean),
    (v-waist[1])*Math.cos(lean)+(u-waist[0])*Math.sin(lean)+breath);
  const neck=follow(collar);
  const heavy=id==='brute'||id==='hald'||id==='orrik';
  const thin=id==='husk';

  g.save();
  g.imageSmoothingEnabled=true;
  g.scale(look.scale/unit,look.scale/unit);
  if (p.turn) {
    const center=(floor-top)*.43;
    const restHeight=(heavy?65:thin?35:48);
    const sink=a.z>0 ? 0 : (center-restHeight)*Math.abs(Math.sin(p.turn*rad));
    g.translate(0,sink-center);
    g.rotate(p.turn*rad);
    g.translate(0,center);
  }
  g.translate(-waist[0],-floor-float*unit);

  if (!away) {
    g.save();
    g.translate(hip[0],hip[1]+breath);
    g.rotate(lean);
    g.translate(-waist[0],-waist[1]);
    mantle(g,id);
    g.restore();
  }

  function leg(side:0|1) {
    const limb=limbs[side];
    const [x,y,,,u,v]=limb.joint;
    const root=plus(hip,x-waist[0],y-waist[1]);
    const d=side ? 1 : -1;
    let foot:Point=[u,v];
    if (mounted) foot=plus(hip,d*36,59);
    else if (walking) {
      const travel=d*swing;
      const up=Math.max(0,d*Math.sin(cycle));
      const stride=straight ? d*27 : d*22+travel*(direction?24:48);
      const depth=direction ? travel*(away?-1:1)*(straight?18:11) : 0;
      foot=[waist[0]+stride,v+depth-26*up*up];
    } else if (!guard) {
      const [stride,lift]=side ? p.front : p.rear;
      foot=plus(foot,(stride-d*Math.ceil(look.w*.54))*unit,-lift*unit);
    }
    articulate(g,image,limb,root,foot,-1,thin?7:heavy?29:19,look.legs,guard&&!walking&&!mounted);
  }
  leg(1);
  leg(0);

  const blocking=a.buf && (id==='shield'||id==='orrik') && (guard || a.st===C.ST_WINDUP);
  function arm(side:2|3) {
    const near=side===2;
    const limb=limbs[side];
    const [sx,sy,,,gx,gy]=limb.joint;
    const shoulder=follow([sx,sy]);
    let hand=follow([gx,gy]);
    if (guard) {
      const reach=near ? swing : -swing;
      const lift=!near && !thin ? 13 : 0;
      hand=plus(hand,reach*18,-lift-Math.abs(reach)*5);
    } else {
      const [dx,dy]=near ? p.off : [x,y];
      hand=plus(neck,dx*unit,dy*unit);
    }
    if (blocking && near) hand=plus(neck,unit*8,unit*6);
    articulate(g,image,limb,shoulder,hand,1,thin?6:heavy?25:14,
      look.shade,guard&&!walking&&(near||thin)&&!blocking);
    return hand;
  }
  const main=arm(3);
  const off=away ? arm(2) : undefined;
  const drawSteel=()=>{
    if (p.unarmed) return;
    const turn=guard ? guards[look.weapon][2]+Math.sin(clock)*1.3+swing*5 : degrees;
    g.save();
    g.translate(...main);
    g.rotate(turn*rad);
    g.scale(unit,unit);
    const tip=armament(g,id,a.t,p.drawn);
    g.restore();
    if (p.trail) {
      g.save();
      g.translate(...neck);
      g.scale(unit,unit);
      trail(g,p,a.t,tip,look.trim);
      g.restore();
    }
  };
  if (away) drawSteel();
  part(g,image,away?model.back:model.body,waist,plus(hip,0,breath),lean);
  const near=off??arm(2);
  if (!away) drawSteel();
  if ((id==='shield'||id==='orrik') && !p.unarmed) {
    g.save();
    g.translate(...near);
    g.rotate(blocking?-.14:lean*.6);
    g.scale(unit,unit);
    buckler(g,boss);
    g.restore();
  }

  if (a.st===C.ST_CAST) {
    g.save();
    g.translate(...main);
    g.scale(unit,unit);
    g.globalAlpha*=Math.max(0,Math.min(1,p.charge));
    for(let i=0;i<3;i++) {
      g.rotate(.22*a.t+i*.8);
      g.strokeStyle=i===0?'#fffbd7':look.trim;
      g.lineWidth=.55;
      g.beginPath();
      g.ellipse(0,0,5+i*3,3+i,0,0,Math.PI*2);
      g.stroke();
    }
    g.restore();
  }
  g.restore();
  return true;
}
