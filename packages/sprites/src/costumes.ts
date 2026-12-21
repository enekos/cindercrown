import * as C from '../../../shared/constants.ts';
import type { Actor } from '../../../shared/types.ts';

export const WEAPON_SPRITE = ['', 'emberbrand', 'skylance', 'maul', 'bow', 'chakram', 'bombhand',
  'fan', 'hook', 'rod', 'drill'] as const;
export type Weapon = 'hammer' | 'sabres' | 'spear' | 'glaive' | 'blade' | 'claws' | 'club' | 'staff' |
  'greataxe' | 'bomb' | Exclude<typeof WEAPON_SPRITE[number], ''>;

export interface Look {
  w: number; torso: number; leg: number; head: number; scale: number;
  skin: string; body: string; trim: string; legs: string; weapon: Weapon;
  shade: string;
}
const HERO_LOOKS: Look[] = [
  { w: 20, torso: 16, leg: 18, head: 15, scale: 1, skin: '#e0a878', body: '#60a24d', shade: '#1c5148', trim: '#ffcb58', legs: '#362033', weapon: 'hammer' },
  { w: 12, torso: 14, leg: 23, head: 15, scale: 1, skin: '#d99a6c', body: '#ef3735', shade: '#a41d40', trim: '#f2c14e', legs: '#422342', weapon: 'sabres' },
  { w: 15, torso: 16, leg: 23, head: 16, scale: 1, skin: '#c8b8a8', body: '#4868dd', shade: '#2a3185', trim: '#9fe8ff', legs: '#22204d', weapon: 'spear' },
  { w: 14, torso: 15, leg: 20, head: 16, scale: 1, skin: '#e8c8b0', body: '#1ecab9', shade: '#126381', trim: '#f4fbff', legs: '#29315a', weapon: 'glaive' },
];
const FOE_LOOKS: Record<number, Look> = {
  [C.K_HUSK]: { w: 10, torso: 12, leg: 14, head: 12, scale: 1.14, skin: '#5c5662', body: '#686277', shade: '#2a2530', trim: '#ff7a2a', legs: '#2a2530', weapon: 'claws' },
  [C.K_RAIDER]: { w: 12, torso: 13, leg: 17, head: 13, scale: 1.18, skin: '#c9a27a', body: '#6e1f2e', shade: '#4e1420', trim: '#d8c8a0', legs: '#2e1a20', weapon: 'blade' },
  [C.K_BRUTE]: { w: 19, torso: 15, leg: 15, head: 14, scale: 1.35, skin: '#9a8f6a', body: '#4a5a3a', shade: '#38462c', trim: '#e7a449', legs: '#33301f', weapon: 'club' },
  [C.K_ARCHER]: { w: 10, torso: 12, leg: 17, head: 12, scale: 1.14, skin: '#c9a27a', body: '#4a5a34', shade: '#364226', trim: '#b89a5a', legs: '#2a2a1e', weapon: 'bow' },
  [C.K_SHIELD]: { w: 13, torso: 14, leg: 15, head: 15, scale: 1.14, skin: '#b0a090', body: '#5a6880', shade: '#434e64', trim: '#c8d4e8', legs: '#2c3444', weapon: 'blade' },
  [C.K_HEXER]: { w: 12, torso: 14, leg: 15, head: 15, scale: 1.14, skin: '#a890b8', body: '#4a2a6a', shade: '#341c4e', trim: '#d08aff', legs: '#341c4e', weapon: 'staff' },
  [C.K_BOMBER]: { w: 10, torso: 10, leg: 11, head: 10, scale: 1.16, skin: '#8ab06a', body: '#6a4a2a', shade: '#4e3620', trim: '#e7a449', legs: '#3a2a1a', weapon: 'bomb' },
};
const BOSS_LOOKS: Look[] = [
  { w: 20, torso: 17, leg: 17, head: 17, scale: 1.65, skin: '#d08a5a', body: '#7a2a1a', shade: '#541a10', trim: '#f2c14e', legs: '#3a1810', weapon: 'greataxe' },
  { w: 18, torso: 16, leg: 15, head: 17, scale: 1.65, skin: '#7a9a6a', body: '#2a4a34', shade: '#1c3424', trim: '#b8e07a', legs: '#1a2a1c', weapon: 'staff' },
  { w: 20, torso: 17, leg: 17, head: 17, scale: 1.65, skin: '#9fb0c8', body: '#22304f', shade: '#162238', trim: '#9fe8ff', legs: '#141c30', weapon: 'greataxe' },
  { w: 20, torso: 17, leg: 17, head: 17, scale: 1.7, skin: '#b8d4e8', body: '#4a6a9a', shade: '#344e78', trim: '#f4fbff', legs: '#2a3a5a', weapon: 'maul' },
  { w: 21, torso: 19, leg: 17, head: 20, scale: 1.85, skin: '#3a2a30', body: '#1a1016', shade: '#0c0608', trim: '#ff7a2a', legs: '#120a0e', weapon: 'greataxe' },
];
const REVENANT_TINT = { skin: '#8b6fb0', body: '#2a1040', shade: '#180828', legs: '#180828', trim: '#ff4be0' };

const REVENANT_LOOKS = HERO_LOOKS.map(look => ({ ...look, ...REVENANT_TINT, scale: 1.25 }));

export function lookOf(a: Pick<Actor, 'kind' | 'sub'>): Look {
  if (a.kind === C.K_HERO) return HERO_LOOKS[a.sub] ?? HERO_LOOKS[0];
  if (a.kind === C.K_REVENANT) return REVENANT_LOOKS[a.sub] ?? REVENANT_LOOKS[0];
  if (a.kind === C.K_BOSS) return BOSS_LOOKS[a.sub] ?? BOSS_LOOKS[0];
  return FOE_LOOKS[a.kind] ?? FOE_LOOKS[C.K_HUSK];
}
