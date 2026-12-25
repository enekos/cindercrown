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
  { w: 20, torso: 16, leg: 18, head: 17, scale: 1, skin: '#f39958', body: '#5dbc52', shade: '#1c5148', trim: '#ffcb58', legs: '#362033', weapon: 'hammer' },
  { w: 12, torso: 14, leg: 23, head: 15, scale: 1, skin: '#e67940', body: '#f1362c', shade: '#a41d40', trim: '#f2c14e', legs: '#422342', weapon: 'sabres' },
  { w: 15, torso: 16, leg: 23, head: 16, scale: 1, skin: '#b75838', body: '#235cca', shade: '#2a3185', trim: '#9fe8ff', legs: '#22204d', weapon: 'spear' },
  { w: 14, torso: 15, leg: 20, head: 16, scale: 1, skin: '#f1a699', body: '#20a39c', shade: '#126381', trim: '#f4fbff', legs: '#29315a', weapon: 'glaive' },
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
FOE_LOOKS[C.K_KEGKICKER]={...FOE_LOOKS[C.K_BOMBER],weapon:'blade',scale:1.26,trim:'#ff9842'};
FOE_LOOKS[C.K_RIMECALLER]={...FOE_LOOKS[C.K_HEXER],weapon:'staff',scale:1.19,trim:'#78f8ff'};
FOE_LOOKS[C.K_BINDER]={...FOE_LOOKS[C.K_RAIDER],weapon:'hook',scale:1.21,trim:'#a9f17a'};
FOE_LOOKS[C.K_IRONBACK]={...FOE_LOOKS[C.K_BRUTE],weapon:'maul',scale:1.3,trim:'#ffca59'};
const BOSS_LOOKS: Look[] = [
  { w: 20, torso: 17, leg: 17, head: 17, scale: 1.65, skin: '#d08a5a', body: '#7a2a1a', shade: '#541a10', trim: '#f2c14e', legs: '#3a1810', weapon: 'greataxe' },
  { w: 18, torso: 16, leg: 15, head: 17, scale: 1.65, skin: '#7a9a6a', body: '#2a4a34', shade: '#1c3424', trim: '#b8e07a', legs: '#1a2a1c', weapon: 'staff' },
  { w: 20, torso: 17, leg: 17, head: 17, scale: 1.65, skin: '#9fb0c8', body: '#22304f', shade: '#162238', trim: '#9fe8ff', legs: '#141c30', weapon: 'greataxe' },
  { w: 20, torso: 17, leg: 17, head: 17, scale: 1.7, skin: '#b8d4e8', body: '#4a6a9a', shade: '#344e78', trim: '#f4fbff', legs: '#2a3a5a', weapon: 'maul' },
  { w: 21, torso: 19, leg: 17, head: 20, scale: 1.85, skin: '#3a2a30', body: '#1a1016', shade: '#0c0608', trim: '#ff7a2a', legs: '#120a0e', weapon: 'greataxe' },
  { w: 19, torso: 17, leg: 17, head: 18, scale: 1.65, skin: '#bd7249', body: '#24336b', shade: '#182341', trim: '#ffcb65', legs: '#272145', weapon: 'blade' },
  { w: 16, torso: 17, leg: 18, head: 18, scale: 1.7, skin: '#6559ad', body: '#6d309d', shade: '#391952', trim: '#ffeb97', legs: '#26163c', weapon: 'staff' },
  { w: 19, torso: 17, leg: 17, head: 19, scale: 1.68, skin: '#ffb758', body: '#213565', shade: '#161d46', trim: '#ffcf52', legs: '#21234e', weapon: 'greataxe' },
  { w: 22, torso: 18, leg: 16, head: 18, scale: 1.76, skin: '#86709a', body: '#424862', shade: '#212634', trim: '#53fcff', legs: '#222134', weapon: 'maul' },
  { w: 17, torso: 17, leg: 18, head: 18, scale: 1.72, skin: '#ffddba', body: '#a51942', shade: '#571535', trim: '#ffb3c9', legs: '#441934', weapon: 'staff' },
];
const REVENANT_TINT = { skin: '#8b6fb0', body: '#2a1040', shade: '#180828', legs: '#180828', trim: '#ff4be0' };

const REVENANT_LOOKS = HERO_LOOKS.map(look => ({ ...look, ...REVENANT_TINT, scale: 1.25 }));

export function lookOf(a: Pick<Actor, 'kind' | 'sub'>): Look {
  if (a.kind === C.K_HERO) return HERO_LOOKS[a.sub] ?? HERO_LOOKS[0];
  if (a.kind === C.K_REVENANT) return REVENANT_LOOKS[a.sub] ?? REVENANT_LOOKS[0];
  if (a.kind === C.K_BOSS) return BOSS_LOOKS[a.sub] ?? BOSS_LOOKS[0];
  return FOE_LOOKS[a.kind] ?? FOE_LOOKS[C.K_HUSK];
}
