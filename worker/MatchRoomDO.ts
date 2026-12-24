import { DurableObject } from 'cloudflare:workers';
import * as C from '../shared/constants.ts';
import { decodeInput, encodeState } from '../shared/protocol.ts';
import { addPlayer, createState, removePlayer, step } from '../shared/simulation.ts';
import type { ClientMsg, RevenantInfo, RosterEntry, ServerMsg, State } from '../shared/types.ts';
import { generateRevenant, type FallenHero } from './aiRevenant.ts';
import type { Env } from './index.ts';

interface Attachment {
  slot: number;
  code: string;
  name: string;
  cls: number;
  joined: boolean;
}

interface InputQueue {
  q: number[];
  last: number; // sequence of the newest input queued
}

interface Checkpoint {
  stage: number;
  rescued?: number;
  route?: number;
  revSlain: number;
  revs: State['revs'];
  revInfo: (RevenantInfo & { id: number })[];
  players: { slot: number; cls: number; lives: number; flasks: number; shards: number; score: number; boons: number }[];
}

const LOOP_MS = 33;
const RESULT_TICKS = 9 * C.TICK_HZ;
const PURGE_MS = 10 * 60 * 1000;

function cleanName(raw: unknown): string {
  const name = String(raw ?? '').replace(/[^A-Za-z0-9 _-]/g, '').trim().slice(0, 12);
  return name || 'Nameless';
}

export class MatchRoomDO extends DurableObject<Env> {
  private state: State | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private queues = new Map<number, InputQueue>();
  private revInfo: (RevenantInfo & { id: number })[] = [];
  private startedAt = 0;
  private stepped = 0;
  private lastStage = 0;
  private lastSlain = 0;
  private settled = false;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
    ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS ckpt (k TEXT PRIMARY KEY, v TEXT NOT NULL)');
    this.restore();
  }

  async fetch(request: Request): Promise<Response> {
    const code = new URL(request.url).pathname.slice(4).toUpperCase();
    const pair = new WebSocketPair();
    const [client, server] = [pair[0], pair[1]];
    this.ctx.acceptWebSocket(server);
    const taken = new Set(this.sockets().map(([, att]) => att.slot));
    let slot = 0;
    while (taken.has(slot)) slot++;
    if (slot >= C.MAX_PLAYERS) {
      server.serializeAttachment({ slot: -1, code, name: '', cls: 0, joined: false } satisfies Attachment);
      this.send(server, { t: 'full' });
      server.close(4000, 'Room is full');
    } else {
      server.serializeAttachment({ slot, code, name: '', cls: 0, joined: false } satisfies Attachment);
    }
    await this.ctx.storage.deleteAlarm();
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws: WebSocket, message: string | ArrayBuffer): Promise<void> {
    const att = ws.deserializeAttachment() as Attachment | null;
    if (!att || att.slot < 0) return;

    if (typeof message !== 'string') {
      if (!this.state || !att.joined) return;
      const packet = decodeInput(message);
      if (!packet) return;
      let queue = this.queues.get(att.slot);
      if (!queue) {
        queue = { q: [], last: 0 };
        this.queues.set(att.slot, queue);
      }
      const first = packet.seq - packet.inputs.length + 1;
      for (let i = 0; i < packet.inputs.length; i++) {
        if (first + i > queue.last && queue.q.length < 32) {
          queue.q.push(packet.inputs[i]);
          queue.last = first + i;
        }
      }
      return;
    }

    if (message.length > 256) return;
    let msg: ClientMsg;
    try {
      msg = JSON.parse(message) as ClientMsg;
    } catch {
      return;
    }
    if (msg.t === 'hello') {
      att.name = cleanName(msg.name);
      att.cls = Number.isInteger(msg.cls) && msg.cls >= 0 && msg.cls < C.CLASS_COUNT ? msg.cls : 0;
      const fresh = !att.joined;
      att.joined = true;
      ws.serializeAttachment(att);
      if (fresh) this.queues.set(att.slot, { q: [], last: 0 });
      if (this.state && this.state.phase !== C.PH_WIPE && this.state.phase !== C.PH_END) {
        const known = this.state.players.find((p) => p.slot === att.slot);
        if (fresh || !known) addPlayer(this.state, att.slot, att.cls);
      }
      this.broadcastLobby();
    } else if (msg.t === 'start' && att.joined && !this.state) {
      await this.startRun();
    }
  }

  async webSocketClose(ws: WebSocket): Promise<void> {
    await this.dropSocket(ws);
  }

  async webSocketError(ws: WebSocket): Promise<void> {
    await this.dropSocket(ws);
  }

  async alarm(): Promise<void> {
    if (this.ctx.getWebSockets().length === 0) await this.ctx.storage.deleteAll();
  }

  private sockets(except?: WebSocket): [WebSocket, Attachment][] {
    const out: [WebSocket, Attachment][] = [];
    for (const ws of this.ctx.getWebSockets()) {
      if (ws === except) continue;
      const att = ws.deserializeAttachment() as Attachment | null;
      if (att && att.slot >= 0) out.push([ws, att]);
    }
    return out;
  }

  private send(ws: WebSocket, msg: ServerMsg): void {
    try {
      ws.send(JSON.stringify(msg));
    } catch {
      // The socket is already closing; webSocketClose cleans up.
    }
  }

  private roster(except?: WebSocket): RosterEntry[] {
    return this.sockets(except)
      .filter(([, att]) => att.joined)
      .map(([, att]) => ({ slot: att.slot, name: att.name, cls: att.cls }))
      .sort((a, b) => a.slot - b.slot);
  }

  private broadcastLobby(except?: WebSocket): void {
    const roster = this.roster(except);
    const revs = this.state ? this.revInfo.map(({ id: _id, ...info }) => info) : [];
    for (const [ws, att] of this.sockets(except)) {
      this.send(ws, { t: 'lobby', code: att.code, you: att.slot, playing: !!this.state, roster, revs });
    }
  }

  private async dropSocket(ws: WebSocket): Promise<void> {
    const att = ws.deserializeAttachment() as Attachment | null;
    try {
      ws.close(1000, 'bye');
    } catch {
      // Already closed.
    }
    if (att && att.slot >= 0) {
      this.queues.delete(att.slot);
      if (this.state) removePlayer(this.state, att.slot);
    }
    const left = this.sockets(ws);
    if (left.length === 0) {
      this.stopRun();
      await this.ctx.storage.setAlarm(Date.now() + PURGE_MS);
    } else {
      this.broadcastLobby(ws);
    }
  }

  private async loadRevenants(): Promise<void> {
    this.revInfo = [];
    try {
      const stmt = this.env.DB.prepare(
        'SELECT id, stage_id, hero_class, player_name, corrupted_title, taunt_line, aggression_profile_json, flasks_carried ' +
          'FROM fallen_revenants WHERE stage_id = ? ORDER BY times_slain ASC, created_at DESC LIMIT 1',
      );
      const rows = await this.env.DB.batch<Record<string, unknown>>(C.STAGES.map((_, i) => stmt.bind(i)));
      for (const { results } of rows) {
        const row = results[0];
        if (!row || !this.state) continue;
        const stage = Number(row.stage_id);
        if (!(stage >= 0 && stage < C.STAGES.length)) continue;
        let style = 0;
        try {
          style = C.STYLE_NAMES.indexOf(JSON.parse(String(row.aggression_profile_json)).style);
        } catch {
          style = 0;
        }
        if (style < 0) style = 0;
        const cls = Number(row.hero_class);
        this.state.revs[stage] = { cls: cls + 1, style, flasks: Math.max(1, Number(row.flasks_carried)) };
        this.revInfo.push({
          id: Number(row.id), stage, cls, style,
          name: String(row.player_name), title: String(row.corrupted_title), taunt: String(row.taunt_line),
        });
      }
    } catch (err) {
      console.log('revenant lookup failed', String(err));
    }
  }

  private async startRun(): Promise<void> {
    const state = createState((Date.now() ^ (Math.random() * 0xffffffff)) >>> 0);
    this.state = state;
    await this.loadRevenants();
    if (this.state !== state) return;
    for (const [, att] of this.sockets()) {
      if (att.joined) addPlayer(state, att.slot, att.cls);
    }
    for (const queue of this.queues.values()) queue.q.length = 0;
    this.checkpoint();
    this.broadcastLobby();
    this.startLoop();
  }

  private startLoop(): void {
    if (!this.state) return;
    this.startedAt = Date.now();
    this.stepped = 0;
    this.lastStage = this.state.stage;
    this.lastSlain = this.state.revSlain;
    this.settled = false;
    if (this.timer) clearInterval(this.timer);
    this.timer = setInterval(() => this.loop(), LOOP_MS);
  }

  private stopRun(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.state = null;
    this.revInfo = [];
    this.ctx.storage.sql.exec("DELETE FROM ckpt WHERE k = 'run'");
  }

  private loop(): void {
    const s = this.state;
    if (!s) return;
    let due = Math.floor((Date.now() - this.startedAt) / C.TICK_MS) - this.stepped;
    if (due > 8) {
      // Fell behind (cold isolate, long pause): skip ahead instead of fast-forwarding.
      this.stepped += due - 2;
      due = 2;
    }
    for (let i = 0; i < due; i++) {
      for (const p of s.players) {
        const queue = this.queues.get(p.slot);
        if (!queue || queue.q.length === 0) continue;
        if (queue.q.length > 10) queue.q.shift();
        p.inp = queue.q.shift()!;
        p.ack = queue.last - queue.q.length;
      }
      step(s);
      this.stepped++;
      if (s.tick % C.NET_TICKS === 0) this.broadcastState(s);
    }
    this.afterSteps(s);
  }

  private broadcastState(s: State): void {
    const buf = encodeState(s);
    for (const [ws, att] of this.sockets()) {
      if (!att.joined) continue;
      try {
        ws.send(buf);
      } catch {
        // Closing socket.
      }
    }
  }

  private afterSteps(s: State): void {
    if (s.stage !== this.lastStage) {
      this.lastStage = s.stage;
      this.checkpoint();
    }
    if (s.revSlain !== this.lastSlain) {
      const changed = s.revSlain & ~this.lastSlain;
      this.lastSlain = s.revSlain;
      for (const info of this.revInfo) {
        if (changed & (1 << info.stage)) {
          this.ctx.waitUntil(
            this.env.DB.prepare('UPDATE fallen_revenants SET times_slain = times_slain + 1 WHERE id = ?')
              .bind(info.id).run().catch((err) => console.log('slain update failed', String(err))),
          );
        }
      }
    }
    if (!this.settled && (s.phase === C.PH_WIPE || s.phase === C.PH_END)) {
      this.settled = true;
      this.broadcastState(s);
      this.ctx.waitUntil(s.phase === C.PH_WIPE ? this.onWipe(s) : this.onEnd(s));
    }
    if (this.settled && s.phaseT >= RESULT_TICKS) {
      this.stopRun();
      this.broadcastLobby();
    }
  }

  private nameOf(slot: number): string {
    return this.roster().find((r) => r.slot === slot)?.name ?? 'Nameless';
  }

  private async onWipe(s: State): Promise<void> {
    const players = s.players.filter((p) => p.conn);
    if (players.length === 0) return;
    const top = players.reduce((best, p) => (p.score > best.score ? p : best), players[0]);
    const hero: FallenHero = {
      name: this.nameOf(top.slot), cls: top.cls, stage: s.stage,
      jumps: top.jumps, attacks: top.attacks, mountKills: top.mountKills, flasks: top.flasks,
    };
    const total = players.reduce((sum, p) => sum + p.score, 0);
    const profile = await generateRevenant(this.env.AI, hero);
    const ratio = hero.attacks ? Math.round((hero.jumps / hero.attacks) * 100) / 100 : 0;
    const aggression = { style: C.STYLE_NAMES[profile.style], jumpAttackRatio: ratio, mountKills: hero.mountKills, source: profile.source };
    try {
      await this.env.DB.prepare(
        'INSERT INTO fallen_revenants (stage_id, hero_class, player_name, corrupted_title, taunt_line, aggression_profile_json, flasks_carried, created_at) ' +
          'VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      ).bind(hero.stage, hero.cls, hero.name, profile.title, profile.taunt, JSON.stringify(aggression), hero.flasks, Date.now()).run();
    } catch (err) {
      console.log('revenant insert failed', String(err));
    }
    const fallen: RevenantInfo = { stage: hero.stage, name: hero.name, cls: hero.cls, title: profile.title, taunt: profile.taunt, style: profile.style };
    for (const [ws] of this.sockets()) {
      this.send(ws, { t: 'over', ending: C.END_NONE, score: total, stages: C.chapter(s.stage), winner: '', fallen });
    }
  }

  private async onEnd(s: State): Promise<void> {
    const roster = this.roster();
    const players = s.players
      .filter((p) => roster.some((r) => r.slot === p.slot))
      .map((p) => ({ name: this.nameOf(p.slot), cls: p.cls, score: p.score, crown: s.ending === C.END_USURPER && p.slot === s.winner }));
    const total = players.reduce((sum, p) => sum + p.score, 0);
    const code = this.sockets()[0]?.[1].code ?? '????';
    try {
      await this.env.DB.prepare(
        'INSERT INTO leaderboard (room_code, players_json, total_score, ending_type, stages_cleared, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      ).bind(code, JSON.stringify(players), total, C.ENDING_NAMES[s.ending], C.STAGES.length, Date.now()).run();
    } catch (err) {
      console.log('leaderboard insert failed', String(err));
    }
    const winner = s.ending === C.END_USURPER ? this.nameOf(s.winner) : '';
    for (const [ws] of this.sockets()) {
      this.send(ws, { t: 'over', ending: s.ending, score: total, stages: C.STAGES.length, winner });
    }
  }

  /** One row write per stage transition, so a restarted isolate resumes at the stage start. */
  private checkpoint(): void {
    const s = this.state;
    if (!s) return;
    const data: Checkpoint = {
      stage: s.stage, rescued: s.rescued, route: s.route, revSlain: s.revSlain, revs: s.revs, revInfo: this.revInfo,
      players: s.players.map((p) => ({ slot: p.slot, cls: p.cls, lives: p.lives, flasks: p.flasks, shards: p.shards, score: p.score, boons: p.boons })),
    };
    this.ctx.storage.sql.exec("INSERT OR REPLACE INTO ckpt (k, v) VALUES ('run', ?)", JSON.stringify(data));
  }

  private restore(): void {
    const rows = this.ctx.storage.sql.exec("SELECT v FROM ckpt WHERE k = 'run'").toArray();
    if (rows.length === 0) return;
    const joined = this.sockets().filter(([, att]) => att.joined);
    if (joined.length === 0) {
      this.ctx.storage.sql.exec("DELETE FROM ckpt WHERE k = 'run'");
      return;
    }
    let data: Checkpoint;
    try {
      data = JSON.parse(String(rows[0].v)) as Checkpoint;
    } catch {
      return;
    }
    const s = createState(data.route ?? (Date.now() >>> 0), Math.min(C.STAGES.length - 1, data.stage));
    s.revSlain = data.revSlain;
    s.rescued = data.rescued ?? 0;
    s.revs = s.revs.map((empty, i) => data.revs[i] ?? empty);
    this.revInfo = data.revInfo;
    for (const [, att] of joined) {
      addPlayer(s, att.slot, att.cls);
      const saved = data.players.find((p) => p.slot === att.slot);
      const p = s.players.find((q) => q.slot === att.slot);
      if (saved && p) {
        p.lives = Math.max(1, saved.lives);
        p.flasks = saved.flasks;
        p.shards = saved.shards;
        p.score = saved.score;
        p.boons = saved.boons ?? 0;
      }
      this.queues.set(att.slot, { q: [], last: 0 });
    }
    this.state = s;
    this.startLoop();
  }
}
