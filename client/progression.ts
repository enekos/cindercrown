import * as C from '../shared/constants.ts';
import { byId } from '../shared/simulation.ts';
import type { Player, State } from '../shared/types.ts';

// The four routes meet at the hearth, with shortcuts across the outer ring.
// Coordinates are percentages of the star chart. Node IDs are stable save keys.
const routes = [
  [C.BOON_VIGOR, C.BOON_THORNS, C.BOON_SWIFT, C.BOON_LEECH, C.SPRINGWELL, C.BOON_LIFE],
  [C.BOON_MIGHT, C.BOON_EMBER, C.BOON_REACH, C.BOON_FRENZY, C.WILDFIRE, C.BOON_MIGHT],
  [C.BOON_SWIFT, C.BOON_FRENZY, C.BOON_LEECH, C.BOON_REACH, C.STORM_KITE, C.BOON_EMBER],
  [C.BOON_ALCHEMY, C.BOON_VIGOR, C.BOON_THORNS, C.BOON_LIFE, C.MOON_SNARE, C.BOON_ALCHEMY],
];
const coords = [[40,34], [28,23], [24,42], [14,29], [7,11], [40,10]];
export const STARS = routes.flatMap((route, branch) => route.map((effect, i) => ({
  id: 1 + branch * 6 + i, effect, branch,
  x: branch % 2 ? 100 - coords[i][0] : coords[i][0],
  y: branch >= 2 ? 100 - coords[i][1] : coords[i][1],
  name: C.BOONS[effect]?.name ?? C.SPELL_NAMES[effect],
})));
export const LINKS = [[6,12],[18,24],[3,15],[9,21]];
for (const base of [0,6,12,18]) {
  LINKS.push([0,base+1]);
  for (const [a,b] of [[1,2],[1,3],[2,4],[3,4],[4,5],[2,6]]) LINKS.push([base+a,base+b]);
}

export const CROPS = [
  { name: 'Honeyroot', days: 1, reward: '30 XP', color: '#ffc159' },
  { name: 'Ironberry', days: 2, reward: '5 ore', color: '#ff7691' },
  { name: 'Starbloom', days: 3, reward: '2 sparks', color: '#93eaff' },
];
export const PLOT_LEVELS = [1,3,6];
export const LAST_LEVEL = 40;
export const MAX_RANK = 4;
export const FORGE_COST = [6, 3, 6, 10];
export const SAVE_KEY = 'cc.hearth.v1';
export const DAY_SCORE = 300;

export const VEIL = [
  ['Earthshaker','Land an aerial slash to knock down foes around you.'],
  ['Last Stand','Survive one lethal hit per life with 1 HP and a brief shield. Pits still kill.'],
  ['Iron Halo','Summon six orbiting blades that cut nearby foes and block arrows.'],
  ['Cinderstep','Rolling leaves a trail of burning embers.'],
  ['Kindling','Recover a flask every sixth foe you slay.'],
  ['Starfall','Mark the nearest foe three times and call down fiery meteors.'],
  ['Skybound','Tap Jump again in the air to leap a second time.'],
  ['Echo Edge','Send chain lightning forward on the third strike of a combo.'],
  ['Thunder Gate','Fire three bolts through every enemy in the lane ahead.'],
  ['Winter Feast','Bread grants a flask and puts out burns, even at full health.'],
  ['Cold Snap','Freeze nearby enemies with a spin attack. Press Attack and Jump together.'],
  ['Winter Star','Launch a star that bursts into ice after a short flight, freezing crowds.'],
] as const;

export function gate(i: number): number { return 1 + 6 * Math.floor(i/3); }

export function eligible(h: Home, i: number): boolean {
  return !!VEIL[i] && (i%3 ? !!(h.veil & (1 << (i-1))) : h.stars.includes(gate(i)));
}

export function awaken(h: Home, i: number): boolean {
  if (!h.sparks || !eligible(h,i) || (h.veil & (1<<i))) return false;
  h.sparks--;
  h.veil |= 1 << i;
  return true;
}

interface Plot { crop: number; planted: number }
export interface Home {
  xpCurve: 2;
  xp: number; sparks: number; ore: number; day: number;
  best: number; stages: number; wins: number;
  stars: number[]; ranks: number[]; weapon: number; veil: number;
  trained: number; spell: number; plots: Plot[];
}

export function newHome(): Home {
  return {
    xpCurve: 2, xp: 0, sparks: 1, ore: 0, day: 1, best: 0, stages: 0, wins: 0, veil: 0,
    stars: [0], ranks: C.WEAPONS.map(() => 0), weapon: 0, trained: 0, spell: 0,
    plots: PLOT_LEVELS.map((_,i) => ({ crop: i ? -1 : 0, planted: 1 })),
  };
}

export function linked(home: Home, id: number): boolean {
  return LINKS.some(([a,b]) => a === id && home.stars.includes(b) || b === id && home.stars.includes(a));
}

export function light(home: Home, id: number): boolean {
  if (!home.sparks || !STARS[id-1] || home.stars.includes(id) || !linked(home,id)) return false;
  home.sparks--;
  home.stars.push(id);
  return true;
}

export function canCast(home: Home, id: number, cls: number): boolean {
  if (id >= C.IRON_HALO && id <= C.WINTER_STAR) return !!(home.veil & (1 << ((id-C.IRON_HALO)*3+2)));
  const hero = C.QUICK_SPELL.indexOf(id);
  if (hero >= 0) return cls === hero || !!(home.trained & (1 << hero));
  return STARS.some(n => n.effect === id && id >= C.SPRINGWELL && home.stars.includes(n.id));
}

export function forge(home: Home, id: number): boolean {
  const cost = FORGE_COST[home.ranks[id]];
  if (id <= 0 || cost === undefined || home.ore < cost) return false;
  home.ore -= cost;
  home.ranks[id]++;
  return true;
}

export function xpAt(level: number): number {
  // Cumulative cost of 100 XP for level 2, then 15 more per level.
  const steps = level - 1;
  return 100 * steps + 15 * steps * (steps - 1) / 2;
}

function levelFor(xp: number, threshold: typeof xpAt): number {
  let level = 1;
  while (level < LAST_LEVEL && xp >= threshold(level + 1)) level++;
  return level;
}

export function levelOf(home: Home): number {
  return levelFor(home.xp, xpAt);
}

// Keep the level and the filled portion of the XP bar on pre-curve saves.
// The player already received the sparks for those levels.
function migrateXp(xp: number): number {
  const oldXpAt = (level: number) => (level - 1) * (40 + 5 * (level - 1));
  const level = levelFor(xp, oldXpAt);
  if (level === LAST_LEVEL) return Math.max(xp, xpAt(LAST_LEVEL));
  const fraction = (xp - oldXpAt(level)) / (oldXpAt(level + 1) - oldXpAt(level));
  return xpAt(level) + Math.round(fraction * (xpAt(level + 1) - xpAt(level)));
}

function earn(home: Home, amount: number): void {
  const before = levelOf(home);
  home.xp += amount;
  home.sparks += levelOf(home) - before;
}

export function ready(home: Home, i: number): boolean {
  const plot = home.plots[i];
  return plot?.crop >= 0 && levelOf(home) >= PLOT_LEVELS[i] && home.day - plot.planted >= CROPS[plot.crop].days;
}

export function plant(home: Home, i: number, crop: number): boolean {
  if (!home.plots[i] || home.plots[i].crop >= 0 || !CROPS[crop] || levelOf(home) < PLOT_LEVELS[i]) return false;
  home.plots[i] = { crop, planted: home.day };
  return true;
}

export function harvest(home: Home, i: number): boolean {
  if (!ready(home,i)) return false;
  const plot = home.plots[i];
  if (plot.crop === 0) earn(home, 30);
  if (plot.crop === 1) home.ore += 5;
  if (plot.crop === 2) home.sparks += 2;
  plot.crop = -1;
  return true;
}

export function readHome(raw: string | null): Home {
  const home = newHome();
  if (!raw) return home;
  const data = JSON.parse(raw);
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('Invalid hearth');
  const valid = (value: number, max = 1e9) => Number.isInteger(value) && value >= 0 && value <= max;
  for (const key of ['xp','sparks','ore','day','best','stages','wins','trained'] as const) {
    if (valid(data[key])) home[key] = data[key];
  }
  if (data.xpCurve === undefined) home.xp = migrateXp(home.xp);
  home.day = Math.max(1, home.day);
  home.ranks = home.ranks.map((_, i) => i && valid(data.ranks?.[i], MAX_RANK) ? data.ranks[i] : 0);
  home.weapon = valid(data.weapon) && home.ranks[data.weapon] ? data.weapon : 0;
  if (Array.isArray(data.stars)) {
    for (const id of data.stars) {
      if (valid(id, STARS.length) && !home.stars.includes(id) && linked(home,id)) home.stars.push(id);
    }
  }
  if (valid(data.veil,(1<<VEIL.length)-1)) {
    for (let i=0;i<VEIL.length;i++) if (eligible(home,i)) home.veil |= data.veil & (1<<i);
  }
  if (valid(data.spell) && canCast(home,data.spell,-1)) home.spell = data.spell;
  home.plots = home.plots.map((_,i) => {
    const p = data.plots?.[i];
    return p && (p.crop===-1 || valid(p.crop,CROPS.length-1)) && valid(p.planted,home.day) && p.planted > 0
      ? { crop: p.crop, planted: p.planted } : { crop: -1, planted: home.day };
  });
  return home;
}

function stats(level: number) {
  return { hp: 15 + (level - 1) * 3, power: 1 + (level - 1) * .01 };
}

export function loadout(home: Home, cls: number): NonNullable<Player['solo']> {
  let boons = 0;
  for (const n of STARS) {
    if (home.stars.includes(n.id) && n.effect < C.BOON_COUNT) boons += 1 << (n.effect * 2);
  }
  return {
    ...stats(levelOf(home)), boons, weapon: home.weapon, ranks: [...home.ranks],
    veil: home.veil, jumped: false, saved: false, kills: 0,
    spell: canCast(home,home.spell,cls) ? home.spell : C.QUICK_SPELL[cls],
  };
}

// A run only pays the difference from its last checkpoint. A death, a browser
// refresh, a stage transition and the end screen can never cash in twice.
export class Journey {
  xp = 0;
  ore = 0;
  dayEarned = false;
  finds: number[] = [];
  private score = -1;
  private phase = -1;
  private weapon = -1;
  private finished = false;

  observe(home: Home, s: State): boolean {
    const p = s.players[0];
    if (!p?.solo || this.finished) return false;
    if (p.score === this.score && s.phase === this.phase && p.wpn === this.weapon) return false;
    this.score = p.score;
    this.phase = s.phase;
    this.weapon = p.wpn;
    const won = s.phase === C.PH_END;
    this.finished = won || s.phase === C.PH_WIPE;
    const clears = C.chapter(s.stage) + Number(won || s.phase === C.PH_CLEAR || s.phase === C.PH_BOON);
    const firstDay = !this.dayEarned && (p.score >= DAY_SCORE || this.finished || clears > 0);
    const day = Number(firstDay || this.dayEarned);
    const xp = Math.floor(p.score / 220) + clears * 35 + 12 * day + (won ? 120 : this.finished ? 55 : 0);
    const ore = Math.floor(p.score / 8500) + clears * 2 + day;
    const discovery = p.wpn > 0 && !home.ranks[p.wpn];
    if (!firstDay && !discovery && !this.finished && xp === this.xp && ore === this.ore &&
        p.score <= home.best && clears <= home.stages) return false;
    if (firstDay) {
      home.day++;
      home.trained |= 1 << p.cls;
      this.dayEarned = true;
    }
    if (discovery) {
      home.ranks[p.wpn] = 1;
      this.finds.push(p.wpn);
    }
    home.best = Math.max(home.best, p.score);
    home.stages = Math.max(home.stages, clears);
    if (won) home.wins++;
    home.ore += Math.max(0, ore - this.ore);
    this.ore = Math.max(this.ore, ore);
    earn(home, Math.max(0, xp - this.xp));
    this.xp = Math.max(this.xp, xp);
    const next = stats(levelOf(home));
    const extra = next.hp - p.solo.hp;
    Object.assign(p.solo, next);
    const a = byId(s,p.actor);
    if (extra && a && a.hp > 0) {
      a.maxHp += extra;
      a.hp += extra;
    }
    return true;
  }
}
