import * as C from '../shared/constants.ts';
import { boonLevel, boonOption, byId, isFoe, isMount, swingOf } from '../shared/simulation.ts';
import type { Actor, Item, Player, RevenantInfo, RosterEntry, State } from '../shared/types.ts';
import type { Audio, Sfx } from './audio.ts';
import { Ambience, FAR, MID, NEAR, buildBackdrop, makeCanvas, type Backdrop } from './backdrop.ts';

export interface View {
  state: State;
  you: number;
  roster: RosterEntry[];
  revs: RevenantInfo[];
  offsets: Map<number, { x: number; y: number; z: number }>;
  over: { ending: number; winner: string; fallen?: RevenantInfo } | null;
  attract: boolean;
}

interface Particle {
  x: number; y: number; z: number; vx: number; vy: number; vz: number;
  life: number; max: number; color: string; size: number; grav: number;
}
interface Floater { x: number; y: number; text: string; life: number; color: string; size: number }
interface Burst { kind: 'ring' | 'bolt' | 'pillar'; x: number; y: number; life: number; max: number; color: string; r: number }
interface Look {
  w: number; torso: number; leg: number; head: number; scale: number;
  skin: string; body: string; trim: string; legs: string; hair: string; weapon: string; eye: string;
  shade?: string; robe?: boolean;
}
interface Pose { sweep: [number, number] | null; shoulderY: number; reach: number }

export const ELEMENT_COLORS = ['#d9b36a', '#ff6a2a', '#6fd3ff', '#bfeaff'];
export const CLASS_COLORS = ['#8fbf6a', '#ff6b5a', '#7fa8ff', '#8fe6e0'];
const FONT = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace';
const OUTLINE = '#140c18';
const SPR_W = 280;
const SPR_H = 160;
const OX = 140;
const OY = 136;

const HERO_LOOKS: Look[] = [
  { w: 12, torso: 12, leg: 8, head: 7, scale: 1, skin: '#e0a878', body: '#5f7a4a', shade: '#48603a', trim: '#c9953a', legs: '#3d3226', hair: '#a8522a', weapon: 'hammer', eye: '#1a1014' },
  { w: 8, torso: 11, leg: 12, head: 6, scale: 1, skin: '#d99a6c', body: '#c8443c', shade: '#9a2c30', trim: '#f2c14e', legs: '#4a1f2a', hair: '#1c1420', weapon: 'sabres', eye: '#1a1014' },
  { w: 9, torso: 12, leg: 12, head: 6, scale: 1, skin: '#c8b8a8', body: '#3f5fb0', shade: '#2c4488', trim: '#9fe8ff', legs: '#232c4f', hair: '#e8eef8', weapon: 'spear', eye: '#1a1014' },
  { w: 9, torso: 12, leg: 11, head: 6, scale: 1, skin: '#e8c8b0', body: '#2f8a8a', shade: '#1f6468', trim: '#f4fbff', legs: '#1c3c48', hair: '#f4fbff', weapon: 'glaive', eye: '#1a1014' },
];
const FOE_LOOKS: Record<number, Look> = {
  [C.K_HUSK]: { w: 8, torso: 11, leg: 10, head: 6, scale: 1, skin: '#5c5662', body: '#3b3540', shade: '#2a2530', trim: '#ff7a2a', legs: '#2a2530', hair: '#2a2530', weapon: 'claws', eye: '#ff9a3a' },
  [C.K_RAIDER]: { w: 8, torso: 11, leg: 11, head: 6, scale: 1, skin: '#c9a27a', body: '#6e1f2e', shade: '#4e1420', trim: '#d8c8a0', legs: '#2e1a20', hair: '#3a0f18', weapon: 'blade', eye: '#1a1014' },
  [C.K_BRUTE]: { w: 12, torso: 13, leg: 10, head: 7, scale: 1.45, skin: '#9a8f6a', body: '#4a5a3a', shade: '#38462c', trim: '#2c2a22', legs: '#33301f', hair: '#33301f', weapon: 'club', eye: '#ffd24a' },
  [C.K_ARCHER]: { w: 7, torso: 11, leg: 12, head: 6, scale: 1, skin: '#c9a27a', body: '#4a5a34', shade: '#364226', trim: '#b89a5a', legs: '#2a2a1e', hair: '#2e3a22', weapon: 'bow', eye: '#1a1014' },
  [C.K_SHIELD]: { w: 10, torso: 12, leg: 10, head: 7, scale: 1.1, skin: '#b0a090', body: '#5a6880', shade: '#434e64', trim: '#c8d4e8', legs: '#2c3444', hair: '#8a98b0', weapon: 'blade', eye: '#1a1014' },
  [C.K_HEXER]: { w: 9, torso: 12, leg: 11, head: 6, scale: 1, skin: '#a890b8', body: '#4a2a6a', shade: '#341c4e', trim: '#d08aff', legs: '#341c4e', hair: '#2a1640', weapon: 'staff', eye: '#ff7be8', robe: true },
  [C.K_BOMBER]: { w: 8, torso: 8, leg: 7, head: 6, scale: 1, skin: '#8ab06a', body: '#6a4a2a', shade: '#4e3620', trim: '#2c2a22', legs: '#3a2a1a', hair: '#6a4a2a', weapon: 'bomb', eye: '#ffd24a' },
};
const BOSS_LOOKS: Look[] = [
  { w: 13, torso: 13, leg: 10, head: 7, scale: 1.9, skin: '#d08a5a', body: '#7a2a1a', shade: '#541a10', trim: '#f2c14e', legs: '#3a1810', hair: '#f2c14e', weapon: 'greataxe', eye: '#fff2a8' },
  { w: 14, torso: 13, leg: 9, head: 7, scale: 1.9, skin: '#7a9a6a', body: '#2a4a34', shade: '#1c3424', trim: '#b8e07a', legs: '#1a2a1c', hair: '#5a3a1e', weapon: 'staff', eye: '#d8ff8a', robe: true },
  { w: 13, torso: 13, leg: 10, head: 7, scale: 1.9, skin: '#9fb0c8', body: '#22304f', shade: '#162238', trim: '#9fe8ff', legs: '#141c30', hair: '#9fe8ff', weapon: 'greataxe', eye: '#ffffff' },
  { w: 13, torso: 13, leg: 10, head: 7, scale: 1.95, skin: '#b8d4e8', body: '#4a6a9a', shade: '#344e78', trim: '#f4fbff', legs: '#2a3a5a', hair: '#f4fbff', weapon: 'maul', eye: '#7fe8ff' },
  { w: 13, torso: 14, leg: 10, head: 7, scale: 2.05, skin: '#3a2a30', body: '#1a1016', shade: '#0c0608', trim: '#ff7a2a', legs: '#120a0e', hair: '#ffb347', weapon: 'greataxe', eye: '#ff4b2a' },
];
const REVENANT_TINT = { skin: '#8b6fb0', body: '#2a1040', shade: '#180828', legs: '#180828', trim: '#ff4be0', hair: '#12061c', eye: '#ff4be0' };
const WEAPON_SPRITE = ['', 'emberbrand', 'skylance', 'maul', 'bow', 'chakram', 'bombhand'];
const WEAPON_COLOR = ['', '#ff8a3a', '#9fe8ff', '#c8c8d8', '#c9a15a', '#bfeaff', '#ff5a4a'];

export class Renderer {
  private game: HTMLCanvasElement;
  private hud: HTMLCanvasElement;
  private audio: Audio;
  private main: CanvasRenderingContext2D;
  private g: CanvasRenderingContext2D;
  private h: CanvasRenderingContext2D;
  private spr: HTMLCanvasElement;
  private sp: CanvasRenderingContext2D;
  private sil: HTMLCanvasElement;
  private sl: CanvasRenderingContext2D;
  private amb = new Ambience();
  private backdrops = new Map<number, Backdrop>();
  private particles: Particle[] = [];
  private floaters: Floater[] = [];
  private bursts: Burst[] = [];
  private seen = new Map<number, { hp: number; st: number; atkN: number; kind: number; sub: number; x: number; y: number; z: number; frz: number; buf: number }>();
  private seenItems = new Map<number, { kind: number; a: number; c: number; x: number; y: number; z: number }>();
  private lastStage = -1;
  private lastPhase = -1;
  private shake = 0;
  private flashScreen = 0;
  private frame = 0;
  private banner: { title: string; sub: string; until: number; color: string } | null = null;
  private hudScale = 1;

  constructor(game: HTMLCanvasElement, hud: HTMLCanvasElement, audio: Audio) {
    this.game = game;
    this.hud = hud;
    this.audio = audio;
    game.width = C.VIEW_W;
    game.height = C.VIEW_H;
    this.main = game.getContext('2d')!;
    this.g = this.main;
    this.h = hud.getContext('2d')!;
    [this.spr, this.sp] = makeCanvas(SPR_W, SPR_H);
    [this.sil, this.sl] = makeCanvas(SPR_W, SPR_H);
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize(): void {
    const rect = this.game.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    this.hud.width = Math.max(1, Math.round(rect.width * dpr));
    this.hud.height = Math.max(1, Math.round(rect.height * dpr));
    this.hudScale = this.hud.width / C.VIEW_W;
  }

  reset(): void {
    this.seen.clear();
    this.seenItems.clear();
    this.particles.length = 0;
    this.floaters.length = 0;
    this.bursts.length = 0;
    this.lastStage = -1;
    this.lastPhase = -1;
    this.banner = null;
  }

  private spark(x: number, y: number, z: number, n: number, color: string, speed = 2, size = 1.5, grav = 0.15): void {
    for (let i = 0; i < n; i++) {
      const ang = Math.random() * Math.PI * 2;
      const v = speed * (0.3 + Math.random());
      this.particles.push({ x, y, z, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v * 0.2, vz: Math.abs(Math.sin(ang)) * v + 0.5, life: 0, max: 14 + Math.random() * 16, color, size, grav });
    }
  }

  private boom(x: number, y: number, color: string, r = 44): void {
    this.bursts.push({ kind: 'ring', x, y, life: 0, max: 16, color, r });
    this.spark(x, y, 6, 22, color, 4, 2);
    this.spark(x, y, 6, 10, '#ffffff', 2.5, 1.5);
    this.shake = Math.max(this.shake, 6);
  }

  /** Sounds and effects come from diffing displayed states, so they survive prediction and rollback. */
  observe(view: View): void {
    const s = view.state;
    const quiet = view.attract;
    const play = (name: Sfx): void => { if (!quiet) this.audio.play(name); };
    if (s.stage !== this.lastStage) {
      this.lastStage = s.stage;
      this.seen.clear();
      this.seenItems.clear();
      this.bursts.length = 0;
      if (!quiet) this.audio.music(s.stage);
      this.banner = { title: C.STAGES[s.stage].name.toUpperCase(), sub: `STAGE ${s.stage + 1} OF ${C.STAGES.length}`, until: this.frame + 200, color: '#ffd9a0' };
    }
    if (s.phase !== this.lastPhase) {
      if (this.lastPhase >= 0) {
        if (s.phase === C.PH_CLEAR) play('clear');
        if (s.phase === C.PH_WIPE) play('wipe');
        if (s.phase === C.PH_DUEL) play('taunt');
        if (s.phase === C.PH_BOON) play('boon');
        if (s.phase === C.PH_END) play(s.ending === C.END_USURPER ? 'taunt' : 'clear');
      }
      this.lastPhase = s.phase;
    }
    const onScreen = (x: number): boolean => x > s.camX - 20 && x < s.camX + C.VIEW_W + 20;
    const now = new Set<number>();
    for (const a of s.actors) {
      now.add(a.id);
      const p = this.seen.get(a.id);
      const hp = a.kind === C.K_CRAB ? a.combo : a.hp;
      if (!p) {
        if (a.kind === C.K_CRAB) play('crab');
        if (a.kind === C.K_REVENANT) {
          play('taunt');
          const info = view.revs.find((r) => r.stage === s.stage);
          this.banner = {
            title: (info?.title ?? 'A NAMELESS REVENANT').toUpperCase(),
            sub: info ? `"${info.taunt}"  - once ${info.name}` : '"The crown remembers."',
            until: this.frame + 260, color: '#ff7be8',
          };
          this.flashScreen = 10;
        }
        if (a.kind === C.K_BOSS && this.frame > 5) {
          this.banner = { title: C.STAGES[s.stage].boss.toUpperCase(), sub: 'guards the way', until: this.frame + 180, color: '#ff8a5a' };
          play('taunt');
        }
      } else if (onScreen(a.x)) {
        const lost = p.hp - hp;
        if (lost > 0 && a.kind !== C.K_CRAB && a.kind !== C.K_PROP) {
          const heavy = lost >= 14 || a.st === C.ST_DOWN;
          play(a.kind === C.K_HERO && a.slot === view.you ? 'hurt' : heavy ? 'heavy' : 'hit');
          this.spark(a.x, a.y, a.z + 18, heavy ? 12 : 6, a.kind === C.K_HERO ? '#ff5a5a' : '#ffe08a', heavy ? 3 : 2);
          if (heavy) this.bursts.push({ kind: 'ring', x: a.x, y: a.y, life: 0, max: 10, color: '#fff2c0', r: 18 });
          this.shake = Math.max(this.shake, Math.min(7, lost / 3));
          this.floaters.push({ x: a.x, y: C.GROUND_TOP + a.y - a.z - 34, text: String(lost), life: 0, color: a.kind === C.K_HERO ? '#ff8a8a' : lost >= 20 ? '#ffd24a' : '#fff2c0', size: lost >= 20 ? 10 : 7 });
        }
        if (lost < 0 && a.kind === C.K_HERO && a.st !== C.ST_AIR) {
          this.floaters.push({ x: a.x, y: C.GROUND_TOP + a.y - 40, text: `+${-lost}`, life: 0, color: '#7dff9a', size: 7 });
        }
        if (a.kind === C.K_CRAB && lost < 0) play('crab');
        if (a.kind === C.K_PROP && lost > 0) { play('hit'); this.spark(a.x, a.y, 8, 5, '#c9a15a', 2); }
        if (a.atkN !== p.atkN && a.st !== C.ST_DOWN) play('swing');
        if (a.frz > 0 && p.frz === 0) { play('freeze'); this.spark(a.x, a.y, a.z + 14, 10, '#bfeaff', 2, 1.5, 0.05); }
        if (a.buf === 10 && p.buf < 10 && (a.kind === C.K_SHIELD || a.kind === C.K_BOSS) && a.st !== C.ST_DOWN) {
          play('clang');
          this.spark(a.x + a.face * 8, a.y, a.z + 18, 8, '#ffffff', 3, 1);
          this.floaters.push({ x: a.x, y: C.GROUND_TOP + a.y - 40, text: 'BLOCK', life: 0, color: '#c8d4e8', size: 6 });
        }
        if (a.st !== p.st) {
          if (a.st === C.ST_AIR && p.st === C.ST_FREE && a.kind === C.K_HERO) { play('jump'); this.dust(a.x, a.y, 4); }
          if (a.st === C.ST_FREE && (p.st === C.ST_AIR || p.st === C.ST_AIRATK)) this.dust(a.x, a.y, 5);
          if (a.st === C.ST_ROLL) { play('jump'); this.dust(a.x, a.y, 6); }
          if (a.st === C.ST_FALL) play('fall');
          if (a.st === C.ST_DEAD) {
            if (a.kind === C.K_BOMBER && a.z < -50) {
              play('explode');
              this.boom(a.x, a.y, '#ff8a2a', 46);
            } else {
              play('death');
              this.spark(a.x, a.y, 6, 14, '#b0a8b8', 1.6, 2, 0.02);
            }
          }
          if (a.st === C.ST_SPIN) this.spark(a.x, a.y, 14, 10, '#ffffff', 3);
          if (a.st === C.ST_WINDUP && a.kind === C.K_BOMBER) play('fuse');
        }
      }
      this.seen.set(a.id, { hp, st: a.st, atkN: a.atkN, kind: a.kind, sub: a.sub, x: a.x, y: a.y, z: a.z, frz: a.frz, buf: a.buf });
    }
    for (const [id, p] of this.seen) {
      if (now.has(id)) continue;
      if (p.kind === C.K_PROP && onScreen(p.x)) {
        play('break');
        const wood = p.sub === C.PROP_URN ? '#b06a4a' : '#8a5a30';
        this.spark(p.x, p.y, 8, 14, wood, 3, 2.5, 0.25);
        this.spark(p.x, p.y, 8, 6, '#f2c14e', 2, 1.5);
      }
      this.seen.delete(id);
    }

    const items = new Set<number>();
    for (const it of s.items) {
      items.add(it.id);
      const p = this.seenItems.get(it.id);
      if (!p) {
        if (it.kind === C.IT_RITUAL) play('ritual');
        if (it.kind === C.IT_SPELL) this.castFx(it, play);
        if (it.kind === C.IT_PROJ) play(it.a === C.PR_BOMB ? 'jump' : 'arrow');
        if (it.kind === C.IT_HAZARD) play('warn');
      } else {
        if (it.kind === C.IT_RITUAL && it.c !== p.c) { play('join'); this.spark(it.x, it.y, 10, 16, '#ffffff', 2.5); }
        if (it.kind === C.IT_SPELL && p.kind === C.IT_RITUAL) this.castFx(it, play);
      }
      this.seenItems.set(it.id, { kind: it.kind, a: it.a, c: it.c, x: it.x, y: it.y, z: it.z });
    }
    for (const [id, p] of this.seenItems) {
      if (items.has(id)) continue;
      this.seenItems.delete(id);
      if (!onScreen(p.x)) continue;
      if (p.kind === C.IT_FLASK || p.kind === C.IT_BREAD) { play('pickup'); this.spark(p.x, p.y, 6, 6, '#ffd24a', 1.5); }
      if (p.kind === C.IT_RUNE) { play('rune'); this.spark(p.x, p.y, 8, 12, ELEMENT_COLORS[Math.log2(p.a) | 0], 2.5); }
      if (p.kind === C.IT_WEAPON) {
        play('equip');
        this.spark(p.x, p.y, 8, 10, WEAPON_COLOR[p.a], 2.5);
        this.floaters.push({ x: p.x, y: C.GROUND_TOP + p.y - 30, text: C.WEAPONS[p.a].name.toUpperCase(), life: -30, color: WEAPON_COLOR[p.a], size: 7 });
      }
      if (p.kind === C.IT_SHARD) { play('shard'); this.spark(p.x, p.y, 8, 24, '#ff7be8', 3); this.flashScreen = 6; }
      if (p.kind === C.IT_PROJ && p.a === C.PR_BOMB) { play('explode'); this.boom(p.x, p.y, '#ff8a2a'); }
      if (p.kind === C.IT_HAZARD) this.hazardFx(p.x, p.y, p.a, play);
    }
  }

  private dust(x: number, y: number, n: number): void {
    for (let i = 0; i < n; i++) {
      this.particles.push({ x: x + (Math.random() - 0.5) * 10, y, z: 0, vx: (Math.random() - 0.5) * 1.6, vy: 0, vz: 0.3 + Math.random() * 0.6, life: 0, max: 16 + Math.random() * 8, color: 'rgba(220,200,180,0.7)', size: 2, grav: 0 });
    }
  }

  private hazardFx(x: number, y: number, look: number, play: (n: Sfx) => void): void {
    const colors = ['#ff8a2a', '#9dff7a', '#eaf2ff', '#bfeaff', '#ff6a2a', '#d08aff'];
    const color = colors[look] ?? '#ffffff';
    this.bursts.push({ kind: 'ring', x, y, life: 0, max: 14, color, r: 30 });
    if (look === 2) {
      this.bursts.push({ kind: 'bolt', x, y, life: 0, max: 10, color, r: 0 });
      this.flashScreen = Math.max(this.flashScreen, 5);
      play('storm');
    } else if (look === 4 || look === 1) {
      this.bursts.push({ kind: 'pillar', x, y, life: 0, max: 22, color, r: 12 });
      play(look === 4 ? 'flame' : 'explode');
    } else if (look === 3) {
      play('freeze');
    } else {
      play('explode');
    }
    this.spark(x, y, 4, 16, color, 3.5, 2);
    this.shake = Math.max(this.shake, 4);
  }

  private castFx(it: Item, play: (n: Sfx) => void): void {
    const mask = it.a;
    if (mask & C.EL_STONE) play('quake');
    if (mask & C.EL_FLAME) play('flame');
    if (mask & C.EL_STORM) play('storm');
    if (mask & C.EL_FROST) play('freeze');
    if ((mask & 7) === 5 || (mask & 7) === 7) play('well');
    this.shake = Math.max(this.shake, 4 + it.b);
    this.flashScreen = 5;
    if (it.c === 0) {
      const single = mask === 1 || mask === 2 || mask === 4 || mask === 8;
      this.banner = { title: C.SPELL_NAMES[mask].toUpperCase(), sub: single ? `power ${it.b}` : `ritual fusion - power ${it.b}`, until: this.frame + 90, color: mask === 15 || mask === 7 ? '#ffffff' : '#ffd24a' };
    }
  }

  private backdrop(stage: number): Backdrop {
    let b = this.backdrops.get(stage);
    if (!b) {
      b = buildBackdrop(stage);
      this.backdrops.set(stage, b);
    }
    return b;
  }

  draw(view: View): void {
    this.frame++;
    this.observe(view);
    const s = view.state;
    const g = this.main;
    this.g = g;
    const cam = Math.round(s.camX);
    const b = this.backdrop(s.stage);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    g.imageSmoothingEnabled = false;
    const sx = this.shake > 0.3 ? Math.round((Math.random() - 0.5) * this.shake * 2) : 0;
    const sy = this.shake > 0.3 ? Math.round((Math.random() - 0.5) * this.shake) : 0;
    this.shake *= 0.86;
    g.drawImage(b.sky, 0, 0);
    if (this.amb.sky(g, s.stage, this.frame)) this.flashScreen = Math.max(this.flashScreen, 3);
    g.translate(sx, sy);
    g.drawImage(b.far, -Math.round(cam * FAR), 0);
    g.drawImage(b.mid, -Math.round(cam * MID), 0);
    g.drawImage(b.near, -Math.round(cam * NEAR), 0);
    g.drawImage(b.ground, -cam, C.GROUND_TOP);
    this.amb.lights(g, s.stage, this.frame, cam);
    const pit = C.STAGES[s.stage].pits[0];
    if (pit && s.stage === 4 && this.frame % 3 === 0) {
      this.particles.push({ x: pit[0] + Math.random() * (pit[1] - pit[0]), y: pit[2] + Math.random() * (pit[3] - pit[2]), z: 0, vx: 0, vy: 0, vz: 0.6 + Math.random(), life: 0, max: 40, color: '#ffb347', size: 1, grav: 0 });
    }

    const list: { y: number; draw: () => void }[] = [];
    for (const it of s.items) {
      const flat = it.kind === C.IT_RITUAL || it.kind === C.IT_SPELL || it.kind === C.IT_MAGMA || it.kind === C.IT_HAZARD;
      list.push({ y: flat ? -100 : it.y, draw: () => this.drawItem(s, it, cam) });
    }
    for (const a of s.actors) {
      if (a.rider && byId(s, a.rider)) continue; // ridden mounts draw with their rider
      list.push({ y: a.y, draw: () => this.drawActor(view, a, cam) });
    }
    list.sort((p, q) => p.y - q.y);
    for (const entry of list) entry.draw();
    this.g = g;
    for (const it of s.items) if (it.kind === C.IT_SPELL) this.drawSpell(s, it, cam);
    this.drawBursts(cam);

    for (const p of this.particles) {
      p.life++;
      p.x += p.vx; p.y += p.vy; p.z += p.vz; p.vz -= p.grav;
      if (p.z < 0 && p.grav > 0) { p.z = 0; p.vz *= -0.4; }
      g.globalAlpha = Math.max(0, 1 - p.life / p.max);
      g.fillStyle = p.color;
      g.fillRect(Math.round(p.x - cam), Math.round(C.GROUND_TOP + p.y - p.z), p.size, p.size);
    }
    g.globalAlpha = 1;
    this.particles = this.particles.filter((p) => p.life < p.max);
    if (this.particles.length > 700) this.particles.splice(0, this.particles.length - 700);

    g.setTransform(1, 0, 0, 1, 0, 0);
    this.amb.weather(g, s.stage, this.frame, cam, b.fore);
    if (this.flashScreen > 0) {
      g.fillStyle = `rgba(255,255,255,${this.flashScreen * 0.06})`;
      g.fillRect(0, 0, C.VIEW_W, C.VIEW_H);
      this.flashScreen--;
    }
    if (s.phase === C.PH_DUEL) {
      g.fillStyle = `rgba(120,20,110,${0.12 + Math.sin(this.frame * 0.1) * 0.05})`;
      g.fillRect(0, 0, C.VIEW_W, C.VIEW_H);
    }
    this.drawHud(view, cam);
  }

  private drawBursts(cam: number): void {
    const g = this.main;
    for (const b of this.bursts) {
      b.life++;
      const k = b.life / b.max;
      const x = Math.round(b.x - cam);
      const gy = C.GROUND_TOP + b.y;
      g.globalAlpha = Math.max(0, 1 - k);
      if (b.kind === 'ring') {
        g.strokeStyle = b.color;
        g.lineWidth = 3 * (1 - k) + 1;
        g.beginPath(); g.ellipse(x, gy, b.r * (0.3 + k), b.r * (0.3 + k) * 0.5, 0, 0, 7); g.stroke();
      } else if (b.kind === 'bolt') {
        this.bolt(x + (Math.random() - 0.5) * 30, 0, x, gy, b.color);
        this.amb.glow(g, x, gy - 10, 40, 'rgba(200,230,255,0.8)', 1 - k);
      } else {
        const h = 70 * Math.sin(Math.min(1, k * 1.6) * Math.PI * 0.5);
        g.fillStyle = b.color;
        g.fillRect(x - b.r / 2, gy - h, b.r, h);
        g.fillStyle = '#ffffff';
        g.fillRect(x - b.r / 4, gy - h, b.r / 2, h);
        this.amb.glow(g, x, gy - h / 2, 36, b.color, 0.6 * (1 - k));
      }
    }
    g.globalAlpha = 1;
    this.bursts = this.bursts.filter((b) => b.life < b.max);
  }

  private drawShadow(x: number, y: number, z: number, w: number): void {
    const g = this.main;
    const k = Math.max(0.35, 1 - Math.max(0, z) / 160);
    g.fillStyle = 'rgba(0,0,0,0.38)';
    g.beginPath();
    g.ellipse(Math.round(x), Math.round(C.GROUND_TOP + y + 1), w * k, w * k * 0.3, 0, 0, 7);
    g.fill();
  }

  private lookOf(a: Actor): Look {
    if (a.kind === C.K_HERO) return HERO_LOOKS[a.sub] ?? HERO_LOOKS[0];
    if (a.kind === C.K_REVENANT) return { ...(HERO_LOOKS[a.sub] ?? HERO_LOOKS[0]), ...REVENANT_TINT, scale: 1.25 };
    if (a.kind === C.K_BOSS) return BOSS_LOOKS[a.sub] ?? BOSS_LOOKS[0];
    return FOE_LOOKS[a.kind] ?? FOE_LOOKS[C.K_HUSK];
  }

  /** Paint into the scratch sprite, then stamp it with a one-pixel outline (and optional tint). */
  private begin(): void {
    this.sp.setTransform(1, 0, 0, 1, 0, 0);
    this.sp.clearRect(0, 0, SPR_W, SPR_H);
    this.sp.setTransform(1, 0, 0, 1, OX, OY);
    this.g = this.sp;
  }

  private tint(color: string): void {
    const sl = this.sl;
    sl.globalCompositeOperation = 'copy';
    sl.drawImage(this.spr, 0, 0);
    sl.globalCompositeOperation = 'source-in';
    sl.fillStyle = color;
    sl.fillRect(0, 0, SPR_W, SPR_H);
    sl.globalCompositeOperation = 'source-over';
  }

  private stamp(x: number, y: number, outline: string, frozen = false, alpha = 1): void {
    const g = this.main;
    this.g = g;
    const dx = x - OX;
    const dy = y - OY;
    g.globalAlpha = alpha;
    this.tint(outline);
    g.drawImage(this.sil, dx - 1, dy); g.drawImage(this.sil, dx + 1, dy);
    g.drawImage(this.sil, dx, dy - 1); g.drawImage(this.sil, dx, dy + 1);
    g.drawImage(this.spr, dx, dy);
    if (frozen) {
      this.tint('#aee4ff');
      g.globalAlpha = 0.6 * alpha;
      g.drawImage(this.sil, dx, dy);
    }
    g.globalAlpha = 1;
  }

  private drawActor(view: View, a: Actor, cam: number): void {
    const s = view.state;
    const off = view.offsets.get(a.id);
    const wx = a.x + (off?.x ?? 0);
    const wy = a.y + (off?.y ?? 0);
    const wz = a.z + (off?.z ?? 0);
    const x = Math.round(wx - cam);
    if (x < -90 || x > C.VIEW_W + 90) return;
    const g = this.main;
    if (isMount(a.kind)) {
      this.drawShadow(x, wy, 0, 15);
      this.begin();
      this.drawMount(a, 0, 0, null, s.tick);
      this.stamp(x, Math.round(C.GROUND_TOP + wy - Math.max(0, wz)), OUTLINE);
      return;
    }
    if (a.kind === C.K_CRAB) {
      this.drawShadow(x, wy, 0, 9);
      this.begin();
      this.drawCrab(a, 0, 0, s.tick);
      this.stamp(x, Math.round(C.GROUND_TOP + wy), OUTLINE);
      return;
    }
    if (a.kind === C.K_PROP) {
      this.drawShadow(x, wy, 0, 9);
      this.begin();
      this.drawProp(a);
      this.stamp(x + (a.flash > 0 ? (a.flash & 1 ? 1 : -1) : 0), Math.round(C.GROUND_TOP + wy), OUTLINE);
      if (a.sub === C.PROP_CHEST) this.amb.glow(g, x, C.GROUND_TOP + wy - 8, 16, 'rgba(255,210,90,0.5)', 0.5 + Math.sin(this.frame * 0.1) * 0.2);
      return;
    }
    if (a.kind === C.K_WISP) {
      this.drawShadow(x, wy, wz, 5);
      this.drawWisp(a, x, Math.round(C.GROUND_TOP + wy - wz), s);
      return;
    }
    const blink = a.kind === C.K_HERO && a.inv > 0 && a.st !== C.ST_DOWN && a.st !== C.ST_ROLL && (s.tick & 3) < 2;
    const mount = byId(s, a.mount);
    const look = this.lookOf(a);
    if (a.st !== C.ST_FALL) this.drawShadow(x, wy, wz, mount ? 15 : 7 * look.scale + 3);
    if (a.st === C.ST_DEAD && a.t > 30 && (a.t & 3) < 2) return;
    let footY = Math.round(C.GROUND_TOP + wy - wz);
    const p = a.kind === C.K_HERO ? s.players.find((q) => q.slot === a.slot) : undefined;

    if (a.kind === C.K_REVENANT && this.frame % 2 === 0) {
      this.particles.push({ x: wx + (Math.random() - 0.5) * 14, y: wy, z: wz + Math.random() * 30, vx: 0, vy: 0, vz: 0.5, life: 0, max: 26, color: Math.random() < 0.5 ? '#ff4be0' : '#6a2a9a', size: 1, grav: 0 });
    }
    if (a.burn > 0 && this.frame % 3 === 0) {
      this.particles.push({ x: wx + (Math.random() - 0.5) * 10, y: wy, z: wz + 8 + Math.random() * 20, vx: 0, vy: 0, vz: 0.9, life: 0, max: 18, color: Math.random() < 0.5 ? '#ff6a2a' : '#ffd24a', size: 1.5, grav: 0 });
    }
    if (a.run && a.z <= 0 && a.st === C.ST_FREE && this.frame % 5 === 0) this.dust(wx - a.face * 6, wy, 1);
    if (p && p.shards > 0 && this.frame % 6 === 0) {
      this.particles.push({ x: wx + (Math.random() - 0.5) * 12, y: wy, z: wz + Math.random() * 26, vx: 0, vy: 0, vz: 0.4, life: 0, max: 20, color: '#ff7be8', size: 1, grav: 0 });
    }

    this.begin();
    let seat = 0;
    if (mount) {
      this.drawMount(mount, 0, 0, a, s.tick);
      seat = mount.kind === C.K_RAM ? 13 : mount.kind === C.K_HOUND ? 12 : 11;
    }
    const weapon = p && p.wpn ? WEAPON_SPRITE[p.wpn] : look.weapon;
    const pose = this.drawFigure(a, look, 0, -seat, s.tick, !!mount, weapon, p);
    footY -= 0;
    const clip = a.st === C.ST_FALL;
    if (clip) {
      g.save();
      g.beginPath();
      g.rect(0, 0, C.VIEW_W, C.GROUND_TOP + wy + 2);
      g.clip();
    }
    const outline = a.kind === C.K_REVENANT ? '#7a1a9a' : a.kind === C.K_BOSS && a.sub === 4 ? '#5a1408' : OUTLINE;
    this.stamp(x, footY, outline, a.frz > 0, blink ? 0.35 : 1);
    if (clip) g.restore();

    // Weapon trail.
    if (pose.sweep && !clip) {
      const [from, to] = pose.sweep;
      const color = a.kind === C.K_HERO ? (p && p.wpn ? WEAPON_COLOR[p.wpn] : ELEMENT_COLORS[a.sub]) : a.kind === C.K_REVENANT ? '#ff4be0' : '#ffd0b0';
      g.save();
      g.translate(x + a.face * look.scale, footY - seat + pose.shoulderY);
      g.scale(a.face, 1);
      g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 3; i++) {
        g.globalAlpha = 0.5 - i * 0.15;
        g.strokeStyle = i === 0 ? '#ffffff' : color;
        g.lineWidth = 2 + i * 2;
        g.beginPath();
        g.arc(0, 0, pose.reach - i * 2, Math.min(from, to), Math.max(from, to));
        g.stroke();
      }
      g.restore();
      g.globalAlpha = 1;
    }
    if (a.frz > 0 && this.frame % 8 === 0) this.particles.push({ x: wx + (Math.random() - 0.5) * 14, y: wy, z: wz + Math.random() * 30, vx: 0, vy: 0, vz: -0.2, life: 0, max: 20, color: '#eaf8ff', size: 1, grav: 0 });
    if (a.kind === C.K_HERO && a.slot === view.you && !view.attract) {
      g.fillStyle = CLASS_COLORS[a.sub];
      const ty = footY - seat - (look.leg + look.torso + look.head) * look.scale - 9 + Math.round(Math.sin(this.frame * 0.15));
      g.fillRect(x - 2, ty, 5, 2);
      g.fillRect(x - 1, ty + 2, 3, 1);
      g.fillRect(x, ty + 3, 1, 1);
    }
    if (isFoe(a.kind) && a.kind !== C.K_BOSS && a.kind !== C.K_REVENANT && a.hp < a.maxHp && a.hp > 0) {
      const w = 16;
      const ty = footY - seat - (look.leg + look.torso + look.head) * look.scale - 6;
      g.fillStyle = '#1a1014'; g.fillRect(x - w / 2 - 1, ty - 1, w + 2, 4);
      g.fillStyle = a.frz > 0 ? '#8fd8ff' : '#e0483a'; g.fillRect(x - w / 2, ty, Math.round(w * a.hp / a.maxHp), 2);
    }
    if (a.kind === C.K_BOMBER && a.st === C.ST_WINDUP) this.amb.glow(g, x, footY - 20, 20 + a.t * 0.6, 'rgba(255,90,40,0.7)', (a.t & 3) < 2 ? 0.9 : 0.4);
  }

  private drawFigure(a: Actor, look: Look, x: number, footY: number, tick: number, mounted: boolean, weapon: string, p?: Player): Pose {
    const g = this.g;
    const flash = a.flash > 2 || (a.kind === C.K_BOMBER && a.st === C.ST_WINDUP && (a.t & 7) < 3);
    const col = (c: string): string => (flash ? '#ffffff' : c);
    const st = a.st;
    const moving = Math.abs(a.vx) + Math.abs(a.vy) > 0.15 && a.z <= 0 && (st === C.ST_FREE || st === C.ST_TACKLE) && a.frz === 0;
    const phase = moving ? tick * (a.run || st === C.ST_TACKLE ? 0.5 : 0.3) : 0;
    let legA = Math.round(Math.sin(phase) * 4);
    let legB = -legA;
    let bob = moving ? Math.round(Math.abs(Math.sin(phase))) : 0;
    let arm = 0.9;
    let lean = 0;
    let lying = false;
    let crouch = 0;
    let L = look.leg;
    let flip = 1;
    let spin = 0;
    let sweep: [number, number] | null = null;
    const isHero = a.kind === C.K_HERO || a.kind === C.K_REVENANT;
    const ranged = weapon === 'bow' || weapon === 'chakram' || weapon === 'bombhand';

    if (st === C.ST_ATTACK) {
      if (a.kind === C.K_HERO) {
        const dur = p ? swingOf(p).ticks : C.HERO[a.sub].atkTicks;
        const k = Math.min(1, a.t / (dur * 0.5));
        if (ranged) {
          arm = weapon === 'bow' ? -0.1 : -1.8 + k * 2.2;
        } else {
          let from = -2.0, to = 0.6;
          if (a.combo === 1) { from = 0.9; to = -1.4; }
          if (a.combo === 2) { from = -2.7; to = 1.0; lean = 0.15; }
          arm = from + (to - from) * k;
          if (k > 0.15 && a.t < dur * 0.8) sweep = [from, arm];
        }
      } else if (weapon === 'bow') {
        arm = -0.05;
      } else if (weapon === 'staff') {
        arm = -1.2;
      } else {
        const k = Math.min(1, a.t / 7);
        arm = -2.3 + k * 3.1;
        lean = 0.12;
        if (a.t < 12) sweep = [-2.3, arm];
      }
    } else if (st === C.ST_WINDUP) {
      arm = weapon === 'bow' ? -0.05 : weapon === 'bomb' ? -1.57 : -2.4 + Math.sin(a.t * 0.9) * 0.12;
      lean = weapon === 'bow' ? 0 : -0.1;
    } else if (st === C.ST_TACKLE) {
      arm = -0.1; lean = 0.35;
    } else if (st === C.ST_AIR) {
      legA = 3; legB = -2; arm = -0.6;
    } else if (st === C.ST_AIRATK) {
      const k = Math.min(1, a.t / 8);
      arm = -2.2 + k * 3.4; legA = 4; legB = -3; lean = 0.2;
      if (a.t < 14) sweep = [-2.2, arm];
    } else if (st === C.ST_SPIN) {
      arm = 0; flip = Math.floor(a.t / 3) % 2 ? -1 : 1;
      sweep = [0, Math.PI * 2];
    } else if (st === C.ST_ROLL) {
      spin = (a.t / 18) * Math.PI * 2; crouch = 4; arm = 1.2;
    } else if (st === C.ST_MOUNTATK) {
      arm = -0.3; lean = 0.2;
    } else if (st === C.ST_CAST) {
      arm = -1.6 + Math.sin(a.t * 0.8) * 0.1;
    } else if (st === C.ST_HURT) {
      lean = -0.3; arm = 1.3;
    } else if (st === C.ST_DOWN || st === C.ST_DEAD) {
      lying = a.z <= 0;
      lean = lying ? 0 : -0.9;
      arm = 1.5;
    } else if (st === C.ST_GETUP) {
      crouch = 4; lean = 0.3;
    } else if (st === C.ST_KNEEL) {
      crouch = 5; arm = 1.4; lean = 0.1;
    } else if (st === C.ST_FALL) {
      arm = -2.6; legA = 3; legB = -3;
    } else if (!moving) {
      arm = (weapon === 'bomb' ? -1.57 : 0.9) + Math.sin(tick * 0.06 + a.id) * 0.06;
      bob = Math.sin(tick * 0.05 + a.id) > 0.6 ? 1 : 0;
    }
    if (weapon === 'bomb' && st === C.ST_FREE) arm = -1.57;
    if (mounted) { L = 4; legA = 3; legB = 3; crouch = 0; }
    L -= crouch;

    g.save();
    g.translate(x, footY);
    g.scale(a.face * flip * look.scale, look.scale);
    if (lying) {
      g.translate(-look.torso / 2, -3);
      g.rotate(-Math.PI / 2);
    } else if (spin) {
      g.translate(0, -(L + look.torso) / 2);
      g.rotate(spin);
      g.translate(0, (L + look.torso) / 2);
    } else if (lean) {
      g.rotate(lean);
    }
    const W = look.w;
    const T = look.torso;
    const H = look.head;
    const top = -L - T - bob;
    const shade = look.shade ?? look.legs;
    // Cape or tail behind the body.
    if (isHero && look.weapon === 'spear') {
      const sway = moving ? Math.round(Math.sin(phase) * 2) : 0;
      g.fillStyle = col('#2a3f80'); g.fillRect(-W / 2 - 3 - sway, top + 2, 4, T + 4);
      g.fillStyle = col('#1e2e60'); g.fillRect(-W / 2 - 4 - sway, top + T, 3, 5);
    }
    if (isHero && look.weapon === 'glaive') { g.fillStyle = col('#f4fbff'); g.fillRect(-W / 2 - 2, top - 1, 4, 6); g.fillStyle = col('#c8e0e8'); g.fillRect(-W / 2 - 3, top + 3, 3, 4); }
    if (a.kind === C.K_BOSS) { g.fillStyle = col(a.sub === 1 ? '#1c3424' : a.sub === 3 ? '#e8f0ff' : '#40101a'); g.fillRect(-W / 2 - 4, top + 1, 5, T + 6); }
    // Back arm.
    g.fillStyle = col(shade);
    g.fillRect(-W / 2 - 1, top + 3, 3, 7);
    // Legs or robe.
    if (look.robe) {
      g.fillStyle = col(look.body);
      g.fillRect(-W / 2 - 1, -L - bob, W + 2, L + bob);
      g.fillStyle = col(shade);
      g.fillRect(-W / 2 - 1, -L - bob, 3, L + bob);
      g.fillStyle = col(look.trim);
      g.fillRect(-W / 2 - 1, -2, W + 2, 2);
    } else {
      g.fillStyle = col(shade === look.legs ? look.legs : look.legs);
      g.fillRect(-W / 2 + 1 + legB, -L - bob, 3, L + bob);
      g.fillStyle = col(look.legs);
      g.fillRect(W / 2 - 4 + legA, -L - bob, 3, L + bob);
      g.fillStyle = col('#1a1014');
      g.fillRect(-W / 2 + 1 + legB, -2, 4, 2);
      g.fillRect(W / 2 - 4 + legA, -2, 4, 2);
    }
    // Torso with a shaded back half and a lit shoulder.
    g.fillStyle = col(look.body);
    g.fillRect(-W / 2, top, W, T + 1);
    g.fillStyle = col(shade);
    g.fillRect(-W / 2, top, Math.max(2, Math.floor(W / 3)), T + 1);
    g.fillStyle = flash ? '#ffffff' : 'rgba(255,255,255,0.22)';
    g.fillRect(W / 2 - 2, top, 2, 3);
    g.fillStyle = col(look.trim);
    g.fillRect(-W / 2, top + T - 3, W, 2);
    if (a.kind === C.K_HUSK) { g.fillRect(-1, top + 2, 1, 4); g.fillRect(0, top + 5, 2, 1); g.fillRect(-3, top + 8, 2, 1); }
    if (a.kind === C.K_SHIELD) { g.fillRect(-W / 2, top, W, 2); g.fillRect(-1, top + 2, 2, T - 5); }
    if (a.kind === C.K_ARCHER) { g.fillStyle = col('#7a5230'); g.fillRect(-W / 2 - 2, top + 1, 3, 9); g.fillStyle = col('#e8dcc0'); g.fillRect(-W / 2 - 2, top - 1, 1, 3); g.fillRect(-W / 2, top - 2, 1, 4); }
    if (isHero && look.weapon === 'hammer') { g.fillStyle = col(look.trim); g.fillRect(-W / 2, top, 3, 3); g.fillRect(W / 2 - 3, top, 3, 3); }
    if (isHero && look.weapon === 'sabres') { g.fillStyle = col(look.trim); g.fillRect(-W / 2 + 2, top + 2, W - 4, 1); }
    if (isHero && look.weapon === 'glaive') { g.fillStyle = col('#f4fbff'); g.fillRect(-W / 2, top, W, 2); }
    // Head.
    const hx = -Math.floor(H / 2) + 1;
    const hy = top - H;
    g.fillStyle = col(look.skin);
    g.fillRect(hx, hy, H, H);
    g.fillStyle = col(look.hair);
    if (a.kind === C.K_BOSS) {
      g.fillRect(hx - 1, hy - 1, H + 2, 2);
      if (a.sub === 1) {
        g.fillRect(hx - 3, hy - 6, 1, 6); g.fillRect(hx - 5, hy - 8, 3, 1); g.fillRect(hx + H + 1, hy - 6, 1, 6); g.fillRect(hx + H + 1, hy - 8, 3, 1); g.fillRect(hx + 2, hy - 4, 1, 3);
      } else if (a.sub === 3) {
        g.fillRect(hx - 3, hy - 3, 3, 2); g.fillRect(hx - 4, hy - 6, 2, 4); g.fillRect(hx + H, hy - 3, 3, 2); g.fillRect(hx + H + 2, hy - 6, 2, 4);
        g.fillRect(hx + 1, hy + H - 2, H - 1, 5);
      } else {
        g.fillRect(hx - 1, hy - 4, 2, 3); g.fillRect(hx + 2, hy - 5, 2, 4); g.fillRect(hx + H - 2, hy - 4, 2, 3);
      }
    } else if (a.kind === C.K_RAIDER || a.kind === C.K_ARCHER) {
      g.fillRect(hx - 1, hy - 1, H + 1, 3); g.fillRect(hx - 1, hy, 2, H + 1);
    } else if (a.kind === C.K_HEXER) {
      g.fillRect(hx - 1, hy - 1, H + 1, 3); g.fillRect(hx - 1, hy, 2, H + 1); g.fillRect(hx + 1, hy - 4, 3, 3); g.fillRect(hx, hy - 6, 2, 2);
    } else if (a.kind === C.K_SHIELD) {
      g.fillRect(hx - 1, hy - 1, H + 2, 4); g.fillRect(hx - 1, hy, 2, H); g.fillRect(hx + 2, hy - 3, 2, 2);
    } else if (a.kind === C.K_BRUTE) {
      g.fillRect(hx, hy - 1, H, 2); g.fillRect(hx + H - 2, hy - 3, 2, 2);
    } else if (a.kind === C.K_BOMBER) {
      g.fillRect(hx - 2, hy + 1, 2, 2); g.fillRect(hx + H, hy + 1, 2, 2);
    } else if (isHero && look.weapon === 'hammer') {
      g.fillRect(hx - 1, hy - 1, H + 1, 2);
      g.fillRect(hx + 1, hy + H - 3, H - 1, 5); // beard
    } else if (isHero && look.weapon === 'sabres') {
      g.fillRect(hx - 1, hy - 1, H + 1, 2); g.fillRect(hx - 3, hy, 3, 2); g.fillRect(hx - 4, hy + 2, 2, 6);
    } else if (isHero && look.weapon === 'glaive') {
      g.fillRect(hx - 2, hy - 2, H + 2, 3); g.fillRect(hx - 2, hy, 3, H + 1);
      g.fillStyle = col('#7fe8ff'); g.fillRect(hx + 2, hy - 2, 2, 1);
    } else if (isHero) {
      g.fillRect(hx - 1, hy - 2, H + 1, 3); g.fillRect(hx - 1, hy, 2, H);
    } else {
      g.fillRect(hx, hy, H, 1);
    }
    g.fillStyle = flash ? '#ffffff' : look.eye;
    g.fillRect(hx + H - 2, hy + 2, 1, 2);
    // Weapon arm.
    g.save();
    g.translate(1, top + 3);
    g.rotate(arm);
    g.fillStyle = col(look.skin);
    g.fillRect(0, -1, 7, 3);
    const reach = this.drawWeapon(weapon, col, a.kind === C.K_REVENANT, a, tick);
    g.restore();
    if (weapon === 'sabres') {
      g.save();
      g.translate(-1, top + 4);
      g.rotate(arm + 0.7);
      g.fillStyle = col(look.skin);
      g.fillRect(0, -1, 6, 2);
      this.drawWeapon('sabres', col, a.kind === C.K_REVENANT, a, tick);
      g.restore();
    }
    if (a.kind === C.K_SHIELD || (a.kind === C.K_BOSS && a.sub === 2)) {
      const glint = a.buf > 0;
      g.fillStyle = glint ? '#ffffff' : col('#8a98b0'); g.fillRect(W / 2 - 1, top + 1, 4, T + 3);
      g.fillStyle = glint ? '#ffffff' : col('#c8d4e8'); g.fillRect(W / 2 - 1, top + 1, 4, 2); g.fillRect(W / 2 + 2, top + 1, 1, T + 3);
      g.fillStyle = col('#f2c14e'); g.fillRect(W / 2, top + 6, 2, 2);
    }
    g.restore();
    return { sweep, shoulderY: (top + 3) * look.scale, reach: reach * look.scale };
  }

  /** Draws along +x from the hand; returns the tip distance for the swing trail. */
  private drawWeapon(weapon: string, col: (c: string) => string, cursed: boolean, a: Actor, tick: number): number {
    const g = this.g;
    const steel = cursed ? '#d08aff' : '#dfe6f0';
    switch (weapon) {
      case 'hammer':
        g.fillStyle = col('#7a5230'); g.fillRect(5, -1, 12, 2);
        g.fillStyle = col(cursed ? '#8a4ab8' : '#9aa0ac'); g.fillRect(14, -5, 7, 10);
        g.fillStyle = col(steel); g.fillRect(14, -5, 7, 2);
        g.fillStyle = col('#6a707c'); g.fillRect(14, 3, 7, 2);
        return 21;
      case 'sabres':
        g.fillStyle = col('#f2c14e'); g.fillRect(5, -2, 2, 4);
        g.fillStyle = col(steel); g.fillRect(7, -1, 11, 2); g.fillRect(16, -2, 3, 2);
        return 19;
      case 'spear':
        g.fillStyle = col('#7a5230'); g.fillRect(-7, -1, 30, 2);
        g.fillStyle = col(cursed ? '#d08aff' : '#9fe8ff'); g.fillRect(22, -2, 6, 4); g.fillRect(27, -1, 3, 2);
        return 30;
      case 'glaive':
        g.fillStyle = col('#4a3a50'); g.fillRect(-5, -1, 24, 2);
        g.fillStyle = col(cursed ? '#d08aff' : '#bfeaff'); g.fillRect(17, -6, 3, 9); g.fillRect(19, -7, 4, 3); g.fillRect(22, -5, 2, 5); g.fillRect(19, 2, 3, 2);
        g.fillStyle = col('#ffffff'); g.fillRect(18, -5, 1, 6);
        return 25;
      case 'claws':
        g.fillStyle = col('#ff9a3a'); g.fillRect(6, -2, 3, 1); g.fillRect(6, 0, 4, 1); g.fillRect(6, 2, 3, 1);
        return 12;
      case 'blade':
        g.fillStyle = col('#3a2a20'); g.fillRect(5, -1, 3, 3);
        g.fillStyle = col(steel); g.fillRect(8, -1, 10, 2); g.fillRect(15, -3, 4, 2);
        return 19;
      case 'club':
        g.fillStyle = col('#5a4030'); g.fillRect(5, -1, 6, 3); g.fillRect(10, -3, 9, 6);
        g.fillStyle = col('#c8c8c8'); g.fillRect(12, -4, 1, 1); g.fillRect(16, -4, 1, 1); g.fillRect(14, 3, 1, 1);
        return 19;
      case 'emberbrand':
        g.fillStyle = col('#3a2a20'); g.fillRect(5, -1, 3, 3); g.fillStyle = col('#f2c14e'); g.fillRect(7, -3, 2, 7);
        g.fillStyle = col('#ff6a2a'); g.fillRect(9, -2, 13, 4);
        g.fillStyle = col('#ffd24a'); g.fillRect(9, -1, 13, 2); g.fillRect(21, -1, 3, 2);
        if (tick % 3 === 0) { g.fillStyle = '#ffb347'; g.fillRect(11 + (tick % 9), -4, 1, 2); }
        return 24;
      case 'skylance':
        g.fillStyle = col('#c8d4e8'); g.fillRect(-8, -1, 40, 2);
        g.fillStyle = col('#9fe8ff'); g.fillRect(30, -3, 8, 6); g.fillRect(37, -2, 4, 4); g.fillRect(40, -1, 3, 2);
        g.fillStyle = col('#ffffff'); g.fillRect(31, -1, 8, 1);
        return 43;
      case 'maul':
        g.fillStyle = col('#5a4030'); g.fillRect(5, -1, 16, 3);
        g.fillStyle = col('#70788a'); g.fillRect(17, -8, 10, 16);
        g.fillStyle = col('#c8c8d8'); g.fillRect(17, -8, 10, 3); g.fillRect(25, -8, 2, 16);
        g.fillStyle = col('#3a4050'); g.fillRect(17, 5, 10, 3);
        return 27;
      case 'bow': {
        const drawn = a.st === C.ST_WINDUP || (a.st === C.ST_ATTACK && a.t < 5);
        g.fillStyle = col('#7a5230');
        g.fillRect(8, -9, 2, 4); g.fillRect(10, -6, 2, 5); g.fillRect(11, -2, 2, 5); g.fillRect(10, 2, 2, 5); g.fillRect(8, 6, 2, 4);
        g.fillStyle = col('#e8dcc0');
        if (drawn) { g.fillRect(4, -1, 1, 2); g.fillRect(5, -5, 1, 4); g.fillRect(6, -8, 1, 3); g.fillRect(5, 1, 1, 4); g.fillRect(6, 5, 1, 4); g.fillRect(4, 0, 12, 1); g.fillStyle = col('#dfe6f0'); g.fillRect(15, -1, 3, 3); }
        else g.fillRect(8, -8, 1, 17);
        return 16;
      }
      case 'chakram':
        g.fillStyle = col('#bfeaff'); g.fillRect(6, -4, 8, 2); g.fillRect(6, 3, 8, 2); g.fillRect(5, -3, 2, 7); g.fillRect(13, -3, 2, 7);
        g.fillStyle = col('#ffffff'); g.fillRect(7, -4, 3, 1);
        return 15;
      case 'bombhand':
      case 'bomb': {
        const big = weapon === 'bomb';
        const r = big ? 5 : 3;
        g.fillStyle = col('#2a2a32'); g.fillRect(7, -r, r * 2, r * 2); g.fillRect(6, -r + 1, r * 2 + 2, r * 2 - 2);
        g.fillStyle = col('#70788a'); g.fillRect(8, -r + 1, 2, 2);
        g.fillStyle = (tick >> 2) & 1 ? '#ffd24a' : '#ff5a2a'; g.fillRect(7 + r, -r - 3, 2, 3);
        return 14;
      }
      case 'staff':
        g.fillStyle = col('#4a3020'); g.fillRect(-6, -1, 26, 2);
        g.fillStyle = col(a.kind === C.K_BOSS ? '#b8e07a' : '#d08aff'); g.fillRect(19, -3, 6, 6);
        g.fillStyle = col('#ffffff'); g.fillRect(20, -2, 2, 2);
        return 25;
      default:
        g.fillStyle = col('#4a3a30'); g.fillRect(5, -1, 18, 2);
        g.fillStyle = col(steel); g.fillRect(16, -7, 7, 13);
        g.fillStyle = col('#8a94a4'); g.fillRect(16, -1, 7, 2);
        g.fillStyle = col('#ffffff'); g.fillRect(22, -7, 1, 13);
        return 23;
    }
  }

  private drawMount(m: Actor, x: number, y: number, rider: Actor | null, tick: number): void {
    const g = this.g;
    const col = (c: string): string => (rider && rider.flash > 2 ? '#ffffff' : c);
    const moving = rider ? Math.abs(rider.vx) + Math.abs(rider.vy) > 0.15 && rider.z <= 0 : m.st === C.ST_LEAVE;
    const step = moving ? Math.round(Math.sin(tick * 0.4) * 2) : 0;
    const attacking = !!rider && (rider.st === C.ST_MOUNTATK || (isFoe(rider.kind) && (rider.st === C.ST_TACKLE || rider.st === C.ST_ATTACK)));
    g.save();
    g.translate(x, y);
    g.scale(rider ? rider.face : m.face || 1, 1);
    if (m.kind === C.K_RAM) {
      const dip = attacking ? 4 : 0;
      g.fillStyle = col('#3a2a22');
      g.fillRect(-11 + step, -6, 3, 6); g.fillRect(-5 - step, -6, 3, 6); g.fillRect(5 + step, -6, 3, 6); g.fillRect(10 - step, -6, 3, 6);
      g.fillStyle = col('#8a6a4a'); g.fillRect(-14, -17, 28, 12);
      g.fillStyle = col('#a8845c'); g.fillRect(-14, -17, 28, 3);
      g.fillStyle = col('#6a4e36'); g.fillRect(-14, -8, 28, 3); g.fillRect(-16, -14, 3, 5);
      g.fillStyle = col('#7a1f2b'); g.fillRect(-5, -18, 10, 6);
      g.fillStyle = col('#8a6a4a'); g.fillRect(11, -21 + dip, 9, 9);
      g.fillStyle = col('#e8dcc0');
      g.fillRect(12, -24 + dip, 7, 3); g.fillRect(18, -23 + dip, 3, 7); g.fillRect(15, -18 + dip, 4, 2);
      g.fillStyle = '#1a1014'; g.fillRect(17, -17 + dip, 1, 2);
    } else if (m.kind === C.K_HOUND) {
      g.fillStyle = col('#2a1014');
      g.fillRect(-11 + step, -7, 3, 7); g.fillRect(-6 - step, -7, 3, 7); g.fillRect(6 + step, -7, 3, 7); g.fillRect(10 - step, -7, 3, 7);
      g.fillStyle = col('#5a1a1e'); g.fillRect(-14, -16, 27, 10);
      g.fillStyle = col('#7a2a2a'); g.fillRect(-14, -16, 27, 3);
      g.fillStyle = col('#3a1014'); g.fillRect(-14, -9, 27, 3);
      g.fillStyle = col('#5a1a1e'); g.fillRect(-18, -17 - step, 5, 3); g.fillRect(10, -22, 10, 9); g.fillRect(18, -19, 5, 5);
      g.fillStyle = col('#2a1014'); g.fillRect(11, -25, 3, 4); g.fillRect(16, -25, 3, 4);
      const mane = ['#ff5a1a', '#ff8a2a', '#ffd24a'];
      for (let i = 0; i < 6; i++) { g.fillStyle = col(mane[(i + (tick >> 2)) % 3]); g.fillRect(-8 + i * 4, -19 - ((i + (tick >> 2)) % 3), 3, 4); }
      g.fillStyle = '#ffd24a'; g.fillRect(18, -20, 2, 2);
      if (attacking && rider) {
        const t = rider.t;
        for (let i = 0; i < 9; i++) {
          const d = 24 + i * 5 + (t % 4);
          g.fillStyle = mane[(i + t) % 3];
          g.fillRect(d, -19 - Math.sin(i + t * 0.5) * (2 + i * 0.5) - i * 0.3, 5 + i * 0.6, 4 + i * 0.8);
        }
      }
    } else {
      g.fillStyle = col('#3f6a4a');
      g.fillRect(-12, -5 - step, 6, 5 + step); g.fillRect(6, -4, 6, 4);
      g.fillStyle = col('#5a9a62'); g.fillRect(-13, -15, 26, 11);
      g.fillStyle = col('#7ac27c'); g.fillRect(-11, -16, 22, 3);
      g.fillStyle = col('#c8e0a0'); g.fillRect(-6, -7, 18, 3);
      g.fillStyle = col('#2a4a34'); g.fillRect(-8, -13, 3, 2); g.fillRect(-1, -11, 2, 2); g.fillRect(-10, -9, 2, 2);
      g.fillStyle = col('#f2e8a0'); g.fillRect(8, -19, 5, 5);
      g.fillStyle = '#1a1014'; g.fillRect(10, -18, 2, 3);
      if (attacking && rider) {
        const t = rider.t;
        const len = t < 9 ? (t / 9) * 88 : Math.max(0, 88 - (t - 9) * 9);
        g.fillStyle = col('#ff7a9a'); g.fillRect(12, -10, len, 2);
        g.fillStyle = col('#ffb0c0'); g.fillRect(12 + len - 3, -11, 4, 4);
      }
    }
    g.restore();
  }

  private drawCrab(a: Actor, x: number, y: number, tick: number): void {
    const g = this.g;
    const col = (c: string): string => (a.flash > 2 ? '#ffffff' : c);
    const s = Math.floor(tick / 4) % 2;
    g.fillStyle = col('#a8521a');
    for (let i = 0; i < 3; i++) { g.fillRect(x - 9 + i * 3, y - 3 + ((i + s) % 2), 2, 3); g.fillRect(x + 2 + i * 3, y - 3 + ((i + s + 1) % 2), 2, 3); }
    g.fillStyle = col('#e8862a'); g.fillRect(x - 8, y - 10, 16, 7);
    g.fillStyle = col('#ffb85a'); g.fillRect(x - 7, y - 10, 14, 2);
    g.fillStyle = col('#6a3a8a'); g.fillRect(x - 5, y - 17, 11, 7);
    g.fillStyle = col('#8a52aa'); g.fillRect(x - 5, y - 17, 11, 2);
    g.fillStyle = col('#f2c14e'); g.fillRect(x - 1, y - 15, 3, 3);
    g.fillStyle = col('#e8862a'); g.fillRect(x - 11, y - 9, 3, 2); g.fillRect(x - 12, y - 12, 2, 4);
    g.fillStyle = '#1a1014'; g.fillRect(x - 6, y - 8, 1, 2); g.fillRect(x - 3, y - 8, 1, 2);
  }

  private drawProp(a: Actor): void {
    const g = this.g;
    const col = (c: string): string => (a.flash > 3 ? '#ffffff' : c);
    if (a.sub === C.PROP_BARREL) {
      g.fillStyle = col('#7a4a26'); g.fillRect(-6, -16, 12, 16);
      g.fillStyle = col('#9a6234'); g.fillRect(-7, -13, 14, 10); g.fillRect(-3, -16, 4, 16);
      g.fillStyle = col('#5a3418'); g.fillRect(-7, -13, 2, 10);
      g.fillStyle = col('#4a4a52'); g.fillRect(-7, -13, 14, 1); g.fillRect(-7, -5, 14, 1);
    } else if (a.sub === C.PROP_CRATE) {
      g.fillStyle = col('#8a6234'); g.fillRect(-8, -15, 16, 15);
      g.fillStyle = col('#6a4622'); g.fillRect(-8, -15, 16, 2); g.fillRect(-8, -2, 16, 2); g.fillRect(-8, -15, 2, 15); g.fillRect(6, -15, 2, 15);
      g.fillStyle = col('#a87a44'); for (let i = 0; i < 9; i++) g.fillRect(-5 + i, -12 + i, 2, 1);
    } else if (a.sub === C.PROP_URN) {
      g.fillStyle = col('#b06a4a'); g.fillRect(-5, -13, 10, 13); g.fillRect(-6, -10, 12, 7);
      g.fillStyle = col('#8a4a32'); g.fillRect(-6, -10, 2, 7); g.fillRect(-3, -16, 6, 3);
      g.fillStyle = col('#d08a62'); g.fillRect(2, -11, 2, 6); g.fillRect(-4, -17, 8, 1);
      g.fillStyle = col('#7fe8ff'); g.fillRect(-3, -8, 6, 1); g.fillRect(-1, -9, 2, 3);
    } else {
      g.fillStyle = col('#6a3a1a'); g.fillRect(-10, -12, 20, 12);
      g.fillStyle = col('#8a4e22'); g.fillRect(-10, -16, 20, 5); g.fillRect(-9, -17, 18, 1);
      g.fillStyle = col('#f2c14e'); g.fillRect(-10, -12, 20, 1); g.fillRect(-10, -16, 2, 16); g.fillRect(8, -16, 2, 16); g.fillRect(-2, -13, 4, 5);
      g.fillStyle = col('#1a1014'); g.fillRect(-1, -11, 2, 2);
    }
  }

  private drawWisp(a: Actor, x: number, y: number, s: State): void {
    const g = this.main;
    const color = s.stage === 1 ? '#9dff7a' : s.stage === 3 ? '#bfeaff' : '#ffb85a';
    const white = a.flash > 2;
    const f = Math.sin(this.frame * 0.4 + a.id) * 1.5;
    this.amb.glow(g, x, y - 4, 18, color, a.frz > 0 ? 0.3 : 0.8);
    g.fillStyle = OUTLINE; g.fillRect(x - 5, y - 10, 10, 11);
    g.fillStyle = white ? '#ffffff' : color; g.fillRect(x - 4, y - 9, 8, 9); g.fillRect(x - 3, y - 11 - f, 5, 3); g.fillRect(x - a.face * 6, y - 5 + f, 3, 3);
    g.fillStyle = '#ffffff'; g.fillRect(x - 2, y - 7, 4, 4);
    g.fillStyle = OUTLINE; g.fillRect(x + a.face * 1 - 1, y - 6, 1, 2); g.fillRect(x + a.face * 3 - 1, y - 6, 1, 2);
    if (a.frz > 0) { g.fillStyle = 'rgba(174,228,255,0.6)'; g.fillRect(x - 5, y - 10, 10, 11); }
    if (this.frame % 4 === 0) this.particles.push({ x: a.x, y: a.y, z: a.z + 2, vx: 0, vy: 0, vz: -0.2, life: 0, max: 14, color, size: 1, grav: 0 });
  }

  private drawItem(s: State, it: Item, cam: number): void {
    const g = this.main;
    this.g = g;
    const x = Math.round(it.x - cam);
    const y = Math.round(C.GROUND_TOP + it.y - it.z);
    if (x < -120 || x > C.VIEW_W + 120) return;
    const bob = it.z > 0 ? 0 : Math.round(Math.sin((s.tick + it.id * 9) * 0.12));
    if (it.kind === C.IT_FLASK) {
      this.drawShadow(x, it.y, it.z, 4);
      this.amb.glow(g, x, y - 4, 10, 'rgba(255,140,60,0.6)', 0.6);
      g.fillStyle = OUTLINE; g.fillRect(x - 4, y - 8 + bob, 8, 8); g.fillRect(x - 2, y - 10 + bob, 4, 3);
      g.fillStyle = '#ffd9a0'; g.fillRect(x - 1, y - 9 + bob, 2, 2);
      g.fillStyle = '#ff7a2a'; g.fillRect(x - 3, y - 7 + bob, 6, 6);
      g.fillStyle = '#ffd24a'; g.fillRect(x - 2, y - 6 + bob, 2, 2);
      g.fillStyle = '#9a3a10'; g.fillRect(x - 3, y - 2 + bob, 6, 1);
    } else if (it.kind === C.IT_BREAD) {
      this.drawShadow(x, it.y, it.z, 5);
      g.fillStyle = OUTLINE; g.fillRect(x - 6, y - 7, 12, 8);
      g.fillStyle = '#c98a4a'; g.fillRect(x - 5, y - 5, 10, 5);
      g.fillStyle = '#e8b878'; g.fillRect(x - 4, y - 6, 8, 2);
      g.fillStyle = '#8a5a2a'; g.fillRect(x - 2, y - 5, 1, 2); g.fillRect(x + 1, y - 5, 1, 2);
    } else if (it.kind === C.IT_SHARD) {
      this.drawShadow(x, it.y, it.z, 5);
      const b = Math.round(Math.sin(s.tick * 0.1) * 2) - 6;
      this.amb.glow(g, x, y - 4 + b, 18, 'rgba(255,90,220,0.7)', 0.8);
      g.fillStyle = (s.tick >> 3) & 1 ? '#ff7be8' : '#f2c14e';
      g.fillRect(x - 1, y - 8 + b, 2, 12); g.fillRect(x - 2, y - 6 + b, 4, 8); g.fillRect(x - 3, y - 4 + b, 6, 4);
      g.fillStyle = '#ffffff'; g.fillRect(x - 1, y - 5 + b, 1, 3);
      if (this.frame % 6 === 0) this.particles.push({ x: it.x + (Math.random() - 0.5) * 10, y: it.y, z: it.z + 6, vx: 0, vy: 0, vz: 0.5, life: 0, max: 30, color: '#ff7be8', size: 1, grav: 0 });
    } else if (it.kind === C.IT_RUNE) {
      this.drawShadow(x, it.y, it.z, 5);
      const el = Math.log2(it.a) | 0;
      const color = ELEMENT_COLORS[el];
      const b = -5 + Math.round(Math.sin((s.tick + it.id * 5) * 0.1) * 2);
      this.amb.glow(g, x, y + b - 3, 14, color, 0.7);
      g.fillStyle = OUTLINE; g.fillRect(x - 5, y - 9 + b, 10, 11);
      g.fillStyle = '#3a3044'; g.fillRect(x - 4, y - 8 + b, 8, 9);
      g.fillStyle = color;
      if (el === 0) { g.fillRect(x - 2, y - 3 + b, 4, 2); g.fillRect(x - 1, y - 6 + b, 2, 3); }
      else if (el === 1) { g.fillRect(x - 1, y - 7 + b, 2, 6); g.fillRect(x - 2, y - 4 + b, 4, 3); }
      else if (el === 2) { g.fillRect(x, y - 7 + b, 2, 3); g.fillRect(x - 2, y - 5 + b, 3, 2); g.fillRect(x - 1, y - 3 + b, 2, 3); }
      else { g.fillRect(x - 3, y - 4 + b, 6, 1); g.fillRect(x, y - 7 + b, 1, 7); g.fillRect(x - 2, y - 6 + b, 1, 1); g.fillRect(x + 2, y - 2 + b, 1, 1); g.fillRect(x + 2, y - 6 + b, 1, 1); g.fillRect(x - 2, y - 2 + b, 1, 1); }
    } else if (it.kind === C.IT_WEAPON) {
      this.drawShadow(x, it.y, it.z, 8);
      const color = WEAPON_COLOR[it.a];
      const b = -8 + Math.round(Math.sin((s.tick + it.id * 5) * 0.08) * 2);
      this.amb.glow(g, x, y + b, 16, color, 0.55);
      g.save();
      g.translate(x - 8, y + b);
      g.rotate(-0.5);
      const fake = { st: C.ST_FREE, t: 0, kind: 0 } as Actor;
      this.drawWeapon(WEAPON_SPRITE[it.a], (c) => c, false, fake, s.tick);
      g.restore();
      if (this.frame % 10 === 0) this.particles.push({ x: it.x + (Math.random() - 0.5) * 14, y: it.y, z: 4 + Math.random() * 10, vx: 0, vy: 0, vz: 0.4, life: 0, max: 24, color, size: 1, grav: 0 });
    } else if (it.kind === C.IT_PROJ) {
      this.drawShadow(x, it.y, it.z, 3);
      const dir = it.vx >= 0 ? 1 : -1;
      if (it.a === C.PR_ARROW) {
        g.fillStyle = it.c === 0 ? '#fff2c0' : '#ff8a8a'; g.fillRect(x - 6 * dir - (dir < 0 ? 0 : 0), y - 1, 10 * dir, 1);
        g.fillStyle = '#dfe6f0'; g.fillRect(x + 3 * dir, y - 2, 2, 3);
        g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(x - 14 * dir, y - 1, 8 * dir, 1);
      } else if (it.a === C.PR_CHAKRAM) {
        this.amb.glow(g, x, y, 14, 'rgba(170,230,255,0.8)', 0.8);
        g.save(); g.translate(x, y); g.rotate(this.frame * 0.7);
        g.fillStyle = '#bfeaff'; g.fillRect(-6, -1, 12, 2); g.fillRect(-1, -6, 2, 12);
        g.fillStyle = '#ffffff'; g.fillRect(-3, -3, 6, 6);
        g.fillStyle = '#2f8a8a'; g.fillRect(-1, -1, 2, 2);
        g.restore();
        if (this.frame % 2 === 0) this.particles.push({ x: it.x, y: it.y, z: it.z, vx: 0, vy: 0, vz: 0, life: 0, max: 10, color: '#bfeaff', size: 2, grav: 0 });
      } else {
        g.fillStyle = OUTLINE; g.fillRect(x - 4, y - 4, 8, 8);
        g.fillStyle = '#2a2a32'; g.fillRect(x - 3, y - 3, 6, 6);
        g.fillStyle = (this.frame >> 1) & 1 ? '#ffd24a' : '#ff5a2a'; g.fillRect(x, y - 6, 2, 3);
        this.particles.push({ x: it.x, y: it.y, z: it.z + 5, vx: 0, vy: 0, vz: 0.3, life: 0, max: 10, color: '#ffb347', size: 1, grav: 0 });
      }
    } else if (it.kind === C.IT_HAZARD) {
      const gy = C.GROUND_TOP + it.y;
      const colors = ['#ff8a2a', '#9dff7a', '#eaf2ff', '#bfeaff', '#ff6a2a', '#d08aff'];
      const color = colors[it.a] ?? '#ffffff';
      const k = Math.max(0, 1 - it.t / 60);
      g.globalAlpha = 0.25 + k * 0.4;
      g.fillStyle = color; g.beginPath(); g.ellipse(x, gy, 26 * k, 13 * k, 0, 0, 7); g.fill();
      g.globalAlpha = 1;
      g.strokeStyle = (this.frame >> 2) & 1 ? '#ffffff' : color;
      g.lineWidth = 1;
      g.beginPath(); g.ellipse(x, gy, 26, 13, 0, 0, 7); g.stroke();
      if (it.a === 0 || it.a === 3) {
        const fall = it.t * 5;
        g.fillStyle = OUTLINE; g.fillRect(x - 5, gy - fall - 15, 10, 15);
        g.fillStyle = it.a === 0 ? '#5a3020' : '#bfeaff'; g.fillRect(x - 4, gy - fall - 14, 8, 10); g.fillRect(x - 2, gy - fall - 5, 4, 4);
        g.fillStyle = it.a === 0 ? '#ff8a2a' : '#ffffff'; g.fillRect(x - 3, gy - fall - 13, 2, 6);
        if (it.a === 0) this.particles.push({ x: it.x, y: it.y, z: fall + 14, vx: 0, vy: 0, vz: 0.5, life: 0, max: 12, color: '#ff8a2a', size: 2, grav: 0 });
      } else if (it.a === 5) {
        for (let i = 0; i < 6; i++) { const ang = this.frame * 0.1 + i; g.fillStyle = color; g.fillRect(Math.round(x + Math.cos(ang) * 18), Math.round(gy + Math.sin(ang) * 9), 2, 2); }
      } else if (this.frame % 3 === 0) {
        this.particles.push({ x: it.x + (Math.random() - 0.5) * 30, y: it.y + (Math.random() - 0.5) * 10, z: 0, vx: 0, vy: 0, vz: 0.8 + Math.random(), life: 0, max: 16, color, size: 1.5, grav: 0 });
      }
    } else if (it.kind === C.IT_RITUAL) {
      const gy = C.GROUND_TOP + it.y;
      const left = it.t / C.RITUAL_TICKS;
      const colors = [0, 1, 2, 3].filter((i) => it.a & (1 << i)).map((i) => ELEMENT_COLORS[i]);
      this.amb.glow(g, x, gy, 50, colors[0], 0.25);
      g.lineWidth = 1;
      g.strokeStyle = 'rgba(255,255,255,0.25)';
      g.beginPath(); g.ellipse(x, gy, C.RITUAL_RADIUS, C.RITUAL_RADIUS / 2, 0, 0, 7); g.stroke();
      g.beginPath(); g.ellipse(x, gy, C.RITUAL_RADIUS - 10, C.RITUAL_RADIUS / 2 - 5, 0, 0, 7); g.stroke();
      g.strokeStyle = colors[Math.floor(this.frame / 6) % colors.length];
      g.lineWidth = 2;
      g.beginPath(); g.ellipse(x, gy, C.RITUAL_RADIUS, C.RITUAL_RADIUS / 2, 0, -Math.PI / 2, -Math.PI / 2 + left * Math.PI * 2); g.stroke();
      for (let i = 0; i < 8; i++) {
        const ang = this.frame * 0.04 + (i * Math.PI) / 4;
        g.fillStyle = colors[i % colors.length];
        g.fillRect(Math.round(x + Math.cos(ang) * (C.RITUAL_RADIUS - 5)), Math.round(gy + Math.sin(ang) * (C.RITUAL_RADIUS / 2 - 3)), 2, 2);
      }
      colors.forEach((color, i) => {
        const ang = -this.frame * 0.08 + (i * Math.PI * 2) / colors.length;
        const ox = Math.round(x + Math.cos(ang) * 14);
        const oy = Math.round(gy - 26 + Math.sin(ang) * 5);
        this.amb.glow(g, ox, oy, 10, color, 0.8);
        g.fillStyle = color; g.fillRect(ox - 2, oy - 2, 5, 5);
        g.fillStyle = '#ffffff'; g.fillRect(ox - 1, oy - 1, 2, 2);
      });
      if (this.frame % 2 === 0) {
        const ang = Math.random() * 7;
        this.particles.push({ x: it.x + Math.cos(ang) * C.RITUAL_RADIUS, y: it.y + Math.sin(ang) * C.RITUAL_RADIUS / 2, z: 0, vx: 0, vy: 0, vz: 1 + Math.random(), life: 0, max: 24, color: colors[Math.floor(Math.random() * colors.length)], size: 1, grav: 0 });
      }
    } else if (it.kind === C.IT_MAGMA) {
      const gy = C.GROUND_TOP + it.y;
      const fade = Math.min(1, it.t / 40);
      g.globalAlpha = fade;
      g.fillStyle = it.a ? '#1a1430' : '#7a1a0a'; g.beginPath(); g.ellipse(x, gy, 26, 13, 0, 0, 7); g.fill();
      g.fillStyle = it.a ? '#5a3aa0' : '#ff6a2a'; g.beginPath(); g.ellipse(x, gy, 21 + Math.sin(this.frame * 0.2 + it.id) * 2, 10, 0, 0, 7); g.fill();
      g.fillStyle = it.a ? '#bfeaff' : '#ffd24a'; g.beginPath(); g.ellipse(x - 3, gy - 1, 10, 4, 0, 0, 7); g.fill();
      g.globalAlpha = 1;
      this.amb.glow(g, x, gy, 34, it.a ? 'rgba(140,120,255,0.5)' : 'rgba(255,120,40,0.5)', fade * 0.7);
      if (this.frame % 4 === 0) this.particles.push({ x: it.x + (Math.random() - 0.5) * 36, y: it.y + (Math.random() - 0.5) * 12, z: 0, vx: 0, vy: 0, vz: 1.5 + Math.random() * 2, life: 0, max: 22, color: it.a ? '#bfeaff' : '#ffb347', size: 2, grav: 0.1 });
    }
  }

  private bolt(x0: number, y0: number, x1: number, y1: number, color: string): void {
    const g = this.main;
    g.strokeStyle = color;
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(x0, y0);
    const n = 6;
    for (let i = 1; i < n; i++) {
      g.lineTo(x0 + ((x1 - x0) * i) / n + (Math.random() - 0.5) * 14, y0 + ((y1 - y0) * i) / n + (Math.random() - 0.5) * 6);
    }
    g.lineTo(x1, y1);
    g.stroke();
    g.strokeStyle = '#ffffff';
    g.lineWidth = 1;
    g.stroke();
  }

  private drawSpell(s: State, it: Item, cam: number): void {
    const g = this.main;
    const e = C.SPELL_TICKS[it.a] - it.t;
    const x = it.x - cam;
    const gy = C.GROUND_TOP + it.y;
    const frost = (it.a & C.EL_FROST) !== 0;
    const core = it.a & 7;
    const struck = s.actors.filter((a) => (it.c === 0 ? isFoe(a.kind) : a.kind === C.K_HERO) && a.flash > 3);
    if (frost && e < 40) {
      // ice spikes erupt across the field
      for (let i = 0; i < 12; i++) {
        const sx = ((i * 97 + it.id * 31) % C.VIEW_W);
        const sy = C.GROUND_TOP + ((i * 53 + it.id * 17) % C.DEPTH);
        const h = Math.max(0, Math.sin(Math.min(1, (e - (i % 4) * 3) / 14) * Math.PI) * (14 + (i % 3) * 6));
        if (h <= 0) continue;
        g.fillStyle = '#bfeaff'; g.fillRect(sx - 2, sy - h, 4, h);
        g.fillStyle = '#ffffff'; g.fillRect(sx - 1, sy - h - 2, 2, h * 0.6);
        g.fillStyle = '#7fb8e0'; g.fillRect(sx + 1, sy - h * 0.7, 1, h * 0.7);
      }
      if (e % 2 === 0) this.particles.push({ x: s.camX + Math.random() * C.VIEW_W, y: Math.random() * C.DEPTH, z: 0, vx: 0, vy: 0, vz: 1 + Math.random() * 2, life: 0, max: 24, color: '#eaf8ff', size: 1.5, grav: 0.05 });
    }
    if (core & C.EL_STONE && core !== 5 && e < 40) {
      for (let i = 0; i < 4; i++) {
        this.particles.push({ x: s.camX + Math.random() * C.VIEW_W, y: Math.random() * C.DEPTH, z: 0, vx: (Math.random() - 0.5) * 2, vy: 0, vz: 2 + Math.random() * 4, life: 0, max: 30, color: core === 3 ? '#ff6a2a' : frost ? '#eaf2ff' : '#b89a6a', size: 2 + Math.random() * 2, grav: 0.3 });
      }
      this.shake = Math.max(this.shake, 3);
    }
    if (core === C.EL_FLAME || core === 7) {
      const wave = s.camX + (e / 40) * (C.VIEW_W + 60) - 30;
      if (e < 44) {
        const palette = frost ? ['#ffffff', '#d8f0ff', '#ffb0a0'] : ['#ff6a2a', '#ffd24a', '#c2401a'];
        for (let i = 0; i < 14; i++) {
          this.particles.push({ x: wave + (Math.random() - 0.5) * 30, y: Math.random() * C.DEPTH, z: 0, vx: 1.5, vy: 0, vz: 1.5 + Math.random() * 3.5, life: 0, max: 26, color: palette[i % 3], size: 2 + Math.random() * 2, grav: 0 });
        }
        this.amb.glow(g, wave - cam, C.GROUND_TOP + 40, 70, frost ? 'rgba(220,240,255,0.5)' : 'rgba(255,120,40,0.6)', 0.8);
      }
    }
    if (core === C.EL_STORM || core === 6 || core === 7) {
      for (const a of struck) {
        const ax = a.x - cam;
        const ay = C.GROUND_TOP + a.y - a.z - 14;
        if (core === C.EL_STORM) this.bolt(ax + (Math.random() - 0.5) * 40, 0, ax, ay, frost ? '#eaf8ff' : '#6fd3ff');
        else this.bolt(x, gy - 30, ax, ay, core === 6 ? (frost ? '#7dffd0' : '#ff7be8') : '#ffffff');
        this.amb.glow(g, ax, ay, 22, 'rgba(160,220,255,0.8)', 0.8);
      }
      if (core === 6) {
        this.amb.glow(g, x, gy - 30, 26, frost ? 'rgba(120,255,210,0.8)' : 'rgba(255,120,230,0.8)', 0.9);
        g.fillStyle = (this.frame >> 1) & 1 ? (frost ? '#7dffd0' : '#ff7be8') : '#6fd3ff';
        g.beginPath(); g.arc(x, gy - 30, 7 + Math.sin(this.frame * 0.5) * 2, 0, 7); g.fill();
        g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x, gy - 30, 3, 0, 7); g.fill();
      }
    }
    if (core === 5 || core === 7) {
      const pulling = e < (core === 5 ? 150 : 120);
      if (pulling) {
        for (let i = 0; i < 3; i++) {
          const r = 70 - ((this.frame * 2 + i * 23) % 70);
          g.strokeStyle = `rgba(${core === 7 ? '255,255,255' : frost ? '150,230,255' : '160,110,255'},${0.2 + (1 - r / 70) * 0.6})`;
          g.lineWidth = 1;
          g.beginPath(); g.ellipse(x, gy, r, r / 2, 0, 0, 7); g.stroke();
        }
        g.fillStyle = '#12061c'; g.beginPath(); g.ellipse(x, gy, 9, 5, 0, 0, 7); g.fill();
        const ang = Math.random() * 7;
        this.particles.push({ x: it.x + Math.cos(ang) * 80, y: it.y + Math.sin(ang) * 30, z: 4, vx: -Math.cos(ang) * 2.5, vy: -Math.sin(ang) * 1, vz: 0, life: 0, max: 30, color: frost ? '#bfeaff' : '#b08aff', size: 1.5, grav: 0 });
      } else if (e < (core === 5 ? 158 : 130)) {
        this.spark(it.x, it.y, 8, 10, core === 7 ? '#ffffff' : '#b08aff', 5, 2);
        if (e === (core === 5 ? 151 : 121)) this.bursts.push({ kind: 'ring', x: it.x, y: it.y, life: 0, max: 20, color: '#ffffff', r: 90 });
        this.shake = 6;
        this.flashScreen = Math.max(this.flashScreen, core === 7 ? 10 : 4);
      }
    }
  }

  private text(str: string, x: number, y: number, size: number, color: string, align: CanvasTextAlign = 'left', outline = true): void {
    const h = this.h;
    h.font = `bold ${size}px ${FONT}`;
    h.textAlign = align;
    h.textBaseline = 'top';
    if (outline) {
      h.lineWidth = Math.max(1.5, size / 4);
      h.strokeStyle = '#120a14';
      h.lineJoin = 'round';
      h.strokeText(str, x, y);
    }
    h.fillStyle = color;
    h.fillText(str, x, y);
  }

  private wrap(str: string, x: number, y: number, width: number, size: number, color: string): void {
    const h = this.h;
    h.font = `bold ${size}px ${FONT}`;
    let line = '';
    let row = 0;
    for (const word of str.split(' ')) {
      const next = line ? `${line} ${word}` : word;
      if (h.measureText(next).width > width && line) {
        this.text(line, x, y + row * (size + 2), size, color, 'center', false);
        line = word;
        row++;
      } else {
        line = next;
      }
    }
    if (line) this.text(line, x, y + row * (size + 2), size, color, 'center', false);
  }

  private drawHud(view: View, cam: number): void {
    const h = this.h;
    const s = view.state;
    h.setTransform(1, 0, 0, 1, 0, 0);
    h.clearRect(0, 0, this.hud.width, this.hud.height);
    h.setTransform(this.hudScale, 0, 0, this.hudScale, 0, 0);

    for (const f of this.floaters) {
      f.life++;
      if (f.life < 0) continue;
      h.globalAlpha = Math.max(0, 1 - f.life / 44);
      this.text(f.text, f.x - cam, f.y - f.life * 0.5, f.size, f.color, 'center');
    }
    h.globalAlpha = 1;
    this.floaters = this.floaters.filter((f) => f.life < 44);
    if (view.attract) return;

    const players = s.players.filter((p) => p.conn);
    players.forEach((p, i) => {
      const x = 5 + i * 119;
      const name = view.roster.find((r) => r.slot === p.slot)?.name ?? `P${p.slot + 1}`;
      const a = byId(s, p.actor);
      h.fillStyle = 'rgba(18,10,20,0.74)';
      h.fillRect(x - 2, 3, 114, p.wpn ? 33 : 26);
      h.fillStyle = CLASS_COLORS[p.cls];
      h.fillRect(x - 2, 3, 2, p.wpn ? 33 : 26);
      this.text(name + (p.slot === view.you ? ' *' : ''), x + 3, 5, 7, CLASS_COLORS[p.cls], 'left', false);
      this.text(String(p.score), x + 109, 5, 7, '#f4e8d8', 'right', false);
      h.fillStyle = '#3a1a20'; h.fillRect(x + 3, 15, 70, 4);
      if (a) {
        const frac = Math.max(0, a.hp / a.maxHp);
        h.fillStyle = frac > 0.3 ? '#6adf7a' : '#ff5a4a';
        h.fillRect(x + 3, 15, 70 * frac, 4);
        h.fillStyle = 'rgba(255,255,255,0.3)'; h.fillRect(x + 3, 15, 70 * frac, 1);
      } else {
        this.text(p.lives > 0 ? 'RETURNING' : 'FALLEN', x + 4, 13.5, 6, '#ff8a8a', 'left', false);
      }
      this.text(`x${p.lives}`, x + 109, 13, 7, '#ff8a8a', 'right', false);
      let fx = x + 3;
      for (let k = 0; k < p.flasks; k++) { h.fillStyle = '#ff7a2a'; h.fillRect(fx, 21.5, 4, 4.5); h.fillStyle = '#ffd24a'; h.fillRect(fx + 1, 22.5, 1.5, 1.5); fx += 6; }
      for (let el = 0; el < 4; el++) {
        if (!(p.rune & (1 << el))) continue;
        h.fillStyle = '#3a3044'; h.fillRect(fx + 1, 21, 5.5, 5.5);
        h.fillStyle = ELEMENT_COLORS[el]; h.fillRect(fx + 2.5, 22.5, 2.5, 2.5);
        fx += 7;
      }
      for (let k = 0; k < p.shards; k++) { h.fillStyle = '#ff7be8'; h.fillRect(x + 104 - k * 6, 21.5, 4, 4.5); }
      if (p.wpn) {
        this.text(`${C.WEAPONS[p.wpn].name} ${p.uses}`, x + 3, 28, 5.5, WEAPON_COLOR[p.wpn], 'left', false);
      }
      let boons = 0;
      for (let b = 0; b < C.BOON_COUNT; b++) boons += boonLevel(p, b);
      for (let k = 0; k < boons; k++) { h.fillStyle = '#ffd24a'; h.fillRect(x + 76 + k * 3, 16, 2, 2); }
    });

    const me = s.players.find((p) => p.slot === view.you);
    if (me && me.chain >= 3 && s.phase <= C.PH_CLEAR) {
      const pulse = me.chainT > 140 ? 2 : 0;
      this.text(`${me.chain}`, 14, 44, 16 + pulse, me.chain >= 30 ? '#ff7be8' : me.chain >= 15 ? '#ffd24a' : '#f4e8d8', 'left');
      this.text('HIT CHAIN', 14, 63, 5.5, '#c8b8a8', 'left');
      h.fillStyle = '#120a14'; h.fillRect(14, 71, 40, 2);
      h.fillStyle = '#ffd24a'; h.fillRect(14, 71, 40 * (me.chainT / 150), 2);
    }

    const big = s.actors.find((a) => a.kind === C.K_REVENANT) ?? s.actors.find((a) => a.kind === C.K_BOSS);
    if (big && big.x > cam - 60 && big.x < cam + C.VIEW_W + 60) {
      const rev = big.kind === C.K_REVENANT;
      const info = view.revs.find((r) => r.stage === s.stage);
      const label = rev ? (info?.title ?? 'Nameless Revenant') : C.STAGES[s.stage].boss;
      const w = 220;
      const x = (C.VIEW_W - w) / 2;
      this.text(label.toUpperCase(), C.VIEW_W / 2, 250, 7, rev ? '#ff7be8' : '#ffd9a0', 'center');
      h.fillStyle = '#120a14'; h.fillRect(x - 1, 260, w + 2, 6);
      h.fillStyle = rev ? '#c23ad0' : '#e0483a';
      h.fillRect(x, 261, w * Math.max(0, big.hp / big.maxHp), 4);
      h.fillStyle = 'rgba(255,255,255,0.3)'; h.fillRect(x, 261, w * Math.max(0, big.hp / big.maxHp), 1);
    }

    const foes = s.actors.some((a) => isFoe(a.kind));
    if (s.phase === C.PH_PLAY && !s.locked && !foes && s.wave < C.STAGES[s.stage].waves.length && (this.frame >> 4) & 1) {
      this.text('GO >>', C.VIEW_W - 12, 120, 14, '#ffd24a', 'right');
    }
    if (s.stage === 0 && s.wave === 0 && s.phase === C.PH_PLAY && s.tick < 1100) {
      this.text('MOVE arrows/WASD   J attack   K jump   L magic   E mount / pick up weapon', C.VIEW_W / 2, 238, 6, '#f4e8d8', 'center');
      this.text('double-tap left/right: run   double-tap up/down: dodge roll   run+attack: tackle', C.VIEW_W / 2, 248, 5.5, '#c8b8a8', 'center');
      this.text('attack+jump: spin   back + 3rd hit: throw   smash barrels, crates and urns for loot', C.VIEW_W / 2, 256, 5.5, '#c8b8a8', 'center');
    }
    const mine = me ? byId(s, me.actor) : undefined;
    if (mine && !me!.wpn) {
      const near = s.items.find((it) => it.kind === C.IT_WEAPON && Math.abs(it.x - mine.x) < 16 && Math.abs(it.y - mine.y) < 11);
      if (near) this.text(`E: take ${C.WEAPONS[near.a].name}`, near.x - cam, C.GROUND_TOP + near.y - 30, 6, WEAPON_COLOR[near.a], 'center');
    }
    for (const it of s.items) {
      if (it.kind !== C.IT_RITUAL) continue;
      const joined = me ? it.c & (1 << me.slot) : 1;
      this.text(`${C.SPELL_NAMES[it.a].toUpperCase()} x${it.b}`, it.x - cam, C.GROUND_TOP + it.y - 52, 7, '#ffffff', 'center');
      if (!joined && me && me.flasks > 0 && (this.frame >> 3) & 1) {
        this.text('STEP IN + MAGIC TO FUSE', it.x - cam, C.GROUND_TOP + it.y - 62, 6, '#ffd24a', 'center');
      }
    }

    if (this.banner && this.frame < this.banner.until && s.phase !== C.PH_BOON) {
      const left = this.banner.until - this.frame;
      h.globalAlpha = Math.min(1, left / 20);
      h.fillStyle = 'rgba(18,10,20,0.6)';
      h.fillRect(0, 62, C.VIEW_W, 34);
      this.text(this.banner.title, C.VIEW_W / 2, 66, 14, this.banner.color, 'center');
      this.text(this.banner.sub, C.VIEW_W / 2, 84, 7, '#f4e8d8', 'center');
      h.globalAlpha = 1;
    }

    const overlay = (title: string, color: string, lines: string[]): void => {
      h.fillStyle = 'rgba(12,6,14,0.72)';
      h.fillRect(0, 96, C.VIEW_W, 30 + lines.length * 12);
      this.text(title, C.VIEW_W / 2, 102, 16, color, 'center');
      lines.forEach((line, i) => this.text(line, C.VIEW_W / 2, 124 + i * 11, 7, '#f4e8d8', 'center'));
    };
    if (s.phase === C.PH_CLEAR && s.phaseT > 20) {
      overlay('STAGE CLEARED', '#ffd24a', [s.stage < C.STAGES.length - 1 ? 'The road goes deeper.' : 'The Cinder Crown lies unclaimed...']);
    } else if (s.phase === C.PH_BOON) {
      this.drawBoons(view, me);
    } else if (s.phase === C.PH_DUEL) {
      const secs = Math.max(0, Math.ceil((C.DUEL_TICKS - s.phaseT) / C.TICK_HZ));
      overlay('THE CROWN WHISPERS', '#ff7be8', [`Shard-bearers: strike for the throne, or hold USE (E) together to break the curse.  ${secs}s`]);
      s.players.filter((p) => p.conn && p.shards > 0).forEach((p, i) => {
        h.fillStyle = '#120a14'; h.fillRect(150 + i * 50, 140, 40, 4);
        h.fillStyle = CLASS_COLORS[p.cls]; h.fillRect(150 + i * 50, 140, 40 * Math.min(1, p.kneel / C.KNEEL_TICKS), 4);
      });
    } else if (s.phase === C.PH_WIPE) {
      const f = view.over?.fallen;
      overlay('THE BLOODLINE FALLS', '#ff5a4a', f
        ? [`${f.name} will rise again as`, f.title.toUpperCase(), `"${f.taunt}"`]
        : ['Somewhere, the crown is learning a new name...']);
    } else if (s.phase === C.PH_END) {
      const total = s.players.reduce((sum, p) => sum + p.score, 0);
      if (s.ending === C.END_PACT) overlay('THE CURSE IS BROKEN', '#9fe8ff', ['You knelt together and the crown went dark.', `Pact ending  -  ${total} points`]);
      else if (s.ending === C.END_USURPER) {
        const name = view.over?.winner || view.roster.find((r) => r.slot === s.winner)?.name || 'A usurper';
        overlay(`${name.toUpperCase()} TAKES THE CROWN`, '#ff7be8', ['One bloodline rules. The rest remember.', `Usurper ending  -  ${total} points`]);
      } else overlay('FELLOWSHIP', '#ffd24a', ['The crown is buried, and no one looks back.', `Fellowship ending  -  ${total} points`]);
    }
  }

  private drawBoons(view: View, me: Player | undefined): void {
    const h = this.h;
    const s = view.state;
    h.fillStyle = 'rgba(10,5,12,0.82)';
    h.fillRect(0, 0, C.VIEW_W, C.VIEW_H);
    this.text('THE EMBERS OFFER A BOON', C.VIEW_W / 2, 40, 14, '#ffd24a', 'center');
    const secs = Math.max(0, Math.ceil((C.BOON_TICKS - s.phaseT) / C.TICK_HZ));
    this.text(`next: ${C.STAGES[Math.min(C.STAGES.length - 1, s.stage + 1)].name}   -   ${secs}s`, C.VIEW_W / 2, 58, 6.5, '#c8b8a8', 'center');
    if (me && me.conn) {
      for (let k = 0; k < 3; k++) {
        const boon = boonOption(me, k);
        const def = C.BOONS[boon] ?? C.BOONS[0];
        const x = 72 + k * 116;
        const chosen = me.pick === k;
        const lift = chosen && !me.picked ? -4 : 0;
        h.fillStyle = chosen ? 'rgba(70,36,20,0.95)' : 'rgba(30,18,34,0.95)';
        h.fillRect(x, 84 + lift, 104, 84);
        h.strokeStyle = chosen ? '#ffd24a' : '#4a2a44';
        h.lineWidth = chosen ? 2 : 1;
        h.strokeRect(x, 84 + lift, 104, 84);
        this.text(def.name.toUpperCase(), x + 52, 94 + lift, 9, chosen ? '#ffd24a' : '#f4e8d8', 'center', false);
        this.wrap(def.text, x + 52, 114 + lift, 92, 6.5, '#d8c8c0');
        const level = boonLevel(me, boon);
        for (let i = 0; i < C.BOON_MAX; i++) {
          h.fillStyle = i < level ? '#ffd24a' : i === level ? '#ff7a2a' : '#3a2a3a';
          h.fillRect(x + 37 + i * 11, 154 + lift, 8, 5);
        }
      }
      this.text(me.picked ? 'Taken. Waiting for the others...' : 'LEFT / RIGHT to choose   -   ATTACK to take', C.VIEW_W / 2, 182, 7, me.picked ? '#7dff9a' : '#f4e8d8', 'center');
    }
    const players = s.players.filter((p) => p.conn);
    players.forEach((p, i) => {
      const name = view.roster.find((r) => r.slot === p.slot)?.name ?? `P${p.slot + 1}`;
      const status = p.picked ? C.BOONS[boonOption(p, p.pick)]?.name ?? 'ready' : 'choosing...';
      this.text(`${name}: ${status}`, C.VIEW_W / 2 + (i - (players.length - 1) / 2) * 110, 206, 6.5, p.picked ? CLASS_COLORS[p.cls] : '#8a7a80', 'center');
    });
  }
}
