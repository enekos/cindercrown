import * as C from '../../../shared/constants.ts';
import type { Player } from '../../../shared/types.ts';
import { rivalOf } from '../../../shared/rivals.ts';
import { swingOf } from '../../../shared/combat.ts';
import { depthView, gaitAction, rigTicks, strideTicks, type Figure } from './motion.ts';
import { swingIndex } from './strikes.ts';
import { detailedFrame } from './detail.ts';
import { costumeAtlas } from './texels.ts';
import type { Ctx } from './pixels.ts';

export interface Sheet {
  file: string;
  width: number;
  height: number;
  pivotX: number;
  pivotY: number;
  density?: number;
}

export interface Clip {
  sheet: Sheet;
  // Absolute, zero-based cells in row order. Hold each for this many game ticks.
  frames: readonly (readonly [cell: number, ticks: number])[];
  loop?: boolean;
}

export function cellAt(clip: Clip, tick: number): number {
  const { frames, loop } = clip;
  if (loop) tick %= frames.reduce((sum, [, ticks]) => sum + ticks, 0);
  for (const [cell, ticks] of frames) {
    if (tick < ticks) return cell;
    tick -= ticks;
  }
  return frames[frames.length - 1][0];
}

interface CustomClip extends Clip { hit?: number }
declare const SPRITE_SHEETS: Record<string, CustomClip>;
const clips = typeof SPRITE_SHEETS === 'undefined' ? {} : SPRITE_SHEETS;
const hasClips = Object.keys(clips).length > 0;

export function cycleTicks(kind: number, sub: number, action: string): number | undefined {
  const clip = clips[kind + '/' + sub + '/' + action + '/0'];
  if (!clip && rivalOf(kind)) {
    if (action==='guard') return rigTicks.guard;
    if (action.startsWith('walk')) return strideTicks({kind,sub},false);
  }
  if (clip?.sheet.file.startsWith('painted/')) {
    if (action==='guard') return [C.K_RAM,C.K_HOUND,C.K_TOAD].includes(kind) ? rigTicks.mount : rigTicks.guard;
    if (action.startsWith('hover')) return rigTicks.hover;
    if (action.startsWith('scuttle')) return rigTicks.scuttle;
    if (action.startsWith('escape')) return rigTicks.escape;
  }
  return clip?.loop ? clip.frames.reduce((total, [, hold]) => total + hold, 0) : undefined;
}

export function customCreature(kind: number, action: string, sub = 0): boolean {
  return !!clips[kind + '/' + sub + '/' + action + '/0']?.sheet.file.startsWith('clips/');
}

export function creatureFrame(g: Ctx, kind: number, action: string, tick: number, sub = 0): boolean {
  if (!hasClips) return false;
  const clip = clips[kind + '/' + sub + '/' + action + '/0'];
  return !!clip && blit(g, clip, tick);
}

// Retime the startup and recovery independently so the contact cel always
// coincides with the strike, regardless of how many drawings surround it.
export function attackTick(clip: CustomClip, t: number, hit: number, length: number): number {
  if (clip.hit === undefined) return t;
  if (t < hit) return Math.floor(t * clip.hit / hit);
  const end = clip.frames.reduce((total, [, hold]) => total + hold, 0);
  return clip.hit + Math.floor((t - hit) * (end - clip.hit) / (length - hit));
}

const actions: Record<number, string> = {
  [C.ST_CHARGE]: 'charge', [C.ST_RELEASE]: 'release',
  [C.ST_ATTACK]: 'attack', [C.ST_WINDUP]: 'attack', [C.ST_ROLL]: 'roll', [C.ST_SPIN]: 'spin',
  [C.ST_AIR]: 'jump', [C.ST_AIRATK]: 'air-slash', [C.ST_HURT]: 'recoil', [C.ST_DOWN]: 'knockdown',
  [C.ST_GETUP]: 'get-up', [C.ST_CAST]: 'cast', [C.ST_KNEEL]: 'kneel', [C.ST_TACKLE]: 'tackle',
};

export function fighterFrame(a: Figure, p?: Player): [Clip, number] | undefined {
  if (!hasClips || p?.wpn) return;
  // Keep the live block pose for shield impacts, even in mid-windup.
  if (a.buf && (a.kind === C.K_SHIELD || a.kind === C.K_BOSS && a.sub === 2)
    && (a.st === C.ST_FREE || a.st === C.ST_WINDUP)) return;
  const hero = a.kind === C.K_HERO;
  const sub = hero || a.kind === C.K_BOSS || a.kind === C.K_REVENANT ? a.sub : 0;
  const view = a.st === C.ST_ROLL || a.st === C.ST_AIR ? depthView(a) : undefined;
  const action = a.st === C.ST_FREE ? gaitAction(a) : view ? actions[a.st] + '-' + view : actions[a.st];
  const key = [a.kind, sub, action, ''].join('/');
  if (action !== 'attack') {
    const clip = clips[key + '0'];
    if (clip && action==='release') return [clip,attackTick(clip,a.t,C.RELEASE_HIT,C.RELEASE_TICKS)];
    return clip ? [clip, a.t] : undefined;
  }
  const combo = hero ? a.combo : swingIndex(a) % 3;
  const clip = clips[key + combo] ?? (!hero && clips[key + '0']);
  if (!clip) return;
  const wind = hero ? 0 : C.FOE[a.kind].windup;
  const duration = hero ? (p ? swingOf(p).ticks : C.HERO[sub].atkTicks) : 22;
  const hit = hero ? C.heroHitTick(duration) : wind + C.FOE_HIT_TICK;
  const t = a.st === C.ST_WINDUP ? a.t : wind + a.t;
  return [clip, attackTick(clip, t, hit, duration + wind)];
}

const images = new Map<string, HTMLImageElement>();
const costumes = new Map<string, HTMLCanvasElement>();
export function costumeTexture(file='wardrobe'): CanvasImageSource | undefined {
  const atlas=costumes.get(file);
  if (atlas) return atlas;
  const image = images.get(file);
  return image?.complete && image.naturalWidth ? image : undefined;
}

function load(sheet: Pick<Sheet, 'file'>, embedded?: Record<string, string>): HTMLImageElement {
  let image = images.get(sheet.file);
  if (!image) {
    image = new Image();
    image.src = embedded?.[sheet.file] ?? 'sprites/' + sheet.file + '.png';
    images.set(sheet.file, image);
  }
  return image;
}

export function blit(g: Ctx, clip: Clip, tick: number, x = 0, y = 0): boolean {
  const sheet = clip.sheet;
  const image = load(sheet);
  if (!image.complete || !image.naturalWidth) return false;
  const cell = cellAt(clip, tick);
  const columns = image.naturalWidth / sheet.width;
  const sx = cell % columns * sheet.width;
  const sy = Math.floor(cell / columns) * sheet.height;
  const d = sheet.density ?? 1;
  // Built-in legacy art only. Native dense replacements and artist
  // overrides from the workshop pass through exactly as supplied.
  if (d === 1 && (sheet.file.startsWith('painted/') || sheet.file === 'arcs')) {
    const cel = detailedFrame(sheet.file,image,cell,sx,sy,sheet.width,sheet.height);
    g.drawImage(cel,x-sheet.pivotX,y-sheet.pivotY,sheet.width,sheet.height);
    return true;
  }
  g.drawImage(image, sx, sy, sheet.width, sheet.height,
    x - sheet.pivotX/d, y - sheet.pivotY/d, sheet.width/d, sheet.height/d);
  return true;
}

const arcs: Sheet = { file: 'arcs', width: 80, height: 64, pivotX: 40, pivotY: 32 };
export const spark: Clip = { sheet: arcs, frames: [[26, 2], [27, 2], [28, 2], [29, 3], [30, 3], [31, 1]] };
export const spin: Clip = { sheet: arcs, frames: [[16, 1], [17, 1], [18, 2], [19, 2], [20, 2], [21, 2], [22, 2], [23, 2], [24, 2], [25, 1]] };

interface FighterSheets {
  idle: Clip;
  walk: Clip;
  hurt: Clip;
  down: Clip;
  stand: Clip;
  block?: Clip;
  fall?: Clip;
  attacks: {
    windup: Clip;
    drive: Clip;
    strike: Clip;
  }[];
}

function strip(folder: string, size: number) {
  return (name: string, frames: Clip['frames'], loop = false): Clip => ({
    sheet: { file: folder + '/' + name, width: size, height: size, pivotX: size / 2, pivotY: 101 }, frames, loop,
  });
}

const bones = strip('sentinel', 150);
const steel = strip('duelist', 162);
const studies: Record<number, FighterSheets> = {
  [C.K_SHIELD]: {
    idle: bones('Idle', [[0, 9], [1, 8], [2, 9], [3, 8]], true),
    walk: bones('Walk', [[0, 7], [1, 7], [2, 7], [3, 7]], true),
    hurt: bones('Hurt', [[1, 2], [2, 6], [3, 6], [0, 4]]),
    block: bones('Shield', [[0, 2], [1, 3], [2, 3], [3, 2]]),
    down: bones('Death', [[0, 3], [1, 4], [2, 4], [3, 1]]),
    stand: bones('Death', [[3, 3], [2, 4], [1, 5], [0, 6]]),
    attacks: [{
      windup: bones('Attack', [[0, 4], [1, 5], [2, 6], [3, 9]]),
      drive: bones('Attack', [[4, 2], [5, 2]]),
      strike: bones('Attack', [[6, 3], [7, 4], [1, 6], [0, 5]]),
    }],
  },
  [C.K_RAIDER]: {
    idle: steel('Idle', [[0, 6], [1, 6], [2, 5], [3, 5], [4, 5], [5, 5], [6, 6], [7, 6], [8, 6], [9, 6]], true),
    walk: steel('Run', [[0, 3], [1, 3], [2, 3], [3, 3], [4, 3], [5, 3], [6, 3], [7, 3]], true),
    hurt: steel('Hurt', [[1, 6], [2, 7], [0, 5]]),
    fall: steel('Fall', [[0, 4], [1, 4], [2, 4]], true),
    down: steel('Death', [[2, 3], [3, 4], [4, 3], [5, 3], [6, 1]]),
    stand: steel('Death', [[6, 2], [5, 3], [4, 3], [3, 4], [2, 3], [1, 3]]),
    attacks: [
      { windup: steel('Attack1', [[0, 4], [1, 5], [2, 7]]), drive: steel('Attack1', [[2, 2], [3, 2]]),
        strike: steel('Attack1', [[4, 3], [5, 4], [6, 5], [0, 6]]) },
      { windup: steel('Attack2', [[0, 8], [1, 8]]), drive: steel('Attack2', [[1, 4]]),
        strike: steel('Attack2', [[2, 3], [3, 2], [4, 3], [5, 4], [6, 6]]) },
      { windup: steel('Attack3', [[0, 5], [1, 5], [2, 6]]), drive: steel('Attack3', [[2, 2], [3, 2]]),
        strike: steel('Attack3', [[4, 3], [5, 3], [6, 5], [7, 7]]) },
    ],
  },
};

export function preloadSheets(study: boolean, embedded?: Record<string, string>) {
  // Decode the entire rig before the first frame, even on a cold cache.
  // A missing file still permits the baked fallback for that actor.
  const core = ['wardrobe','company','menagerie','regents','overlords'].map(async file => {
    const image=load({file},embedded);
    await image.decode();
    // Tiny turning wings and claws use the isolated miniatures in parts.ts.
    if (file!=='menagerie' && !costumes.has(file)) costumes.set(file,costumeAtlas(image));
  });
  load(arcs,embedded);
  for (const clip of Object.values(clips)) {
    if (embedded || clip.sheet.file.startsWith('clips/')) load(clip.sheet, embedded);
  }
  const ready = Promise.allSettled(core);
  if (!study) return ready;
  for (const set of Object.values(studies)) {
    const { attacks: combos, ...clips } = set;
    for (const clip of Object.values(clips)) load(clip.sheet, embedded);
    for (const combo of combos) for (const clip of Object.values(combo)) load(clip.sheet, embedded);
  }
  return ready;
}

export function studyFrame(a: Figure): [Clip, number] | undefined {
  const set = studies[a.kind];
  if (!set) return;
  const { st, t } = a;
  if (set.block && a.buf && (st === C.ST_FREE || st === C.ST_WINDUP)) return [set.block, 10 - a.buf];
  switch (st) {
    case C.ST_FREE: return [Math.abs(a.vx) + Math.abs(a.vy) > 0.15 ? set.walk : set.idle, t];
    case C.ST_TACKLE: return [set.walk, t * 1.5];
    case C.ST_HURT: return [set.hurt, t];
    case C.ST_AIR: case C.ST_FALL: return [set.fall ?? set.hurt, t];
    case C.ST_DOWN: return a.z > 0 ? [set.fall ?? set.hurt, t] : [set.down, a.buf];
    case C.ST_DEAD: return [set.down, t];
    case C.ST_GETUP: return [set.stand, t];
    case C.ST_WINDUP:
    case C.ST_ATTACK: {
      const combo = set.attacks[swingIndex(a) % set.attacks.length];
      if (st === C.ST_WINDUP) return [combo.windup, t];
      return t < C.FOE_HIT_TICK ? [combo.drive, t] : [combo.strike, t - C.FOE_HIT_TICK];
    }
  }
}
