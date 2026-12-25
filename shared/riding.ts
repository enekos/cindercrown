import { K_HOUND, K_RAM, K_TOAD } from './constants.ts';

// Attack frames and reach are shared by combat, the live rig and the workshop.
export const steeds = {
  [K_TOAD]: { name:'Toad', move:'Tongue lash', speed:2, jump:7.2, reach:102, hits:[9], ticks:24, stride:38 },
  [K_RAM]: { name:'Ram', move:'Horn rush', speed:2.25, jump:5.2, reach:38, hits:[1], ticks:30, stride:34 },
  [K_HOUND]: { name:'Hound', move:'Fire breath', speed:2.6, jump:5.5, reach:76, hits:[6,14,22], ticks:30, stride:44 },
} as const;
export type MountKind = keyof typeof steeds;
export function steedOf(kind: number) {
  return steeds[kind as MountKind];
}
export const STOMP_RADIUS = 42;
export const FOLLOW_UP = 8;
