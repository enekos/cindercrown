import * as C from '../../../shared/constants.ts';
import { combos, type Drawing, type Sequence } from './combos.ts';
import type { Ramp } from './stances.ts';

export interface Rival {
  name: string;
  kind: number;
  sub: number;
  colors: Ramp;
  guard: Drawing;
  moves: Sequence[];
}

const iron: Ramp = ['#19142e','#302642','#48405d','#655d7b','#9d93a3','#ede6cf'];
const ironwood: Ramp = ['#21142e','#2f1e2b','#493233','#5e472b','#969149','#d6e376'];
const berry: Ramp = ['#21142e','#371326','#622334','#991c33','#ef3523','#ffab36'];
const steel: Ramp = ['#131635','#1a294b','#304471','#4161a6','#6dcadf','#dfffff'];
const venom: Ramp = ['#190d2c','#291133','#531960','#7b269c','#df55ed','#ffccff'];
const sword: Drawing = ['guard',0,1,13,9,-38,-9,10,0,0];
const hammer: Drawing = ['guard',0,0,14,7,-54,-10,11,0,0];
const bow: Drawing = ['guard',1,1,12,10,18,-6,9,0,0];
const staff: Drawing = ['float',-2,0,13,7,-69,-10,9,0,0];

const draw: Sequence = { cut: 'loose', cels: [
  ['guard',0,1,12,8,7,-1,7,0,0],
  ['guard',-1,1,14,5,0,4,5,0,0],
  ['guard',-2,0,16,3,0,2,3,0,0],
  ['guard',-3,0,16,3,0,2,3,0,0],
  ['guard',-4,-1,17,3,0,-9,1,0,0],
  ['guard',-4,0,15,4,3,-12,1,0,0],
  ['guard',-3,0,14,6,6,-11,3,0,0],
  ['guard',-1,0,12,7,13,-9,7,0,0], bow,
] };
const hex: Sequence = { cut: 'frost', cels: [
  ['float',-2,-1,10,4,-86,-12,8,0,0],
  ['float',-4,-3,6,-3,-109,-13,4,0,0],
  ['float',-5,-4,1,-7,-118,-12,-2,0,1],
  ['float',-2,-2,10,-7,-83,-15,2,0,1],
  ['float',5,4,16,4,-13,-13,6,0,2],
  ['float',6,5,16,6,-6,-15,5,0,2],
  ['float',4,4,14,9,8,-14,8,0,1],
  ['float',1,3,13,9,-23,-10,9,0,1], staff,
] };
const fuse: Sequence = { cut: 'detonate', cels: [
  ['guard',0,3,10,8,-72,9,12,0,0],
  ['plant',-3,5,8,4,-85,8,9,0,0],
  ['plant',-4,6,5,1,-102,9,4,0,0],
  ['rise',1,0,10,-9,-78,9,-6,0,1],
  ['lunge',-1,1,16,7,3,13,9,0,1],
] };

const [oak, flame, storm, ice] = combos;
function foe(name: string, kind: number, colors: Ramp, guard: Drawing, sequence: Sequence): Rival {
  return { name, kind, sub: 0, colors, guard, moves: [sequence] };
}

export const rivals = [
  foe('husk', C.K_HUSK, iron, ['guard',4,5,12,10,36,-8,12,0,0], { ...flame[0], cut: 'claw' }),
  foe('raider', C.K_RAIDER, berry, sword, flame[0]),
  foe('brute', C.K_BRUTE, ironwood, hammer, oak[2]),
  foe('archer', C.K_ARCHER, ironwood, bow, draw),
  foe('shield', C.K_SHIELD, iron, sword, storm[0]),
  foe('hexer', C.K_HEXER, venom, staff, hex),
  foe('bomber', C.K_BOMBER, ironwood, ['guard',2,5,10,10,-69,9,12,0,0], fuse),
  ...[oak[0], hex, oak[1], { ...oak[2], cut: 'frost' as const }, ice[0], flame[0], hex, oak[1], { ...oak[2], cut:'frost' as const }, hex].map((sequence, sub) => ({
    name: ['vesh','ysh','orrik','hald','ember','brine','astra','khepri','orun','briar'][sub], kind: C.K_BOSS, sub,
    colors: [berry,ironwood,steel,steel,berry,steel,venom,steel,iron,berry][sub], guard: [hammer,staff,hammer,hammer,staff,sword,staff,hammer,hammer,staff][sub], moves: [sequence],
  })),
];
