import * as C from '../../../shared/constants.ts';
import { steedOf } from '../../../shared/riding.ts';
import type { Actor } from '../../../shared/types.ts';

export interface Ride {
  kind: number;
  phase: number; // complete strides, including previous cycles
  weight: number;
  tick: number;
  time: number;
  landing: number;
}

const clamp = (x:number) => Math.min(1,Math.max(0,x));
const tau = Math.PI*2;
type Previous = Pick<Actor,'x'|'y'|'z'> & {ride?: Ride};

// Keep the gait independent of the action clock. A charge, hit or turn
// mustn't teleport a planted hoof to the other half of the stride.
export function advanceRide(a: Actor, kind: number, tick: number, previous?: Previous): Ride {
  const last=previous?.ride;
  if (!previous || !last || last.kind!==kind || tick<last.tick)
    return {kind,phase:0,weight:0,tick,time:0,landing:0};
  const dt=Math.min(8,tick-last.tick);
  if (!dt) return last;
  if (a.frz || a.hitstop) return {...last,tick};
  const distance=Math.max(Math.abs(a.x-previous.x),Math.abs(a.y-previous.y)/.6);
  const ground=!a.z && !previous.z;
  const travel=ground && distance<5*dt+2 ? distance : 0;
  return {kind,tick,time:last.time+dt,phase:last.phase+travel/steedOf(kind).stride,
    weight:clamp(last.weight+(travel>.04 ? dt/4 : -dt/6)),
    landing:previous.z>0 && !a.z ? 1 : Math.max(0,last.landing-dt/8)};
}

export interface MountPose {
  phase: number;
  weight: number;
  bob: number;
  pitch: number;
  neck: number;
  lift: number;
  kick: number;
  pulse: number;
  lean: number;
  squash: number;
  dive: boolean;
}

export type Rider = Pick<Actor,'kind'|'st'|'face'|'t'|'vx'|'vy'|'z'> & {vz?:number; ride?:Ride};

export function mountPose(kind:number, rider:Rider): MountPose {
  const {t,z,st,ride}=rider;
  const hero=rider.kind===C.K_HERO;
  const attack=st===C.ST_MOUNTATK || (!hero && (st===C.ST_ATTACK || st===C.ST_TACKLE));
  const dive=kind===C.K_TOAD && st===C.ST_AIRATK;
  const weight=z ? 0 : ride?.weight ?? Number(Math.abs(rider.vx)+Math.abs(rider.vy)>.15);
  const phase=ride?.phase ?? t/16;
  const clock=tau*(ride?.time ?? t)/64;
  const wave=Math.cos(tau*phase);
  const land=ride?.landing??0;
  const rise=Math.max(-1,Math.min(1,(rider.vz??0)/5));
  const air=z ? clamp(z/12) : 0;
  const spec=steedOf(kind);
  const hit=hero ? spec.hits[0] : C.FOE_HIT_TICK;
  let bob=.42*Math.sin(clock)*(1-weight);
  let neck=.035*Math.sin(clock-.6), pitch=0, kick=0, pulse=0, lift=air;
  let lean=weight*6+rise*4, squash=land*1.6;
  if (kind===C.K_TOAD) {
    // Fold, launch from both hind feet, reach with both forefeet, settle.
    const u=phase%1;
    const hop=clamp((u-.17)/.69);
    const arc=4*hop*(1-hop);
    lift+=arc*weight;
    kick=Math.sin(tau*hop)*weight+air*rise;
    squash+=weight*Math.max(0,Math.cos(tau*(u-.045)))*1.6 + land*.9;
    bob-=5.8*weight*arc;
    pitch=-.12*kick;
    lean+=kick*5;
    if (attack) {
      const wind=clamp(1-Math.abs(t-(hit-4))/4);
      pulse=clamp(t<hit ? (t-hit+5)/5 : 1-(t-hit)/9);
      pulse=pulse*pulse*(3-2*pulse);
      squash+=wind*1.45;
      neck+=wind*.12-pulse*.10;
      lean+=pulse*15-wind*8;
    }
    if (dive) { pitch=.16; lean=19; lift=1; }
  } else if (kind===C.K_RAM) {
    // Alternating diagonal support with a low, braced line during a rush.
    const drive=attack ? clamp((t+1)/4)*clamp(((hero?spec.ticks:28)-t)/6) : 0;
    bob-=weight*(1-wave*wave)*1.65;
    pitch=.038*Math.sin(tau*phase)*weight + .08*drive-.09*rise*air;
    neck+=drive*.44+.04*Math.cos(tau*phase*2)*weight;
    lean+=drive*15;
    squash+=drive*.85;
  } else {
    // The spine extends through suspension, then gathers over the front paws.
    const bound=weight*(1-wave)*.5;
    lift+=bound*.65;
    bob-=bound*3.1;
    pitch=-.10*weight*Math.sin(tau*phase)-.13*rise*air;
    if (attack) {
      const peaks=hero ? spec.hits : [hit];
      for (const peak of peaks) pulse=Math.max(pulse,clamp(1-Math.abs(t-peak)/5));
      pulse=Math.sin(pulse*Math.PI*.5);
      neck-=pulse*.12;
      lean+=pulse*10;
      squash+=pulse*.65;
    }
  }
  return {phase,weight,bob:bob+squash-air*1.4,pitch,neck,lift,kick,pulse,lean,squash,dive};
}
