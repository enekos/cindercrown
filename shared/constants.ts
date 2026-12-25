export const TICK_HZ = 60;
export const TICK_MS = 1000 / TICK_HZ;
export const NET_TICKS = 4; // inputs per packet and ticks per snapshot: 15 Hz on the wire
export const MAX_PLAYERS = 4;

export const VIEW_W = 480;
export const VIEW_H = 270;
export const DEPTH = 86; // walkable depth band, world y in [0, DEPTH]
export const GROUND_TOP = 172; // rear edge in the unprojected stage art
export const GRAVITY = 0.32;

export const IN_UP = 1;
export const IN_DOWN = 2;
export const IN_LEFT = 4;
export const IN_RIGHT = 8;
export const IN_ATTACK = 16;
export const IN_JUMP = 32;
export const IN_MAGIC = 64;
export const IN_USE = 128;
export const IN_EVADE = 256;
export const ROLL_TICKS = 18;
export const ROLL_INVULNERABLE = 14;

export const K_HERO = 1;
export const K_HUSK = 2;
export const K_RAIDER = 3;
export const K_BRUTE = 4;
export const K_BOSS = 5;
export const K_REVENANT = 6;
export const K_RAM = 7;
export const K_TOAD = 8;
export const K_CRAB = 9;

export const K_ARCHER = 10;
export const K_SHIELD = 11;
export const K_HEXER = 12;
export const K_WISP = 13;
export const K_BOMBER = 14;
export const K_HOUND = 15;
export const K_PROP = 16;
export const K_KEGKICKER = 17;
export const K_RIMECALLER = 18;
export const K_BINDER = 19;
export const K_IRONBACK = 20;

export const PROP_BARREL = 0;
export const PROP_CRATE = 1;
export const PROP_URN = 2;
export const PROP_CHEST = 3;
export const PROP_KEG = 4;
export const PROP_CRYSTAL = 5;
export const PROP_BARRIER = 6;
export const PROP_CAGE = 7;
export const PROP_CANNON = 8;
export const PROP_BELL = 9;
export const PROP_SPIKES = 10;
export const PROP_VENT = 11;
export const PROP_BLOOM = 12;
export const PROP_SAW = 13;
export const PROP_SENTRY = 14;
export const PROP_PYLON = 15;
export const PROP_RACK = 16;
export const PROP_MORTAR = 17;
export const PROP_PAYROLL = 18;
export const SPIKE_PERIOD = 150;
export const SPIKE_WARNING = 42;
export const SPIKE_ACTIVE = 16;

export const CLS_WARDEN = 0; // stone
export const CLS_DANCER = 1; // flame
export const CLS_SPEAR = 2; // storm
export const CLS_RIME = 3; // frost
export const CLASS_COUNT = 4;
export const CLASS_NAMES = ['Ironbark Warden', 'Ashdancer', 'Stormspear', 'Rimeweaver'];
export const CLASS_ELEMENT = ['Stone', 'Flame', 'Storm', 'Frost'];
export const CLASS_WEAPON = ['heavy hammer', 'twin sabres', 'long spear', 'crescent glaive'];

export const ST_FREE = 0;
export const ST_ATTACK = 1;
export const ST_TACKLE = 2;
export const ST_AIR = 3;
export const ST_AIRATK = 4;
export const ST_SPIN = 5;
export const ST_HURT = 6;
export const ST_DOWN = 7; // launched, then lying
export const ST_GETUP = 8;
export const ST_DEAD = 9;
export const ST_CAST = 10;
export const ST_KNEEL = 11;
export const ST_WINDUP = 12; // enemy telegraph
export const ST_FALL = 13; // dropping into a pit
export const ST_MOUNTATK = 14;
export const ST_LEAVE = 15; // idle mount or crab walking off
export const ST_ROLL = 16; // dodge with invulnerability
export const ST_CHARGE = 17;
export const ST_RELEASE = 18;

// Holding the last swing opens a stance. Let go after the chime to strike.
export const CHARGE_TICKS = 24;
export const RELEASE_HIT = 4;
export const RELEASE_TICKS = 21;
export const CHARGED = [
  { name:'Faultline',    dmg:39, reach:90,  back:46, depth:29, burn:0,   frz:0 },
  { name:'Ember Cross',  dmg:26, reach:98,  back:10, depth:26, burn:180, frz:0 },
  { name:'Sky Splitter', dmg:31, reach:155, back:8,  depth:19, burn:0,   frz:0 },
  { name:'Whiteout',     dmg:23, reach:74,  back:74, depth:33, burn:0,   frz:80 },
] as const;

export const PH_PLAY = 0;
export const PH_CLEAR = 1;
export const PH_WIPE = 2;
export const PH_DUEL = 3;
export const PH_END = 4;
export const PH_BOON = 5; // world paused while each hero picks a boon

export const END_NONE = 0;
export const END_FELLOWSHIP = 1;
export const END_PACT = 2;
export const END_USURPER = 3;
export const ENDING_NAMES = ['', 'FELLOWSHIP', 'PACT', 'USURPER'];

export const IT_FLASK = 1;
export const IT_BREAD = 2;
export const IT_SHARD = 3;
export const IT_RITUAL = 4;
export const IT_SPELL = 5;
export const IT_MAGMA = 6;
export const IT_RUNE = 7; // a = element bit; lets one hero bring a second element to a ritual
export const IT_WEAPON = 8; // a = weapon id. Use swaps different pickup weapons.
export const PICKUP_RADIUS = 44; // 44 pixels along the road, 22 across lanes
export const IT_PROJ = 9; // a = projectile type, b = damage, c = team
export const IT_HAZARD = 10; // telegraphed strike: a = look, b = damage, c = 1 heroes only, 2 everyone
export const IT_ARC = 11; // short-lived lightning segment, vx/vz store the other end in world coordinates
export const IT_FLANK = 12; // scheduled reinforcement, a = foe, b = mount, vx = side
export const IT_SORTIE = 13; // a = encounter, b = cargo or mount, c = crew strength
export const IT_AIRDROP = 14; // a = pickup type or 0 for an allied bomb
export const FLANK_WARNING = 72;

export const PR_ARROW = 0;
export const PR_CHAKRAM = 1;
export const PR_BOMB = 2;
export const PR_SHOT = 3;
export const PR_FEATHER = 4;
export const PR_SPARK = 5;
export const PR_DRILL = 6;
export const PR_ICICLE = 7;

export const EL_STONE = 1;
export const EL_FLAME = 2;
export const EL_STORM = 4;
export const EL_FROST = 8;
// Keep the low four bits for ritual fusion. Quick spells are standalone.
export const OAK_WARD = 16;
export const SUNBIRD = 17;
export const CYCLONE = 18;
export const RIME_ORBIT = 19;
export const SPRINGWELL = 20;
export const WILDFIRE = 21;
export const STORM_KITE = 22;
export const MOON_SNARE = 23;
export const IRON_HALO = 24;
export const STARFALL = 25;
export const THUNDER_GATE = 26;
export const WINTER_STAR = 27;
// Veil positions are stable in existing saves. The third node on each
// branch teaches a spell. The first two unlock combat techniques.
export const EARTHSHAKER = 0, LAST_STAND = 1, CINDERSTEP = 3, KINDLING = 4;
export const SKYBOUND = 6, ECHO_EDGE = 7, WINTER_FEAST = 9, COLD_SNAP = 10;
export const QUICK_SPELL = [OAK_WARD, SUNBIRD, CYCLONE, RIME_ORBIT];
export const SPELL_NAMES = [
  '', 'Quake', 'Flame Tide', 'Magma Fissure', 'Thunder Lash', 'Gravity Well', 'Plasma Storm', 'Cataclysm',
  'Glacier Spikes', 'Avalanche', 'Steamburst', 'Obsidian Rain', 'Stormfrost', 'Shatterfield', 'Aurora Tempest', 'Worldsunder',
  'Oak Ward', 'Sunbird', 'Cyclone', 'Rime Orbit',
  'Springwell', 'Wildfire', 'Storm Kite', 'Moon Snare',
  'Iron Halo', 'Starfall', 'Thunder Gate', 'Winter Star',
];
// A spell with frost in it runs its three-element base and freezes what it hits.
// Indexed by the three low element bits. Frost augments the same impact.
export const RITUAL_IMPACT = [12, 10, 15, 5, 10, 150, 10, 120];
export const SPELL_TICKS = [0, 50, 60, 40, 60, 180, 180, 200, 60, 50, 60, 40, 60, 180, 180, 200, 300, 68, 105, 180,
  156, 68, 145, 84, 180, 90, 61, 58];

export interface WeaponDef {
  name: string;
  uses: number;
  dmg: number; // added to the hero's own damage
  reach: number; // 0 keeps the hero's reach
  ticks: number; // 0 keeps the hero's attack time
  depth: number;
  kind: 'melee' | 'bow' | 'chakram' | 'bomb' | 'fan' | 'hook' | 'rod' | 'drill';
  burn: number;
  heavy: boolean; // every hit knocks down
}
export const WEAPONS: WeaponDef[] = [
  { name: '', uses: 0, dmg: 0, reach: 0, ticks: 0, depth: 0, kind: 'melee', burn: 0, heavy: false },
  { name: 'Emberbrand', uses: 45, dmg: 4, reach: 50, ticks: 12, depth: 17, kind: 'melee', burn: 120, heavy: false },
  { name: 'Skylance', uses: 45, dmg: 3, reach: 72, ticks: 15, depth: 15, kind: 'melee', burn: 0, heavy: false },
  { name: 'Titan Maul', uses: 30, dmg: 11, reach: 54, ticks: 24, depth: 24, kind: 'melee', burn: 0, heavy: true },
  { name: "Hunter's Bow", uses: 36, dmg: 2, reach: 0, ticks: 16, depth: 0, kind: 'bow', burn: 0, heavy: false },
  { name: 'Rime Chakram', uses: 24, dmg: 0, reach: 0, ticks: 18, depth: 0, kind: 'chakram', burn: 0, heavy: false },
  { name: 'Bomb Satchel', uses: 10, dmg: 14, reach: 0, ticks: 20, depth: 0, kind: 'bomb', burn: 0, heavy: false },
  { name: 'Sun Fan', uses: 18, dmg: 1, reach: 0, ticks: 18, depth: 0, kind: 'fan', burn: 0, heavy: false },
  { name: 'Briar Hook', uses: 28, dmg: 2, reach: 88, ticks: 16, depth: 17, kind: 'hook', burn: 0, heavy: false },
  { name: 'Arc Rod', uses: 16, dmg: 4, reach: 0, ticks: 21, depth: 0, kind: 'rod', burn: 0, heavy: false },
  { name: 'Hail Drill', uses: 18, dmg: 3, reach: 0, ticks: 20, depth: 0, kind: 'drill', burn: 0, heavy: false },
];
export const RACK_WEAPON = [7, 8, 9, 10, 9, 6, 5, 2, 3, 1];

export const BOON_COUNT = 10;
export const BOON_MAX = 3;
export const BOONS: { name: string; text: string }[] = [
  { name: 'Vigor', text: '+20 max health, healed to full' },
  { name: 'Might', text: '+15% damage' },
  { name: 'Swiftness', text: '+10% move speed' },
  { name: 'Leech', text: 'heal 1 per hit landed' },
  { name: 'Alchemist', text: '+1 flask each stage, +1 ritual power' },
  { name: 'Ember Soul', text: 'your strikes set foes alight' },
  { name: 'Second Wind', text: '+1 life, right now' },
  { name: 'Thornhide', text: 'melee attackers take damage' },
  { name: 'Longarm', text: '+6 reach' },
  { name: 'Frenzy', text: '10% faster attacks' },
];
export const BOON_VIGOR = 0;
export const BOON_MIGHT = 1;
export const BOON_SWIFT = 2;
export const BOON_LEECH = 3;
export const BOON_ALCHEMY = 4;
export const BOON_EMBER = 5;
export const BOON_LIFE = 6;
export const BOON_THORNS = 7;
export const BOON_REACH = 8;
export const BOON_FRENZY = 9;
export const BOON_TICKS = 15 * 60;

export const STYLE_BERSERKER = 0;
export const STYLE_POISONER = 1;
export const STYLE_MOUNT_HUNTER = 2;
export const STYLE_NAMES = ['BERSERKER', 'POISONER', 'MOUNT_HUNTER'];

export const RITUAL_TICKS = 150; // 2.5 s
export const RITUAL_RADIUS = 44;
export const MOUNT_IDLE_TICKS = 12 * TICK_HZ;
export const DUEL_TICKS = 20 * TICK_HZ;
export const KNEEL_TICKS = 3 * TICK_HZ;
export const START_LIVES = 3;
export const MAX_FLASKS = 9;

// Shared by the simulation and the contact cels in the client.
export const FOE_HIT_TICK = 4;
export function heroHitTick(duration: number): number {
  return Math.max(2, Math.floor(duration * 0.4));
}

export interface HeroStats {
  hp: number;
  walk: number;
  run: number;
  dmg: [number, number, number];
  reach: number;
  depth: number;
  atkTicks: number;
  jump: number;
}

export const HERO: HeroStats[] = [
  { hp: 120, walk: 1.1, run: 2.2, dmg: [9, 10, 19], reach: 50, depth: 17, atkTicks: 17, jump: 5.6 },
  { hp: 90, walk: 1.5, run: 2.9, dmg: [6, 6, 13], reach: 44, depth: 17, atkTicks: 11, jump: 6.4 },
  { hp: 100, walk: 1.3, run: 2.5, dmg: [7, 8, 15], reach: 60, depth: 15, atkTicks: 14, jump: 6.0 },
  { hp: 95, walk: 1.35, run: 2.6, dmg: [7, 7, 14], reach: 54, depth: 23, atkTicks: 13, jump: 6.1 },
];
// Mirrored enemies retain their original approach and striking distances.
export const REVENANT_REACH = [34, 28, 44, 38];

export interface FoeStats {
  hp: number;
  speed: number;
  dmg: number;
  reach: number;
  windup: number;
  cooldown: number;
  score: number;
  heavy: boolean;
}

export const FOE: Record<number, FoeStats> = {
  [K_HUSK]: { hp: 34, speed: 0.75, dmg: 7, reach: 26, windup: 22, cooldown: 70, score: 100, heavy: false },
  [K_RAIDER]: { hp: 46, speed: 1.15, dmg: 9, reach: 30, windup: 16, cooldown: 55, score: 180, heavy: false },
  [K_BRUTE]: { hp: 110, speed: 0.55, dmg: 18, reach: 34, windup: 36, cooldown: 90, score: 400, heavy: true },
  [K_BOSS]: { hp: 420, speed: 0.8, dmg: 20, reach: 40, windup: 34, cooldown: 60, score: 3000, heavy: true },
  [K_REVENANT]: { hp: 260, speed: 1.3, dmg: 13, reach: 36, windup: 14, cooldown: 45, score: 2500, heavy: false },
  [K_ARCHER]: { hp: 30, speed: 0.9, dmg: 8, reach: 200, windup: 28, cooldown: 120, score: 220, heavy: false },
  [K_SHIELD]: { hp: 70, speed: 0.6, dmg: 10, reach: 28, windup: 24, cooldown: 80, score: 300, heavy: false },
  [K_HEXER]: { hp: 40, speed: 0.8, dmg: 12, reach: 240, windup: 30, cooldown: 170, score: 350, heavy: false },
  [K_WISP]: { hp: 12, speed: 1.6, dmg: 5, reach: 14, windup: 0, cooldown: 80, score: 80, heavy: false },
  [K_KEGKICKER]: { hp: 38, speed: 1.28, dmg: 7, reach: 23, windup: 32, cooldown: 76, score: 230, heavy: false },
  [K_RIMECALLER]: { hp: 42, speed: .92, dmg: 8, reach: 29, windup: 52, cooldown: 112, score: 350, heavy: false },
  [K_BINDER]: { hp: 48, speed: 1.32, dmg: 8, reach: 30, windup: 30, cooldown: 66, score: 290, heavy: false },
  [K_IRONBACK]: { hp: 86, speed: .93, dmg: 13, reach: 30, windup: 42, cooldown: 92, score: 390, heavy: true },
  [K_BOMBER]: { hp: 26, speed: 1.5, dmg: 22, reach: 24, windup: 34, cooldown: 0, score: 200, heavy: false },
};

type Spawn = [kind: number, side: number, depth: number, mount?: number];
export interface WaveDef {
  x: number; // camera locks when its right edge reaches this
  foes: Spawn[]; // side -1 left, 1 right
  flank?: [delay: number, ...foes: Spawn[]]; // can arrive from either side
  crab?: boolean; // a hoard crab scuttles through once the wave is cleared
}
export interface StageDef {
  name: string;
  boss: string;
  len: number;
  waves: WaveDef[];
  pits: [x0: number, x1: number, y0: number, y1: number][];
  props: [x: number, y: number, type: number][];
  hazard: { every: number; dmg: number } | null; // telegraphed strikes while a wave is live
}

const H = K_HUSK, R = K_RAIDER, B = K_BRUTE, A = K_ARCHER, S = K_SHIELD, X = K_HEXER, W = K_WISP, M = K_BOMBER;

export const STAGES: StageDef[] = [
  {
    name: 'Kilnroad Outskirts', boss: 'Kiln Matron Vesh', len: 2100, pits: [], hazard: null,
    props: [
      [140, 69, PROP_CAGE], [184, 20, PROP_RACK], [238, 42, PROP_CRATE], [282, 69, PROP_BARRIER], [335, 24, PROP_VENT], [412, 30, PROP_CANNON], [462, 67, PROP_BARREL], [510, 27, PROP_KEG], [560, 34, PROP_KEG],
      [680, 67, PROP_URN], [755, 26, PROP_BARRIER], [825, 60, PROP_KEG], [879, 52, PROP_KEG], [970, 15, PROP_CAGE],
      [1040, 33, PROP_VENT], [1090, 64, PROP_BELL], [1180, 18, PROP_SPIKES], [1260, 54, PROP_CRATE], [1340, 31, PROP_CANNON], [1410, 66, PROP_VENT], [1450, 28, PROP_KEG],
      [1580, 15, PROP_URN], [1680, 66, PROP_BARRIER], [1730, 46, PROP_KEG], [1780, 43, PROP_KEG], [1840, 66, PROP_VENT], [1900, 15, PROP_CHEST], [1990, 28, PROP_VENT],
    ],
    waves: [
      { x: 620, foes: [[H, 1, 20], [H, 1, 60], [H, -1, 40]] },
      { x: 1040, foes: [[K_KEGKICKER, 1, 52], [R, 1, 45], [H, -1, 70]], flank: [160, [A, 1, 30]], crab: true },
      { x: 1500, foes: [[K_BINDER, 1, 40, K_RAM], [H, 1, 70], [H, -1, 20], [B, 1, 50], [M, -1, 60]] },
      { x: 2100, foes: [[K_BOSS, 1, 43], [H, -1, 20], [H, -1, 66]], crab: true },
    ],
  },
  {
    name: 'Mirefen Hollow', boss: 'Bog-Mother Ysh', len: 2300, hazard: { every: 420, dmg: 10 },
    pits: [[900, 985, 56, 86], [1480, 1570, 0, 28]],
    props: [
      [154, 18, PROP_BELL], [208, 55, PROP_RACK], [310, 38, PROP_CRYSTAL], [367, 24, PROP_BLOOM], [406, 71, PROP_CAGE], [509, 23, PROP_BARRIER],
      [651, 65, PROP_CRATE], [728, 24, PROP_SPIKES], [838, 52, PROP_KEG], [883, 45, PROP_KEG], [937, 20, PROP_BLOOM], [1004, 26, PROP_CRYSTAL],
      [1150, 30, PROP_URN], [1190, 70, PROP_BLOOM], [1290, 43, PROP_BARRIER], [1390, 16, PROP_CAGE], [1440, 48, PROP_BLOOM], [1490, 65, PROP_CRYSTAL],
      [1610, 34, PROP_BELL], [1700, 60, PROP_CRATE], [1790, 26, PROP_KEG], [1840, 34, PROP_KEG], [1920, 69, PROP_SPIKES],
      [1990, 40, PROP_BLOOM], [2050, 30, PROP_CHEST], [2110, 62, PROP_URN], [2210, 42, PROP_CRYSTAL], [2260, 61, PROP_BLOOM],
    ],
    waves: [
      { x: 600, foes: [[W, 1, 20], [W, 1, 60], [W, -1, 40], [K_RIMECALLER, 1, 43], [H, -1, 70]] },
      { x: 1080, foes: [[A, 1, 20], [A, 1, 66], [R, -1, 30], [K_KEGKICKER, 1, 50], [M, -1, 60]], crab: true },
      { x: 1560, foes: [[K_BINDER, 1, 43, K_TOAD], [W, -1, 20], [W, 1, 70], [H, 1, 60]], flank: [180, [M, 1, 30], [M, -1, 55]] },
      { x: 1960, foes: [[B, 1, 43], [A, -1, 20], [A, 1, 70]], flank: [145, [W, 1, 30], [W, -1, 60], [W, 1, 50]], crab: true },
      { x: 2300, foes: [[K_BOSS, 1, 43], [H, -1, 25], [H, -1, 62]] },
    ],
  },
  {
    name: 'The Sundered Span', boss: 'Span-Warden Orrik', len: 2500, hazard: { every: 300, dmg: 14 },
    pits: [[700, 790, 0, 30], [1250, 1350, 56, 86], [1800, 1880, 0, 26], [1800, 1880, 60, 86]],
    props: [
      [148, 63, PROP_RACK], [216, 27, PROP_CANNON], [310, 66, PROP_SAW], [330, 28, PROP_KEG], [382, 33, PROP_KEG], [459, 66, PROP_BARRIER], [525, 22, PROP_URN],
      [628, 16, PROP_CAGE], [690, 62, PROP_SAW], [855, 34, PROP_CANNON], [950, 65, PROP_CRYSTAL], [1020, 21, PROP_BARRIER],
      [1130, 70, PROP_BELL], [1220, 26, PROP_URN], [1290, 24, PROP_SAW], [1357, 40, PROP_CRATE], [1460, 66, PROP_BARRIER], [1530, 28, PROP_KEG], [1582, 34, PROP_KEG],
      [1664, 55, PROP_CANNON], [1770, 14, PROP_SPIKES], [1790, 43, PROP_SAW], [1914, 66, PROP_CAGE], [1988, 41, PROP_KEG],
      [2090, 62, PROP_BARRIER], [2200, 22, PROP_CHEST], [2290, 52, PROP_CANNON], [2350, 21, PROP_SAW], [2410, 50, PROP_KEG],
    ],
    waves: [
      { x: 600, foes: [[S, 1, 60], [K_IRONBACK, 1, 66], [R, -1, 45], [R, -1, 70]] },
      { x: 1100, foes: [[B, 1, 40], [A, 1, 15], [A, 1, 70]], flank: [186, [R, -1, 50, K_RAM]], crab: true },
      { x: 1620, foes: [[S, -1, 30], [S, 1, 60], [B, 1, 20], [R, -1, 70], [A, 1, 43], [K_KEGKICKER, 1, 34]] },
      { x: 2040, foes: [[K_BINDER, 1, 30, K_RAM], [M, 1, 50], [M, 1, 75], [H, -1, 20]], flank: [198, [R, -1, 60, K_RAM]], crab: true },
      { x: 2500, foes: [[K_BOSS, 1, 43], [S, -1, 25], [S, -1, 62]] },
    ],
  },
  {
    name: 'Frostspine Pass', boss: 'Rime Jarl Hald', len: 2600, hazard: { every: 280, dmg: 14 },
    pits: [[1000, 1090, 0, 30], [1700, 1800, 58, 86]],
    props: [
      [150, 24, PROP_CRYSTAL], [216, 52, PROP_RACK], [285, 68, PROP_BARRIER], [394, 19, PROP_SENTRY], [485, 68, PROP_CAGE],
      [595, 28, PROP_URN], [730, 16, PROP_BELL], [820, 66, PROP_CRATE], [932, 33, PROP_SPIKES], [1040, 62, PROP_SENTRY],
      [1150, 38, PROP_CANNON], [1230, 67, PROP_SAW], [1300, 41, PROP_KEG], [1350, 45, PROP_KEG], [1430, 15, PROP_BARRIER], [1530, 61, PROP_SENTRY],
      [1650, 36, PROP_CAGE], [1760, 28, PROP_SPIKES], [1900, 30, PROP_CRATE], [2010, 62, PROP_CRYSTAL], [2100, 21, PROP_BELL],
      [2210, 68, PROP_BARRIER], [2300, 29, PROP_CHEST], [2380, 68, PROP_SENTRY], [2460, 33, PROP_CRYSTAL],
    ],
    waves: [
      { x: 560, foes: [[K_RIMECALLER, 1, 43], [H, 1, 20], [H, 1, 66], [H, -1, 43], [W, -1, 20], [W, 1, 60]] },
      { x: 1100, foes: [[B, 1, 30], [K_IRONBACK, -1, 60], [A, 1, 15], [A, 1, 72], [X, -1, 20]], crab: true },
      { x: 1640, foes: [[S, 1, 20], [K_KEGKICKER, -1, 43], [W, 1, 30], [W, -1, 50], [W, 1, 70]], flank: [150, [R, 1, 43, K_HOUND]] },
      { x: 2140, foes: [[X, 1, 20], [X, -1, 66], [B, 1, 43], [R, 1, 75], [R, -1, 15]], flank: [210, [M, -1, 30], [M, 1, 60]], crab: true },
      { x: 2600, foes: [[K_BOSS, 1, 43], [X, -1, 43]] },
    ],
  },
  {
    name: 'Hall of the Cinder Crown', boss: 'The Crowned Ember', len: 2800, hazard: { every: 240, dmg: 16 },
    pits: [[900, 1000, 30, 56]],
    props: [
      [148, 69, PROP_CAGE], [200, 21, PROP_RACK], [277, 47, PROP_CANNON], [362, 14, PROP_PYLON], [362, 62, PROP_PYLON], [412, 71, PROP_SPIKES], [465, 42, PROP_KEG], [513, 44, PROP_KEG],
      [640, 43, PROP_VENT], [750, 17, PROP_BARRIER], [831, 64, PROP_BELL], [950, 16, PROP_SPIKES], [1052, 66, PROP_CRYSTAL],
      [1190, 27, PROP_CAGE], [1300, 29, PROP_PYLON], [1300, 75, PROP_PYLON], [1430, 41, PROP_CANNON], [1550, 30, PROP_KEG], [1600, 41, PROP_KEG],
      [1740, 63, PROP_BARRIER], [1820, 22, PROP_CRYSTAL], [1900, 43, PROP_CHEST], [2000, 68, PROP_SPIKES], [2100, 30, PROP_CANNON], [2190, 29, PROP_KEG],
      [2290, 53, PROP_BELL], [2400, 16, PROP_PYLON], [2400, 66, PROP_PYLON], [2500, 43, PROP_BLOOM], [2600, 18, PROP_VENT], [2700, 64, PROP_CRYSTAL],
    ],
    waves: [
      { x: 560, foes: [[K_IRONBACK, 1, 43], [S, 1, 15], [S, 1, 70], [A, -1, 30], [A, -1, 60]] },
      { x: 1160, foes: [[R, 1, 43, K_TOAD], [R, -1, 43, K_RAM], [K_BINDER, 1, 20, K_HOUND], [X, -1, 70], [H, 1, 70]], crab: true },
      { x: 1700, foes: [[K_KEGKICKER, 1, 30], [B, -1, 60], [W, -1, 43], [W, 1, 15], [W, 1, 75]], flank: [180, [M, 1, 60], [M, -1, 25], [M, 1, 43]] },
      { x: 2240, foes: [[S, 1, 30], [S, -1, 56], [X, 1, 15], [K_RIMECALLER, -1, 72], [B, 1, 43]], flank: [210, [A, 1, 72], [A, -1, 15]], crab: true },
      { x: 2800, foes: [[K_BOSS, 1, 43], [B, -1, 43]] },
    ],
  },
  {
    name: 'Saltwind Quay', boss: 'Admiral Brine', len: 2220, hazard: { every: 365, dmg: 11 },
    pits: [[750, 834, 0, 27], [1290, 1380, 59, 86], [1660, 1740, 0, 24]],
    props: [
      [144, 23, PROP_CANNON], [205, 59, PROP_RACK], [288, 18, PROP_KEG], [342, 25, PROP_KEG], [426, 65, PROP_CAGE],
      [516, 19, PROP_BARREL], [610, 42, PROP_BARRIER], [710, 65, PROP_BELL], [810, 41, PROP_CANNON], [910, 24, PROP_KEG],
      [966, 28, PROP_KEG], [1060, 66, PROP_CRATE], [1160, 24, PROP_SAW], [1270, 44, PROP_BARREL], [1350, 16, PROP_CAGE],
      [1450, 66, PROP_BARRIER], [1550, 28, PROP_CANNON], [1630, 63, PROP_KEG], [1690, 69, PROP_KEG],
      [1800, 23, PROP_BELL], [1875, 65, PROP_CHEST], [1960, 18, PROP_CANNON], [2050, 56, PROP_BARREL], [2140, 30, PROP_KEG],
    ],
    waves: [
      { x: 590, foes: [[A, 1, 23], [K_IRONBACK, 1, 19], [R, -1, 65]], flank: [145, [M, 1, 50]] },
      { x: 1030, foes: [[B, 1, 43], [K_KEGKICKER, 1, 24], [H, 1, 65], [A, -1, 44]], crab: true },
      { x: 1450, foes: [[K_BINDER, -1, 44, K_TOAD], [A, 1, 22], [A, 1, 64]], flank: [174, [R, -1, 19], [R, 1, 46]] },
      { x: 1800, foes: [[S, 1, 28], [R, -1, 64], [M, 1, 43], [M, 1, 66]], crab: true },
      { x: 2220, foes: [[K_BOSS, 1, 43], [R, -1, 28], [A, 1, 69]] },
    ],
  },
  {
    name: 'Starfall Observatory', boss: 'Astra the Unblinking', len: 2680, hazard: { every: 265, dmg: 15 },
    pits: [[705, 793, 56, 86], [1190, 1280, 0, 26], [1570, 1650, 58, 86], [1980, 2070, 0, 28]],
    props: [
      [147, 63, PROP_RACK], [226, 23, PROP_CRYSTAL], [320, 16, PROP_PYLON], [320, 66, PROP_PYLON], [432, 40, PROP_CAGE],
      [540, 22, PROP_URN], [640, 66, PROP_BELL], [749, 21, PROP_SENTRY], [866, 43, PROP_CRYSTAL], [957, 69, PROP_SPIKES],
      [1050, 20, PROP_BARRIER], [1150, 56, PROP_CANNON], [1240, 42, PROP_KEG], [1304, 53, PROP_KEG],
      [1410, 26, PROP_PYLON], [1410, 73, PROP_PYLON], [1520, 60, PROP_URN], [1610, 16, PROP_CAGE],
      [1730, 65, PROP_SENTRY], [1840, 21, PROP_CRYSTAL], [1940, 68, PROP_BARRIER], [2030, 40, PROP_BELL],
      [2160, 17, PROP_SPIKES], [2230, 67, PROP_CHEST], [2330, 19, PROP_PYLON], [2330, 65, PROP_PYLON],
      [2470, 34, PROP_CRYSTAL], [2590, 68, PROP_URN],
    ],
    waves: [
      { x: 600, foes: [[K_RIMECALLER, 1, 43], [S, 1, 20], [S, 1, 66], [W, -1, 28], [W, -1, 62]] },
      { x: 1110, foes: [[B, -1, 36], [K_BINDER, 1, 22, K_HOUND], [R, 1, 67]], flank: [158, [A, -1, 20], [A, 1, 69]], crab: true },
      { x: 1650, foes: [[X, -1, 66], [X, 1, 24], [R, 1, 43], [M, -1, 18]], flank: [190, [W, 1, 28], [W, -1, 59], [W, 1, 43]] },
      { x: 2190, foes: [[K_IRONBACK, 1, 68], [S, -1, 29], [S, -1, 65], [A, 1, 20]], flank: [180, [R, 1, 58, K_RAM]], crab: true },
      { x: 2680, foes: [[K_BOSS, 1, 43], [W, -1, 18], [W, -1, 68], [X, 1, 27]] },
    ],
  },
  {
    name: 'Amberglass Dunes', boss: 'Khepri the Sun Hawk', len: 2720, hazard: { every: 326, dmg: 12 },
    pits: [[645,735,0,27], [1104,1196,57,86], [1960,2070,0,24]],
    props: [
      [151,21,PROP_RACK], [228,68,PROP_URN], [304,36,PROP_VENT], [391,66,PROP_CAGE], [486,18,PROP_KEG],
      [602,59,PROP_CANNON], [715,69,PROP_SPIKES], [807,20,PROP_BARRIER], [913,43,PROP_BELL],
      [1044,21,PROP_URN], [1140,26,PROP_KEG], [1201,30,PROP_KEG], [1290,62,PROP_CHEST],
      [1415,23,PROP_VENT], [1510,68,PROP_CANNON], [1625,22,PROP_CAGE], [1750,60,PROP_SAW],
      [1884,23,PROP_BARREL], [2012,61,PROP_CRYSTAL], [2152,32,PROP_BARRIER], [2205,65,PROP_BELL],
      [2274,16,PROP_URN], [2438,64,PROP_VENT], [2550,27,PROP_KEG], [2660,68,PROP_CHEST],
    ],
    waves: [
      { x: 570, foes: [[A,1,16],[K_BINDER,1,60,K_HOUND],[H,-1,42]], flank:[160,[R,-1,72]] },
      { x: 980, foes: [[S,1,42],[A,1,22],[M,-1,68],[H,-1,36]], crab:true },
      { x: 1390, foes: [[R,1,25,K_RAM],[R,-1,65],[K_KEGKICKER,1,30]], flank:[185,[M,1,66],[H,-1,29]] },
      { x: 1830, foes: [[B,1,44],[R,-1,22],[A,1,71],[A,-1,52]], crab:true },
      { x: 2260, foes: [[S,1,18],[S,-1,66],[R,1,38],[K_RIMECALLER,-1,54]], flank:[155,[R,1,38,K_HOUND]] },
      { x: 2720, foes: [[K_BOSS,1,43],[A,-1,68],[R,1,24]] },
    ],
  },
  {
    name: 'Lumendeep Mines', boss: 'Orun Ironvein', len: 2880, hazard: { every: 295, dmg: 13 },
    pits: [[744,826,53,86], [1460,1560,0,26], [2100,2200,58,86]],
    props: [
      [137,58,PROP_RACK], [211,24,PROP_CRYSTAL], [315,42,PROP_SAW], [441,64,PROP_CAGE], [531,17,PROP_CRATE],
      [654,18,PROP_CANNON], [784,28,PROP_KEG], [898,65,PROP_BELL], [980,42,PROP_CRYSTAL],
      [1105,16,PROP_PYLON], [1105,69,PROP_PYLON], [1220,23,PROP_BARREL], [1348,65,PROP_SAW],
      [1508,44,PROP_CHEST], [1630,24,PROP_SPIKES], [1765,63,PROP_CAGE], [1863,36,PROP_CRYSTAL],
      [1960,63,PROP_BARRIER], [2075,24,PROP_KEG], [2130,20,PROP_KEG], [2254,61,PROP_BELL],
      [2350,66,PROP_CANNON], [2450,62,PROP_CRYSTAL], [2570,21,PROP_SAW], [2705,60,PROP_CHEST], [2820,28,PROP_BARREL],
    ],
    waves: [
      { x: 600, foes: [[B,1,52],[K_RIMECALLER,-1,22],[W,1,62],[W,-1,43]] },
      { x: 1050, foes: [[X,1,19],[R,-1,64,K_TOAD],[H,1,40]], flank:[155,[W,-1,17],[W,1,70]] },
      { x: 1510, foes: [[S,1,24],[K_IRONBACK,-1,23],[M,1,45],[A,-1,22]], crab:true },
      { x: 1960, foes: [[M,-1,20],[B,1,67],[H,-1,47],[K_RIMECALLER,1,36]], flank:[180,[R,1,57,K_RAM]] },
      { x: 2410, foes: [[X,1,63],[X,-1,23],[S,1,46],[W,-1,40]], flank:[210,[M,-1,18]], crab:true },
      { x: 2880, foes: [[K_BOSS,1,45],[H,1,30],[M,-1,62]] },
    ],
  },
  {
    name: 'Rosebell Abbey', boss: 'Lady Briar', len: 3060, hazard: { every: 252, dmg: 15 },
    pits: [[710,813,0,30], [1328,1435,55,86], [1908,2000,0,26], [2266,2360,56,86]],
    props: [
      [148,20,PROP_RACK], [225,62,PROP_BLOOM], [321,23,PROP_SENTRY], [423,62,PROP_CAGE], [545,21,PROP_URN],
      [648,58,PROP_CANNON], [782,66,PROP_SPIKES], [902,27,PROP_BELL], [1015,66,PROP_CRYSTAL],
      [1135,28,PROP_BLOOM], [1266,59,PROP_URN], [1380,23,PROP_BARRIER], [1486,62,PROP_SENTRY],
      [1632,19,PROP_PYLON], [1632,69,PROP_PYLON], [1748,28,PROP_CHEST], [1824,60,PROP_CAGE],
      [1960,49,PROP_BELL], [2098,22,PROP_KEG], [2156,25,PROP_KEG], [2220,58,PROP_BLOOM],
      [2315,20,PROP_CANNON], [2480,61,PROP_CRYSTAL], [2540,19,PROP_BARRIER], [2630,64,PROP_BELL],
      [2780,26,PROP_BLOOM], [2880,65,PROP_CHEST], [2990,23,PROP_CRYSTAL],
    ],
    waves: [
      { x: 610, foes: [[K_IRONBACK,1,26],[A,1,62],[R,-1,20],[W,-1,55]], flank:[140,[W,-1,20],[W,1,68]] },
      { x: 1100, foes: [[K_BINDER,1,18,K_HOUND],[R,-1,66,K_HOUND],[X,1,45],[H,-1,44]], crab:true },
      { x: 1580, foes: [[K_IRONBACK,1,23],[H,-1,60],[X,1,68],[H,1,22]], flank:[166,[A,-1,20],[A,1,60]] },
      { x: 2050, foes: [[X,-1,23],[A,1,70],[R,1,42,K_RAM],[M,-1,62],[W,1,30]] },
      { x: 2550, foes: [[S,1,24],[S,-1,60],[K_RIMECALLER,1,50],[W,-1,20],[W,1,68]], flank:[195,[R,1,52,K_TOAD]], crab:true },
      { x: 3060, foes: [[K_BOSS,1,43],[W,1,22],[W,-1,60],[S,-1,22]] },
    ],
  },
];

// Stage IDs persist in D1, checkpoints, sprite sheets and route seeds.
// Insert new chapters here without renumbering an existing district.
export const QUAY = 5;
export const OBSERVATORY = 6;
export const DUNES = 7;
export const MINES = 8;
export const ABBEY = 9;
export const CAMPAIGN: readonly number[] = [0, 1, QUAY, DUNES, 2, MINES, 3, OBSERVATORY, ABBEY, 4];
export const SMITHS = STAGES.reduce((n, stage) =>
  n + stage.props.filter(([, , type]) => type === PROP_CAGE).length, 0);

export function chapter(stage: number): number {
  return CAMPAIGN.indexOf(stage);
}

export function followingStage(stage: number): number | undefined {
  return CAMPAIGN[chapter(stage) + 1];
}

// Hazard art 5 belongs to the hexer's curse.
export const BROADSIDE = 6;
export const FALLING_STAR = 7;
export const SUNBEAM = 8;
export const GEODE = 9;
export const ROSE = 10;
export const STAGE_HAZARD = [0, 1, 2, 3, 4, BROADSIDE, FALLING_STAR, SUNBEAM, GEODE, ROSE];

// Revenants ambush on the wave before each stage's boss.
export function revenantWave(stage: number): number {
  return STAGES[stage].waves.length - 2;
}
