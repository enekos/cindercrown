import * as C from '../../../shared/constants.ts';
import { decoration } from './parts.ts';
import { equipment } from './treasure.ts';
import type { Ctx } from './pixels.ts';
import type { Figure, Pose } from './motion.ts';

// Each kit is attached to the collar and grip of a painted skeleton.
// These aliases also supply an intact silhouette if the atlas is unavailable.
export const skeleton:Record<number,number>={
  [C.K_KEGKICKER]:C.K_BOMBER, [C.K_RIMECALLER]:C.K_HEXER,
  [C.K_BINDER]:C.K_RAIDER, [C.K_IRONBACK]:C.K_BRUTE,
};

const ink='#170f21', gold='#ffc45c', ivory='#fff3c3';
function polygon(g:Ctx, color:string, ...points:number[]) {
  g.fillStyle=color;
  g.beginPath();
  g.moveTo(points[0],points[1]);
  for(let i=2;i<points.length;i+=2) g.lineTo(points[i],points[i+1]);
  g.closePath();
  g.fill();
}

function facet(g:Ctx,x:number,y:number,h:number,w:number) {
  polygon(g,'#11223e',x,y-h-1,x+w+1,y-2,x,y+2,x-w-1,y-2);
  polygon(g,'#4186cf',x,y-h,x+w,y-2,x,y+1,x-w,y-2);
  polygon(g,'#83fbff',x,y-h,x+w,y-2,x,y);
  polygon(g,'#f7ffff',x,y-h,x+.6,y-3,x-1,y-2);
}

export function rivalArmor(g:Ctx,a:Figure,away:boolean) {
  const shape=(c:string,...p:number[])=>polygon(g,c,...p);
  const flash=Math.sin(a.t*.25);
  if (a.kind===C.K_KEGKICKER) {
    // Brass furnace hood with a chimney, a coal lamp and two crossed straps.
    shape(ink,-7,-7,-6,-12,-4,-14,2,-14,6,-11,6,-8,8,-7,7,-6,-8,-6);
    shape('#af3420',-6,-8,-5,-12,-2,-13,2,-13,5,-11,5,-8);
    shape('#f55b23',-4,-9,-3,-12,1,-13,3,-11,4,-9);
    shape(gold,-7,-8,6,-9,7,-7,-7,-7);
    shape('#67303a',-5,-13,-6,-17,-2,-17,-2,-12);
    shape(gold,-6,-17,-2,-17,-2,-16,-6,-16);
    shape('#ff7534',-5,-17,-6,-21,-4,-20,-3,-23+flash,-2,-18,-3,-17);
    shape(ivory,-4,-17,-4,-20,-3,-18);
    if (!away) {
      shape(ink,0,-10,2,-12,5,-12,6,-9,4,-7,1,-8);
      shape(gold,1,-10,3,-11,5,-10,4,-8,2,-8);
      shape(ivory,2,-10,4,-11,4,-9,2,-9);
      shape('#dd4426',-6,1,3,7,2,9,-7,3);
      shape(gold,-6,2,3,8,2,8,-6,3);
    }
    decoration(g,'keg',away?-8:-14,-5,9,13);
  } else if (a.kind===C.K_RIMECALLER) {
    shape('#122444',-11,-9,-10,-15,-5,-20,2,-19,7,-14,8,-7,3,-10,-4,-9);
    shape('#366d9d',-9,-11,-8,-15,-4,-20,1,-18,6,-14,5,-10);
    for(const i of [-2,2,-1,1,0]) facet(g,i*3-1,-10+Math.abs(i)*.45,12-3*Math.abs(i),2.6);
    shape('#367caa',-10,-9,0,-10,7,-11,3,-9,-3,-8);
    shape('#a6f6ff',-10,-9,0,-10,7,-11,0,-9);
    shape('#112543',-11,-2,-6,-3,0,0,6,-2,7,2,2,4,0,10,-3,5,-8,7);
    shape('#3284ad',-10,-2,-1,1,6,-1,0,4,-5,2,-9,5);
    shape('#a9ffff',-9,-2,-2,1,6,-1,0,2);
    facet(g,-1,6,6,2);
  } else if (a.kind===C.K_BINDER) {
    // Wolf mantle. Two ears, a projecting muzzle and a pair of ivory teeth.
    shape(ink,-7,-4,-9,-15,-4,-12,0,-13,4,-16,5,-11,9,-8,8,-6,1,-6,-5,-3);
    shape('#285043',-6,-5,-8,-13,-4,-11,1,-12,4,-14,4,-10,8,-8,1,-7);
    shape('#62965b',-5,-6,-4,-10,1,-12,3,-10,7,-8,0,-8);
    shape('#b0d977',-6,-6,-3,-10,0,-11,-2,-9,4,-10,0,-8);
    if (!away) {
      shape(ink,-1,-10,4,-9,1,-8);
      shape(gold,0,-10,3,-9,1,-9);
      shape(ivory,-4,-6,-2,-7,-3,-2);
      shape(ivory,5,-7,7,-7,6,-4);
    }
    shape('#17302c',-10,0,-5,-3,1,1,6,-1,1,6,-5,3,-10,6);
    shape('#45794f',-10,3,-7,-2,-3,0,3,2,1,4,-5,2,-6,4,-7,2);
    shape('#99bc65',-9,1,-7,-2,-3,0,0,2,-5,1,-7,0);
    for(let i=0;i<3;i++) {
      const x=-5+i*2;
      shape(ivory,x,1+i*.36,x+1.5,2+i*.36,x,5+i*.36);
    }
  } else {
    // Riveted ram helm with a glowing visor and swept horns.
    const steel='#42425a', light='#80768c';
    shape(ink,-8,-5,-9,-11,-6,-15,2,-16,7,-12,8,-5,5,-1,1,1,-5,-1);
    shape(steel,-7,-4,-8,-11,-5,-14,2,-15,6,-11,7,-5,2,0,-4,-2);
    shape(light,-6,-12,-5,-14,2,-15,5,-12,0,-13);
    for(const d of [-1,1]) {
      g.save();
      g.scale(d,1);
      shape(ink,4,-11,9,-13,12,-18,13,-12,10,-8,5,-6);
      shape('#a06034',5,-11,9,-12,12,-16,11,-11,8,-8,5,-8);
      shape(gold,5,-11,9,-12,12,-16,10,-12,8,-10,6,-9);
      shape(ivory,9,-12,12,-16,10,-12);
      g.restore();
    }
    if (!away) {
      shape(ink,-5,-10,2,-9,7,-10,6,-7,1,-6,-4,-7);
      shape('#fc4b20',-4,-9,2,-8,7,-9,4,-7,0,-7);
      shape(gold,-2,-9,2,-8,6,-9,4,-8,1,-7.5);
      for(const x of [-2,0,2,4]) shape(ink,x,-6,x+1,-6,x+1,-3,x,-2);
    }
    shape('#e8903b',-2,-14,1,-15,3,-9,1,-8);
    shape(gold,0,-14,1,-15,2,-9,1,-9);
    shape('#9d4125',-9,0,1,4,6,1,2,7,-5,5);
    shape(gold,-9,0,1,4,6,1,1,5);
  }
}

export function rivalWeapon(g:Ctx,a:Figure) {
  if (a.kind===C.K_KEGKICKER) {
    decoration(g,'cutlass',-3,-3,17,6);
    return 14;
  }
  g.translate(-5,0);
  if (a.kind===C.K_RIMECALLER) {
    decoration(g,'staff',-5,-5,32,10);
    g.save();
    g.translate(24,0);
    g.rotate(Math.PI/2);
    facet(g,0,1,8,3);
    g.restore();
    return 27;
  }
  return equipment(g,a.kind===C.K_IRONBACK?'maul':'hook',a.t,false,false,0)!-5;
}

export function rivalPose(p:Pose,a:Figure) {
  const wind=a.st===C.ST_WINDUP;
  const u=wind ? Math.min(1,a.t/C.FOE[a.kind].windup) : 1;
  if (a.kind===C.K_IRONBACK) {
    if (wind) {
      p.key=[13,9,-55+24*u,-4*u,5*u,20*u];
      p.off=[9,8,30];
    } else if (a.st===C.ST_TACKLE) {
      p.key=[2,10,-135,4,3,37];
      p.off=[7,7,30];
    }
  } else if (a.sp && (wind || a.st===C.ST_ATTACK)) {
    p.trail=null;
    if (a.kind===C.K_RIMECALLER) {
      p.key=[12,7-u*10,-68+24*u,0,0,-5];
      p.off=[-11,-4*u,90];
    } else if (a.kind===C.K_KEGKICKER) {
      p.key=[10,6,-58,0,2,-13];
      p.front=wind ? [6-6*u,5*u] : [16,3];
    } else {
      p.off=[2,-2,30];
      p.key=[12,10,14,0,2,10];
    }
  }
}
