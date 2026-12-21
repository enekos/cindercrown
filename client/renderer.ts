import * as C from '../shared/constants.ts';
import { boonLevel, boonOption, byId, isFoe, isMount } from '../shared/simulation.ts';
import type { Actor, Item, Player, RevenantInfo, RosterEntry, State } from '../shared/types.ts';
import { CLASS_COLORS, ELEMENT_COLORS, partyFace, gather, discharge, WEAPON_SPRITE, blit, drawCrab, drawFigure, drawMount, missile, sorcery,
  bridle, drawWeapon, drawWisp, lookOf, preloadSheets, spark } from '@cindercrown/sprites';
import { INK, makeCanvas, outline, pixels, rect } from '@cindercrown/sprites/pixels';
import { strideTicks, travelAngle, turnStep } from '@cindercrown/sprites/motion';
import { hasArt } from '../shared/combat.ts';
import { MARGIN, RoadCamera } from './camera.ts';
import { shimmer } from './inlays.ts';
import { drawRubble } from './sites.ts';
import { pylonArcs, trapFloors } from './machines.ts';
import { traps } from '../shared/encounters.ts';
import { animateRifts } from './rifts.ts';
import { slag } from './roadside.ts';
import { dangerZone, paintProp, interactionHint, plume } from './scenery.ts';
import { BOON_ICONS } from './details.ts';
import { LAST_LEVEL, levelOf, xpAt, type Home, type Journey } from './progression.ts';
import type { Audio, Sfx } from './audio.ts';
import { Ambience, FAR, MID, NEAR, buildBackdrop, type Backdrop } from './backdrop.ts';

export interface View {
  progress?: { home: Home; run: Journey };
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
interface Floater { x: number; y: number; rise: number; text: string; life: number; color: string; size: number }
interface Burst { kind: 'ring' | 'plume' | 'bolt' | 'pillar'; x: number; y: number; life: number; max: number; color: string; r: number }
const FONT = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace';
const OUTLINE = INK;
const HEART = pixels({ r: '#ee4658', h: '#ffac90', d: '#ad2851' }, `
  .rr.rr.
  rhrrrrr
  rrrrrrr
  .rrrrd.
  ..rrd..
  ...d...`);
const FLASK = pixels({ h: '#fff5c3', r: '#ff5b24', o: '#ffa326' }, `
  .hhh.
  ..h..
  .hhh.
  oohho
  rhoor
  rrrrr
  .rrr.`);
const SPR_W = 280;
const SPR_H = 236;
const OX = 140;
const OY = 172;

const WEAPON_COLOR = ['', '#ff8a3a', '#9fe8ff', '#c8c8d8', '#c9a15a', '#bfeaff', '#ff5a4a',
  '#ff9c2d', '#daff70', '#e7a5ff', '#65f3ff'];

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
  private lens = new RoadCamera();
  private road = makeCanvas(C.VIEW_W+2*MARGIN,C.VIEW_H-C.GROUND_TOP)[1];
  private still = window.matchMedia('(prefers-reduced-motion: reduce)');
  private backdrops = new Map<number, Backdrop>();
  private particles: Particle[] = [];
  private floaters: Floater[] = [];
  private bursts: Burst[] = [];
  private seen = new Map<number, Pick<Actor, 'hp'|'st'|'atkN'|'kind'|'sub'|'x'|'y'|'z'|'frz'|'buf'|'t'|'face'|'vz'>
    & { angle: number; turned: number }>();
  private seenItems = new Map<number, { kind: number; a: number; c: number; x: number; y: number; z: number }>();
  private lastStage = -1;
  private lastPhase = -1;
  private shake = 0;
  private flashScreen = 0;
  private frame = 0;
  private banner: { title: string; sub: string; until: number; color: string } | null = null;
  private lastLevel = 0;
  private levelUntil = 0;
  private marker: { x: number; y: number; color: string } | null = null;
  private hudScale = 1;
  private study = new URLSearchParams(location.search).get('sprites') === 'cc0';
  private touch = window.matchMedia('(pointer: coarse)');

  constructor(game: HTMLCanvasElement, hud: HTMLCanvasElement, audio: Audio) {
    preloadSheets(this.study);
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

  screenX(hero: Actor, cam:number):number {
    return this.lens.x(hero.x-cam,hero.y);
  }

  resize(): void {
    const rect = this.game.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    this.hud.width = Math.max(1, Math.round(rect.width * dpr));
    this.hud.height = Math.max(1, Math.round(rect.height * dpr));
    this.hudScale = this.hud.width / C.VIEW_W;
  }

  reset(): void {
    this.lens.reset();
    this.seen.clear();
    this.seenItems.clear();
    this.particles.length = 0;
    this.floaters.length = 0;
    this.bursts.length = 0;
    this.lastStage = -1;
    this.lastPhase = -1;
    this.banner = null;
    this.lastLevel = this.levelUntil = 0;
  }

  private spark(x: number, y: number, z: number, n: number, color: string, speed = 2, size = 1.5, grav = 0.15): void {
    for (let i = 0; i < n; i++) {
      const ang = Math.random() * Math.PI * 2;
      const v = speed * (0.3 + Math.random());
      this.particles.push({ x, y, z, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v * 0.2, vz: Math.abs(Math.sin(ang)) * v + 0.5, life: 0, max: 14 + Math.random() * 16, color, size, grav });
    }
  }

  private boom(x: number, y: number, color: string, r = 44, fire = true): void {
    this.bursts.push({ kind: 'ring', x, y, life: 0, max: 16, color, r });
    this.spark(x, y, 6, 22, color, 4, 2);
    this.spark(x, y, 6, 10, '#ffffff', 2.5, 1.5);
    this.shake = Math.max(this.shake, 6);
    if (fire) this.bursts.push({ kind: 'plume', x, y, life: 0, max: 37, color: '', r: Math.round(r * 0.53) });
  }

  /** Sounds and effects come from diffing displayed states, so they survive prediction and rollback. */
  observe(view: View): void {
    const s = view.state;
    const quiet = view.attract;
    const play = (name: Sfx): void => { if (!quiet) this.audio.play(name); };
    if (view.progress) {
      const level = levelOf(view.progress.home);
      if (this.lastLevel && level > this.lastLevel) {
        this.levelUntil = s.tick + 130;
        const hero = byId(s,s.players[0].actor);
        if (hero) {
          this.spark(hero.x,hero.y,18,36,'#ffec82',4,2,.02);
          this.bursts.push({kind:'ring',x:hero.x,y:hero.y,life:0,max:32,color:'#ffd95c',r:43});
        }
        play('boon');
      }
      this.lastLevel = level;
    }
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
        if (a.st===C.ST_CHARGE && a.t>=C.CHARGE_TICKS && (p.st!==C.ST_CHARGE || p.t<C.CHARGE_TICKS)) {
          play('bell');
          this.spark(a.x,a.y,30,12,ELEMENT_COLORS[a.sub],2);
        }
        if (a.st===C.ST_RELEASE && a.t>=C.RELEASE_HIT && (p.st!==C.ST_RELEASE || p.t<C.RELEASE_HIT)) {
          play((['quake','flame','storm','freeze'] as const)[a.sub]);
          this.floaters.push({x:a.x,y:a.y,rise:64,text:C.CHARGED[a.sub].name.toUpperCase(),life:0,
            color:CLASS_COLORS[a.sub],size:8});
        }
        const solo = a.kind===C.K_HERO && s.players.find(q=>q.slot===a.slot && q.solo);
        if (solo) {
          if (a.st===C.ST_FREE && p.st===C.ST_AIRATK && hasArt(solo,C.EARTHSHAKER)) {
            this.bursts.push({kind:'ring',x:a.x,y:a.y,life:0,max:18,color:'#ffc284',r:66});
            this.dust(a.x,a.y,20);
            play('quake');
          }
          if (a.st===C.ST_AIR && p.st===C.ST_AIR && a.vz>3 && p.vz<a.vz && solo.solo?.jumped) {
            this.spark(a.x,a.y,a.z,18,'#abdcff',3,2,.07);
            play('jump');
          }
          if (a.inv>140 && a.hp===1 && lost>0 && solo.solo?.saved) {
            this.floaters.push({x:a.x,y:a.y,rise:72,text:'LAST STAND',life:0,color:'#ffe3a2',size:9});
            this.spark(a.x,a.y,20,28,'#fff78b',3,2,.06);
            play('bell');
          }
        }
        const trap = a.kind === C.K_PROP && traps[a.sub];
        if (trap && a.t <= trap.live + trap.warning && p.t > trap.live + trap.warning) play('warn');
        if (a.kind === C.K_PROP && a.sub === C.PROP_SENTRY && p.face !== a.face) {
          play('equip');
          this.spark(a.x, a.y, 22, 16, '#92ffa4', 2);
          this.floaters.push({ x: a.x, y: a.y, rise: 42, text: 'ALLIED', life: 0, color: '#91ff97', size: 8 });
        }
        if (lost > 0 && a.kind !== C.K_CRAB && a.kind !== C.K_PROP) {
          const heavy = lost >= 14 || a.st === C.ST_DOWN;
          play(a.kind === C.K_HERO && a.slot === view.you ? 'hurt' : heavy ? 'heavy' : 'hit');
          this.spark(a.x, a.y, a.z + 18, heavy ? 12 : 6, a.kind === C.K_HERO ? '#ff5a5a' : '#ffe08a', heavy ? 3 : 2);
          if (heavy) this.bursts.push({ kind: 'ring', x: a.x, y: a.y, life: 0, max: 10, color: '#fff2c0', r: 18 });
          this.shake = Math.max(this.shake, Math.min(7, lost / 3));
          this.floaters.push({ x: a.x, y: a.y, rise: a.z+54, text: String(lost), life: 0, color: a.kind === C.K_HERO ? '#ff8a8a' : lost >= 20 ? '#ffd24a' : '#fff2c0', size: lost >= 20 ? 10 : 7 });
        }
        if (lost < 0 && a.kind === C.K_HERO && a.st !== C.ST_AIR) {
          this.floaters.push({ x: a.x, y: a.y, rise: 40, text: `+${-lost}`, life: 0, color: '#7dff9a', size: 7 });
        }
        if (a.kind === C.K_CRAB && lost < 0) play('crab');
        if (a.kind === C.K_PROP && lost > 0) {
          if (a.hp > 0) {
            play('hit');
            this.spark(a.x, a.y, 8, 5, '#c9a15a', 2);
          } else if (a.sub === C.PROP_RACK) {
            const id = C.RACK_WEAPON[s.stage];
            play('equip');
            this.spark(a.x, a.y, 20, 12, WEAPON_COLOR[id], 2.5);
            this.floaters.push({ x: a.x, y: a.y, rise: 42, text: C.WEAPONS[id].name.toUpperCase(), life: 0, color: WEAPON_COLOR[id], size: 8 });
          } else if (a.sub === C.PROP_BELL) {
            play('bell');
            this.bursts.push({ kind: 'ring', x: a.x, y: a.y, life: 0, max: 35, color: '#91ff97', r: 82 });
            this.spark(a.x, a.y, 22, 18, '#b9ff9b', 2, 2, 0.02);
          } else if (a.sub === C.PROP_CANNON) {
            play('cannon');
            this.bursts.push({ kind: 'plume', x: a.x + 23, y: a.y - 10, life: 0, max: 28, color: '', r: 14 });
            this.spark(a.x + 19, a.y, 16, 16, '#ffb452', 4);
            this.shake = Math.max(this.shake, 5);
          } else if (a.sub === C.PROP_CAGE) {
            play('rescue');
            this.spark(a.x, a.y, 18, 18, '#ddc3a9', 3, 2.5);
            this.floaters.push({ x: a.x, y: a.y, rise: 82, text: a.lastHit < 0 ? 'FREED!' : 'THANKS! +300', life: 0, color: '#fff68a', size: 9 });
          } else if (a.sub === C.PROP_KEG) play('fuse');
        }
        if (a.kind !== C.K_PROP && a.atkN !== p.atkN && a.st !== C.ST_DOWN) play('swing');
        if (a.frz > 0 && p.frz === 0) { play('freeze'); this.spark(a.x, a.y, a.z + 14, 10, '#bfeaff', 2, 1.5, 0.05); }
        if (a.buf === 10 && p.buf < 10 && (a.kind === C.K_SHIELD || a.kind === C.K_BOSS) && a.st !== C.ST_DOWN) {
          play('clang');
          this.spark(a.x + a.face * 8, a.y, a.z + 18, 8, '#ffffff', 3, 1);
          this.floaters.push({ x: a.x, y: a.y, rise: 40, text: 'BLOCK', life: 0, color: '#c8d4e8', size: 6 });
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
      const target = travelAngle(a);
      const angle = p && p.st === C.ST_FREE && a.st === C.ST_FREE && a.t >= p.t
        ? turnStep(p.angle,target,a.t-p.turned) : target;
      // Do not bank time in a settled stance. The first turn out of a long
      // guard should still show the intervening three-quarter drawing.
      const turned = angle !== target && p && p.angle === angle && p.st === a.st && a.t >= p.t ? p.turned : a.t;
      if (p && a.kind === C.K_HERO && a.st === C.ST_FREE && p.st === C.ST_FREE && !a.z &&
        !a.frz && a.t > p.t && (a.x !== p.x || a.y !== p.y) && (a.mount || a.sub !== C.CLS_RIME)) {
        const cycle = a.mount ? 16 : strideTicks(a,!!a.run);
        const beat = Math.floor(a.t*2/cycle);
        if (beat !== Math.floor(p.t*2/cycle)) {
          const side = beat%2 ? -1 : 1;
          this.dust(a.x - a.vx*4 + (angle ? side*4 : 0), a.y-a.vy*5, a.mount || a.run ? 3 : 1);
        }
      }
      this.seen.set(a.id, { hp, st: a.st, atkN: a.atkN, kind: a.kind, sub: a.sub, x: a.x, y: a.y, z: a.z,
        frz: a.frz, buf: a.buf, t: a.t, face: a.face, vz:a.vz, angle, turned });
    }
    for (const [id, p] of this.seen) {
      if (now.has(id)) continue;
      if (p.kind === C.K_PROP && p.sub !== C.PROP_CAGE && onScreen(p.x)) {
        if (p.sub === C.PROP_KEG) {
          play('explode');
          this.boom(p.x, p.y, '#ff8723', 55);
        } else if (p.sub === C.PROP_CRYSTAL) {
          play('freeze');
          this.boom(p.x, p.y, '#67eeff', 62, false);
          this.spark(p.x, p.y, 18, 20, '#aaffff', 4, 3);
        } else {
          play('break');
          const debris = p.sub === C.PROP_BLOOM ? '#a0eb45' : p.sub >= C.PROP_SPIKES ? '#b794a7' : p.sub === C.PROP_URN ? '#f29278' : '#b56c37';
          this.spark(p.x, p.y, 8, 14, debris, 3, 2.5, 0.25);
          this.spark(p.x, p.y, 8, 6, '#f2c14e', 2, 1.5);
        }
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
        if (it.kind === C.IT_PROJ && it.a !== C.PR_SHOT) play(it.a === C.PR_BOMB ? 'jump' : 'arrow');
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
        this.floaters.push({ x: p.x, y: p.y, rise: 30, text: C.WEAPONS[p.a].name.toUpperCase(), life: -30, color: WEAPON_COLOR[p.a], size: 7 });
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
    if (mask >= C.OAK_WARD) {
      const cls = (mask - C.OAK_WARD) % C.CLASS_COUNT;
      play((['bell', 'flame', 'storm', 'freeze'] as const)[cls]);
      this.spark(it.x, it.y, 26, 22, ELEMENT_COLORS[cls], 3, 1.5, .04);
      this.floaters.push({ x: it.x, y: it.y, rise: 68, text: C.SPELL_NAMES[mask].toUpperCase(),
        life: 0, color: ELEMENT_COLORS[cls], size: 9 });
      return;
    }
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
    const hero = byId(s,s.players.find(p=>p.slot===view.you)?.actor ?? 0);
    const lens=this.lens;
    lens.follow(s.stage,cam,hero?.y ?? C.DEPTH/2,s.tick,this.still.matches);
    const tilt=lens.horizon-C.GROUND_TOP;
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
    g.drawImage(b.far, -Math.round(cam * FAR), Math.round(tilt*.2));
    g.drawImage(b.mid, -Math.round(cam * MID), Math.round(tilt*.53));
    g.drawImage(b.near, -Math.round(cam * NEAR), tilt);
    const road=this.road;
    road.setTransform(1,0,0,1,0,0);
    road.drawImage(b.ground,-cam,0);
    road.translate(MARGIN,-C.GROUND_TOP);
    shimmer(road,s.stage,cam,s.tick);
    animateRifts(road, s.stage, cam, this.frame);
    drawRubble(road, s, cam);
    trapFloors(road, s, cam);
    lens.floor(g,road.canvas);
    pylonArcs(g,s,cam,lens);
    g.save();
    g.translate(0,tilt);
    slag(g, Math.round(cam * NEAR), this.frame, b.ladles);
    g.restore();
    g.save();
    if (s.stage===4) g.translate(0,tilt);
    this.amb.lights(g, s.stage, this.frame, cam);
    g.restore();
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
      list.push({ y: a.y + (view.offsets.get(a.id)?.y ?? 0), draw: () => this.drawActor(view, a, cam) });
    }
    list.sort((p, q) => p.y - q.y);
    this.marker = null;
    for (const entry of list) entry.draw();
    this.g = g;
    for (const it of s.items) {
      if (it.kind === C.IT_SPELL) this.drawSpell(s, it, cam);
      if (it.kind === C.IT_ARC) this.bolt(lens.x(it.x-cam,it.y),lens.y(it.y)-it.z-19,
        lens.x(it.vx-cam,it.vz),lens.y(it.vz)-it.b-19,'#ee9aff');
    }
    this.drawBursts(cam);

    for (const p of this.particles) {
      p.life++;
      p.x += p.vx; p.y += p.vy; p.z += p.vz; p.vz -= p.grav;
      if (p.z < 0 && p.grav > 0) { p.z = 0; p.vz *= -0.4; }
      g.globalAlpha = Math.max(0, 1 - p.life / p.max);
      g.fillStyle = p.color;
      g.fillRect(Math.round(lens.x(p.x-cam,p.y)), Math.round(lens.y(p.y)-p.z), p.size, p.size);
    }
    g.globalAlpha = 1;
    this.particles = this.particles.filter((p) => p.life < p.max);
    if (this.particles.length > 700) this.particles.splice(0, this.particles.length - 700);

    g.setTransform(1, 0, 0, 1, 0, 0);
    this.amb.weather(g, s.stage, this.frame, cam, b.fore);
    this.drawMarker(sx, sy);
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

  // Keep the local player's pointer visible behind taller fighters and spell effects.
  private drawMarker(sx: number, sy: number): void {
    if (!this.marker) return;
    const x = this.marker.x + sx;
    const y = this.marker.y + sy;
    for (let i = 0; i < 4; i++) {
      rect(this.main, INK, x - 4 + i, y + i, 9 - i * 2, 2);
      rect(this.main, this.marker.color, x - 3 + i, y + i, 7 - i * 2, 1);
    }
    rect(this.main, '#fffcd2', x - 3, y, 7);
  }

  private drawBursts(cam: number): void {
    const g = this.main;
    for (const b of this.bursts) {
      b.life++;
      const k = b.life / b.max;
      const x = Math.round(this.lens.x(b.x-cam,b.y));
      const gy = this.lens.y(b.y);
      g.globalAlpha = Math.max(0, 1 - k);
      if (b.kind === 'plume') {
        g.globalAlpha = Math.min(1, (1 - k) * 2);
        plume(g, x, Math.round(gy), k, b.r);
      } else if (b.kind === 'ring') {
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
    const k = Math.max(0.35, 1 - Math.max(0, z) / 130);
    const cx = Math.round(x), cy = Math.round(this.lens.y(y) + 1);
    g.fillStyle = 'rgba(14,5,21,0.30)';
    g.beginPath();
    g.ellipse(cx, cy, w * k, w * k * 0.31, 0, 0, 7);
    g.fill();
    if (z < 12 && w >= 9) {
      g.fillStyle = 'rgba(7,3,14,0.46)';
      g.beginPath();
      g.ellipse(cx,cy,w*.75,Math.max(1,w*.15),0,0,7);
      g.fill();
    }
  }

  /** Paint into the scratch sprite, then stamp it with a one-pixel outline (and optional tint). */
  private begin(): void {
    this.sp.setTransform(1, 0, 0, 1, 0, 0);
    this.sp.clearRect(0, 0, SPR_W, SPR_H);
    this.sp.setTransform(1, 0, 0, 1, OX, OY);
    this.sp.imageSmoothingEnabled = false;
    this.g = this.sp;
  }

  private tone(color: string): void {
    this.sp.globalCompositeOperation = 'source-atop';
    rect(this.sp, color, -OX, -OY, SPR_W, SPR_H);
    this.sp.globalCompositeOperation = 'source-over';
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

  private stamp(x: number, y: number, edge: string, frozen = false, alpha = 1, scale = 1, altitude?: number): void {
    const g = this.main;
    this.g = g;
    g.save();
    g.translate(x,y);
    g.scale(scale,scale);
    this.tint(edge);
    if (altitude !== undefined) {
      // The ground projection follows the actual pose, including raised
      // weapons and mounts. The shadow stays on the road during a jump.
      g.save();
      g.globalAlpha = .38 * alpha * Math.max(.25,1-altitude/105);
      g.translate(-altitude*.29,altitude/scale);
      g.transform(1,0,.37,.24,0,0);
      g.drawImage(this.sil,-OX,-OY);
      g.restore();
    }
    g.globalAlpha = alpha;
    outline(g, this.sil, -OX, -OY);
    if (altitude !== undefined && !frozen) {
      // Pick out the top edges facing the stage lights.
      this.tint(scale < 1 ? '#abc3ff' : '#ffcc74');
      g.globalAlpha = .29 * alpha;
      g.drawImage(this.sil,1-OX,-1-OY);
      g.globalAlpha = alpha;
    }
    g.drawImage(this.spr, -OX, -OY);
    if (frozen) {
      this.tint('#aee4ff');
      g.globalAlpha = 0.6 * alpha;
      g.drawImage(this.sil, -OX, -OY);
    }
    g.restore();
  }

  private drawActor(view: View, a: Actor, cam: number): void {
    const s = view.state;
    const off = view.offsets.get(a.id);
    const wx = a.x + (off?.x ?? 0);
    const wy = a.y + (off?.y ?? 0);
    const wz = a.z + (off?.z ?? 0);
    const scale = this.lens.height(wy);
    const x = Math.round(this.lens.x(wx-cam,wy));
    const ground = this.lens.y(wy);
    if (x < -120 || x > C.VIEW_W + 90) return;
    const g = this.main;
    if (isMount(a.kind)) {
      this.drawShadow(x, wy, wz, 15*scale);
      this.begin();
      drawMount(this.sp, a);
      this.stamp(x, Math.round(ground - Math.max(0, wz)), OUTLINE, false, 1, scale, wz);
      return;
    }
    if (a.kind === C.K_CRAB) {
      this.drawShadow(x, wy, 0, 9*scale);
      this.begin();
      drawCrab(this.sp, a);
      if (a.flash > 2) this.tone('#ffffffaf');
      this.stamp(x, Math.round(ground), OUTLINE, false, 1, scale, 0);
      return;
    }
    if (a.kind === C.K_PROP) {
      // Rails and linked pylons must line up with their world-space marks.
      const propScale = a.sub === C.PROP_SAW ? this.lens.width(wy) : scale;
      this.drawShadow(x, wy, 0, (a.sub >= C.PROP_BARRIER ? 18 : 10)*propScale);
      this.begin();
      paintProp(this.sp, a, s.tick, s.stage);
      if (a.flash > 3 || (!a.hp && (a.sub === C.PROP_KEG || a.sub === C.PROP_CRYSTAL) && (a.t & 4))) this.tone('#ffffffb0');
      if (!a.hp && (a.sub === C.PROP_BELL || a.sub === C.PROP_CANNON) && !a.t) this.tone('#30233977');
      const obscures = a.sub !== C.PROP_SPIKES && !(a.sub === C.PROP_CAGE && !a.hp) && s.actors.some(v => v.kind === C.K_HERO &&
        Math.abs(v.x - a.x) < (a.sub >= C.PROP_BARRIER ? 25 : 16) && v.y < a.y && a.y - v.y + v.z < 42);
      this.stamp(x + (a.flash > 0 ? (a.flash & 1 ? 1 : -1) : 0), Math.round(ground), OUTLINE, false, obscures ? 0.47 : 1, propScale);
      if (a.sub === C.PROP_CRYSTAL || (a.hp && a.sub === C.PROP_BELL)) {
        this.amb.glow(g, x, ground - 18, 23, a.sub === C.PROP_CRYSTAL ? '#46deff' : '#76ff91', 0.35);
      }
      if (a.sub === C.PROP_CHEST) this.amb.glow(g, x, ground - 8, 16, 'rgba(255,210,90,0.5)', 0.5 + Math.sin(this.frame * 0.1) * 0.2);
      return;
    }
    if (a.kind === C.K_WISP) {
      this.drawShadow(x, wy, wz, 5*scale);
      this.drawWisp(a, x, Math.round(ground - wz), s, scale);
      return;
    }
    const blink = a.kind === C.K_HERO && a.inv > 0 && a.st !== C.ST_DOWN && a.st !== C.ST_ROLL && (s.tick & 3) < 2;
    const mount = byId(s, a.mount);
    const look = lookOf(a);
    if (a.st !== C.ST_FALL) this.drawShadow(x, wy, wz, scale * (mount ? 20 : 10 * look.scale + 4));
    if (a.st === C.ST_DEAD && a.t > 30 && (a.t & 3) < 2) return;
    const footY = Math.round(ground - wz);
    const p = a.kind === C.K_HERO ? s.players.find((q) => q.slot === a.slot) : undefined;

    if (a.kind === C.K_REVENANT && this.frame % 2 === 0) {
      this.particles.push({ x: wx + (Math.random() - 0.5) * 14, y: wy, z: wz + Math.random() * 30, vx: 0, vy: 0, vz: 0.5, life: 0, max: 26, color: Math.random() < 0.5 ? '#ff4be0' : '#6a2a9a', size: 1, grav: 0 });
    }
    if (a.burn > 0 && this.frame % 3 === 0) {
      this.particles.push({ x: wx + (Math.random() - 0.5) * 10, y: wy, z: wz + 8 + Math.random() * 20, vx: 0, vy: 0, vz: 0.9, life: 0, max: 18, color: Math.random() < 0.5 ? '#ff6a2a' : '#ffd24a', size: 1.5, grav: 0 });
    }
    if (p && p.shards > 0 && this.frame % 6 === 0) {
      this.particles.push({ x: wx + (Math.random() - 0.5) * 12, y: wy, z: wz + Math.random() * 26, vx: 0, vy: 0, vz: 0.4, life: 0, max: 20, color: '#ff7be8', size: 1, grav: 0 });
    }

    if (a.kind === C.K_HERO && a.st === C.ST_ROLL && a.t < C.ROLL_INVULNERABLE) {
      // Reconstruct earlier poses from the committed roll vector. No frame
      // history to go stale after a correction. Stop at vulnerable recovery.
      const color = CLASS_COLORS[a.sub];
      for (const lag of [6, Math.min(3, a.t + 1)]) {
        if (lag > a.t + 1) continue;
        this.begin();
        drawFigure(this.sp, { ...a, t: Math.max(0, a.t - lag) }, look, 0, look.weapon, color, p);
        this.tint(color);
        g.globalAlpha = lag === 6 ? 0.18 : 0.4;
        const trail = this.lens.height(wy-a.vy*lag);
        g.save();
        g.translate(Math.round(this.lens.x(wx-cam-a.vx*lag,wy-a.vy*lag)), Math.round(this.lens.y(wy-a.vy*lag)-wz));
        g.scale(trail,trail);
        g.drawImage(this.sil,-OX,-OY);
        g.restore();
      }
      g.globalAlpha = 1;
    }
    this.begin();
    const angle = this.seen.get(a.id)!.angle;
    const pose = a.st === C.ST_FREE && angle !== travelAngle(a)
      ? { ...a, vx: Math.abs(angle) === 2 ? 0 : a.face, vy: Math.sign(angle)*.6 } : a;
    const seat = mount ? drawMount(this.sp, mount, pose) : 0;
    const weapon = p && WEAPON_SPRITE[p.wpn] || look.weapon;
    const color = a.kind === C.K_HERO ? (p && p.wpn ? WEAPON_COLOR[p.wpn] : ELEMENT_COLORS[a.sub])
      : a.kind === C.K_REVENANT ? '#ff4be0' : look.trim;
    drawFigure(this.sp, pose, look, -seat, weapon, color, p, this.study);
    if (mount) bridle(this.sp, mount.kind, pose);
    const clip = a.st === C.ST_FALL;
    if (clip) {
      g.save();
      g.beginPath();
      g.rect(0, 0, C.VIEW_W, ground + 2);
      g.clip();
    }
    const edge = a.kind === C.K_REVENANT ? '#ec37cc' : a.kind === C.K_BOSS && a.sub === 4 ? '#5a1408' : OUTLINE;
    const flash = a.flash > 2 || (a.kind === C.K_BOMBER && a.st === C.ST_WINDUP && (a.t & 7) < 3);
    if (flash || a.kind === C.K_REVENANT) {
      this.tone(flash ? '#fffaffb0' : '#69149b80');
    }
    this.stamp(x, footY, edge, a.frz > 0, blink ? 0.78 : 1, scale, clip ? undefined : Math.max(0,wz));
    if (a.st===C.ST_CHARGE || a.st===C.ST_RELEASE) {
      g.save();
      g.translate(x,footY);
      g.scale(a.face*this.lens.width(wy),scale);
      if (a.st===C.ST_CHARGE) gather(g,a.sub,a.t);
      else discharge(g,a.sub,a.t);
      g.restore();
    }
    if (clip) g.restore();

    const crown = footY - (seat + (look.leg + look.torso + look.head) * look.scale)*scale;
    if (!clip && a.flash > 0) {
      blit(g, spark, (7 - a.flash) * 2, x + a.face * 4, footY - Math.round((seat + (look.leg + 5) * look.scale)*scale));
    }
    if (a.st === C.ST_WINDUP && a.kind !== C.K_BOMBER) {
      const ty = Math.round(crown - 14);
      rect(g, INK, x - 2, ty - 1, 5, 10);
      rect(g, (a.t & 4) ? '#ff5b38' : '#ffda67', x - 1, ty, 3, 5);
      rect(g, '#ffdc6b', x - 1, ty + 6, 3, 2);
    }
    if (a.frz > 0 && this.frame % 8 === 0) this.particles.push({ x: wx + (Math.random() - 0.5) * 14, y: wy, z: wz + Math.random() * 30, vx: 0, vy: 0, vz: -0.2, life: 0, max: 20, color: '#eaf8ff', size: 1, grav: 0 });
    if (a.kind === C.K_HERO && a.slot === view.you && !view.attract && !clip) {
      const ty = crown - 9 + Math.round(Math.sin(this.frame * 0.15));
      this.marker = { x, y: Math.round(ty), color: CLASS_COLORS[a.sub] };
    }
    if (isFoe(a.kind) && a.kind !== C.K_BOSS && a.kind !== C.K_REVENANT && a.hp < a.maxHp && a.hp > 0) {
      const w = 16;
      const ty = Math.round(crown) - 6;
      g.fillStyle = '#1a1014'; g.fillRect(x - w / 2 - 1, ty - 1, w + 2, 4);
      g.fillStyle = a.frz > 0 ? '#8fd8ff' : '#e0483a'; g.fillRect(x - w / 2, ty, Math.round(w * a.hp / a.maxHp), 2);
    }
    if (a.kind === C.K_BOMBER && a.st === C.ST_WINDUP) this.amb.glow(g, x, footY - 20, 20 + a.t * 0.6, 'rgba(255,90,40,0.7)', (a.t & 3) < 2 ? 0.9 : 0.4);
  }

  private drawWisp(a: Actor, x: number, y: number, s: State, scale: number): void {
    const g = this.main;
    const color = s.stage === 1 ? '#9dff7a' : s.stage === 3 ? '#bfeaff' : '#ffb85a';
    this.amb.glow(g, x, y - 5, 20, color, a.frz > 0 ? 0.3 : 0.8);
    this.begin();
    drawWisp(this.sp, a, s.stage, color);
    if (a.flash > 2) this.tone('#ffffff');
    this.stamp(x, y, INK, a.frz > 0, 1, scale, a.z);
    if (this.frame % 4 === 0) this.particles.push({ x: a.x, y: a.y, z: a.z + 2, vx: 0, vy: 0, vz: -0.2, life: 0, max: 14, color, size: 1, grav: 0 });
  }

  private drawItem(s: State, it: Item, cam: number): void {
    const g = this.main;
    const scale = it.kind===C.IT_SPELL || it.kind===C.IT_RITUAL || it.kind===C.IT_HAZARD ||
      it.kind===C.IT_MAGMA ? this.lens.width(it.y) : this.lens.height(it.y);
    const x = Math.round(this.lens.x(it.x-cam,it.y)), y = Math.round(this.lens.y(it.y));
    g.save();
    g.translate(x,y);
    g.scale(scale,scale);
    g.translate(-x,-y);
    this.paintItem(s,it,cam);
    g.restore();
  }

  private paintItem(s: State, it: Item, cam: number): void {
    const g = this.main;
    this.g = g;
    const x = Math.round(this.lens.x(it.x-cam,it.y));
    const y = Math.round(this.lens.y(it.y) - it.z);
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
      drawWeapon(g, WEAPON_SPRITE[it.a], { st: C.ST_FREE, t: 0, kind: 0 }, s.tick);
      g.restore();
      if (this.frame % 10 === 0) this.particles.push({ x: it.x + (Math.random() - 0.5) * 14, y: it.y, z: 4 + Math.random() * 10, vx: 0, vy: 0, vz: 0.4, life: 0, max: 24, color, size: 1, grav: 0 });
    } else if (it.kind === C.IT_PROJ) {
      this.drawShadow(x, it.y, it.z, 3);
      const dir = it.vx >= 0 ? 1 : -1;
      if (it.a >= C.PR_FEATHER) {
        this.amb.glow(g, x, y, 15, it.a === C.PR_FEATHER ? '#ff9529' : it.a === C.PR_SPARK ? '#e575ff' : '#a6eaff', .65);
        g.save();
        g.translate(x, y); g.scale(dir, 1);
        missile(g, it.a, it.t, !it.c);
        g.restore();
      } else if (it.a === C.PR_SHOT) {
        this.amb.glow(g, x, y, 22, '#ff6b22', 0.76);
        rect(g, '#f63a12', x - 29, y - 3, 32, 6);
        rect(g, '#ffce32', x - 22, y - 5, 26, 10);
        rect(g, '#fffdd9', x - 36, y - 1, 38, 2);
        rect(g, INK, x - 5, y - 4, 11, 8);
        rect(g, INK, x - 4, y - 5, 9, 10);
        rect(g, '#7f6880', x - 3, y - 4, 6, 4);
        rect(g, '#fff5db', x - 2, y - 4, 3, 2);
      } else if (it.a === C.PR_ARROW) {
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
    } else if (it.kind === C.IT_SPELL && it.a >= C.OAK_WARD) {
      g.save();
      g.translate(x,y);
      sorcery(g, it.a, it.t, it.vx, true);
      g.restore();
    } else if (it.kind === C.IT_HAZARD) {
      const gy = this.lens.y(it.y);
      const color = dangerZone(g, x, gy, it.a, it.t);
      if (it.a === 0) {
        this.particles.push({ x: it.x, y: it.y, z: it.t * 5 + 14, vx: 0, vy: 0, vz: 0.5, life: 0, max: 12, color, size: 2, grav: 0 });
      } else if (it.a === 5) {
        for (let i = 0; i < 6; i++) { const ang = this.frame * 0.1 + i; g.fillStyle = color; g.fillRect(Math.round(x + Math.cos(ang) * 18), Math.round(gy + Math.sin(ang) * 9), 2, 2); }
      } else if (this.frame % 3 === 0) {
        this.particles.push({ x: it.x + (Math.random() - 0.5) * 30, y: it.y + (Math.random() - 0.5) * 10, z: 0, vx: 0, vy: 0, vz: 0.8 + Math.random(), life: 0, max: 16, color, size: 1.5, grav: 0 });
      }
    } else if (it.kind === C.IT_RITUAL) {
      const gy = this.lens.y(it.y);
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
      const gy = this.lens.y(it.y);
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
    const x = this.lens.x(it.x-cam,it.y);
    const gy = this.lens.y(it.y);
    if (it.a >= C.OAK_WARD) {
      g.save();
      g.translate(Math.round(x), Math.round(gy));
      g.scale(this.lens.width(it.y),this.lens.width(it.y));
      sorcery(g, it.a, it.t, it.vx, false);
      g.restore();
      return;
    }
    const frost = (it.a & C.EL_FROST) !== 0;
    const core = it.a & 7;
    const struck = s.actors.filter((a) => (it.c === 0 ? isFoe(a.kind) : a.kind === C.K_HERO) && a.flash > 3);
    if (frost && e < 40) {
      // ice spikes erupt across the field
      for (let i = 0; i < 12; i++) {
        const sx = ((i * 97 + it.id * 31) % C.VIEW_W);
        const sy = this.lens.y((i * 53 + it.id * 17) % C.DEPTH);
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
        this.amb.glow(g, this.lens.x(wave-cam,40), this.lens.y(40), 70, frost ? 'rgba(220,240,255,0.5)' : 'rgba(255,120,40,0.6)', 0.8);
      }
    }
    if (core === C.EL_STORM || core === 6 || core === 7) {
      for (const a of struck) {
        const ax = this.lens.x(a.x-cam,a.y);
        const ay = this.lens.y(a.y)-a.z-14;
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
    const display = size >= 8;
    h.font = display ? `${size * 1.48}px Jersey, ${FONT}` : `bold ${size}px ${FONT}`;
    if (display) y -= size * 0.1;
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
    h.imageSmoothingEnabled = false;
    h.setTransform(this.hudScale, 0, 0, this.hudScale, 0, 0);

    for (const f of this.floaters) {
      f.life++;
      if (f.life < 0) continue;
      h.globalAlpha = Math.max(0, 1 - f.life / 44);
      this.text(f.text, this.lens.x(f.x-cam,f.y), this.lens.y(f.y)-f.rise-f.life*.5, f.size, f.color, 'center');
    }
    h.globalAlpha = 1;
    this.floaters = this.floaters.filter((f) => f.life < 44);
    if (view.attract) return;

    const players = s.players.filter((p) => p.conn);
    players.forEach((p, i) => {
      const x = 4 + i * 119;
      const name = view.roster.find((r) => r.slot === p.slot)?.name ?? `P${p.slot + 1}`;
      const a = byId(s, p.actor);
      const color = CLASS_COLORS[p.cls];
      const bottom = p.wpn ? 40 : 32;
      rect(h, '#110c1fe8', x, 5, 113, bottom - 4);
      rect(h, '#110c1fe8', x + 2, 3, 109, 2);
      rect(h, '#41253d', x + 2, bottom, 109);
      rect(h, color + '42', x + 2, 5, 25, 25);
      rect(h, color, x + 2, 5, 25, 1);
      rect(h, color, x + 2, 29, 25, 1);
      partyFace(h,p.cls,x+15,17,a,s.tick);
      if (p.slot === view.you) rect(h, color, x, 5, 2, 25);
      this.text(name, x + 30, 6, 7, color, 'left', false);
      this.text(String(p.score), x + 110, 6, 7, '#ffe2a0', 'right', false);

      if (a) {
        const frac = Math.max(0, a.hp / a.maxHp);
        const hp = 61 * frac;
        rect(h, '#4b1f37', x + 30, 15, 61, 5);
        rect(h, frac > 0.3 ? '#49c67c' : '#f84354', x + 30, 15, hp, 5);
        rect(h, frac > 0.3 ? '#acf89d' : '#ffb060', x + 30, 15, hp);
        rect(h, '#130a1b55', x + 30, 19, hp);
        for (let k = 1; k < 5; k++) rect(h, '#110c1f99', x + 30 + k * 12, 15, 1, 5);
      } else {
        this.text(p.lives > 0 ? 'RETURNING' : 'FALLEN', x + 30, 14, 6, '#ff8a8a', 'left', false);
      }
      h.drawImage(HEART, x + 94, 15);
      this.text(String(p.lives), x + 110, 14, 7, '#ff9399', 'right', false);
      let fx = x + 30;
      for (let k = 0; k < p.flasks; k++, fx += 5) h.drawImage(FLASK, fx, 22);
      for (let el = 0; el < 4; el++) {
        if (!(p.rune & (1 << el))) continue;
        rect(h, '#473955', fx, 23, 5, 5);
        rect(h, ELEMENT_COLORS[el], fx + 1, 24, 3, 3);
        fx += 6;
      }
      if (p.shards) {
        rect(h, '#f14dcf', x + 99, 23, 3, 5);
        rect(h, '#ffd4ff', x + 100, 22, 1, 4);
        this.text(String(p.shards), x + 110, 22, 6, '#ff95d4', 'right', false);
      }
      if (p.wpn) {
        this.text(`${C.WEAPONS[p.wpn].name} ${p.uses}`, x + 30, 31, 6, WEAPON_COLOR[p.wpn], 'left', false);
      }
      let boons = 0;
      for (let b = 0; b < C.BOON_COUNT; b++) boons += boonLevel(p, b);
      for (let k = 0; k < boons; k++) rect(h, '#ffd24a', x + 3 + k * 4, bottom-2, 3, 2);
    });

    const me = s.players.find((p) => p.slot === view.you);
    if (view.progress && me?.solo) {
      const { home, run } = view.progress;
      const level = levelOf(home);
      const xp = home.xp - xpAt(level);
      const need = xpAt(level+1) - xpAt(level);
      rect(h,'#110c1fe8',365,4,111,30);
      this.text('LV '+level,370,7,8,'#ffdb7d','left',false);
      this.text(level===LAST_LEVEL ? 'MAX' : xp+' / '+need+' XP',471,7,7,'#ffebc5','right',false);
      rect(h,'#573341',370,17,101,3);
      rect(h,'#ffb34e',370,17,level===LAST_LEVEL ? 101 : Math.round(101*xp/need),3);
      this.text(C.SPELL_NAMES[me.solo.spell].toUpperCase(),370,23,6,'#acddff','left',false);
      this.text('+'+run.ore+' ORE',471,23,6,'#ffd9a0','right',false);
      if (s.tick < this.levelUntil) {
        rect(h,'#54212cf2',365,34,111,14);
        this.text('LEVEL UP   +1 SPARK',420,37,8,'#ffdf76','center',false);
      }
    }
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
    if (s.stage === 0 && s.wave === 0 && s.phase === C.PH_PLAY && s.tick < 750 && !this.touch.matches) {
      this.text('WASD move   J attack / use   Hold J charge   K jump   L ritual   Down + L spell   I evade', C.VIEW_W / 2, 259, 6, '#ffe5ae', 'center');
    }
    const mine = me ? byId(s, me.actor) : undefined;
    const hint = mine && s.phase <= C.PH_CLEAR && interactionHint(s, mine);
    if (me && mine && !mine.mount && !hint && s.phase === C.PH_PLAY && me.flasks && me.inp & C.IN_DOWN && mine.st === C.ST_FREE) {
      const key = this.touch.matches ? 'MAGIC' : navigator.getGamepads?.().some(Boolean) ? 'X' : 'L';
      const spell = me.solo?.spell ?? C.QUICK_SPELL[me.cls];
      if (!s.items.some(it => it.kind === C.IT_SPELL && it.a === spell && it.own === me.slot)) {
        this.text(key + '  ' + C.SPELL_NAMES[spell].toUpperCase() + '   /   1 FLASK', C.VIEW_W / 2, 49, 7, '#fff3b6', 'center');
      }
    }
    if (hint && mine) {
      const pad = navigator.getGamepads?.().some(Boolean);
      const key = pad ? (hint.use ? 'Y' : 'A') : this.touch.matches ? (hint.use ? 'Use' : 'Atk') : 'J';
      const label = key + '  ' + hint.action;
      const w = 6 + Math.ceil(label.length * 2.6);
      const x = Math.round(Math.max(w + 2, Math.min(C.VIEW_W - w - 2, this.lens.x(hint.x-cam,hint.y))));
      const y = Math.round(this.lens.y(Math.min(hint.y, mine.y)) - 84);
      rect(h, '#190d20ee', x - w, y, w * 2, 14);
      rect(h, '#ffca58', x - w, y + 13, w * 2);
      this.text(label, x, y + 2, 8, '#fff6b8', 'center', false);
    }
    for (const it of s.items) {
      if (it.kind === C.IT_FLANK && it.t <= C.FLANK_WARNING) {
        const x = it.vx > 0 ? C.VIEW_W - 34 : 34;
        const y = Math.round((this.touch.matches ? 77 : 92) + it.y * .84);
        const name = it.b ? 'RIDER' : it.a === C.K_BOMBER ? 'BOMBER' : it.a === C.K_ARCHER ? 'ARCHER' : 'WISP';
        const color = it.t < 18 && (it.t & 4) ? '#fffcc0' : '#ff9960';
        rect(h, '#1a0b22ed', x-28, y, 56, 14);
        rect(h, color, x-28, y+13, Math.round(56*(1-it.t/C.FLANK_WARNING)), 2);
        this.text(it.vx > 0 ? '<<  ' + name : name + '  >>', x, y+2, 8, color, 'center', false);
      }
      if (it.kind !== C.IT_RITUAL) continue;
      const joined = me ? it.c & (1 << me.slot) : 1;
      this.text(`${C.SPELL_NAMES[it.a].toUpperCase()} x${it.b}`, this.lens.x(it.x-cam,it.y), this.lens.y(it.y) - 52, 7, '#ffffff', 'center');
      if (!joined && me && me.flasks > 0 && (this.frame >> 3) & 1) {
        this.text('STEP IN + MAGIC TO FUSE', this.lens.x(it.x-cam,it.y), this.lens.y(it.y) - 62, 6, '#ffd24a', 'center');
      }
    }

    if (this.banner && this.frame < this.banner.until && s.phase !== C.PH_BOON) {
      const left = this.banner.until - this.frame;
      h.globalAlpha = Math.min(1, left / 20);
      const shade = h.createLinearGradient(64, 0, C.VIEW_W - 64, 0);
      shade.addColorStop(0, '#140b1b00');
      shade.addColorStop(0.5, '#170c21cc');
      shade.addColorStop(1, '#140b1b00');
      h.fillStyle = shade;
      h.fillRect(64, 51, C.VIEW_W - 128, 40);
      for (const x of this.banner.sub.length < 24 ? [173, 307] : []) {
        rect(h, '#ffa547', x - 23, 81, 46, 0.6);
        rect(h, '#ffdf83', x - 2, 80, 5, 2);
        rect(h, '#ffdf83', x, 79, 1, 4);
      }
      this.text(this.banner.title, C.VIEW_W / 2, 55, 17, this.banner.color, 'center');
      this.text(this.banner.sub, C.VIEW_W / 2, 78, 6, '#fff0d6', 'center');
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
      overlay('THE CROWN WHISPERS', '#ff7be8', [`Strike for the throne or hold ${this.touch.matches ? 'USE' : 'Down + J'} together to break the curse.  ${secs}s`]);
      s.players.filter((p) => p.conn && p.shards > 0).forEach((p, i) => {
        h.fillStyle = '#120a14'; h.fillRect(150 + i * 50, 140, 40, 4);
        h.fillStyle = CLASS_COLORS[p.cls]; h.fillRect(150 + i * 50, 140, 40 * Math.min(1, p.kneel / C.KNEEL_TICKS), 4);
      });
    } else if (s.phase === C.PH_WIPE) {
      const f = view.over?.fallen;
      overlay('THE BLOODLINE FALLS', '#ff5a4a', f
        ? [`${f.name} will rise again as`, f.title.toUpperCase(), `"${f.taunt}"`]
        : view.progress ? ['+'+view.progress.run.xp+' XP    +'+view.progress.run.ore+' ORE', 'Returning to your hearth...']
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
        h.drawImage(BOON_ICONS[boon], x + 43, 91 + lift, 18, 18);
        this.text(def.name.toUpperCase(), x + 52, 113 + lift, 10, chosen ? '#ffd24a' : '#f4e8d8', 'center', false);
        this.wrap(def.text, x + 52, 129 + lift, 92, 6.5, '#d8c8c0');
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
