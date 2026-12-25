import * as C from '../../../shared/constants.ts';
import { menagerie as art } from './menagerie.ts';
import { rigTicks, type DepthView } from './motion.ts';
import { part, type Point } from './parts.ts';
import type { Ctx } from './pixels.ts';

const mounts = [
  {name:'ram', seat:13, floor:239, center:104, width:.207, height:.144, neck:[161,113]},
  {name:'hound', seat:12, floor:239, center:112, width:.206, height:.143, neck:[163,106]},
  {name:'toad', seat:11, floor:237, center:103, width:.194, height:.135, neck:[151,142]},
] as const;
const mountOf = (kind:number) => mounts[kind===C.K_RAM ? 0 : kind===C.K_HOUND ? 1 : 2];

function breath(g:Ctx, t:number, hero:boolean) {
  const pulse=hero ? (1+Math.cos((t-6)*Math.PI/4))*.5 : Math.max(0,1-Math.abs(t-C.FOE_HIT_TICK)/6);
  for (let i=0;i<16*pulse;i++) {
    const radius=Math.min(1,16*pulse-i)*(1.8+i*.18);
    const y=-18-Math.sin(i*.62+t*.47)*(1+i*.18)-i*.24;
    for (const [k,color] of ['#ad2932','#ff7a23','#ffe451','#fff7bc'].entries()) {
      g.beginPath();
      g.ellipse(25+i*2.35,y,radius*(1.9-k*.31),radius*(1-k*.26),-.1,0,Math.PI*2);
      g.fillStyle=color;
      g.fill();
    }
  }
}

function tongue(g:Ctx,t:number,hero:boolean) {
  const hit=hero ? 9 : C.FOE_HIT_TICK;
  const length=80*Math.max(0,t<hit ? t/hit : 1-(t-hit)/10);
  g.lineCap='round';
  for(const [k,color] of ['#652045','#ef4078','#ffb4bc'].entries()) {
    g.lineWidth=4-1.6*k;
    g.strokeStyle=color;
    g.beginPath();
    g.moveTo(20,-14);
    g.quadraticCurveTo(20+length*.5,-12+3*Math.sin(t*.64),14+length,-11);
    g.stroke();
  }
  g.fillStyle='#ff97af';
  g.beginPath();
  g.ellipse(14+length,-11,3,2,0,0,Math.PI*2);
  g.fill();
}

// Draw the same muzzle again in front of the boots on the approach.
// The saddle, hooves and reins all follow the rider's simulation tick.
export function steed(g:Ctx, image:CanvasImageSource, kind:number, view:DepthView|undefined,
  t:number, air:boolean, moving:boolean, attack:boolean, hero:boolean, muzzle=false):number {
  const {name,seat,floor,center,width,height,neck}=mountOf(kind);
  const toad=name==='toad';
  const cycle=t*Math.PI/(name==='ram' && attack ? 4 : 8);
  const bob=air ? -2 : moving ? (toad?1.92:1.04)*Math.cos(2*cycle) : .46*Math.sin(2*Math.PI*t/rigTicks.mount);
  g.save();
  g.imageSmoothingEnabled=true;
  g.imageSmoothingQuality='medium';
  g.translate(0,bob);
  if (view) {
    const key=`${name}${view.startsWith('up')?'Up':'Down'}` as const;
    const diagonal=view.endsWith('right');
    g.transform(diagonal ? .177 : .151,0,diagonal?-.024:0,.14,0,0);
    const pivot:Point=[130,243];
    if (muzzle) {
      part(g,image,art[`${name}Muzzle`],pivot,[0,0]);
    } else {
      for (const side of ['L','R'] as const) {
        const d=side==='L' ? -1 : 1;
        const depth=d*Math.cos(cycle)*(view.startsWith('up')?-1:1);
        const lift=air ? 16 : Math.max(0,d*Math.sin(cycle))*23;
        part(g,image,art[`${key}${side}`],pivot,[diagonal?depth*12:0,depth*8-lift-bob*3]);
      }
      part(g,image,art[key],pivot,[0,0]);
    }
  } else {
    g.save();
    g.scale(width,height);
    g.translate(-center,-floor);
    function leg(which:'Hind'|'Back'|'Fore'|'Front',x:number,dir:number) {
      const along=moving ? dir*Math.sin(cycle) : 0;
      const lift=air ? 18 : moving ? 16*Math.max(0,dir*Math.cos(cycle)) : 0;
      const joint:Point=[x,toad ? 174 : 160];
      const sy=1-(lift+bob/height)/(floor-joint[1]);
      part(g,image,art[`${name}${which}`],joint,joint,along*(toad ? .42 : .33),1,sy);
    }
    leg('Back',92,-1);
    leg('Front',185,1);
    part(g,image,art[`${name}Body`],[0,0],[0,0]);
    leg('Hind',63,1);
    leg('Fore',141,-1);
    const dip=attack && name==='ram' ? Math.min(1,t/4)*.65 : 0;
    part(g,image,art[`${name}Head`],neck,neck,dip+.035*Math.sin(moving ? cycle : 2*Math.PI*t/rigTicks.mount));
    g.restore();
    if (attack && name==='hound') breath(g,t,hero);
    if (attack && toad) tongue(g,t,hero);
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
