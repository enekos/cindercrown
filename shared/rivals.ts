import * as C from './constants.ts';
import { isMount } from './combat.ts';
import { distanceSquared } from './encounters.ts';
import type { Actor, State } from './types.ts';

export const rivals = [
  {kind:C.K_KEGKICKER, name:'Kegkicker', stage:0, color:'#ff9842', action:'Rolling fire',
    tip:'Strike the rolling keg to return it, or kick it first with Use.'},
  {kind:C.K_RIMECALLER, name:'Rimecaller', stage:1, color:'#78f8ff', action:'Frost ring',
    tip:'Smash the linked crystal to freeze her, or jump the ring.'},
  {kind:C.K_BINDER, name:'Beastbinder', stage:C.DUNES, color:'#a9f17a', action:'Wild call',
    tip:'Grab the mount before the whistle ends. Knock the rider off.'},
  {kind:C.K_IRONBACK, name:'Ironback', stage:C.QUAY, color:'#ffca59', action:'Bull rush',
    tip:'Lure the charge into a fence to stun the Ironback.'},
] as const;
export const rivalOf = (kind:number) => rivals.find(r=>r.kind===kind);
export const IRON_SPEED=4.2;
export const IRON_TICKS=58;
export const FROST_TICKS=48;
export const frostRadius=(t:number)=>Math.max(0,t-C.FOE_HIT_TICK)*4;
export const rollingKeg=(a:Actor)=>a.kind===C.K_PROP && a.sub===C.PROP_KEG && a.ai===1;

// sp holds the id of the actual object in play. A player can take, kick
// or destroy it up to the contact frame. Never substitute a different one.
export function available(kind:number, v:Actor):boolean {
  if (kind===C.K_BINDER) return isMount(v.kind) && !v.rider && v.st!==C.ST_LEAVE;
  return v.kind===C.K_PROP && v.hp>0 && (
    kind===C.K_KEGKICKER && v.sub===C.PROP_KEG ||
    kind===C.K_RIMECALLER && v.sub===C.PROP_CRYSTAL
  );
}

export function opportunity(s:State, a:Actor, hero:Actor):Actor|undefined {
  let best:Actor|undefined;
  let score=Infinity;
  for (const v of s.actors) {
    if (!available(a.kind,v) || v.x<s.camX+8 || v.x>s.camX+C.VIEW_W-8) continue;
    const dx=Math.abs(v.x-a.x);
    if (a.kind===C.K_RIMECALLER) {
      // The crystal is the centre of the attack, independent of the caster.
      if (dx>340 || distanceSquared(v,hero)>frostRadius(FROST_TICKS)**2) continue;
    } else if (dx>246) continue;
    const cost=dx+Math.abs(v.y-a.y)+Math.abs(v.y-hero.y)*2;
    if (cost<score) { best=v; score=cost; }
  }
  return best;
}
