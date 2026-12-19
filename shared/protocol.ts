import { IN_EVADE, NET_TICKS } from './constants.ts';
import {
  ACTOR_SCHEMA, ITEM_SCHEMA, PLAYER_SCHEMA, REVENANT_SCHEMA, STATE_SCHEMA,
  type Actor, type FieldType, type Item, type Player, type Revenant, type Schema, type State,
} from './types.ts';

export const MSG_INPUT = 1;
export const MSG_SNAPSHOT = 2;
export const INPUT_BYTES = 12;

const SIZE: Record<FieldType, number> = { u8: 1, i8: 1, u16: 2, i16: 2, u32: 4, f32: 4 };

function schemaSize(schema: Schema): number {
  let n = 0;
  for (const [, type] of schema) n += SIZE[type];
  return n;
}

const STATE_SIZE = schemaSize(STATE_SCHEMA);
const PLAYER_SIZE = schemaSize(PLAYER_SCHEMA);
const ACTOR_SIZE = schemaSize(ACTOR_SCHEMA);
const ITEM_SIZE = schemaSize(ITEM_SCHEMA);
const REVENANT_SIZE = schemaSize(REVENANT_SCHEMA);

type Rec = Record<string, number>;

function put(view: DataView, at: number, schema: Schema, rec: Rec): number {
  for (const [name, type] of schema) {
    const v = rec[name];
    switch (type) {
      case 'u8': view.setUint8(at, v); break;
      case 'i8': view.setInt8(at, v); break;
      case 'u16': view.setUint16(at, v, true); break;
      case 'i16': view.setInt16(at, v, true); break;
      case 'u32': view.setUint32(at, v, true); break;
      case 'f32': view.setFloat32(at, v, true); break;
    }
    at += SIZE[type];
  }
  return at;
}

function take(view: DataView, at: number, schema: Schema, rec: Rec): number {
  for (const [name, type] of schema) {
    switch (type) {
      case 'u8': rec[name] = view.getUint8(at); break;
      case 'i8': rec[name] = view.getInt8(at); break;
      case 'u16': rec[name] = view.getUint16(at, true); break;
      case 'i16': rec[name] = view.getInt16(at, true); break;
      case 'u32': rec[name] = view.getUint32(at, true); break;
      case 'f32': rec[name] = view.getFloat32(at, true); break;
    }
    at += SIZE[type];
  }
  return at;
}

/** One bit per tick in the former padding byte carries evade. The four low
 * input bytes, newest sequence number and total packet size stay in place. */
export function encodeInput(seq: number, inputs: number[]): ArrayBuffer {
  const buf = new ArrayBuffer(INPUT_BYTES);
  const view = new DataView(buf);
  view.setUint8(0, MSG_INPUT);
  view.setUint8(1, NET_TICKS);
  view.setUint32(4, seq >>> 0, true);
  let evasions = 0;
  for (let i = 0; i < NET_TICKS; i++) {
    const input = inputs[i] ?? 0;
    view.setUint8(8 + i, input & 255);
    if (input & IN_EVADE) evasions |= 1 << i;
  }
  view.setUint8(2, evasions);
  return buf;
}

export function decodeInput(buf: ArrayBuffer): { seq: number; inputs: number[] } | null {
  if (buf.byteLength !== INPUT_BYTES) return null;
  const view = new DataView(buf);
  if (view.getUint8(0) !== MSG_INPUT || view.getUint8(1) !== NET_TICKS) return null;
  const inputs: number[] = [];
  const evasions = view.getUint8(2);
  for (let i = 0; i < NET_TICKS; i++) {
    inputs.push(view.getUint8(8 + i) | ((evasions >> i) & 1 ? IN_EVADE : 0));
  }
  return { seq: view.getUint32(4, true), inputs };
}

export function encodeState(s: State): ArrayBuffer {
  const size =
    1 + STATE_SIZE + 4 +
    s.players.length * PLAYER_SIZE + s.actors.length * ACTOR_SIZE +
    s.items.length * ITEM_SIZE + s.revs.length * REVENANT_SIZE;
  const buf = new ArrayBuffer(size);
  const view = new DataView(buf);
  view.setUint8(0, MSG_SNAPSHOT);
  let at = put(view, 1, STATE_SCHEMA, s as unknown as Rec);
  view.setUint8(at++, s.players.length);
  view.setUint8(at++, s.actors.length);
  view.setUint8(at++, s.items.length);
  view.setUint8(at++, s.revs.length);
  for (const p of s.players) at = put(view, at, PLAYER_SCHEMA, p as unknown as Rec);
  for (const a of s.actors) at = put(view, at, ACTOR_SCHEMA, a as unknown as Rec);
  for (const i of s.items) at = put(view, at, ITEM_SCHEMA, i as unknown as Rec);
  for (const r of s.revs) at = put(view, at, REVENANT_SCHEMA, r as unknown as Rec);
  return buf;
}

export function decodeState(buf: ArrayBuffer): State | null {
  const view = new DataView(buf);
  if (buf.byteLength < 1 + STATE_SIZE + 4 || view.getUint8(0) !== MSG_SNAPSHOT) return null;
  const head: Rec = {};
  let at = take(view, 1, STATE_SCHEMA, head);
  const nPlayers = view.getUint8(at++);
  const nActors = view.getUint8(at++);
  const nItems = view.getUint8(at++);
  const nRevs = view.getUint8(at++);
  const need = at + nPlayers * PLAYER_SIZE + nActors * ACTOR_SIZE + nItems * ITEM_SIZE + nRevs * REVENANT_SIZE;
  if (buf.byteLength !== need) return null;
  const list = <T>(n: number, schema: Schema): T[] => {
    const out: T[] = [];
    for (let i = 0; i < n; i++) {
      const rec: Rec = {};
      at = take(view, at, schema, rec);
      out.push(rec as unknown as T);
    }
    return out;
  };
  const players = list<Player>(nPlayers, PLAYER_SCHEMA);
  const actors = list<Actor>(nActors, ACTOR_SCHEMA);
  const items = list<Item>(nItems, ITEM_SCHEMA);
  const revs = list<Revenant>(nRevs, REVENANT_SCHEMA);
  return { ...(head as unknown as State), players, actors, items, revs };
}
