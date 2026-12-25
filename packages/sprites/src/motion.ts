import * as C from '../../../shared/constants.ts';
import { swingOf } from '../../../shared/combat.ts';
import type { Actor, Player } from '../../../shared/types.ts';
import { mountPose, type Ride } from './mount-motion.ts';
import { strokeOf, type Key } from './strikes.ts';
import type { Look, Weapon } from './costumes.ts';

export type Figure = Pick<Actor, 'kind' | 'sub' | 'id' | 'face' | 'st' | 't' | 'vx' | 'vy' | 'vz' | 'z' |
  'run' | 'combo' | 'flash' | 'buf' | 'atkN'> & { stride?: Stride; ride?: Ride; sp?:number; ai?:number };

// Draw once facing screen right, mirror at the sole pivot for the other half
// of the compass. The simulation compresses lane speed to 60% of ground speed.
export const depthViews = ['up', 'up-right', 'down', 'down-right'] as const;
export type DepthView = typeof depthViews[number];
export function travelAngle(a: Pick<Figure, 'vx' | 'vy'>): number {
  const across = Math.abs(a.vx), depth = Math.abs(a.vy) / .6;
  if (Math.abs(a.vy) <= .15 || depth < across * .41) return 0;
  return Math.sign(a.vy) * (across > depth * .41 ? 1 : 2);
}

export function depthView(a: Pick<Figure, 'vx' | 'vy' | 'st'>): DepthView | undefined {
  const angle = travelAngle(a);
  if (!angle || a.st !== C.ST_FREE && a.st !== C.ST_AIR && a.st !== C.ST_ROLL) return;
  return angle === -2 ? 'up' : angle === 2 ? 'down' : angle < 0 ? 'up-right' : 'down-right';
}

// Each 45 degree change gets two ticks. Keep this purely visual so hitstop,
// changing lanes and reversing course never delay attacks or alter velocity.
export function turnStep(previous: number, target: number, elapsed: number): number {
  const turns = Math.max(0, Math.floor(elapsed/2));
  return previous + Math.sign(target-previous) * Math.min(turns,Math.abs(target-previous));
}

export function gaitAction(a: Pick<Figure, 'vx' | 'vy' | 'st' | 'run'>): string {
  if (Math.abs(a.vx) + Math.abs(a.vy) <= .15) return 'guard';
  const view = depthView(a);
  return (a.run ? 'run' : 'walk') + (view ? '-' + view : '');
}

// The depth projection is continuous. The renderer samples at screen resolution.
export function laneScale(y: number): number {
  const depth = Math.max(0, Math.min(1, y / C.DEPTH));
  return .92 / (1 - .215 * depth);
}

export type Foot = readonly [x: number, lift: number];
export interface Pose {
  key: Key;
  front: Foot;
  rear: Foot;
  off: readonly [x: number, y: number, angle: number];
  hair: number;
  nod: number;
  hover: number;
  turn: number;
  tuck: boolean;
  back: boolean;
  profile: boolean;
  moving: boolean;
  drawn: boolean;
  unarmed: boolean;
  trail: 'cut' | 'pierce' | 'hex' | 'spin' | null;
  arc: number;
  power: number;
  contact: boolean;
  charge: number;
}

export const guards: Record<Weapon, Key> = {
  hammer: [14, 8, -66, -1, 1, 3], sabres: [13, 6, -41, -2, 4, 9],
  spear: [14, 9, -72, 0, 1, 3], glaive: [13, 9, -61, 0, 0, 0],
  blade: [12, 8, -32, 0, 2, 8], club: [13, 9, -60, -1, 3, 10],
  claws: [10, 12, 36, 0, 3, 21], staff: [12, 7, -68, 0, 1, -3],
  bomb: [9, 8, -67, 0, 1, 12], greataxe: [14, 8, -58, -1, 1, 2],
  maul: [14, 9, -64, 0, 2, 7], bow: [11, 9, 16, -1, 2, 7],
  emberbrand: [13, 7, -43, 0, 2, 6], skylance: [14, 9, -66, 0, 2, 4],
  chakram: [12, 6, -23, 0, 2, 8], bombhand: [13, 7, -67, 0, 2, 6],
  fan: [12, 5, -42, -1, 1, 2], hook: [11, 8, 15, 0, 4, 12],
  rod: [13, 10, -70, 0, 0, 1], drill: [11, 7, -28, 1, 4, 10],
};

// Short guarded shuffle while holding a charged weapon.
const walk: Foot[] = [[9, 0], [5, 0], [0, 0], [-5, 0], [-9, 1], [-7, 5], [0, 7], [7, 4]];

// Phase zero is lead-heel contact. The renderer carries this visual state
// alongside its last observed position. It never enters a network snapshot.
export interface Stride {
  phase: number; // full cycles, including completed cycles for footfalls
  weight: number;
  sprint: number;
  across: number;
  depth: number;
  settle?: number; // remaining body compression after a landing or stop
  floor?: readonly [number,number]; // projected stride vector, in drawing units
}

type StepOrigin = Pick<Actor,'x'|'y'|'st'|'t'> & {stride?:Stride};
const distancePerCycle=(sprint:number)=>36+6*sprint;

export function advanceStride(a:Actor, previous?:StepOrigin):Stride|undefined {
  if (a.st!==C.ST_FREE || a.mount) return;
  const last=previous?.stride;
  if (!previous || previous.st!==C.ST_FREE || a.t<previous.t) {
    const from=previous?.st;
    const settle=from===C.ST_AIRATK ? 1.25 : from===C.ST_AIR ? 1 : from===C.ST_ROLL ? .72 : 0;
    return {phase:0,weight:0,sprint:0,across:1,depth:0,settle};
  }
  const elapsed=a.t-previous.t;
  if (!elapsed || a.frz) return last;
  const x=(a.x-previous.x)*a.face, y=(a.y-previous.y)/.6;
  // Diagonal movement gets the full simulation speed on each axis.
  // Limit knockback and prediction corrections to the actor’s own speed.
  const speed=Math.max(Math.abs(a.vx),Math.abs(a.vy)/.6);
  const travel=Math.max(Math.abs(x),Math.abs(y));
  const moving=speed>.15 && travel>.04 && travel<=speed*elapsed+2;
  const weight=Math.max(0,Math.min(1,(last?.weight??0)+(moving?1:-1)*elapsed/5));
  const approach=(v:number,target:number)=>v+(target-v)*Math.min(1,elapsed*.36);
  const sprint=approach(last?.sprint??0,moving && a.run ? 1:0);
  const distance=moving ? Math.min(speed*elapsed,travel) : 0;
  const brake=!moving && last?.weight===1 ? .33+.39*last.sprint : 0;
  return {
    settle:Math.max(brake,(last?.settle??0)-elapsed/9),
    phase:weight ? (last?.phase??0)+distance/distancePerCycle(sprint) : 0,
    weight,sprint,
    across:moving ? approach(last?.weight ? last.across:x/travel,x/travel) : last?.across??1,
    depth:moving ? approach(last?.weight ? last.depth:y/travel,y/travel) : last?.depth??0,
  };
}

// A constant-speed support stroke cancels forward motion under the sole.
// On the return stroke a cubic passes through both contacts with matching
// velocity. A shorter support interval gives a runner two airborne beats.
export function footfall(phase:number, sprint:number) {
  const u=phase-Math.floor(phase);
  const contact=.55-.19*sprint;
  const swing=Math.max(0,(u-contact)/(1-contact));
  const smooth=swing*swing*(3-2*swing);
  const x=(contact*.5-u+smooth)*distancePerCycle(sprint);
  const lift=Math.sin(swing*Math.PI)**2*(5.6+sprint*6.4)*(1+.25*Math.cos(swing*Math.PI));
  const roll=(.45+sprint*.32)*Math.sin(2*Math.PI*swing)*Math.sin(Math.PI*swing);
  return {x,lift,roll};
}

export function gait(a:Figure) {
  const run=!!a.run || a.st===C.ST_TACKLE;
  const stride=a.stride;
  const sprint=stride?.sprint??(run?1:0);
  const phase=stride?.phase??a.t/strideTicks(a,!!run);
  const weight=stride ? stride.weight**2*(3-2*stride.weight) : 1;
  const scale=Math.max(.15,Math.abs(a.vx),Math.abs(a.vy)/.6);
  const across=stride?.across??(a.vx*a.face/scale);
  const depth=stride?.depth??(a.vy/.6/scale);
  const front=footfall(phase,sprint), rear=footfall(phase+.5,sprint);
  const theta=phase*2*Math.PI;
  const support=Math.cos(2*theta-1.42); // compression after the heel lands
  const swing=Math.cos(theta-.35);
  const [floorX,floorY]=stride?.floor??[across,depth*.5];
  return {front,rear,weight,sprint,across,depth,theta,support,swing,floorX,floorY};
}
const breathe = [0, 1, 2, 2, 1, 0, -1, -1, -1, 0];
const stream = [0, 1, 2, 3, 2, 1, 0, -1, -2, -2, -1, 0];

function mix(from: Key, to: Key, t: number): Key {
  t=Math.min(1,Math.max(0,t));
  const at = (i: number) => Math.round(from[i] + (to[i] - from[i]) * t);
  return [at(0), at(1), at(2), at(3), at(4), at(5)];
}

// The workshop and live poses use the same period at the loop seam.
export const rigTicks = { guard:84, hover:48, scuttle:20, escape:12, mount:64 };

export function strideTicks(a: Pick<Figure, 'kind'|'sub'>, running: boolean): number {
  const speed = a.kind === C.K_HERO ? C.HERO[a.sub] : undefined;
  const pace = running ? speed?.run ?? 2.8 : speed?.walk ?? C.FOE[a.kind].speed;
  return Math.round((running ? 42 : 36) / pace);
}

function ease(x:number) {
  const u=Math.min(1,Math.max(0,x));
  return u*u*(3-2*u);
}

function locomotion(pose: Pose, a: Figure, look: Look, guard: Key): void {
  const {front,rear,weight,sprint,support,swing}=gait(a);
  const scale=Math.min(1,look.leg/20);
  pose.front=[front.x*scale,front.lift*scale];
  pose.rear=[rear.x*scale,rear.lift*scale];
  const drop=(1.45+1.6*sprint)*support;
  const reach=swing*(2.5+sprint*1.6)*weight;
  const [x,y,angle,,,tilt]=guard;
  const carry=look.weapon==='spear'||look.weapon==='glaive' ? -23:angle+10;
  pose.key=[x-reach*.7,y+reach*.7,angle+(carry-angle)*sprint+2*reach,0,
    (2+drop)*weight,tilt+(5+12*sprint)*weight];
  pose.nod=-drop*.45*weight;
  pose.off=[-10+reach,10-reach,192-reach*6];
  pose.profile=sprint>.5;
  if (a.st === C.ST_TACKLE) {
    pose.key = [12, 8, -14, 2, 5 + drop, 36];
    pose.off = [-13, 4, 193];
  }
}

function attack(pose: Pose, a: Figure, weapon: Weapon, guard: Key, spread: number, player?: Player): void {
  const stroke = strokeOf(a, weapon);
  const hero = a.kind === C.K_HERO;
  const duration = hero ? (player ? swingOf(player).ticks : C.HERO[a.sub].atkTicks) : 22;
  const impact = hero ? C.heroHitTick(duration) : C.FOE_HIT_TICK;
  const wind = a.st === C.ST_WINDUP;
  const t = a.t - impact;
  const recovery = t / (duration - impact);
  const ready = wind ? a.t / C.FOE[a.kind].windup : 1;
  const finish = hero && a.combo === 2;
  // A held anticipation, a single fast breakdown, then a firm stop on the hit.
  // Never skip the contact key, even with a six-tick boosted swing.
  if (wind) {
    const weight = .15+.85*ease(ready*1.7);
    pose.key = mix(guard, stroke.load, weight);
    pose.charge = ready;
  } else if (t < 0) {
    const start = a.t / impact;
    pose.key = t === -1 ? stroke.drive : !hero || start >= 0.45 ? stroke.load
      : mix(guard, stroke.load, start < 0.2 ? 0.42 : 0.82);
  } else if (recovery < 0.16) {
    pose.key = stroke.hit;
    pose.contact = true;
  } else if (recovery < 0.47) {
    pose.key = mix(stroke.hit,stroke.follow,ease((recovery-.16)/.18));
  } else {
    const settle = ease((recovery-.43)/.51);
    pose.key = mix(stroke.follow, guard, settle);
  }
  const extended = !wind && t >= 0 && recovery < 0.62;
  const drawn = wind || t < 0;
  pose.drawn = weapon === 'bow' && drawn;
  pose.unarmed = (weapon === 'chakram' || weapon === 'bombhand') && !drawn && recovery < 0.8;
  pose.profile = extended || (!wind && t === -1);
  pose.nod = extended ? 2 : drawn ? -1 : 0;
  pose.front = [spread + (extended ? finish ? 8 : 5 : 0), drawn && ready > 0.65 && stroke.load[4] < 4 ? 3 : 0];
  pose.rear = [-spread - (extended ? 2 : 0), 0];
  pose.off = extended ? [-14, 6, 195] : [-9, 10, 149];
  if (weapon === 'sabres') {
    pose.off = extended && finish ? [14, 9, -19] : extended ? [-14, 2, 200] : [-9, 12, 136];
  } else if (weapon === 'bow') {
    pose.off = pose.drawn ? [2, 3, 0] : extended ? [-9, 2, 0] : [-7, 9, 0];
  } else if (weapon === 'spear' || weapon === 'skylance') {
    if (extended) pose.off = [3, pose.key[1] - Math.round(13 * Math.sin(pose.key[2] * Math.PI / 180)), 0];
  }
  if (!wind && t >= -1 && recovery < 0.47 && stroke.effect !== 'release' && stroke.effect !== 'blast') {
    pose.trail = stroke.effect;
    pose.arc = t < 0 ? stroke.load[2] : pose.contact ? stroke.drive[2] : stroke.hit[2];
    pose.power = t < 0 ? 0.48 : pose.contact ? 1 : 0.6;
  }
}

// The weapon stays in hand while each hero winds up their own technique.
const releases: {load:Key; drive:Key; hit:Key; settle:Key}[] = [
  {load:[-9,-8,-156,-6,4,-21],drive:[6,-12,-103,-1,-1,0],
    hit:[15,10,23,5,7,30],settle:[14,8,18,6,6,28]},
  {load:[-8,11,166,-4,7,15],drive:[3,14,55,-1,6,18],
    hit:[16,1,-29,5,3,22],settle:[8,-8,-109,4,0,9]},
  {load:[-9,6,-13,-6,6,-13],drive:[7,7,-4,1,7,15],
    hit:[20,5,0,7,6,32],settle:[17,6,-4,6,5,22]},
  {load:[-6,-6,-137,-3,1,-8],drive:[6,-10,-89,0,-2,-5],
    hit:[14,5,8,2,2,15],settle:[12,11,38,2,4,10]},
];

function charged(pose:Pose,a:Figure,guard:Key,spread:number) {
  const {load,drive,hit,settle}=releases[a.sub];
  const holding=a.st===C.ST_CHARGE;
  const t=a.t-C.RELEASE_HIT;
  const extend=!holding && t>=0 && t<9;
  if (holding) {
    pose.charge=Math.min(1,a.t/C.CHARGE_TICKS);
    pose.key=mix(guard,load,Math.min(1,a.t/8));
    pose.nod=pose.charge===1 ? -1 : 1;
    if (Math.abs(a.vx)+Math.abs(a.vy)>.1) {
      const step=walk[(a.t>>1)%8];
      pose.front=[spread+Math.round(step[0]/3),step[1]];
      pose.rear=[-spread-Math.round(step[0]/3),walk[((a.t>>1)+4)%8][1]];
    }
  } else {
    pose.key=t<0 ? mix(load,drive,a.t/(C.RELEASE_HIT-1)) : t<3 ? hit :
      t<8 ? mix(hit,settle,(t-3)/4) : mix(settle,guard,(t-8)/(C.RELEASE_TICKS-C.RELEASE_HIT-9));
    pose.contact=t>=0 && t<3;
    pose.profile=extend || t===-1;
    pose.front=[spread+(extend ? 7 : 0),t<0 ? 5 : 0];
    pose.rear=[-spread-(extend ? 3 : 0),0];
    if (extend) {
      pose.trail=a.sub===C.CLS_SPEAR ? 'pierce' : a.sub===C.CLS_RIME ? 'spin' : 'cut';
      pose.arc=t<3 ? drive[2] : hit[2];
      pose.power=t<3 ? 1 : (9-t)/7;
    }
  }
  pose.off=a.sub===C.CLS_DANCER ? (extend ? [15,11,36] : [-12,-6,-152])
    : a.sub===C.CLS_SPEAR ? [pose.key[0]-12,pose.key[1]+1,3] : extend ? [-13,4,198] : [9,9,55];
}

// The actor's own clock stops during hitstop and freeze, and survives a
// snapshot replay. A pose never depends on which frames the browser displayed.
export function poseOf(a: Figure, look: Look, weapon: Weapon, mounted: boolean, player?: Player, salute = 1): Pose {
  const { t, st, kind, sub } = a;
  const hero = kind === C.K_HERO || kind === C.K_REVENANT;
  const floating = hero && sub === C.CLS_RIME || kind === C.K_HEXER || kind===C.K_RIMECALLER || kind === C.K_BOSS && (sub === 4 || sub === C.OBSERVATORY);
  const spread = hero ? [10, 12, 10, 6][sub] : Math.ceil(look.w * 0.54);
  const guard = guards[weapon];
  const clock = t + a.id * 17;
  const tempo = hero ? [8, 4, 6, 7][sub] : kind === C.K_BOSS ? 9 : kind === C.K_BOMBER ? 3 : 6;
  const breath = breathe[Math.floor(clock / tempo) % breathe.length];
  const moving = (st === C.ST_FREE && (a.stride ? a.stride.weight>0 : Math.abs(a.vx) + Math.abs(a.vy) > 0.15)) || st === C.ST_TACKLE;
  const pose: Pose = {
    key: guard, front: [spread, 0], rear: [-spread, 0], off: [-10, 11, 152],
    hair: stream[Math.floor(clock / (moving ? 2 : 4)) % stream.length], nod: 0,
    turn: 0, hover: 0, moving, tuck: false, back: false, profile: false, drawn: false,
    unarmed: false, trail: null, arc: 0, power: 0, contact: false, charge: 0,
  };
  switch (st) {
    case C.ST_FREE:
    case C.ST_TACKLE: {
      if (moving) {
        locomotion(pose, a, look, guard);
      } else {
        const [x, y, angle, hip, drop, tilt] = guard;
        const flourish = Math.round(Math.sin(Math.PI * salute) * 5);
        const saluteAngle = sub === C.CLS_DANCER && salute < 1 ? Math.round(salute * 360) : -flourish * 3;
        // The live rig can interpolate a carried weapon between idle keys.
        // Leave the original integer keys intact for the baked poses.
        if (hero && weapon !== look.weapon) {
          const motion = Math.sin((t+a.id*5)*.084);
          pose.key = [x, y - flourish, angle + motion*1.4 + saluteAngle, hip, drop, tilt];
          pose.off = [-11, 11, 153 + motion*3];
          break;
        }
        const shift = Math.sign(breath);
        pose.key = [x + shift, y - shift - flourish, angle + breath * (sub === C.CLS_DANCER ? 5 : 2) + saluteAngle,
          hip + shift, drop + breath - Math.floor(flourish / 3), tilt - shift * 3];
        pose.off = [-11 - shift, 11 - breath, 153 + pose.hair * 3];
        pose.nod = breath === 2 ? 1 : 0;
      }
      break;
    }
    case C.ST_CHARGE:
    case C.ST_RELEASE:
      charged(pose,a,guard,spread);
      break;
    case C.ST_WINDUP:
    case C.ST_ATTACK:
      attack(pose, a, weapon, guard, spread, player);
      break;
    case C.ST_AIR: {
      // Velocity carries the pose through the apex even on different jump
      // heights. Reach for the road just before the sole touches down.
      const lift=ease(a.vz/3.6), fall=ease(-a.vz/3.6);
      const land=fall*ease(1-a.z/24);
      const apex:Key=[11,-5,-32,0,4,5];
      pose.key=mix(mix(apex,[12,-1,-58,0,2,13],lift),[14,8,15,0,2,18],fall);
      pose.front=[9+2*fall,9+4*lift-8*fall];
      pose.rear=[-10,9-6*lift-9*land];
      pose.off=[-14,12*lift-1+7*land,195-45*lift-30*land];
      pose.hair=3*lift-2*fall;
      pose.profile = true;
      break;
    }
    case C.ST_AIRATK:
      pose.key = mix(mix([16,3,9,1,2,22],[12,10,a.run ? 53 : 29,1,4,32],ease((t-1)/4)),
        [11,11,16,1,3,17],ease((t-11)/6));
      pose.front = [10, 9-8*ease((t-2)/4)];
      pose.rear = [-14, a.vz<0 ? 10*ease(a.z/19) : 10];
      pose.profile = true;
      if (t < 10) { pose.trail = 'cut'; pose.arc = t < 4 ? -104 : -21; pose.power = 1 - t / 11; }
      break;
    case C.ST_SPIN: {
      // The simulation already turns the fighter every six ticks.
      const k = t % 6;
      pose.back = t >= 6 && t < 21 && (k === 4 || k === 5 || k === 0);
      pose.key = t < 6 ? mix(guard, [-7, 8, -170, -3, 6, -8], t / 5)
        : t < 21 ? [k < 4 ? 15 : 6, 5, k * 5 - 14, 1, k < 3 ? 1 : 4, 9]
        : mix([10, 13, 30, 2, 7, 20], guard, (t - 21) / 6);
      if (t >= 6 && t <= 18) { pose.trail = 'spin'; pose.power = 1; }
      pose.off = [-15, 3, 182];
      pose.rear = [-7, pose.back ? 6 : 1];
      break;
    }
    case C.ST_ROLL: {
      const dir = a.vx * a.face < 0 ? -1 : 1;
      const f=Math.min(1,t/(C.ROLL_TICKS-2));
      pose.turn = (360*f-24*Math.sin(f*2*Math.PI))*dir;
      pose.tuck = t>=2 && f<.94;
      pose.key = [6, 11, 0, 0, pose.tuck ? look.leg - 9 : 7, pose.tuck ? 29 : 18];
      pose.front = [8, pose.tuck ? 8 : 0];
      pose.rear = [pose.tuck ? -1 : -8, pose.tuck ? 6 : 0];
      pose.off = [-4, 12, 0];
      pose.nod = 3;
      pose.unarmed = true;
      break;
    }
    case C.ST_MOUNTATK:
      pose.key = t < 4 ? [11, 6, -56, -2, 1, -9] : t < 22 ? [14, 7, -19, 1, 4, 26] : guard;
      pose.profile = true;
      break;
    case C.ST_CAST: {
      const phase = t / (kind === C.K_HERO ? 20 : 30);
      const power = ease(phase*3.3)*ease((1-phase)*3.1);
      const crest:Key = !hero ? [10,-8,-84,0,-2,-9] :
        sub===C.CLS_DANCER ? [16,-5,-25,3,1,12] :
        sub===C.CLS_SPEAR ? [7,-10,-92,-2,-3,-12] :
        sub===C.CLS_RIME ? [14,-7,-43,0,-2,-3] : [13,-4,-74,2,4,16];
      pose.key = mix(mix([11,10,-48,0,6,14],crest,power),guard,ease((phase-.73)/.27));
      pose.off = [-11-3*power,10-(hero && sub===C.CLS_RIME ? 18 : 12)*power,152+93*power];
      pose.nod = -2*power;
      pose.charge = power;
      break;
    }
    case C.ST_HURT:
      if(kind===C.K_IRONBACK && a.ai && t>=9) {
        const sway=Math.sin((t-9)*.22);
        const recover=ease((t-50)/15);
        pose.key=mix([8,14,42,-2+3*sway,7,12*sway],guard,recover);
        pose.off=[-10,13,157];
        pose.nod=(2+2*sway)*(1-recover);
        break;
      }
      pose.key = t < 4 ? [8, 12, 66, -4, 2, -32] : t < 9 ? [11, 14, 39, -5, 6, -17]
        : mix([8, 10, 7, -2, 5, 15], guard, (t - 9) / 8);
      pose.front = [spread + 2, t < 6 ? 4 : 0];
      pose.nod = -2;
      pose.off = [-12, 2, 206];
      break;
    case C.ST_DOWN:
    case C.ST_DEAD:
    case C.ST_GETUP: {
      const flight = a.z > 0;
      const rise = st === C.ST_GETUP ? ease(t/16) : 0;
      pose.turn = flight ? -37-61*ease(.5-a.vz/6) : -90 * Math.max(0, 1 - rise * 1.6);
      pose.key = mix([8, 12, 78, 0, 4, -4], guard, rise);
      if (rise >= 0.6 && rise < 1) pose.key = [9, 12, 13, 2, 10-4*ease((rise-.6)/.4), 29];
      pose.front = [flight ? 10 : spread, flight ? 9 : 0];
      pose.rear = [flight ? -7 : -spread, flight ? 4 : 0];
      pose.unarmed = rise < 0.6;
      pose.nod = 2;
      break;
    }
    case C.ST_KNEEL:
      pose.key = mix(guard, [12, 11, 18, 0, 11, 18], Math.min(1, t / 7));
      pose.nod = 4;
      break;
    case C.ST_FALL:
      pose.key = [11, -7, -107, 0, 1, -8];
      pose.off = [-12, -6, -105];
      pose.front = [9, 2 + pose.hair];
      pose.rear = [-9, 6 - pose.hair];
      break;
  }
  if (mounted) {
    pose.front = [6, -6];
    pose.rear = [-2, 0];
    const saddle=a.ride && mountPose(a.ride.kind,a);
    const braced=st===C.ST_FREE || saddle && (st===C.ST_MOUNTATK || saddle.dive);
    const [x,y,angle,,,tilt]=braced ? guard : pose.key;
    const lean=braced && saddle ? saddle.lean : 0;
    pose.key=[x,y-lean*.12,angle+lean*.8,0,look.leg-4,tilt+lean];
    if (saddle?.dive) pose.trail=null;
  } else if (floating && (st === C.ST_FREE || st === C.ST_CAST || st === C.ST_ATTACK || st === C.ST_WINDUP ||
    st === C.ST_CHARGE || st === C.ST_RELEASE)) {
    pose.hover = 4 + breath;
    pose.front = moving ? [-4, 1] : [4, 0];
    pose.rear = moving ? [-13, 6] : [-6, 5];
  }
  return pose;
}
