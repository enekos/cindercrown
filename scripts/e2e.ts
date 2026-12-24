// End-to-end check against a running `wrangler dev`: node --experimental-strip-types scripts/e2e.ts [base-url]
// QUICK=1 stops before the wipe, so it writes nothing to D1 (use that against a deployed Worker).
import assert from 'node:assert/strict';
import * as C from '../shared/constants.ts';
import { decodeState, encodeInput } from '../shared/protocol.ts';
import { byId } from '../shared/simulation.ts';
import type { ServerMsg, State } from '../shared/types.ts';

const base = process.argv[2] ?? 'http://localhost:8799';
const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

class Client {
  ws: WebSocket;
  lobby: Extract<ServerMsg, { t: 'lobby' }> | null = null;
  over: Extract<ServerMsg, { t: 'over' }> | null = null;
  state: State | null = null;
  snaps = 0;
  bytes = 0;
  seq = 0;
  constructor(code: string, name: string, cls: number) {
    this.ws = new WebSocket(`${base.replace('http', 'ws')}/ws/${code}`);
    this.ws.binaryType = 'arraybuffer';
    this.ws.onopen = () => this.ws.send(JSON.stringify({ t: 'hello', name, cls }));
    this.ws.onmessage = (e) => {
      if (typeof e.data === 'string') {
        if (e.data === 'pong') return;
        const msg = JSON.parse(e.data) as ServerMsg;
        if (msg.t === 'lobby') this.lobby = msg;
        if (msg.t === 'over') this.over = msg;
      } else {
        this.state = decodeState(e.data as ArrayBuffer);
        this.snaps++;
        this.bytes += (e.data as ArrayBuffer).byteLength;
      }
    };
  }
  hold(inp: number): void {
    this.seq += 4;
    this.ws.send(encodeInput(this.seq, [inp, inp, inp, inp]));
  }
  me(): { x: number; hp: number } | undefined {
    const p = this.state?.players.find((q) => q.slot === this.lobby?.you);
    return p && this.state ? byId(this.state, p.actor) : undefined;
  }
}

async function until(what: string, test: () => unknown, ms = 8000): Promise<void> {
  const end = Date.now() + ms;
  while (!test()) {
    if (Date.now() > end) throw new Error(`timed out waiting for: ${what}`);
    await sleep(25);
  }
}

const { code } = (await (await fetch(`${base}/api/rooms`, { method: 'POST' })).json()) as { code: string };
assert.match(code, /^[A-Z]{4}$/);
const a = new Client(code, 'Mara<script>', 1);
const b = new Client(code, 'Oona', 2);
await until('both in lobby', () => a.lobby?.roster.length === 2 && b.lobby?.roster.length === 2);
assert.equal(a.lobby!.roster.find((r) => r.slot === a.lobby!.you)!.name, 'Marascript', 'names are sanitised');
assert.equal(a.lobby!.playing, false);

a.ws.send(JSON.stringify({ t: 'start' }));
await until('first snapshot', () => a.state && b.state);
a.snaps = 0; a.bytes = 0;
const t0 = Date.now();
await sleep(2000);
const hz = a.snaps / ((Date.now() - t0) / 1000);
console.log(`snapshot rate ${hz.toFixed(1)} Hz, avg ${Math.round(a.bytes / a.snaps)} bytes, players ${a.state!.players.length}`);
assert.ok(hz > 12 && hz < 18, 'snapshots arrive at about 15 Hz');

await until('hero landed', () => a.me() && a.state!.actors.find((x) => x.slot === a.lobby!.you)!.z === 0);
// A held roll must reach both peers and return to idle without retriggering.
a.hold(C.IN_EVADE);
const slot = a.lobby!.you;
const rolled = (peer: Client) => {
  const state = peer.state!;
  const player = state.players.find(q => q.slot === slot)!;
  return player.inp === C.IN_EVADE && byId(state, player.actor)?.st === C.ST_ROLL;
};
await until('both clients see evade', () => rolled(a) && rolled(b));
await until('roll recovery', () => byId(a.state!, a.state!.players.find(q => q.slot === slot)!.actor)?.st === C.ST_FREE);
const heroOf = (peer: Client) => byId(peer.state!,peer.state!.players.find(q=>q.slot===slot)!.actor);
const charged = (peer: Client) => {
  const hero=heroOf(peer);
  return hero?.st===C.ST_CHARGE && hero.t>=C.CHARGE_TICKS;
};
a.hold(C.IN_ATTACK|C.IN_USE);
await until('both clients see a full charge',()=>charged(a) && charged(b));
a.hold(0);
await until('both clients see the release',()=>heroOf(a)?.st===C.ST_RELEASE && heroOf(b)?.st===C.ST_RELEASE);
await until('charged attack recovery',()=>heroOf(a)?.st===C.ST_FREE);
const x0 = a.me()!.x;
for (let i = 0; i < 30; i++) { a.hold(C.IN_RIGHT); await sleep(66); }
const p = a.state!.players.find((q) => q.slot === a.lobby!.you)!;
console.log(`hero moved ${Math.round(a.me()!.x - x0)} px, ack ${p.ack}/${a.seq}`);
assert.ok(a.me()!.x - x0 > 60, 'inputs move the hero');
assert.ok(p.ack > 80 && p.ack <= a.seq, 'server acknowledges consumed inputs');

if (process.env.QUICK) {
  a.ws.close();
  b.ws.close();
  console.log('quick e2e ok');
  process.exit(0);
}

b.ws.close();
await until('peer left', () => a.lobby?.roster.length === 1);
await until('peer hero removed', () => a.state!.players.filter((q) => q.conn).length === 1);

// Late join while the run is live.
const c = new Client(code, 'Late', 0);
await until('late joiner gets snapshots', () => c.state && c.lobby?.playing === true);
c.ws.close();
await until('late joiner left', () => a.lobby?.roster.length === 1);

// Walk into the first wave and stand still until the party wipes.
console.log('waiting for a wipe (about a minute)...');
for (let i = 0; i < 80; i++) { a.hold(C.IN_RIGHT); await sleep(66); }
a.hold(0);
const beat = setInterval(() => a.hold(0), 1500);
await until('wipe result', () => a.over, 240000);
clearInterval(beat);
console.log('over:', JSON.stringify(a.over));
assert.equal(a.over!.ending, C.END_NONE);
assert.ok(a.over!.fallen && a.over!.fallen.title.length > 2);
await until('back to lobby', () => a.lobby?.playing === false, 15000);

const fallen = (await (await fetch(`${base}/api/fallen`)).json()) as { rows: { player_name: string }[] };
assert.ok(fallen.rows.some((r) => r.player_name === 'Marascript'), 'fallen hero is recorded in D1');

a.state = null;
a.ws.send(JSON.stringify({ t: 'start' }));
await until('second run with a revenant', () => a.state && a.lobby?.playing && a.lobby.revs.length > 0);
console.log('revenant waiting on stage', C.chapter(a.lobby!.revs[0].stage) + 1, '-', a.lobby!.revs[0].title);
assert.equal(a.state!.revs[a.lobby!.revs[0].stage].cls, 2);

const full = [0, 1, 2, 3].map((i) => new Client(code, `X${i}`, 0));
await until('room reports full', () => full.some((f) => f.ws.readyState === WebSocket.CLOSED), 5000);
for (const f of full) f.ws.close();
a.ws.close();
assert.equal((await fetch(`${base}/api/leaderboard`)).status, 200);
assert.equal((await fetch(`${base}/ws/x1`)).status, 400);
console.log('e2e ok');
process.exit(0);
