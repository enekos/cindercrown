import * as C from '../../../shared/constants.ts';
import { fill, path } from '../art/ink.ts';
import { costumeTexture } from './sheets.ts';
import { company } from './company.ts';
import { rivalArmor, rivalPose, rivalWeapon, skeleton } from './rivals.ts';
import { armament, buckler } from './armory.ts';
import type { Look } from './costumes.ts';
import { depthView, gait, guards, rigTicks, type Figure, type Pose } from './motion.ts';
import { boot, part, type Point } from './parts.ts';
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
function articulate(g:Ctx, image:CanvasImageSource, limb:Limb, root:Point, tip:Point,
  bend:number, width:number, fabric:string, rest:boolean, blend=1, roll?:number) {
  const [x,y,a,b,u,v]=limb.joint;
  const from:Point=[x,y], hinge:Point=[a,b], to:Point=[u,v];
  const upper=length(from,hinge), lower=length(hinge,to);
  const reach=Math.max(.01,length(root,tip));
  const cos=(upper*upper+reach*reach-lower*lower)/(2*upper*reach);
  const theta=angle(root,tip)+bend*Math.acos(Math.max(-1,Math.min(1,cos)));
  const amount=rest?0:blend;
  const mid=plus(root,(a-x)*(1-amount)+amount*upper*Math.cos(theta),
    (b-y)*(1-amount)+amount*upper*Math.sin(theta));
  g.beginPath();
  g.moveTo(...root);
  g.lineTo(...mid);
  g.lineTo(...tip);
  g.strokeStyle=fabric;
  g.lineJoin=g.lineCap='round';
  g.lineWidth=width;
  g.stroke();
  part(g,image,limb.upper,from,root,angle(root,mid)-angle(from,hinge));
  const rotation=angle(tip,mid)-angle(to,hinge);
  if (roll===undefined) part(g,image,limb.lower,to,tip,rotation);
  else boot(g,image,limb.lower,to,tip,rotation,roll);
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

// New costumes reuse a rig's arm and leg pivots. Register each front and
// back at its belt so a turn never pulls the torso away from the hips.
const costumes = {
  [C.QUAY]: { sheet:'regents', rig:rank.length+2, weapon:'raider', w:380, v:0, h:365, front:223, back:164, belt:272, scale:.51 },
  [C.OBSERVATORY]: { sheet:'regents', rig:rank.indexOf(C.K_HEXER), weapon:'ysh', w:380, v:365, h:395, front:224, back:157, belt:278, scale:.51 },
  [C.DUNES]: { sheet:'overlords', rig:rank.length+2, weapon:'orrik', w:384, v:0, h:379, front:222, back:174, belt:278, scale:.5 },
  [C.MINES]: { sheet:'overlords', rig:rank.length+3, weapon:'hald', w:384, v:379, h:363, front:217, back:172, belt:266, scale:.54 },
  [C.ABBEY]: { sheet:'overlords', rig:rank.length, weapon:'ysh', w:384, v:742, h:410, front:234, back:148, belt:301, scale:.45 },
} as const;

export function adversary(g:Ctx, image:CanvasImageSource, a:Figure, look:Look, p:Pose, mounted:boolean) {
  const boss=a.kind===C.K_BOSS;
  const fit=boss ? costumes[a.sub as keyof typeof costumes] : undefined;
  const costume=fit && costumeTexture(fit.sheet);
  if (fit && !costume) return false;
  const rig=skeleton[a.kind];
  if (rig) rivalPose(p,a);
  const model=company[fit?.rig ?? (boss ? rank.length+a.sub : rank.indexOf(rig ?? a.kind))];
  if (!model) return false;
  const {id,waist,collar,floor,top,limbs}=model;
  const unit=(floor-top)/(look.head+look.torso+look.leg);
  const [x,y,degrees,shift,drop,tilt]=p.key;
  const guard=a.st===C.ST_FREE;
  const walking=guard && p.moving && !mounted;
  const direction=depthView(a);
  const away=!!direction?.startsWith('up');
  const step=walking ? gait(a):undefined;
  const weight=step?.weight??0;
  const clock=2*Math.PI*(a.t+11*a.id)/rigTicks.guard;
  const breath=guard ? (2.2-1.6*weight)*Math.sin(clock) : 0;
  const swing=step ? step.swing*weight:0;
  const settle=guard ? a.stride?.settle??0 : 0;
  const lean=guard ? weight*.055+swing*.019+settle*.12 : tilt*rad*.82;
  const bob=step ? (3.4+4.5*step.support)*weight:0;
  const float=p.hover ? 3+.92*Math.sin(clock) : 0;
  const offset=guard ? 4*unit*settle : drop*unit;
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

  if (!away && !costume) {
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
    else if (step) {
      const {x:stride,lift}=side?step.front:step.rear;
      const span=(thin?.8:1)*unit/look.scale;
      const width=10+16*Math.abs(step.depth);
      const travel=waist[0]+d*width+stride*step.floorX*span;
      const depth=stride*step.floorY*span;
      foot=[u+(travel-u)*weight,v+(depth-lift*unit*.86)*weight];
    } else if (!guard) {
      const [stride,lift]=side ? p.front : p.rear;
      foot=plus(foot,(stride-d*Math.ceil(look.w*.54))*unit,-lift*unit);
    }
    articulate(g,image,limb,root,foot,-1,thin?7:heavy?29:19,look.legs,guard&&!walking&&!mounted,
      step?weight:1,step ? (side?step.front:step.rear).roll*weight*.82 : undefined);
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
      look.shade,guard&&!walking&&(near||thin)&&!blocking,step&&(near||thin)&&!blocking?weight:1);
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
    const tip=rig ? rivalWeapon(g,a) : armament(g,fit?.weapon ?? id,a.t,p.drawn);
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
  if (costume && fit) {
    const {w,v,h,front,back,belt,scale}=fit;
    g.save();
    g.translate(hip[0],hip[1]+breath);
    g.rotate(lean);
    g.scale(scale,scale);
    g.drawImage(costume,away?w:0,v,w,h,-(away?back:front),-belt,w,h);
    g.restore();
  } else part(g,image,away?model.back:model.body,waist,plus(hip,0,breath),lean);
  if (rig) {
    g.save();
    g.translate(...neck);
    g.rotate(lean);
    g.scale(unit,unit);
    rivalArmor(g,a,away);
    g.restore();
  }
  const near=off??arm(2);
  if (!away) drawSteel();
  if (!fit && (id==='shield'||id==='orrik') && !p.unarmed) {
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
