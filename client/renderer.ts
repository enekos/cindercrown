import * as C from '../shared/constants.ts';
import { boonLevel, boonOption, byId, isFoe, isMount } from '../shared/simulation.ts';
import type { Actor, Item, Player, RevenantInfo, RosterEntry, State } from '../shared/types.ts';
import { steedOf, STOMP_RADIUS } from '../shared/riding.ts';
import { advanceRide, type Ride, DETAIL, plume, detail, drop, treasure, castSeed, apparition, field, fork, invite, seal, wake, CLASS_COLORS, ELEMENT_COLORS, partyFace, gather, discharge, WEAPON_SPRITE, blit, drawCrab, drawFigure, drawMount, missile, sorcery,
  bridle, drawWeapon, drawWisp, lookOf, preloadSheets, spark } from '@cindercrown/sprites';
import { INK, makeCanvas, outline, pixels, rect } from '@cindercrown/sprites/pixels';
import { advanceStride, travelAngle, turnStep, type Stride } from '@cindercrown/sprites/motion';
import { hasArt } from '../shared/combat.ts';
import { Magic, lightning, spiritX } from './magic.ts';
import { MARGIN, RoadCamera } from './camera.ts';
import { advanceMarker, strikeMarker } from './signals.ts';
import { column, gauge, hoop, legend, legendWidth, lettering, measure, plate, ui } from './kit.ts';
import { shimmer } from './inlays.ts';
import { drawRubble } from './sites.ts';
import { rivalOf } from '../shared/rivals.ts';
import { rivalFloors, rivalLinks } from './rivals.ts';
import { pylonArcs, trapFloors } from './machines.ts';
import { crawler, airDrop, magpie } from './convoy.ts';
import { chapters, epilogue, receiver, debrief, rescueCalls, report } from './radio.ts';
import * as Ops from '../shared/sorties.ts';
import { traps } from '../shared/encounters.ts';
import { animateRifts } from './rifts.ts';
import { slag } from './roadside.ts';
import { hazardColor, dangerZone, paintProp, interactionHint } from './scenery.ts';
import { emblem, loaded, sceneImage, symbols, stageImages, face } from './gallery.ts';
import { BOON_ICONS } from './details.ts';
import { LAST_LEVEL, levelOf, xpAt, type Home, type Journey } from './progression.ts';
import type { Audio, Sfx } from './audio.ts';
import { Ambience, FAR, MID, NEAR, buildBackdrop, type Backdrop } from './backdrop.ts';

export interface View {
  practicing?: boolean;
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
const OUTLINE = INK;
const HEART = pixels({ r: '#ee4658', h: '#ffac90', d: '#ad2851' }, `
  .rr.rr.
  rhrrrrr
  rrrrrrr
  .rrrrd.
  ..rrd..
  ...d...`);
// Every sprite shares the 1440 × 810 art grid. Small props use a smaller
// surface at the same density to bound the cost of the silhouette passes.
function snap(x: number, density: number = DETAIL) { return Math.round(x*density)/density; }
function layers(width: number, height: number, floor: number, density = DETAIL) {
  const [spr, sp] = makeCanvas(width*density, height*density);
  const [sil, sl] = makeCanvas(width*density, height*density);
  return { spr, sp, sil, sl, density, width, height, ox: width/2, oy: floor };
}

const WEAPON_COLOR = ['', '#ff8a3a', '#9fe8ff', '#c8c8d8', '#c9a15a', '#bfeaff', '#ff5a4a',
  '#ff9c2d', '#daff70', '#e7a5ff', '#65f3ff'];

export class Renderer {
  private game: HTMLCanvasElement;
  private hud: HTMLCanvasElement;
  private audio: Audio;
  private main: CanvasRenderingContext2D;
  private g: CanvasRenderingContext2D;
  private h: CanvasRenderingContext2D;
  private readonly quality = new URLSearchParams(location.search).get('quality');
  private compact = false;
  private slow = 0;
  private density: number = DETAIL;
  private small = layers(152, 116, 88);
  private large = layers(280, 236, 172);
  private layer = this.large;
  private get sp() { return this.layer.sp; }
  private amb = new Ambience();
  private lens = new RoadCamera();
  private magic = new Magic();
  private road = makeCanvas((C.VIEW_W+2*MARGIN)*DETAIL,(C.VIEW_H-C.GROUND_TOP)*DETAIL)[1];
  private still = window.matchMedia('(prefers-reduced-motion: reduce)');
  private stageArt?: { stage:number; layers:Backdrop };
  private prefetched?: number;
  private particles: Particle[] = [];
  private floaters: Floater[] = [];
  private bursts: Burst[] = [];
  private seen = new Map<number, Pick<Actor, 'hp'|'st'|'atkN'|'kind'|'sub'|'x'|'y'|'z'|'frz'|'buf'|'t'|'face'|'vz'>
    & { angle: number; turned: number; stride?: Stride; ride?: Ride }>();
  private seenItems = new Map<number, { t:number; kind: number; a: number; c: number; x: number; y: number; z: number }>();
  private lastStage = -1;
  private radio?: { title:string; line:string; color:string; until:number };
  private lastPhase = -1;
  private shake = 0;
  private flashScreen = 0;
  private frame = 0;
  private banner: { magic?: boolean; title: string; sub: string; until: number; color: string } | null = null;
  private lastLevel = 0;
  private levelUntil = 0;
  private marker: { x: number; y: number; color: string } | null = null;
  private hudScale = 1;
  private study = new URLSearchParams(location.search).get('sprites') === 'cc0';
  readonly spritesReady = preloadSheets(this.study);
  private touch = window.matchMedia('(pointer: coarse)');

  constructor(game: HTMLCanvasElement, hud: HTMLCanvasElement, audio: Audio) {
    this.game = game;
    this.hud = hud;
    this.audio = audio;
    game.width = C.VIEW_W * DETAIL;
    game.height = C.VIEW_H * DETAIL;
    this.main = game.getContext('2d')!;
    this.g = this.main;
    this.h = hud.getContext('2d')!;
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

  // A string of late frames means that compositing may be saturating the
  // device even if JavaScript itself is fast. Ignore one-off loads and stalls.
  // Stay at the chosen resolution until the next run to avoid visible pumping.
  frameBudget(ms: number): void {
    if (this.compact || this.quality==='full') return;
    if (ms > 0 && ms < 250) this.slow = Math.max(0,this.slow+(ms>23 ? 2 : -1));
    if (this.slow>=16 || this.quality==='fast') this.setCompact(true);
  }

  private setCompact(on: boolean) {
    if (on===this.compact) return;
    this.compact=on;
    this.density=on ? 2 : DETAIL;
    this.game.width=C.VIEW_W*this.density;
    this.game.height=C.VIEW_H*this.density;
    this.small=layers(152,116,88,this.density);
    this.large=layers(280,236,172,this.density);
    this.layer=this.large;
  }

  reset(): void {
    this.slow=0;
    this.setCompact(false);
    this.lens.reset();
    this.magic.reset();
    this.seen.clear();
    this.seenItems.clear();
    this.particles.length = 0;
    this.floaters.length = 0;
    this.bursts.length = 0;
    this.lastStage = -1;
    this.lastPhase = -1;
    this.banner = null;
    this.radio = undefined;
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
      this.banner=null;
      this.radio=s.practiceFoe ? undefined : {title:String(C.chapter(s.stage)+1).padStart(2,'0')+'   '+C.STAGES[s.stage].name.toUpperCase(),
        line:chapters[s.stage].call,color:'#ffdb87',until:s.tick+235};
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
        const rival=rivalOf(a.kind);
        if (rival && !s.practiceFoe) {
          this.radio={title:rival.name.toUpperCase(),line:rival.tip,color:rival.color,until:s.tick+205};
        }
        if (a.kind === C.K_CRAB) play('crab');
        if (a.kind === C.K_REVENANT) {
          play('taunt');
          const info = view.revs.find((r) => r.stage === s.stage);
          this.banner = {
            title: (info?.title ?? 'A NAMELESS REVENANT').toUpperCase(),
            sub: info ? `"${info.taunt}"  · once ${info.name}` : '"The crown remembers."',
            until: this.frame + 260, color: '#ff7be8',
          };
          this.flashScreen = 10;
        }
        if (a.kind === C.K_BOSS && (view.practicing || this.frame > 5)) {
          this.radio=undefined;
          this.banner = { title: C.STAGES[s.stage].boss.toUpperCase(), sub: chapters[s.stage].boss, until: this.frame + 180, color: '#ff8a5a' };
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
          this.floaters.push({ x: a.x, y: a.y, rise: a.z+(a.mount?80:54), text: String(lost), life: 0, color: a.kind === C.K_HERO ? '#ff8a8a' : lost >= 20 ? '#ffd24a' : '#fff2c0', size: lost >= 20 ? 10 : 7 });
        }
        if (lost < 0 && a.kind === C.K_HERO && a.st !== C.ST_AIR) {
          this.floaters.push({ x: a.x, y: a.y, rise: a.mount?80:40, text: `+${-lost}`, life: 0, color: '#7dff9a', size: 7 });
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
            this.floaters.push({ x: a.x, y: a.y, rise: 88, text: C.WEAPONS[id].name.toUpperCase(), life: 0, color: WEAPON_COLOR[id], size: 8 });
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
            this.radio={title:'SMITHS ABOARD   '+s.rescued+' / '+C.SMITHS,line:rescueCalls[s.rescued-1],
              color:'#ffe772',until:s.tick+162};
            this.spark(a.x, a.y, 18, 18, '#ddc3a9', 3, 2.5);
            this.floaters.push({ x: a.x, y: a.y, rise: 82, text: a.lastHit < 0 ? 'FREED!' : 'THANKS! +300', life: 0, color: '#fff68a', size: 9 });
          } else if (a.sub===C.PROP_MORTAR || a.sub===C.PROP_PAYROLL) {
            const gun=a.sub===C.PROP_MORTAR;
            play('explode');
            this.boom(a.x,a.y,gun?'#ff8a42':'#ffce65',gun?73:44);
            this.floaters.push({x:a.x,y:a.y,rise:45,text:gun?'GUN DOWN +250':'PAYDAY +500',life:0,color:'#fff49a',size:10});
          } else if (a.sub === C.PROP_KEG) play('fuse');
        }
        if (a.kind !== C.K_PROP && a.atkN !== p.atkN && a.st !== C.ST_DOWN &&
          (!a.mount || a.st===C.ST_AIRATK && p.ride?.kind!==C.K_TOAD)) play('swing');
        if (a.frz > 0 && p.frz === 0) { play('freeze'); this.spark(a.x, a.y, a.z + 14, 10, '#bfeaff', 2, 1.5, 0.05); }
        if (a.buf === 10 && p.buf < 10 && (a.kind === C.K_SHIELD || a.kind === C.K_BOSS) && a.st !== C.ST_DOWN) {
          play('clang');
          this.spark(a.x + a.face * 8, a.y, a.z + 18, 8, '#ffffff', 3, 1);
          this.floaters.push({ x: a.x, y: a.y, rise: 40, text: 'BLOCK', life: 0, color: '#c8d4e8', size: 6 });
        }
        if (a.kind===C.K_IRONBACK && a.st===C.ST_TACKLE && a.t>p.t && a.t%3===0)
          this.dust(a.x-10*a.face,a.y,4);
        if (a.st !== p.st) {
          if (a.st===C.ST_WINDUP && (a.sp || a.kind===C.K_IRONBACK) && rivalOf(a.kind)) {
            play(a.kind===C.K_KEGKICKER?'fuse':a.kind===C.K_BINDER?'bell':a.kind===C.K_RIMECALLER?'freeze':'warn');
          }
          if (a.kind===C.K_IRONBACK && a.st===C.ST_HURT && a.ai) {
            play('clang');
            this.dust(a.x+18*a.face,a.y,14);
            this.spark(a.x+18*a.face,a.y,25,14,'#ffb656',3);
            this.shake=Math.max(this.shake,3);
          }
          if (a.st===C.ST_AIR && (p.st===C.ST_FREE || p.st===C.ST_MOUNTATK) && a.kind===C.K_HERO) {
            play('jump');
            this.dust(a.x,a.y,4);
          }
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
      const stride=a.kind===C.K_HERO || isFoe(a.kind) ? advanceStride(a,p) : undefined;
      const kind=a.mount ? byId(s,a.mount)?.kind : isMount(a.kind) && !a.rider ? a.kind : undefined;
      const ride=kind ? advanceRide(a,kind,s.tick,p) : undefined;
      if (p && ride && a.mount) {
        if (!p.ride) play('equip');
        if (a.st===C.ST_MOUNTATK && (p.st!==a.st || a.t<p.t)) {
          play(kind===C.K_RAM ? 'heavy' : kind===C.K_HOUND ? 'flame' : 'swing');
        }
        if (p.z>0 && !a.z && kind===C.K_TOAD && (p.st===C.ST_AIRATK || a.st===C.ST_AIRATK)) {
          this.bursts.push({kind:'ring',x:a.x,y:a.y,life:0,max:14,color:'#dbff88',r:STOMP_RADIUS});
          this.dust(a.x,a.y,16);
          play('heavy');
        }
        if (a.st===C.ST_MOUNTATK && kind===C.K_RAM && a.t>p.t && a.t%3===0) {
          this.dust(a.x-14*a.face,a.y,3);
          this.spark(a.x+25*a.face,a.y,12,2,'#ffd181',1.8,1,.05);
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
        const beats=kind===C.K_TOAD ? 1 : 2;
        const beat=Math.floor((ride?.phase??stride?.phase??0)*beats);
        const before=Math.floor((p.ride?.phase??p.stride?.phase??0)*beats);
        if (beat > before) {
          const side = beat%2 ? -1 : 1;
          this.dust(a.x+(stride ? a.face*stride.across*8 : -a.vx*4)+(angle ? side*4 : 0),
            a.y+(stride ? stride.depth*4 : -a.vy*5), a.mount || a.run ? 3 : 1);
        }
      }
      this.seen.set(a.id, { hp, st: a.st, atkN: a.atkN, kind: a.kind, sub: a.sub, x: a.x, y: a.y, z: a.z,
        frz: a.frz, buf: a.buf, t: a.t, face: a.face, vz:a.vz, angle, turned, stride, ride });
    }
    for (const [id, p] of this.seen) {
      if (now.has(id)) continue;
      if (p.kind === C.K_PROP && p.sub !== C.PROP_CAGE && p.sub < C.PROP_MORTAR && onScreen(p.x)) {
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
        if (it.kind===C.IT_SORTIE && it.t<150 && s.wave<C.STAGES[s.stage].waves.length-1) {
          this.radio={...report(it,s),until:s.tick+160-it.t};
          play('equip');
        }
        if (it.kind === C.IT_RITUAL) play('ritual');
        if (it.kind === C.IT_SPELL) this.castFx(it, play);
        if (it.kind === C.IT_PROJ && it.a !== C.PR_SHOT) play(it.a === C.PR_BOMB ? 'jump' : 'arrow');
        if (it.kind === C.IT_HAZARD) play('warn');
      } else {
        if (it.kind === C.IT_RITUAL && it.c !== p.c) { play('join'); this.spark(it.x, it.y, 10, 16, '#ffffff', 2.5); }
        if (it.kind === C.IT_SPELL && p.kind === C.IT_RITUAL) this.castFx(it, play);
        if (it.kind===C.IT_SPELL && it.a<C.OAK_WARD) {
          const core=it.a&7;
          const threshold=C.SPELL_TICKS[it.a]-C.RITUAL_IMPACT[core];
          if (it.t<=threshold && (p.kind===C.IT_RITUAL || p.t>threshold)) {
            play(core===5 || core===7 ? 'explode' : core===4 || core===6 ? 'clang' : 'heavy');
            if(!this.still.matches) this.shake=Math.max(this.shake,3);
          }
        }
      }
      this.seenItems.set(it.id, { t:it.t, kind: it.kind, a: it.a, c: it.c, x: it.x, y: it.y, z: it.z });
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
        this.floaters.push({ x: p.x, y: p.y, rise: 82, text: C.WEAPONS[p.a].name.toUpperCase(), life: -30, color: WEAPON_COLOR[p.a], size: 7 });
      }
      if (p.kind === C.IT_SHARD) { play('shard'); this.spark(p.x, p.y, 8, 24, '#ff7be8', 3); this.flashScreen = 6; }
      if (p.kind === C.IT_PROJ && p.a === C.PR_BOMB) { play('explode'); this.boom(p.x, p.y, '#ff8a2a'); }
      if (p.kind === C.IT_HAZARD) this.hazardFx(p.x, p.y, p.a, play);
      if (p.kind===C.IT_AIRDROP && !p.a) {
        play('explode');
        this.boom(p.x,p.y,'#79eeff',44);
      }
    }
  }

  private dust(x: number, y: number, n: number): void {
    const color=['#fbc991aa','#95e8ddac','#bac8efa8','#e5fbffcf','#ffcb8f99'][this.lastStage];
    for(let i=0;i<n;i++) {
      const wet=this.lastStage===1 || this.lastStage===3;
      this.particles.push({x:x+(Math.random()-.5)*6,y,z:0,vx:(Math.random()-.5)*1.3,vy:0,
        vz:.26+Math.random()*(wet?.93:.55),life:0,max:12+Math.random()*9,
        color:color??'#edd1b8aa',size:.55+Math.random()*.9,grav:wet?.105:.02});
    }
  }

  private hazardFx(x: number, y: number, look: number, play: (n: Sfx) => void): void {
    const color = hazardColor(look);
    this.bursts.push({ kind: 'ring', x, y, life: 0, max: 14, color, r: 30 });
    if (look === 2) {
      this.bursts.push({ kind: 'bolt', x, y, life: 0, max: 10, color, r: 0 });
      this.flashScreen = Math.max(this.flashScreen, 5);
      play('storm');
    } else if (look === 4 || look === 1 || look === C.FALLING_STAR) {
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
    if (!this.still.matches) {
      this.shake = Math.max(this.shake, Math.min(5,2+it.b));
      this.flashScreen = 3;
    }
    if (it.c === 0) {
      const single = mask === 1 || mask === 2 || mask === 4 || mask === 8;
      this.banner = { magic: true, title: C.SPELL_NAMES[mask].toUpperCase(), sub: single ? `power ${it.b}` : `ritual fusion · power ${it.b}`, until: this.frame + 62, color: mask === 15 || mask === 7 ? '#ffffff' : '#ffd24a' };
    }
  }

  private backdrop(stage: number): Backdrop {
    // The full-resolution road and near layers belong to the current stage.
    if (this.stageArt?.stage!==stage) {
      const images=stageImages(stage);
      this.stageArt={stage,layers:buildBackdrop(stage)};
      // A cold practice start may have to draw the procedural road first.
      if (images.some(i=>!i.complete)) {
        const current=this.stageArt;
        Promise.allSettled(images.map(i=>i.decode())).then(()=>{
          if (this.stageArt===current) this.stageArt=undefined;
        });
      }
    }
    return this.stageArt.layers;
  }

  draw(view: View): void {
    this.frame++;
    this.observe(view);
    const s = view.state;
    const g = this.main;
    this.g = g;
    const cam = snap(s.camX);
    const b = this.backdrop(s.stage);
    const hero = byId(s,s.players.find(p=>p.slot===view.you)?.actor ?? 0);
    const lens=this.lens;
    lens.follow(s.stage,cam,hero?.y ?? C.DEPTH/2,s.tick,this.still.matches);
    const tilt=lens.horizon-C.GROUND_TOP;
    g.setTransform(this.density, 0, 0, this.density, 0, 0);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    g.imageSmoothingEnabled = false;
    const sx = this.shake > 0.3 ? Math.round((Math.random() - 0.5) * this.shake * 2) : 0;
    const sy = this.shake > 0.3 ? Math.round((Math.random() - 0.5) * this.shake) : 0;
    this.shake *= 0.86;
    const vista=sceneImage('horizon-'+s.stage);
    const next=C.followingStage(s.stage);
    if (!view.practicing && next!==undefined && this.prefetched!==next && cam>C.STAGES[s.stage].len*.64) {
      stageImages(next);
      this.prefetched=next;
    }
    const painted=loaded(vista);
    if (painted) {
      // Render at one texture pixel per art pixel. Overscan covers both
      // ends of the road while the camera tilts and during impact shake.
      const left=Math.min(0,Math.max(C.VIEW_W-vista.naturalWidth/DETAIL,sx-4-snap(cam*FAR)));
      const top=Math.min(0,sy-3+snap(tilt*.2));
      g.drawImage(vista,left,top,
        vista.naturalWidth/DETAIL,vista.naturalHeight/DETAIL);
    } else g.drawImage(b.sky,0,0);
    if (this.amb.sky(g, s.stage, this.frame)) this.flashScreen = Math.max(this.flashScreen, 3);
    g.translate(sx, sy);
    if (!painted) g.drawImage(b.far, -snap(cam * FAR), snap(tilt*.2));
    if (!painted) g.drawImage(b.mid, -snap(cam * MID), snap(tilt*.53), b.mid.width/DETAIL,b.mid.height/DETAIL);
    g.drawImage(b.near, -snap(cam * NEAR), tilt, b.near.width/DETAIL,b.near.height/DETAIL);
    const road=this.road;
    road.setTransform(1,0,0,1,0,0);
    road.drawImage(b.ground,-Math.round(cam*DETAIL),0);
    road.scale(DETAIL,DETAIL);
    road.translate(MARGIN,-C.GROUND_TOP);
    shimmer(road,s.stage,cam,s.tick);
    animateRifts(road, s.stage, cam, this.frame);
    if (!s.practiceFoe) drawRubble(road, s, cam);
    trapFloors(road, s, cam);
    rivalFloors(road,s,cam);
    lens.floor(g,road.canvas,this.density);
    pylonArcs(g,s,cam,lens);
    rivalLinks(g,s,cam,lens);
    g.save();
    g.translate(0,tilt);
    slag(g, snap(cam * NEAR), this.frame, b.ladles);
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
    const summons=s.items.filter(it=>it.kind===C.IT_SPELL && it.a<C.OAK_WARD);
    if (summons.length) rect(g,'#0e092952',0,0,C.VIEW_W,C.VIEW_H);
    this.magic.update(view,lens,cam);
    this.magic.draw(g,this.still.matches);
    for (const it of summons) {
      const t=C.SPELL_TICKS[it.a]-it.t;
      const x=spiritX(it,lens,cam);
      const seed=castSeed(s.route,it.id);
      apparition(g,it.a,t,it.t,x,lens.horizon-48,it.c!==0,seed,this.still.matches);
      field(g,it.a,t,lens.horizon,seed);
    }
    for (const it of s.items) {
      if (it.kind===C.IT_SORTIE) {
        if (it.a===Ops.RAID || it.a===Ops.MAIL) {
          g.save();
          g.translate(snap(lens.x(it.x-cam,it.y)),snap(lens.y(it.y)-it.z));
          g.scale(it.vx*1.35,1.35);
          magpie(g,it.t);
          g.restore();
        }
        continue;
      }
      if (it.kind===C.IT_AIRDROP) {
        list.push({y:it.t>10?C.DEPTH+1:it.y, draw:()=>airDrop(g,it,cam,lens)});
        continue;
      }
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
      if (it.kind === C.IT_ARC) fork(g,s.tick,lens.x(it.x-cam,it.y),lens.y(it.y)-it.z-19,
        lens.x(it.vx-cam,it.vz),lens.y(it.vz)-it.b-19,'#ee9aff',castSeed(s.route,it.id));
    }
    this.drawBursts(cam);

    for (const p of this.particles) {
      p.life++;
      p.x += p.vx; p.y += p.vy; p.z += p.vz; p.vz -= p.grav;
      if (p.z < 0 && p.grav > 0) { p.z = 0; p.vz *= -0.4; }
      g.globalAlpha = Math.max(0, 1 - p.life / p.max);
      g.fillStyle = p.color;
      g.fillRect(snap(lens.x(p.x-cam,p.y)), snap(lens.y(p.y)-p.z), p.size, p.size);
    }
    g.globalAlpha = 1;
    this.particles = this.particles.filter((p) => p.life < p.max);
    const cap=this.compact ? 180 : 700;
    if (this.particles.length > cap) this.particles.splice(0, this.particles.length - cap);

    g.setTransform(this.density, 0, 0, this.density, 0, 0);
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
    const g=this.main;
    g.save();
    g.translate(this.marker.x+sx,this.marker.y+sy);
    const badge=new Path2D('M-6 -2 L0 0 L6 -2 L5 1 L0 5 L-5 1Z');
    g.strokeStyle=INK; g.lineWidth=1.8; g.lineJoin='round';g.stroke(badge);
    g.fillStyle=this.marker.color;g.fill(badge);
    g.fillStyle='#fff5bd';g.fill(new Path2D('M-5 -1 L0 .6 L5 -1 L0 2Z'));
    g.restore();
  }

  private drawBursts(cam: number): void {
    const g = this.main;
    for (const b of this.bursts) {
      b.life++;
      const k = b.life / b.max;
      const x = snap(this.lens.x(b.x-cam,b.y));
      const gy = this.lens.y(b.y);
      g.globalAlpha = Math.max(0, 1 - k);
      if (b.kind === 'plume') {
        g.globalAlpha = Math.min(1, (1 - k) * 2);
        plume(g, x, snap(gy), k, b.r);
      } else if (b.kind === 'ring') {
        const r = b.r * (.3 + k), w = 2.2 * (1 - k) + .67;
        hoop(g, INK, x, gy, r + .67, r * .5 + .67, w + 1.33);
        hoop(g, b.color, x, gy, r, r * .5, w);
        hoop(g, '#fff6d2', x, gy, r - w * .4, (r - w * .4) * .5, .34);
      } else if (b.kind === 'bolt') {
        fork(g,b.life,x + 12, 0, x, gy, b.color);
        this.amb.glow(g, x, gy - 10, 40, 'rgba(200,230,255,0.8)', 1 - k);
      } else {
        const h = 70 * Math.sin(Math.min(1, k * 1.6) * Math.PI * 0.5);
        const green = b.color === '#9dff7a';
        g.globalAlpha = Math.min(1, (1 - k) * 2.2);
        column(g, x, gy, b.r * (1.6 - k * .7), h, b.life, green
          ? ['#1f5a3c', '#4fae4d', '#9dff7a', '#f0ffd0'] : ['#a72a1c', '#f2561d', '#ffb13b', '#fff6c4']);
        this.amb.glow(g, x, gy - h / 2, 36, b.color, 0.6 * (1 - k));
      }
    }
    g.globalAlpha = 1;
    this.bursts = this.bursts.filter((b) => b.life < b.max);
  }

  private drawShadow(x: number, y: number, z: number, w: number): void {
    const g = this.main;
    const k = Math.max(0.35, 1 - Math.max(0, z) / 130);
    const cx = snap(x), cy = snap(this.lens.y(y) + 1);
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

  // Rasterize directly at the actor's projected size. Resizing an assembled
  // pose again during composition softened the linework and the eyes.
  private begin(scale: number, large = false): void {
    this.layer = large ? this.large : this.small;
    const { sp, width, height, ox, oy } = this.layer;
    sp.setTransform(this.layer.density, 0, 0, this.layer.density, 0, 0);
    sp.clearRect(0, 0, width, height);
    sp.translate(ox, oy);
    sp.scale(scale,scale);
    sp.imageSmoothingEnabled = false;
    this.g = this.sp;
  }

  private hitTint(ticks: number): void {
    // A single short decay keeps impact readable through hitstop.
    if (ticks > 0) this.tone(`rgba(255,244,218,${Math.min(.46,ticks*.065)})`);
  }

  private tone(color: string): void {
    this.sp.save();
    this.sp.resetTransform();
    this.sp.globalCompositeOperation = 'source-atop';
    rect(this.sp, color, 0, 0, this.layer.spr.width, this.layer.spr.height);
    this.sp.restore();
  }

  private tint(color: string): void {
    const { sl, spr, sil } = this.layer;
    sl.globalCompositeOperation = 'copy';
    sl.drawImage(spr, 0, 0);
    sl.globalCompositeOperation = 'source-in';
    sl.fillStyle = color;
    sl.fillRect(0, 0, sil.width, sil.height);
    sl.globalCompositeOperation = 'source-over';
  }

  private stamp(x: number, y: number, edge: string, frozen = false, alpha = 1, scale = 1, altitude?: number): void {
    const g = this.main;
    this.g = g;
    g.save();
    const { spr, sil, width, height, ox, oy } = this.layer;
    g.translate(snap(x,this.density),snap(y,this.density));
    g.imageSmoothingEnabled = false;
    // Keep the full rig, ground contact, hit flashes and defensive cues.
    // On slower devices skip the repeated silhouette and reflected-light passes.
    if (this.compact) {
      g.globalAlpha=alpha;
      if (edge!==OUTLINE) {
        this.tint(edge);
        outline(g,sil,-ox,-oy,this.density);
      }
      g.drawImage(spr,-ox,-oy,width,height);
      g.restore();
      return;
    }
    this.tint(altitude === undefined ? edge : OUTLINE);
    if (altitude !== undefined) {
      // The ground projection follows the actual pose, including raised
      // weapons and mounts. The shadow stays on the road during a jump.
      g.save();
      g.globalAlpha = .38 * alpha * Math.max(.25,1-altitude/105);
      g.translate(-altitude*.29,altitude);
      g.transform(1,0,.37,.24,0,0);
      g.drawImage(sil,-ox,-oy,width,height);
      g.restore();
      if (edge !== OUTLINE) this.tint(edge);
    }
    g.globalAlpha = alpha;
    outline(g, sil, -ox, -oy, DETAIL);
    if (altitude !== undefined && !frozen) {
      // Pick out the top edges facing the stage lights.
      this.tint(scale < 1 ? '#abc3ff' : '#ffcc74');
      g.globalAlpha = .29 * alpha;
      g.drawImage(sil,1/DETAIL-ox,-1/DETAIL-oy,width,height);
      g.globalAlpha = alpha;
    }
    const spill=this.still.matches ? undefined : this.magic.light(x,y-17*scale);
    if(spill) {
      this.tint(spill.color);
      g.globalAlpha=spill.alpha*alpha;
      g.drawImage(sil,spill.x*2-ox,spill.y*2-oy,width,height);
      g.globalAlpha=alpha;
    }
    g.drawImage(spr, -ox, -oy,width,height);
    if(spill && !frozen) {
      g.globalAlpha=.16*spill.alpha*alpha;
      g.drawImage(sil,-ox,-oy,width,height);
    }
    if (frozen) {
      // A rime catches the upper edges. The face and armour read through.
      g.globalCompositeOperation = 'lighter';
      this.tint('#356f9e');
      g.globalAlpha = .2 * alpha;
      g.drawImage(sil, -ox, -oy,width,height);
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
    const x = snap(this.lens.x(wx-cam,wy),this.density);
    const ground = this.lens.y(wy);
    if (x < -120 || x > C.VIEW_W + 90) return;
    const g = this.main;
    if (isMount(a.kind)) {
      this.drawShadow(x, wy, wz, 15*scale);
      this.begin(scale,true);
      drawMount(this.sp, {...a, ride:this.seen.get(a.id)?.ride});
      this.stamp(x, ground - Math.max(0, wz), OUTLINE, false, 1, scale, wz);
      return;
    }
    if (a.kind === C.K_CRAB) {
      this.drawShadow(x, wy, 0, 9*scale);
      this.begin(scale);
      drawCrab(this.sp, a);
      this.hitTint(a.flash);
      this.stamp(x, ground, OUTLINE, false, 1, scale, 0);
      return;
    }
    if (a.kind === C.K_PROP) {
      // Rails and linked pylons must line up with their world-space marks.
      const propScale = a.sub === C.PROP_SAW ? this.lens.width(wy) : scale;
      this.drawShadow(x, wy, 0, (a.sub >= C.PROP_BARRIER ? 18 : 10)*propScale);
      this.begin(propScale,a.sub === C.PROP_SAW);
      if (a.sub===C.PROP_PAYROLL || a.sub===C.PROP_MORTAR) crawler(this.sp,a);
      else paintProp(this.sp, a, s.tick, s.stage);
      this.hitTint(a.flash);
      if (!a.hp && (a.sub === C.PROP_KEG || a.sub === C.PROP_CRYSTAL)) {
        const color = a.sub === C.PROP_KEG ? '255,135,49' : '142,228,255';
        this.tone(`rgba(${color},${.25 + .12*Math.cos(a.t*.31)})`);
      }
      if (!a.hp && (a.sub === C.PROP_BELL || a.sub === C.PROP_CANNON) && !a.t) this.tone('#30233977');
      let opacity=1;
      if (a.sub !== C.PROP_SPIKES && (a.sub !== C.PROP_CAGE || a.hp)) {
        for (const v of s.actors) {
          if (v.kind !== C.K_HERO) continue;
          const depth = a.y - v.y;
          const overlap = (a.sub >= C.PROP_BARRIER ? 25 : 16) - Math.abs(v.x - a.x);
          const cover = Math.min(1,depth/5,(42-depth-v.z)/7,overlap/6);
          if (cover>0) opacity=Math.min(opacity,1-.53*cover);
        }
      }
      const kick = a.flash > 0 ? Math.sin(a.flash*.92)*a.flash*.14 : 0;
      this.stamp(x+kick, ground, OUTLINE, false, opacity, propScale);
      if (a.sub === C.PROP_CRYSTAL || (a.hp && a.sub === C.PROP_BELL)) {
        this.amb.glow(g, x, ground - 18, 23, a.sub === C.PROP_CRYSTAL ? '#46deff' : '#76ff91', 0.35);
      }
      if (a.sub === C.PROP_CHEST) this.amb.glow(g, x, ground - 8, 16, 'rgba(255,210,90,0.5)', 0.5 + Math.sin(this.frame * 0.1) * 0.2);
      return;
    }
    if (a.kind === C.K_WISP) {
      this.drawShadow(x, wy, wz, 5*scale);
      this.drawWisp(a, x, ground - wz, s, scale);
      return;
    }
    const protectedHero = a.kind === C.K_HERO && a.inv > 0 && a.st !== C.ST_DOWN && a.st !== C.ST_ROLL;
    const mount = byId(s, a.mount);
    const look = lookOf(a);
    const fade = a.st === C.ST_DEAD ? Math.max(0, Math.min(1,(70-a.t)/40)) : 1;
    if (!fade || (a.st === C.ST_DEAD && a.z < -50)) return;
    if (a.st !== C.ST_FALL) {
      g.save();
      g.globalAlpha *= fade;
      this.drawShadow(x, wy, wz, scale * (mount ? 20 : 10 * look.scale + 4));
      g.restore();
    }
    const footY = snap(ground - wz,this.density);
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
        this.begin(this.lens.height(wy-a.vy*lag),true);
        drawFigure(this.sp, { ...a, t: Math.max(0, a.t - lag) }, look, 0, look.weapon, color, p);
        this.tint(color);
        g.globalAlpha = lag === 6 ? 0.18 : 0.4;
        g.save();
        g.translate(snap(this.lens.x(wx-cam-a.vx*lag,wy-a.vy*lag),this.density),
          snap(this.lens.y(wy-a.vy*lag)-wz,this.density));
        g.imageSmoothingEnabled = false;
        const { sil, ox, oy, width, height } = this.layer;
        g.drawImage(sil,-ox,-oy,width,height);
        g.restore();
      }
      g.globalAlpha = 1;
    }
    this.begin(scale,true);
    const {angle,stride:step,ride}=this.seen.get(a.id)!;
    const stride=step?.weight ? {
      ...step, floor:this.lens.stepVector(wx-cam,wy,a.face,step.across,step.depth),
    } : step;
    const pose = a.st === C.ST_FREE && angle !== travelAngle(a)
      ? { ...a, stride, ride, vx: Math.abs(angle) === 2 ? 0 : a.face, vy: Math.sign(angle)*.6 }
      : stride || ride ? {...a,stride,ride} : a;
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
    // Spawn protection glows at the silhouette. Pulsing the whole body
    // exposed the outline and road through the face every other frame.
    const edge = protectedHero ? '#7cb2c4' : a.kind === C.K_REVENANT ? '#ec37cc' : a.kind === C.K_BOSS && a.sub === 4 ? '#5a1408' : OUTLINE;
    if (a.kind === C.K_REVENANT) this.tone('#69149b80');
    if (a.kind === C.K_BOMBER && a.st === C.ST_WINDUP) {
      this.tone(`rgba(255,117,41,${.16+.1*Math.sin(a.t*.28)})`);
    }
    if (a.frz > 0) this.tone('#4f9edc52');
    this.hitTint(a.flash);
    this.stamp(x, footY, a.frz > 0 ? '#a9ecff' : edge, a.frz > 0, fade, scale, clip ? undefined : Math.max(0,wz));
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
      strikeMarker(g, x, snap(crown - 10), a.t);
    }
    if (a.frz > 0 && this.frame % 8 === 0) this.particles.push({ x: wx + (Math.random() - 0.5) * 14, y: wy, z: wz + Math.random() * 30, vx: 0, vy: 0, vz: -0.2, life: 0, max: 20, color: '#eaf8ff', size: 1, grav: 0 });
    if (a.kind === C.K_HERO && a.slot === view.you && !view.attract && !clip) {
      const ty = crown - (mount ? 1 : 9) + (this.still.matches ? 0 : Math.sin(s.tick*.11));
      this.marker = { x, y: snap(ty), color: CLASS_COLORS[a.sub] };
    }
    if (isFoe(a.kind) && a.kind !== C.K_BOSS && a.kind !== C.K_REVENANT && a.hp < a.maxHp && a.hp > 0) {
      gauge(g, x - 9, snap(crown - 6), 18, 2, a.hp / a.maxHp, a.frz > 0 ? 'frost' : 'ruby', 0);
    }
    if (a.kind === C.K_BOMBER && a.st === C.ST_WINDUP) this.amb.glow(g, x, footY - 20, 20 + a.t * 0.6, 'rgba(255,90,40,0.7)', .7+.16*Math.sin(a.t*.28));
  }

  private drawWisp(a: Actor, x: number, y: number, s: State, scale: number): void {
    const g = this.main;
    const color = s.stage === 1 ? '#9dff7a' : s.stage === 3 ? '#bfeaff' : '#ffb85a';
    this.amb.glow(g, x, y - 5, 20, color, a.frz > 0 ? 0.3 : 0.8);
    this.begin(scale);
    drawWisp(this.sp, a, s.stage, color);
    this.hitTint(a.flash);
    this.stamp(x, y, INK, a.frz > 0, 1, scale, a.z);
    if (this.frame % 4 === 0) this.particles.push({ x: a.x, y: a.y, z: a.z + 2, vx: 0, vy: 0, vz: -0.2, life: 0, max: 14, color, size: 1, grav: 0 });
  }

  private drawItem(s: State, it: Item, cam: number): void {
    const g = this.main;
    const scale = it.kind===C.IT_SPELL || it.kind===C.IT_RITUAL || it.kind===C.IT_HAZARD ||
      it.kind===C.IT_MAGMA ? this.lens.width(it.y) : this.lens.height(it.y);
    const x = snap(this.lens.x(it.x-cam,it.y)), y = snap(this.lens.y(it.y));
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
    const x = snap(this.lens.x(it.x-cam,it.y));
    const y = snap(this.lens.y(it.y) - it.z);
    if (x < -120 || x > C.VIEW_W + 120) return;
    g.imageSmoothingEnabled = it.kind!==C.IT_SPELL && it.kind!==C.IT_RITUAL;
    const bob = it.z > 0 ? 0 : Math.sin((s.tick + it.id * 9) * 0.12);
    if (it.kind === C.IT_FLASK) {
      this.drawShadow(x, it.y, it.z, 4);
      this.amb.glow(g, x, y - 4, 10, 'rgba(255,140,60,0.6)', 0.6);
      if (!emblem(g,symbols.flask,x-7,y+bob-14,14)) drop(g,treasure.flask,x,y+bob);
    } else if (it.kind === C.IT_BREAD) {
      this.drawShadow(x, it.y, it.z, 5);
      drop(g,treasure.loaf,x,y+bob);
    } else if (it.kind === C.IT_SHARD) {
      this.drawShadow(x, it.y, it.z, 5);
      const b = Math.sin(s.tick * 0.1) * 2 - 6;
      this.amb.glow(g, x, y - 4 + b, 18, 'rgba(255,90,220,0.7)', 0.8);
      drop(g,treasure.shard,x,y+b+4);
      if (this.frame % 6 === 0) this.particles.push({ x: it.x + (Math.random() - 0.5) * 10, y: it.y, z: it.z + 6, vx: 0, vy: 0, vz: 0.5, life: 0, max: 30, color: '#ff7be8', size: 1, grav: 0 });
    } else if (it.kind === C.IT_RUNE) {
      this.drawShadow(x, it.y, it.z, 5);
      const el = Math.log2(it.a) | 0;
      const color = ELEMENT_COLORS[el];
      const b = -5 + Math.sin((s.tick + it.id * 5) * 0.1) * 2;
      this.amb.glow(g, x, y + b - 3, 14, color, 0.7);
      if (!emblem(g,symbols.stone+el,x-7,y+b-11,14)) drop(g,treasure.glyphs[el],x,y+b+3);
    } else if (it.kind === C.IT_WEAPON) {
      this.drawShadow(x, it.y, it.z, 8);
      const color = WEAPON_COLOR[it.a];
      const b = -8 + Math.sin((s.tick + it.id * 5) * 0.08) * 2;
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
        g.save();
        g.translate(x,y);g.scale(dir,1);
        for(let i=0;i<8;i++){
          const v=4*Math.sin(i*1.63+it.t*.23);
          const length=23+12*Math.sin(i*4.5+it.t*.33);
          g.fillStyle=['#ed3b1a','#ff8027','#ffe57b','#fff7cc'][i%4];
          g.beginPath();
          g.moveTo(0,v-2);g.quadraticCurveTo(-15,v*2,-length,v*.65);
          g.quadraticCurveTo(-12,v*.85,0,v+2);g.fill();
        }
        const steel=g.createRadialGradient(-1.6,-2,.1,0,0,5.4);
        steel.addColorStop(0,'#ffefcc');steel.addColorStop(.28,'#866777');
        steel.addColorStop(.84,'#261930');steel.addColorStop(1,'#da531f');
        g.fillStyle=steel;g.beginPath();g.arc(0,0,5.5,0,7);g.fill();
        g.restore();
      } else if (it.a === C.PR_ARROW) {
        g.save();
        g.translate(x,y);
        g.scale(dir/DETAIL,1/DETAIL);
        const fletching = it.c === 0 ? '#fff2c0' : '#ff7765';
        rect(g,'#ffffff50',-42,-2,24,2);
        rect(g,INK,-19,-3,32,5);
        rect(g,fletching,-19,-2,32,2);
        for (let i=0;i<5;i++) {
          rect(g,fletching,-19+i,i-5,6);
          rect(g,fletching,-19+i,3-i,6);
          rect(g,'#e1faff',7+i,i-5,2,9-2*i);
        }
        rect(g,'#ffffff',7,-2,8,2);
        g.restore();
      } else if (it.a === C.PR_CHAKRAM) {
        this.amb.glow(g, x, y, 14, 'rgba(170,230,255,0.8)', 0.8);
        g.save(); g.translate(x, y); g.rotate(it.t * .22);
        g.drawImage(treasure.ring,-6,-6,12,12);
        g.restore();
        if (this.frame % 2 === 0) this.particles.push({ x: it.x, y: it.y, z: it.z, vx: 0, vy: 0, vz: 0, life: 0, max: 10, color: '#bfeaff', size: 2, grav: 0 });
      } else {
        g.drawImage(treasure.bomb,x-4.5,y-8,9,12);
        this.particles.push({ x: it.x, y: it.y, z: it.z + 5, vx: 0, vy: 0, vz: 0.3, life: 0, max: 10, color: '#ffb347', size: 1, grav: 0 });
      }
    } else if (it.kind === C.IT_SPELL && it.a >= C.OAK_WARD) {
      g.save();
      g.translate(x,y);
      sorcery(g, it.a, it.t, it.vx, true, castSeed(s.route,it.id), this.still.matches);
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
    } else if (it.kind === C.IT_RITUAL || it.kind === C.IT_SPELL) {
      g.save();
      g.translate(x,y);
      if (it.kind===C.IT_RITUAL) invite(g,it.a,it.t,castSeed(s.route,it.id));
      else {
        g.globalAlpha=Math.min(.8,it.t/20);
        seal(g,it.a,C.SPELL_TICKS[it.a]-it.t,50+it.b*4,.45,1,castSeed(s.route,it.id));
      }
      g.restore();
    } else if (it.kind === C.IT_MAGMA) {
      const gy = this.lens.y(it.y);
      const fade = Math.min(1, it.t / 40);
      g.globalAlpha = fade;
      const swell = Math.sin(this.frame * .2 + it.id);
      const [crust, dark, hot, bright, core] = it.a
        ? ['#120e26', '#33246b', '#6b4bc0', '#a99cff', '#e6f6ff'] : ['#2b1123', '#7a1a1a', '#e2491e', '#ff9a2e', '#ffe98a'];
      hoop(g, crust, x, gy, 26.7, 13.3); hoop(g, dark, x, gy, 25.3, 12.3);
      hoop(g, hot, x, gy, 21.5 + swell, 10 + swell * .5); hoop(g, bright, x - 1, gy - .7, 15 + swell * 1.6, 6.6 + swell * .7);
      hoop(g, core, x - 3, gy - 1.3, 8 - swell, 3.2 - swell * .4);
      for (let i = 0; i < 9; i++) {
        const t = i * 2.4 + it.id, u = .55 + (i * 37 % 40) / 100;
        rect(g, i % 3 ? dark : crust, snap(x + Math.cos(t) * 24 * u), snap(gy + Math.sin(t) * 11 * u), 2 + i % 3, 1);
      }
      g.globalAlpha = 1;
      this.amb.glow(g, x, gy, 34, it.a ? 'rgba(140,120,255,0.5)' : 'rgba(255,120,40,0.5)', fade * 0.7);
      if (this.frame % 4 === 0) this.particles.push({ x: it.x + (Math.random() - 0.5) * 36, y: it.y + (Math.random() - 0.5) * 12, z: 0, vx: 0, vy: 0, vz: 1.5 + Math.random() * 2, life: 0, max: 22, color: it.a ? '#bfeaff' : '#ffb347', size: 2, grav: 0.1 });
    }
  }

  private drawSpell(s: State, it: Item, cam: number): void {
    const g = this.main;
    const e = C.SPELL_TICKS[it.a] - it.t;
    const x = this.lens.x(it.x-cam,it.y);
    const gy = this.lens.y(it.y);
    if (it.a >= C.OAK_WARD) {
      g.save();
      g.translate(snap(x), snap(gy));
      g.scale(this.lens.width(it.y),this.lens.width(it.y));
      sorcery(g, it.a, it.t, it.vx, false, castSeed(s.route,it.id), this.still.matches);
      g.restore();
      return;
    }
    const seed=castSeed(s.route,it.id);
    wake(g,it.a,e,it.b,x,gy,seed,this.still.matches);
    const color=(it.a & C.EL_FROST) ? '#80fcff' : (it.a&7)===6 ? '#ef7aff' : '#5acdff';
    lightning(s,it,this.lens,cam,(a,b,c,d)=>fork(g,e,a,b,c,d,color,seed));
  }

  private text(str: string, x: number, y: number, size: number, color: string, align: CanvasTextAlign = 'left', outline = true): void {
    lettering(this.h, str, x, y, size, color, align, outline);
  }

  private wrap(str: string, x: number, y: number, width: number, size: number, color: string): void {
    const h = this.h;
    let line = '';
    let row = 0;
    for (const word of str.split(' ')) {
      const next = line ? `${line} ${word}` : word;
      if (measure(h, next, size) > width && line) {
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
      // Gear sits beside the flasks. A full belt pushes it to a second row.
      const spacing=p.flasks>7 ? 5 : 6;
      const gear = p.wpn ? `${C.WEAPONS[p.wpn].name} ${p.uses}` : '';
      const runes = [0,1,2,3].filter(el => p.rune & (1 << el));
      const belt = 30 + p.flasks*spacing + runes.length*6 + 3;
      const below = !!gear && belt + measure(h,gear,6) > (p.shards ? 97 : 110);
      let boons = 0;
      for (let b = 0; b < C.BOON_COUNT; b++) boons += boonLevel(p, b);
      const bottom = 33 + (below ? 8 : 0) + (boons ? 3 : 0);
      plate(h, x, 3, 114, bottom - 3, p.slot === view.you ? color : ui.line);
      rect(h, INK, x + 3, 6, 24, 24);
      rect(h, color + '55', x + 3.7, 6.7, 22.6, 22.6);
      h.save();
      h.beginPath(); h.rect(x + 3, 4, 24, 26); h.clip();
      if (!face(h,p.cls,x+3.5,6.5,23,this.hudScale)) partyFace(h,p.cls,x+15,17.5,a,s.tick);
      else if (a?.flash) rect(h,'#ff746d66',x+3.5,6.5,23,23);
      h.restore();
      this.text(name, x + 30, 5.5, 7, color, 'left', false);
      this.text(String(p.score), x + 110, 5.5, 7, '#ffe2a0', 'right', false);

      if (a) {
        const frac = Math.max(0, a.hp / a.maxHp);
        gauge(h,x+30,15,61,5,frac,frac>.3?'jade':'ruby');
      } else {
        this.text(p.lives > 0 ? 'RETURNING' : 'FALLEN', x + 30, 13.5, 6, ui.hurt, 'left', false);
      }
      if (!emblem(h,C.BOON_VIGOR,x+93,13,9)) detail(h,HEART,x+94,15);
      this.text(String(p.lives), x + 110, 14, 7, '#ff9399', 'right', false);
      let fx = x + 30;
      for (let k=0;k<p.flasks;k++,fx+=spacing) {
        if (!emblem(h,symbols.flask,fx-1,21,8)) h.drawImage(treasure.flask,fx,22,5,7);
      }
      for (const el of runes) {
        if (!emblem(h,symbols.stone+el,fx,22,6)) {
          rect(h, '#473955', fx, 23, 5, 5);
          rect(h, ELEMENT_COLORS[el], fx + 1, 24, 3, 3);
        }
        fx += 6;
      }
      if (p.shards) {
        rect(h, '#f14dcf', x + 99, 23, 3, 5);
        rect(h, '#ffd4ff', x + 100, 22, 1, 4);
        this.text(String(p.shards), x + 110, 22, 6, '#ff95d4', 'right', false);
      }
      if (p.wpn) {
        this.text(gear, below ? x + 30 : x + (p.shards ? 97 : 110), below ? 30 : 21.5, 6, WEAPON_COLOR[p.wpn], below ? 'left' : 'right', false);
      }
      for (let k = 0; k < boons; k++) rect(h, ui.gold, x + 4 + k * 4, bottom-3.7, 3, 1.4);
    });

    const me = s.players.find((p) => p.slot === view.you);
    if (players.length===1 && s.phase===C.PH_PLAY) {
      const stage=C.STAGES[s.stage];
      const rival=rivalOf(s.practiceFoe??0);
      if (rival) {
        plate(h,151,3,178,28);
        this.text('RIVAL   '+rival.name.toUpperCase(),240,6,9,rival.color,'center',false);
        const foe=s.actors.find(a=>a.kind===rival.kind);
        gauge(h,164,20,152,4,foe ? foe.hp/foe.maxHp : 0,'ruby');
      } else {
        const id=view.practicing ? 'PRACTICE' : String(C.chapter(s.stage)+1).padStart(2,'0');
        plate(h,151,3,178,28);
        this.text(id+'   '+stage.name.toUpperCase(),240,6,8,ui.gold,'center',false);
        const wave=Math.min(s.wave+1,stage.waves.length);
        this.text(wave===stage.waves.length?'BOSS':'WAVE '+wave,165,18,6,ui.text,'left',false);
        for (let i=0;i<stage.waves.length;i++) {
          const color=i<s.wave ? '#68e2b9' : i===s.wave ? ui.gold : '#5c4059';
          rect(h,color,200+i*12,20,10,2.5);
        }
        const status=view.practicing && me?.solo ? C.SPELL_NAMES[s.practiceSpell ?? me.solo.spell].toUpperCase() : 'SMITHS  '+s.rescued+'/'+C.SMITHS;
        this.text(status,316,18,6,ui.dim,'right',false);
      }
    }
    if (view.progress && me?.solo) {
      const { home, run } = view.progress;
      const level = levelOf(home);
      const xp = home.xp - xpAt(level);
      const need = xpAt(level+1) - xpAt(level);
      plate(h,363,3,113,31);
      this.text('LV '+level,370,6,8,ui.gold,'left',false);
      this.text(level===LAST_LEVEL ? 'MAX' : xp+' / '+need+' XP',471,7,7,'#ffebc5','right',false);
      gauge(h,371,17.5,99,2.5,level===LAST_LEVEL ? 1 : xp/need,'gold',0);
      this.text(C.SPELL_NAMES[me.solo.spell].toUpperCase(),370,23,6,'#acddff','left',false);
      this.text('+'+run.ore+' ORE',471,23,6,'#ffd9a0','right',false);
      if (s.tick < this.levelUntil) {
        plate(h,363,35,113,14,ui.gold);
        this.text('LEVEL UP   +1 SPARK',420,37.5,8,ui.gold,'center',false);
      }
    }
    if (me && me.chain >= 3 && s.phase <= C.PH_CLEAR) {
      const pulse = me.chainT > 140 ? 2 : 0;
      this.text(`${me.chain}`, 14, 44, 16 + pulse, me.chain >= 30 ? '#ff7be8' : me.chain >= 15 ? '#ffd24a' : '#f4e8d8', 'left');
      this.text('HIT CHAIN', 14, 64, 6, ui.dim, 'left');
      gauge(h, 15, 75, 40, 2, me.chainT / 150, 'gold', 0);
    }

    const big = s.actors.find((a) => a.kind === C.K_REVENANT) ?? s.actors.find((a) => a.kind === C.K_BOSS);
    if (big && big.x > cam - 60 && big.x < cam + C.VIEW_W + 60) {
      const rev = big.kind === C.K_REVENANT;
      const info = view.revs.find((r) => r.stage === s.stage);
      const label = rev ? (info?.title ?? 'Nameless Revenant') : C.STAGES[s.stage].boss;
      const w = 220;
      const x = (C.VIEW_W - w) / 2;
      this.text(label.toUpperCase(), C.VIEW_W / 2, 247.5, 8, rev ? '#ff7be8' : '#ffd9a0', 'center');
      gauge(h,x,261,w,4,big.hp/big.maxHp,rev?'violet':'ruby');
    }

    const foes = s.actors.some((a) => isFoe(a.kind));
    if (s.phase === C.PH_PLAY && !s.locked && !foes && s.wave < C.STAGES[s.stage].waves.length) {
      const tick = this.still.matches ? 0 : s.tick;
      const x = Math.round((C.VIEW_W - 32 + 2 * Math.sin(tick * .09)) * this.hudScale) / this.hudScale;
      advanceMarker(h, x, 127, tick);
      this.text('GO', x - 10, 121, 11, '#fff3a7', 'center');
    }
    const mine = me ? byId(s, me.actor) : undefined;
    if (s.phase===C.PH_PLAY && !this.touch.matches && !big) {
      const mount=mine?.mount && byId(s,mine.mount);
      if (mount) {
        const extra: [string,string]=mount.kind===C.K_TOAD ? ['K then J','Slam']
          : mount.kind===C.K_RAM ? ['Back','Brake'] : ['WASD','Aim'];
        legend(h,[['J',steedOf(mount.kind).move],extra,['K','Jump'],['L','Ritual'],['U','Dismount']],
          C.VIEW_W / 2 - 28,257,6);
      } else if (!s.practiceFoe && s.stage===0 && s.wave===0 && s.tick<750) {
        legend(h, [['WASD','Move'], ['J','Attack / Use'], ['Hold J','Charge'], ['K','Jump'], ['L','Ritual'], ['Down + L','Spell'], ['I','Evade']],
          C.VIEW_W / 2 - 28, 257, 6);
      }
    }
    const hint = mine && s.phase <= C.PH_CLEAR && interactionHint(s, mine);
    if (me && mine && !mine.mount && !hint && s.phase === C.PH_PLAY && me.flasks && me.inp & C.IN_DOWN && mine.st === C.ST_FREE) {
      const key = this.touch.matches ? 'MAGIC' : navigator.getGamepads?.().some(Boolean) ? 'X' : 'L';
      const spell = me.solo?.spell ?? C.QUICK_SPELL[me.cls];
      if (!s.items.some(it => it.kind === C.IT_SPELL && it.a === spell && it.own === me.slot)) {
        legend(h, [[key, C.SPELL_NAMES[spell] + '  ·  1 flask']], C.VIEW_W / 2, 46, 8);
      }
    }
    if (hint && mine) {
      const pad = navigator.getGamepads?.().some(Boolean);
      const key = pad ? (hint.use ? 'Y' : 'A') : this.touch.matches ? (hint.use ? 'Use' : 'Atk') : 'J';
      const w = Math.ceil(legendWidth(h, key, hint.action, 7) / 2) + 6;
      const x = Math.round(Math.max(w + 2, Math.min(C.VIEW_W - w - 2, this.lens.x(hint.x-cam,hint.y))));
      const y = Math.round(this.lens.y(Math.min(hint.y, mine.y)) - 84);
      plate(h, x - w, y, w * 2, 17, ui.gold);
      legend(h, [[key, hint.action]], x, y + 3, 7, ui.text, false);
    }
    for (const it of s.items) {
      if (it.kind === C.IT_FLANK && it.t <= C.FLANK_WARNING) {
        const x = it.vx > 0 ? C.VIEW_W - 34 : 34;
        const y = Math.round((this.touch.matches ? 77 : 92) + it.y * .84);
        const name = it.b ? 'RIDER' : it.a === C.K_BOMBER ? 'BOMBER' : it.a === C.K_ARCHER ? 'ARCHER' : it.a === C.K_RAIDER ? 'RAIDER' : 'WISP';
        const color = it.t < 18 && (it.t & 4) ? '#fffcc0' : '#ff9960';
        plate(h, x-29, y-1, 58, 16, color);
        rect(h, color, x-27, y+11.5, 54*(1-it.t/C.FLANK_WARNING), 1.2);
        this.text(it.vx > 0 ? '<<  ' + name : name + '  >>', x, y+2, 8, color, 'center', false);
      }
      if (it.kind !== C.IT_RITUAL) continue;
      const joined = me ? it.c & (1 << me.slot) : 1;
      this.text(`${C.SPELL_NAMES[it.a].toUpperCase()} x${it.b}`, this.lens.x(it.x-cam,it.y), this.lens.y(it.y) - 52, 7, '#ffffff', 'center');
      if (!joined && me && me.flasks > 0 && (this.frame >> 3) & 1) {
        this.text('STEP IN + MAGIC TO FUSE', this.lens.x(it.x-cam,it.y), this.lens.y(it.y) - 62, 6, '#ffd24a', 'center');
      }
    }

    if (this.banner?.magic && this.frame < this.banner.until && s.phase === C.PH_PLAY) {
      this.text(this.banner.title+'   '+this.banner.sub.toUpperCase(), C.VIEW_W/2, 39, 9, this.banner.color, 'center');
    } else if (this.banner && this.frame < this.banner.until && s.phase === C.PH_PLAY) {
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
      this.text(this.banner.sub, C.VIEW_W / 2, 77, 7, '#fff0d6', 'center');
      h.globalAlpha = 1;
    } else if (this.radio && s.tick<this.radio.until && s.phase===C.PH_PLAY) {
      const {title,line,color,until}=this.radio;
      h.globalAlpha=Math.min(1,(until-s.tick)/16);
      receiver(h,s.tick,91,43,298,color);
      this.text('PIP  /  '+title,130,46,8,color,'left',false);
      this.text(line,130,59,7,ui.text,'left',false);
      h.globalAlpha=1;
    }

    const overlay = (title: string, color: string, lines: string[], room = 0): void => {
      const width = Math.max(260, measure(h, title, 16) + 40, ...lines.map(line => measure(h, line, 7) + 40));
      plate(h, (C.VIEW_W - width) / 2, 94, width, 38 + lines.length * 12 + room, color);
      this.text(title, C.VIEW_W / 2, 102, 16, color, 'center');
      lines.forEach((line, i) => this.text(line, C.VIEW_W / 2, 126 + i * 12, 7, ui.text, 'center'));
    };
    if (view.practicing && (s.phase === C.PH_WIPE || (s.phase === C.PH_CLEAR && s.phaseT > 20))) {
      const won = s.phase === C.PH_CLEAR;
      overlay(won ? 'PRACTICE COMPLETE' : 'TRY AGAIN', won ? ui.gold : '#ff875e', ['Returning to stage select...']);
    } else if (s.phase === C.PH_CLEAR && s.phaseT > 20) {
      debrief(h,s.phaseT,s.rescued);
      const tale=chapters[s.stage];
      this.text('STAGE '+String(C.chapter(s.stage)+1).padStart(2,'0')+' CLEARED',164,104,12,'#ffc860');
      this.text(tale.find,164,125,7,'#fff0cf');
      this.text(tale.next,164,138,7,'#ffd7af');
      this.text(s.rescued+' / '+C.SMITHS+'  SMITHS ABOARD',274,158,7,'#9bede8');
    } else if (s.phase === C.PH_BOON) {
      this.drawBoons(view, me);
    } else if (s.phase === C.PH_DUEL) {
      const secs = Math.max(0, Math.ceil((C.DUEL_TICKS - s.phaseT) / C.TICK_HZ));
      overlay('THE CROWN WHISPERS', '#ff7be8', [`Strike for the throne or hold ${this.touch.matches ? 'USE' : 'Down + J'} together to break the curse.  ${secs}s`], 8);
      s.players.filter((p) => p.conn && p.shards > 0).forEach((p, i, list) => {
        const x = C.VIEW_W/2 + (i - (list.length - 1) / 2) * 50 - 20;
        rect(h, INK, x - 1, 141, 42, 5);
        rect(h, ui.well, x, 142, 40, 3);
        rect(h, CLASS_COLORS[p.cls], x, 142, 40 * Math.min(1, p.kneel / C.KNEEL_TICKS), 3);
      });
    } else if (s.phase === C.PH_WIPE) {
      const f = view.over?.fallen;
      overlay('THE BLOODLINE FALLS', '#ff5a4a', f
        ? [`${f.name} will rise again as`, f.title.toUpperCase(), `"${f.taunt}"`]
        : view.progress ? ['+'+view.progress.run.xp+' XP    +'+view.progress.run.ore+' ORE', 'Returning to your hearth...']
        : ['Somewhere, the crown is learning a new name...']);
    } else if (s.phase === C.PH_END) {
      const total = s.players.reduce((sum, p) => sum + p.score, 0);
      if (s.ending === C.END_PACT) overlay('THE CURSE IS BROKEN', '#9fe8ff', ['You knelt together and the crown went dark.', `Pact ending  ·  ${total} points`], 14);
      else if (s.ending === C.END_USURPER) {
        const name = view.over?.winner || view.roster.find((r) => r.slot === s.winner)?.name || 'A usurper';
        overlay(`${name.toUpperCase()} TAKES THE CROWN`, '#ff7be8', ['One bloodline rules. The rest remember.', `Usurper ending  ·  ${total} points`], 14);
      } else overlay('FELLOWSHIP', '#ffd24a', ['The crown is buried, and no one looks back.', `Fellowship ending  ·  ${total} points`], 14);
      this.text(epilogue(s),C.VIEW_W/2,154,7,ui.gold,'center');
    }
  }

  private drawBoons(view: View, me: Player | undefined): void {
    const h = this.h;
    const s = view.state;
    h.fillStyle = 'rgba(10,5,12,0.82)';
    h.fillRect(0, 0, C.VIEW_W, C.VIEW_H);
    this.text('THE EMBERS OFFER A BOON', C.VIEW_W / 2, 40, 14, '#ffd24a', 'center');
    const secs = Math.max(0, Math.ceil((C.BOON_TICKS - s.phaseT) / C.TICK_HZ));
    this.text(`Next: ${C.STAGES[C.followingStage(s.stage) ?? s.stage].name}  ·  ${secs}s`, C.VIEW_W / 2, 60, 7, ui.dim, 'center');
    if (me && me.conn) {
      for (let k = 0; k < 3; k++) {
        const boon = boonOption(me, k);
        const def = C.BOONS[boon] ?? C.BOONS[0];
        const x = 72 + k * 116;
        const chosen = me.pick === k;
        const lift = chosen && !me.picked ? -4 : 0;
        if (chosen) plate(h, x - 1.4, 82.6 + lift, 106.8, 86.8, ui.ember);
        plate(h, x, 84 + lift, 104, 84, chosen ? ui.gold : ui.line, chosen ? '#46203a' : ui.panel);
        if (!emblem(h,boon,x+41,89+lift,22)) detail(h,BOON_ICONS[boon],x+43,91+lift,18,18);
        this.text(def.name.toUpperCase(), x + 52, 113 + lift, 10, chosen ? ui.gold : ui.text, 'center', false);
        this.wrap(def.text, x + 52, 129 + lift, 92, 7, ui.dim);
        const level = boonLevel(me, boon);
        for (let i = 0; i < C.BOON_MAX; i++) {
          rect(h, INK, x + 36 + i * 11, 154 + lift, 10, 6);
          rect(h, i < level ? ui.gold : i === level ? ui.ember : ui.well, x + 37 + i * 11, 155 + lift, 8, 4);
          if (i <= level) rect(h, '#fff6bd', x + 37 + i * 11, 155 + lift, 8, .7);
        }
      }
      if (me.picked) this.text('Taken. Waiting for the others...', C.VIEW_W / 2, 182, 7, ui.heal, 'center');
      else legend(h, this.touch.matches ? [['Stick','Choose'], ['Attack','Take']]
        : navigator.getGamepads?.().some(Boolean) ? [['D-pad','Choose'], ['A','Take']]
        : [['A / D','Choose'], ['J','Take']], C.VIEW_W / 2, 180, 8);
    }
    const players = s.players.filter((p) => p.conn);
    players.forEach((p, i) => {
      const name = view.roster.find((r) => r.slot === p.slot)?.name ?? `P${p.slot + 1}`;
      const status = p.picked ? C.BOONS[boonOption(p, p.pick)]?.name ?? 'ready' : 'choosing...';
      this.text(`${name}: ${status}`, C.VIEW_W / 2 + (i - (players.length - 1) / 2) * 110, 206, 7, p.picked ? CLASS_COLORS[p.cls] : ui.dim, 'center');
    });
  }
}
