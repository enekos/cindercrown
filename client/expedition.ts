import * as C from '../shared/constants.ts';
import { ACTOR_SCHEMA, ITEM_SCHEMA, PLAYER_SCHEMA, REVENANT_SCHEMA, STATE_SCHEMA,
  type Schema, type State } from '../shared/types.ts';
import { Journey } from './progression.ts';

// Keep the exact position, encounter RNG and solo loadout. Room snapshots
// quantize coordinates and deliberately leave out all Solo Hearth data.
export const RUN_KEY = 'cc.expedition.v1';

export function inProgress(state: State) {
  return [C.PH_PLAY,C.PH_BOON,C.PH_CLEAR].includes(state.phase);
}

export function packRun(state: State, run: Journey, name: string) {
  const {xp,ore,dayEarned,finds} = run;
  return JSON.stringify({state,name,xp,ore,dayEarned,finds});
}

function valid(schema: Schema, row: Record<string,number>) {
  return schema.every(([key]) => Number.isFinite(row[key]));
}

export function unpackRun(raw: string | null): {state: State; run: Journey; name: string} | undefined {
  if (!raw) return;
  try {
    const {state,name,xp,ore,dayEarned,finds} = JSON.parse(raw);
    if (!valid(STATE_SCHEMA,state) || !inProgress(state) || !C.CAMPAIGN.includes(state.stage)
      || state.wave < 0 || state.wave > C.STAGES[state.stage].waves.length
      || !Array.isArray(state.players) || state.players.length !== 1
      || !Array.isArray(state.actors) || !state.actors.every(valid.bind(null,ACTOR_SCHEMA))
      || !Array.isArray(state.items) || !state.items.every(valid.bind(null,ITEM_SCHEMA))
      || !Array.isArray(state.revs) || state.revs.length !== C.STAGES.length
      || !state.revs.every(valid.bind(null,REVENANT_SCHEMA))) return;
    const p = state.players[0];
    const kit = p.solo;
    if (!valid(PLAYER_SCHEMA,p) || p.slot !== 0 || !C.CLASS_NAMES[p.cls] || !C.WEAPONS[p.wpn]
      || !Array.isArray(kit?.ranks) || kit.ranks.length !== C.WEAPONS.length || !kit.ranks.every(Number.isFinite)
      || ![kit.hp,kit.power,kit.spell,kit.weapon,kit.boons,kit.veil,kit.kills].every(Number.isFinite)
      || typeof name !== 'string' || typeof dayEarned !== 'boolean'
      || !Number.isSafeInteger(xp) || xp < 0 || !Number.isSafeInteger(ore) || ore < 0
      || !Array.isArray(finds) || !finds.every((id:number)=>C.WEAPONS[id])) return;
    // The Hearth already received these rewards before the player paused.
    const run = new Journey();
    Object.assign(run,{xp,ore,dayEarned,finds});
    return {state,run,name};
  } catch { return; }
}
