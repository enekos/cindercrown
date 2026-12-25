export type FieldType = 'u8' | 'i8' | 'u16' | 'i16' | 'u32' | 'f32';
export type Schema = readonly (readonly [string, FieldType])[];

export interface Actor {
  id: number;
  kind: number;
  sub: number; // hero class (heroes, revenants); stage index (bosses)
  slot: number; // player slot for heroes, else -1
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  face: number;
  hp: number;
  maxHp: number;
  st: number;
  t: number; // ticks in state
  combo: number;
  buf: number; // buffered attack press
  hitstop: number;
  flash: number;
  inv: number;
  mount: number; // id of the mount this actor rides
  rider: number; // id of the actor riding this mount
  ai: number;
  aiT: number;
  target: number;
  atkN: number; // attack serial, so multi-tick moves hit each victim once
  hby: number;
  hbn: number;
  burn: number;
  thrown: number;
  tapDir: number;
  tapT: number;
  run: number;
  lastHit: number; // slot of the last hero to damage this actor, or -1
  frz: number; // frozen ticks left
  sp: number; // boss/loose mount timer or rival's linked actor id
}

export const ACTOR_SCHEMA: Schema = [
  ['id', 'u16'], ['kind', 'u8'], ['sub', 'u8'], ['slot', 'i8'],
  ['x', 'f32'], ['y', 'f32'], ['z', 'f32'], ['vx', 'f32'], ['vy', 'f32'], ['vz', 'f32'],
  ['face', 'i8'], ['hp', 'i16'], ['maxHp', 'i16'], ['st', 'u8'], ['t', 'u16'],
  ['combo', 'u8'], ['buf', 'u8'], ['hitstop', 'u8'], ['flash', 'u8'], ['inv', 'u16'],
  ['mount', 'u16'], ['rider', 'u16'], ['ai', 'u8'], ['aiT', 'u16'], ['target', 'u16'],
  ['atkN', 'u8'], ['hby', 'u16'], ['hbn', 'u8'], ['burn', 'u16'], ['thrown', 'u8'],
  ['tapDir', 'i8'], ['tapT', 'u8'], ['run', 'u8'], ['lastHit', 'i8'], ['frz', 'u16'], ['sp', 'u16'],
];

export interface Player {
  // Only the local solo client supplies a loadout. Never read from room traffic.
  solo?: {
    hp: number; power: number; spell: number; weapon: number; ranks: readonly number[]; boons: number;
    veil: number; jumped: boolean; saved: boolean; kills: number;
  };
  slot: number;
  cls: number;
  conn: number;
  actor: number; // hero actor id, 0 while dead
  lives: number;
  flasks: number;
  shards: number;
  score: number;
  inp: number;
  prev: number;
  ack: number; // sequence of the last client input consumed by the server
  respawn: number;
  jumps: number;
  attacks: number;
  mountKills: number;
  kneel: number;
  duelDmg: number;
  wpn: number; // picked-up weapon id, 0 = the class weapon
  uses: number;
  rune: number; // extra element bits for the next ritual
  boons: number; // two bits of level per boon
  opt: number; // three offered boon ids, five bits each
  pick: number;
  picked: number;
  chain: number; // consecutive hits
  chainT: number;
}

export const PLAYER_SCHEMA: Schema = [
  ['slot', 'u8'], ['cls', 'u8'], ['conn', 'u8'], ['actor', 'u16'], ['lives', 'u8'],
  ['flasks', 'u8'], ['shards', 'u8'], ['score', 'u32'], ['inp', 'u16'], ['prev', 'u16'],
  ['ack', 'u32'], ['respawn', 'u16'], ['jumps', 'u16'], ['attacks', 'u16'],
  ['mountKills', 'u16'], ['kneel', 'u16'], ['duelDmg', 'u16'], ['wpn', 'u8'], ['uses', 'u8'],
  ['rune', 'u8'], ['boons', 'u32'], ['opt', 'u16'], ['pick', 'u8'], ['picked', 'u8'], ['chain', 'u16'], ['chainT', 'u8'],
];

export interface Item {
  id: number;
  kind: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  t: number;
  a: number; // ritual: element mask; spell: spell id
  b: number; // ritual and spell: power
  c: number; // ritual: contributor slot mask; spell: team (0 heroes, 1 foes)
  own: number;
}

export const ITEM_SCHEMA: Schema = [
  ['id', 'u16'], ['kind', 'u8'], ['x', 'f32'], ['y', 'f32'], ['z', 'f32'], ['vx', 'f32'],
  ['vz', 'f32'], ['t', 'u16'], ['a', 'u8'], ['b', 'u8'], ['c', 'u8'], ['own', 'i8'],
];

export interface Revenant {
  cls: number; // 0 = none, else hero class + 1
  style: number;
  flasks: number;
}

export const REVENANT_SCHEMA: Schema = [['cls', 'u8'], ['style', 'u8'], ['flasks', 'u8']];

export interface State {
  practiceSpell?: number; // local spell trial, never part of a save or room
  practiceFoe?: number; // isolated local sparring, never sent to rooms
  tick: number;
  rng: number;
  route: number; // original run seed
  rescued: number; // smiths aboard the Magpie across all stages
  stage: number;
  phase: number;
  phaseT: number;
  wave: number; // index of the next wave to trigger
  locked: number; // 1 while a wave holds the camera
  camX: number;
  nextId: number;
  ending: number;
  winner: number; // usurper slot, or 255
  revSlain: number; // bitmask by stage
  hazT: number;
  players: Player[];
  actors: Actor[];
  items: Item[];
  revs: Revenant[]; // one per stage
}

export const STATE_SCHEMA: Schema = [
  ['tick', 'u32'], ['rng', 'u32'], ['stage', 'u8'], ['phase', 'u8'], ['phaseT', 'u16'],
  ['wave', 'u8'], ['locked', 'u8'], ['camX', 'f32'], ['nextId', 'u16'], ['ending', 'u8'],
  ['winner', 'u8'], ['revSlain', 'u16'], ['hazT', 'u16'],
  ['route', 'u32'], ['rescued', 'u8'],
];

export interface RosterEntry {
  slot: number;
  name: string;
  cls: number;
}

export interface RevenantInfo {
  stage: number;
  name: string;
  cls: number;
  title: string;
  taunt: string;
  style: number;
}

export type ServerMsg =
  | { t: 'lobby'; code: string; you: number; playing: boolean; roster: RosterEntry[]; revs: RevenantInfo[] }
  | { t: 'full' }
  | { t: 'over'; ending: number; score: number; stages: number; winner: string; fallen?: RevenantInfo };

export type ClientMsg =
  | { t: 'hello'; name: string; cls: number }
  | { t: 'start' };
