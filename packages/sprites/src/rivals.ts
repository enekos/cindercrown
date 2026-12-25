import * as C from '../../../shared/constants.ts';
import { decoration } from './parts.ts';
import { armor, weapon } from './regalia.ts';
import type { Ctx } from './pixels.ts';
import type { Figure, Pose } from './motion.ts';

// Each kit is attached to the collar and grip of a painted skeleton.
// These aliases also supply an intact silhouette if the atlas is unavailable.
export const skeleton:Record<number,number>={
  [C.K_KEGKICKER]:C.K_BOMBER, [C.K_RIMECALLER]:C.K_HEXER,
  [C.K_BINDER]:C.K_RAIDER, [C.K_IRONBACK]:C.K_BRUTE,
};

export function rivalArmor(g:Ctx,a:Figure,away:boolean) {
  armor(g,a.kind,away,a.t);
  if(a.kind===C.K_KEGKICKER) decoration(g,'keg',away?-8:-14,-5,9,13);
}

export function rivalWeapon(g:Ctx,a:Figure) {
  if(a.kind===C.K_KEGKICKER) {
    decoration(g,'cutlass',-3,-3,17,6);
    return 14;
  }
  return weapon(g,a.kind);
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
