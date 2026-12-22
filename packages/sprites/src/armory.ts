import type { company } from './company.ts';
import { decoration } from './parts.ts';
import type { Ctx } from './pixels.ts';
import { equipment } from './treasure.ts';

type Rival = typeof company[number]['id'];

// Grip to tip, pommel behind the fist and total blade height, in pose units.
// Align the trails with the tip even for the longer boss weapons.
const arsenal = {
  raider: ['cutlass',20,4,7], shield: ['sword',20,4,8], brute: ['club',19,6,9],
  hexer: ['wand',23,11,11], vesh: ['axe',23,7,19], ysh: ['staff',23,11,10],
  orrik: ['crescent',23,7,19], ember: ['inferno',23,7,19],
} as const;

export function buckler(g:Ctx,boss:boolean) {
  decoration(g,boss?'eagle':'lion',-9.5,-13,19,26);
}

export function armament(g:Ctx,id:Rival,t:number,drawn:boolean) {
  if (id==='husk') return 6;
  if (id==='archer'||id==='hald'||id==='bomber') {
    g.save();
    g.translate(-6,0);
    const length=equipment(g,id==='archer'?'bow':id==='hald'?'maul':'bombhand',t,drawn,false,0)!;
    g.restore();
    return length-6;
  }
  const [key,reach,grip,h]=arsenal[id];
  decoration(g,key,-grip,-h/2,reach+grip,h);
  return reach;
}
