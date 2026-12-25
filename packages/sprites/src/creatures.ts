import * as C from '../../../shared/constants.ts';
import { HOUND, RAM, TOAD, HOARD, WISPS, wispFace } from './details.ts';
import { INK, line, oval, rect, type Ctx } from './pixels.ts';
import { familiar, scuttle, steed } from './companions.ts';
import { costumeTexture, customCreature, creatureFrame } from './sheets.ts';
import { depthView } from './motion.ts';
import { bounce, quarterMount } from './saddle.ts';
import type { Actor } from '../../../shared/types.ts';
import type { Ride, Rider } from './mount-motion.ts';

type Beast = Pick<Actor, 'kind' | 'st' | 'face' | 't' | 'id'> & {ride?:Ride; vx?:number};
const step = [4, 2, -1, -3, -5, -4, 0, 3];
const lift = [0, 0, 0, 0, 1, 3, 4, 2];

function paws(g: Ctx, phase: number, bob: number, hound: boolean, moving: boolean, airborne: boolean): void {
  for (const dir of [-1, 1]) for (const near of [false, true]) {
    const k = (phase + (near ? 0 : 4) + (dir === 1 ? hound ? 3 : 4 : 0)) % 8;
    const hip = (near ? 10 : 6) * dir;
    const toe = hip + (airborne ? -3 : moving ? step[k] : 0);
    const y = -3 - bob - (airborne ? 3 : moving ? lift[k] : 0);
    const knee = Math.round((hip + toe) / 2) + dir;
    const shade = hound ? '#501629' : '#553041';
    const light = hound ? '#e34b20' : '#bf814d';
    line(g, shade, hip - 2, -10, knee - 2, -6, 4);
    line(g, shade, knee - 2, -6, toe - 2, y, 3);
    rect(g, INK, toe - 2, y, 5, 3);
    rect(g, near ? light : shade, toe - 1, y, 4, 2);
    if (near) line(g, light, hip, -9, knee, -5);
  }
}

// Return the moving saddle height for the rider in the same frame.
export function drawMount(g: Ctx, m: Beast, rider?: Rider): number {
  const ram = m.kind === C.K_RAM, hound = m.kind === C.K_HOUND;
  const t = rider?.t ?? m.t;
  const air = !!rider && rider.z > 0;
  const moving = rider ? Math.abs(rider.vx) + Math.abs(rider.vy) > 0.15 && !air : m.st === C.ST_LEAVE || !!m.vx;
  const attack = rider && (rider.st === C.ST_MOUNTATK || rider.kind !== C.K_HERO &&
    (rider.st === C.ST_TACKLE || rider.st === C.ST_ATTACK));
  const phase = Math.floor(t / (ram && attack ? 1 : 2)) % 8;
  const clock = moving || attack ? t : t + m.id * 3;
  const idle = Math.floor(clock / 8) % 8;
  const bob = moving ? bounce(m.kind,phase)
    : [0, 0, 1, 1, 0, 0, -1, -1][idle];
  const nod = moving ? Math.sign(step[phase]) : Math.sign(step[idle]);
  const view = rider && depthView(rider);
  const seat = (ram ? 13 : hound ? 12 : 11) - (view && air ? bounce(m.kind,phase)-2 : bob);
  g.save();
  g.scale(rider?.face ?? m.face, 1);
  const image=costumeTexture('menagerie');
  const action=view ? 'walk-'+view : attack ? 'mounted-strike' : moving ? 'walk' : 'guard';
  if (image && !customCreature(m.kind,action)) {
    const height=steed(g,image,m.kind,view,rider ?? {...m,vx:moving?1:0,vy:0,z:0,t:clock});
    g.restore();
    return height;
  }
  if (view) {
    if (air) g.translate(0,-2);
    if (!creatureFrame(g,m.kind,'walk-'+view,t)) quarterMount(g,m.kind,view,phase);
    g.restore();
    return seat;
  }
  if (!air && (!attack || rider.kind === C.K_HERO) &&
    creatureFrame(g, m.kind, attack ? 'mounted-strike' : moving ? 'walk' : 'guard', clock)) {
    g.restore();
    return seat;
  }
  g.translate(0, bob);
  if (ram || hound) paws(g, phase, bob, hound, moving, air);
  if (ram) {
    oval(g, '#8a6a4a', -1, -12, 15, 7);
    rect(g, '#a8845c', -13, -17, 26, 4);
    rect(g, '#7a1f2b', -5, -18, 10, 6);
    for (let i = 0; i < 5; i++) {
      rect(g, '#e1b572', -14 + i * 5, -15, 3, 3);
      rect(g, '#714134', -12 + i * 5, -8, 3, 4);
    }
    rect(g, '#e0903c', -5, -13, 10);
    rect(g, '#562538', -1, -13, 3, 8);
    rect(g, '#f3c488', -17, -15 + nod, 4, 4);
    g.drawImage(RAM, attack ? 10 : 7, -27 + (attack ? 6 : nod));
  } else if (hound) {
    const pulse = rider?.kind === C.K_HERO ? Math.max(0, 1 - Math.abs((t + 6) % 8 - 4) / 4)
      : Math.max(0, 1 - Math.abs(t - C.FOE_HIT_TICK) / 6);
    oval(g, '#5a1a1e', -1, -11, 15, 6);
    rect(g, '#7a2a2a', -13, -16, 25, 3);
    rect(g, '#8e2830', -14, -14, 8, 6);
    rect(g, '#ed4531', -14, -14, 7, 2);
    rect(g, '#9e2729', 5, -12, 8, 5);
    rect(g, '#f48127', 4, -15, 2, 8);
    const flame = ['#ff5a1a', '#ff8a2a', '#ffd24a'];
    for (let i = 0; i < 6; i++) {
      const n = (i + (t >> 2)) % 3;
      rect(g, flame[n], -8 + i * 4, -19 - n, 3, 4 + n);
    }
    line(g, '#a12c28', -13, -14, -21, -19 - nod * 2, 3);
    rect(g, '#ffbe3d', -23, -20 - nod * 2, 6, 2);
    g.drawImage(HOUND, attack ? 9 : 7, -26 + (attack ? 2 : nod));
    if (attack) {
      for (let i = 0; i < 10 * pulse; i++) {
        const d = 24 + i * 4;
        const y = -15 - Math.round(Math.sin(i + t * 0.5) * (1 + i * 0.35) + i * 0.4);
        oval(g, flame[(i + t) % 3], d, y, 5, 2 + (i >> 1));
        rect(g, '#fff6a2', d - 2, y - 1, 5, 2);
      }
    }
  } else {
    const kick = air || moving && bob < 0;
    oval(g, '#5a9a62', -1, -10, 14, 7);
    rect(g, '#7ac27c', -11, -16, 22, 3);
    rect(g, '#c8e0a0', -6, -7, 18, 3);
    rect(g, '#2a4a34', -8, -13, 3, 2);
    rect(g, '#2a4a34', -1, -11, 2, 2);
    g.drawImage(TOAD, 1, -20 + nod);
    line(g, '#225047', -10, -9, kick ? -19 : -13, -4 - Math.max(0, bob), 4);
    oval(g, '#85ca53', -10, -8, 5, 4);
    rect(g, '#d8e579', -13, -11, 5);
    const foot = kick ? 6 : 10;
    line(g, '#43774c', 8, -8, foot, -4 - Math.max(0, bob), 4);
    rect(g, '#d8e579', foot, -1 - Math.max(0, bob), 7);
    if (attack) {
      const hit = rider.kind === C.K_HERO ? 9 : C.FOE_HIT_TICK;
      const len = Math.round(80 * Math.max(0, t < hit ? t / hit : 1 - (t - hit) / 10));
      rect(g, '#ff537d', 12, -11 + nod, len, 3);
      rect(g, '#ffb0c0', 12, -10 + nod, len, 1);
      oval(g, '#ffb0c0', 12 + len, -10 + nod, 3, 2);
    }
  }
  g.restore();
  return seat;
}

function lane(vy = 0): string {
  return vy < -.15 ? '-up' : vy > .15 ? '-down' : '';
}

export function drawCrab(g: Ctx, a: Pick<Actor, 't' | 'flash' | 'combo'> & {vy?: number}): void {
  const action=(a.combo >= 4 ? 'escape' : 'scuttle')+lane(a.vy);
  const image=costumeTexture('menagerie');
  if (image && !customCreature(C.K_CRAB,action)) return scuttle(g,image,a.t,a.flash,a.combo>=4,a.vy);
  if (!a.flash && creatureFrame(g,C.K_CRAB,action,a.t)) return;
  const phase = Math.floor(a.t / (a.combo >= 4 ? 1 : 2)) % 8;
  const hop = a.flash ? -Math.ceil(a.flash / 2) : [0, 1, 0, -1][phase % 4];
  for (const dir of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const k = (phase + i * 3 + dir + 1) % 8;
      const toe = (4 + 3 * i) * dir + Math.round(step[k] * 0.6);
      const y = -2 - (lift[k] >> 1);
      line(g, '#a8521a', (2 + 2 * i) * dir, -6 + hop, toe, y, 2);
      rect(g, '#ffc059', toe, y, 2);
    }
    const cy = -9 + hop + dir * (lift[phase] - 2);
    const x = dir * (a.flash ? 12 : 10);
    line(g, '#a8521a', 5 * dir, -6 + hop, x, cy, 2);
    oval(g, '#e05123', x, cy, 3, 3);
    rect(g, '#ff9a2c', x - (phase < 4 ? 3 : 2), cy - 5, 2, 5);
    rect(g, '#ffda74', x + 1, cy - 4, 2, 4);
  }
  g.drawImage(HOARD, -7, -18 + hop);
}

export function drawWisp(g: Ctx, a: Pick<Actor, 't' | 'aiT' | 'id' | 'st' | 'vy'>, stage: number, color: string): void {
  const k = (Math.floor(a.t / 3) + a.id) % 8;
  const burst = a.aiT > C.FOE[C.K_WISP].cooldown - 8;
  const recoil = a.st === C.ST_HURT || a.st === C.ST_DOWN;
  const tint = stage === 1 ? 1 : stage === 3 ? 2 : 0;
  const action=recoil ? 'recoil' : 'hover'+lane(a.vy);
  const image=costumeTexture('menagerie');
  if (image && !customCreature(C.K_WISP,action,tint)) return familiar(g,image,a.t,a.id,tint,a.vy,burst,recoil,color);
  if (!burst && creatureFrame(g,C.K_WISP,action,a.t,tint)) return;
  const f = lift[k] - 2;
  for (const side of [-1, 1]) {
    for (let i = 0; i < (burst ? 9 : 5); i++) {
      const y = -6 + f - Math.round(i * step[k] * 0.22);
      rect(g, color, side * (4 + i), y, 1, 1 + Math.max(0, 3 - i));
    }
  }
  g.drawImage(WISPS[tint], -5, -12 + f, 11, recoil ? 9 : 13);
  wispFace(g,tint,k,-6+f,recoil);
  if (burst) rect(g, '#fff', -4, -6 + f, 9);
}
