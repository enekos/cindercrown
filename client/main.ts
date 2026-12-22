import * as C from '../shared/constants.ts';
import { botInput } from '../shared/bot.ts';
import { decodeState, encodeInput } from '../shared/protocol.ts';
import { addPlayer, byId, createState, step } from '../shared/simulation.ts';
import type { ClientMsg, RevenantInfo, RosterEntry, ServerMsg, State } from '../shared/types.ts';
import { Audio } from './audio.ts';
import { Input } from './input.ts';
import { hearth } from './hearth.ts';
import { Journey, loadout } from './progression.ts';
import { icon, menuArt, sceneImage, symbols } from './gallery.ts';
import { crown, elementIcon, gamepad, selectionScene, trophy } from './selection.ts';
import { CLASS_COLORS, HEROES, heroIcon } from '@cindercrown/sprites';
import { Renderer, type View } from './renderer.ts';

const $ = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
const params = new URLSearchParams(location.search);

const screen = $('screen');
const menu = $('menu');
const lobby = $('lobby');
const nameInput = $<HTMLInputElement>('name');
const codeInput = $<HTMLInputElement>('code');
const note = $('note');
const lobbyNote = $('lobbyNote');
const quitBtn = $<HTMLButtonElement>('quit');

const input = new Input();
const touchLandscape = matchMedia('(pointer: coarse) and (orientation: landscape)');
const touchPortrait = matchMedia('(pointer: coarse) and (orientation: portrait)');
window.addEventListener('resize', () => {
  if (touchLandscape.matches && mode === 'game') input.touch.measure();
});
const audio = new Audio();
const renderer = new Renderer($<HTMLCanvasElement>('game'), $<HTMLCanvasElement>('hud'), audio);

type Mode = 'menu' | 'lobby' | 'game';
let mode: Mode = 'menu';
let online = false;
let autoplay = false;
function preference(key: string): string | null {
  try { return localStorage.getItem(key); } catch { return null; }
}
function remember(key: string, value: string): void {
  try { localStorage.setItem(key,value); } catch { /* Optional display preferences. */ }
}
const savedClass = Number(preference('cc.cls'));
let cls = C.CLASS_NAMES[savedClass] ? savedClass : 0;
const camp = hearth(audio, () => cls);
let run: Journey | undefined;
let you = 0;
let roster: RosterEntry[] = [];
let revs: RevenantInfo[] = [];
let over: View['over'] = null;
let state: State = newAttract();
const offsets: View['offsets'] = new Map();

let ws: WebSocket | null = null;
let pingTimer = 0;
let seq = 0;
let pending: { seq: number; inp: number }[] = [];
let batch: number[] = [];
let lastSent = 0;
let sinceSend = 0;

function newAttract(): State {
  const seed=params.has('seed') ? Number(params.get('seed')) : (Math.random()*0xffffffff)>>>0;
  const s = createState(seed, Math.min(C.STAGES.length - 1, Number(params.get('stage') ?? 0)));
  [0, 1, 2, 3].forEach((c, slot) => addPlayer(s, slot, c));
  return s;
}

function setMode(next: Mode): void {
  mode = next;
  updateOrientation();
  menu.classList.toggle('on', next === 'menu');
  lobby.classList.toggle('on', next === 'lobby');
  screen.classList.toggle('playing', next === 'game');
  quitBtn.hidden = next !== 'game';
  if (next === 'game' && touchLandscape.matches) input.touch.measure();
  renderer.resize();
  lastPaint = -Infinity;
  if (next !== 'menu') {
    for (const dialog of document.querySelectorAll('dialog[open]')) {
      if (dialog instanceof HTMLDialogElement) dialog.close();
    }
  }
  if (next !== 'game') {
    audio.music(-1);
    if ((state.phase === C.PH_WIPE || state.phase === C.PH_END) || !state.players.some((p) => p.conn)) state = newAttract();
    renderer.reset();
  }
}

function enterGame(s: State): void {
  state = s;
  offsets.clear();
  pending = [];
  batch = [];
  over = null;
  renderer.reset();
  setMode('game');
}

function playerName(): string {
  const name = nameInput.value.replace(/[^A-Za-z0-9 _-]/g, '').trim().slice(0, 12) || 'Nameless';
  remember('cc.name', name);
  return name;
}

// --- Menu -------------------------------------------------------------------

const scene = selectionScene();
const menuBackground = $<HTMLCanvasElement>('game').getContext('2d');
const demo = params.has('demo');
const still = window.matchMedia('(prefers-reduced-motion: reduce)');
let lastPaint = -Infinity;
const crest=icon(symbols.crown,crown);
crest.id='crest';
document.querySelector('.masthead')?.prepend(crest);
$('rotate').append(scene.background);
function updateOrientation(): void {
  input.reset();
  screen.inert = touchPortrait.matches;
  if (!touchPortrait.matches) return;
  for (const dialog of document.querySelectorAll<HTMLDialogElement>('dialog[open]')) dialog.close();
  $('rotate-note').textContent = mode !== 'game' ? 'Turn your device sideways to enter the fight.'
    : online ? 'Your party is still fighting. Turn sideways to rejoin.' : 'Run paused. Turn sideways to resume.';
  if (online) batch.fill(0);
}
touchPortrait.addEventListener('change', updateOrientation);
updateOrientation();
$('recordsBtn').prepend(icon(symbols.trophy,trophy));
$('controlsBtn').prepend(icon(symbols.controls,gamepad));
for (const id of ['records', 'controls']) {
  $(id + 'Btn').addEventListener('click', () => $<HTMLDialogElement>(id).showModal());
}
const joinDialog = $<HTMLDialogElement>('joinDialog');
$('showJoin').addEventListener('click', () => {
  $('joinError').textContent = '';
  joinDialog.showModal();
  codeInput.select();
});

const classBox = $('classes');
C.CLASS_NAMES.forEach((label, i) => {
  const b = document.createElement('button');
  b.className = 'cls';
  b.title = HEROES[i].name+' — “'+HEROES[i].line+'”';
  b.style.setProperty('--c', CLASS_COLORS[i]);
  const title = document.createElement('b');
  title.textContent = label;
  const sub = document.createElement('span');
  sub.className = 'weapon';
  sub.textContent = C.CLASS_WEAPON[i];
  const element = document.createElement('span');
  element.className = 'element';
  element.append(icon(symbols.stone+i,elementIcon(i)), C.CLASS_ELEMENT[i]);
  b.append(scene.cards[i], element, title, sub);
  b.addEventListener('click', () => {
    cls = i;
    remember('cc.cls', String(i));
    paintClasses();
  });
  classBox.append(b);
});
classBox.addEventListener('keydown', (event) => {
  const dx = event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0;
  if (!dx) return;
  event.preventDefault();
  const focused = [...classBox.children].findIndex(button => button === event.target);
  const next = classBox.children[(focused + dx + C.CLASS_COUNT) % C.CLASS_COUNT];
  if (next instanceof HTMLButtonElement) {
    next.focus();
    next.click();
  }
});
function paintClasses(): void {
  lastPaint = -Infinity;
  [...classBox.children].forEach((el, i) => el.setAttribute('aria-pressed', String(i === cls)));
}
paintClasses();
nameInput.value = preference('cc.name') ?? '';
codeInput.value = (params.get('room') ?? '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
if (codeInput.value) note.textContent = `Invited to room ${codeInput.value}. Pick a hero and join.`;

$('solo').addEventListener('click', () => {
  if (ws) disconnect('');
  audio.unlock();
  autoplay = false;
  online = false;
  you = 0;
  roster = [{ slot: 0, name: playerName(), cls }];
  revs = [];
  const s = createState((Math.random() * 0xffffffff) >>> 0);
  run = new Journey();
  addPlayer(s, 0, cls, loadout(camp.home,cls));
  enterGame(s);
});

function finishSolo(): void {
  const completed = state.phase === C.PH_WIPE || state.phase === C.PH_END;
  const recap = run ? camp.report(run) : '';
  run = undefined;
  autoplay = false;
  setMode('menu');
  note.textContent = recap;
  if (completed && recap && !touchPortrait.matches) camp.open();
}

$('create').addEventListener('click', async () => {
  audio.unlock();
  note.textContent = 'Opening a room...';
  try {
    const res = await fetch('/api/rooms', { method: 'POST' });
    const data = (await res.json()) as { code: string };
    connect(data.code);
  } catch {
    note.textContent = 'Could not reach the server.';
  }
});

$('join').addEventListener('click', () => {
  audio.unlock();
  const code = codeInput.value.toUpperCase();
  if (!/^[A-Z]{4}$/.test(code)) {
    $('joinError').textContent = 'Room codes are four letters.';
    codeInput.focus();
    return;
  }
  joinDialog.close();
  connect(code);
});
codeInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') $('join').click(); });

$('start').addEventListener('click', () => send({ t: 'start' }));
$('leave').addEventListener('click', () => disconnect(''));
quitBtn.addEventListener('click', () => {
  if (online) disconnect('');
  else finishSolo();
});
$('copy').addEventListener('click', async () => {
  const link = `${location.origin}/?room=${$('codeBig').textContent}`;
  try {
    await navigator.clipboard.writeText(link);
    lobbyNote.textContent = 'Invite link copied.';
  } catch {
    lobbyNote.textContent = link;
  }
});
$('crtBtn').addEventListener('click', () => {
  const on = screen.classList.toggle('crt');
  $('crtBtn').setAttribute('aria-pressed', String(on));
  remember('cc.crt', on ? '1' : '0');
});
if (preference('cc.crt') === '1') screen.classList.add('crt');
$('crtBtn').setAttribute('aria-pressed', String(screen.classList.contains('crt')));
$('muteBtn').setAttribute('aria-pressed', String(!audio.muted));
$('muteBtn').addEventListener('click', () => {
  audio.unlock();
  audio.setMuted(!audio.muted);
  $('muteBtn').setAttribute('aria-pressed', String(!audio.muted));
  $('muteBtn').textContent = audio.muted ? 'Muted' : 'Sound';
});

function row(left: string, right: string, extra = ''): HTMLLIElement {
  const li = document.createElement('li');
  const a = document.createElement('span');
  a.textContent = left;
  const b = document.createElement('span');
  b.className = `num ${extra}`;
  b.textContent = right;
  li.append(a, b);
  return li;
}

async function loadBoards(): Promise<void> {
  try {
    const [lead, fallen] = await Promise.all([
      fetch('/api/leaderboard').then((r) => r.json()) as Promise<{ rows: { players_json: string; total_score: number; ending_type: string }[] }>,
      fetch('/api/fallen').then((r) => r.json()) as Promise<{ rows: { stage_id: number; player_name: string; corrupted_title: string; times_slain: number }[] }>,
    ]);
    if (lead.rows.length) {
      $('leaders').replaceChildren(...lead.rows.slice(0, 8).map((r) => {
        let names = '?';
        try {
          names = (JSON.parse(r.players_json) as { name: string; crown?: boolean }[]).map((p) => (p.crown ? `${p.name} (crown)` : p.name)).join(', ');
        } catch { /* keep placeholder */ }
        return row(`${names} - ${r.ending_type.toLowerCase()}`, String(r.total_score));
      }));
    }
    if (fallen.rows.length) {
      $('fallen').replaceChildren(...fallen.rows.slice(0, 6).map((r) => row(r.corrupted_title, `stage ${r.stage_id + 1} - slain ${r.times_slain}x`, 'taunt')));
    }
  } catch {
    // Boards are decoration; the menu works without them.
  }
}
void loadBoards();

// --- Network ----------------------------------------------------------------

function send(msg: ClientMsg): void {
  if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(msg));
}

function disconnect(reason: string): void {
  const old = ws;
  ws = null;
  window.clearInterval(pingTimer);
  if (old) {
    old.onclose = null;
    old.close();
  }
  online = false;
  note.textContent = reason;
  setMode('menu');
  void loadBoards();
}

function connect(code: string): void {
  if (ws) disconnect('');
  note.textContent = `Joining ${code}...`;
  const proto = location.protocol === 'https:' ? 'wss' : 'ws';
  const sock = new WebSocket(`${proto}://${location.host}/ws/${code}`);
  sock.binaryType = 'arraybuffer';
  ws = sock;
  online = true;
  seq = 0;
  lastSent = 0;
  sock.onopen = () => {
    send({ t: 'hello', name: playerName(), cls });
    pingTimer = window.setInterval(() => { if (sock.readyState === WebSocket.OPEN) sock.send('ping'); }, 25000);
  };
  sock.onclose = () => { if (ws === sock) disconnect('Connection lost.'); };
  sock.onmessage = (e) => {
    if (ws !== sock) return;
    if (typeof e.data !== 'string') {
      onSnapshot(e.data as ArrayBuffer);
      return;
    }
    if (e.data === 'pong') return;
    let msg: ServerMsg;
    try {
      msg = JSON.parse(e.data) as ServerMsg;
    } catch {
      return;
    }
    if (msg.t === 'full') {
      disconnect('That room is full.');
    } else if (msg.t === 'over') {
      over = { ending: msg.ending, winner: msg.winner, fallen: msg.fallen };
    } else if (msg.t === 'lobby') {
      you = msg.you;
      roster = msg.roster;
      revs = msg.revs;
      $('codeBig').textContent = msg.code;
      history.replaceState(null, '', `/?room=${msg.code}`);
      $('roster').replaceChildren(...msg.roster.map((r) => {
        const li = document.createElement('li');
        li.style.setProperty('--c', CLASS_COLORS[r.cls]);
        li.textContent = r.name + (r.slot === msg.you ? ' (you)' : '');
        li.prepend(heroIcon(r.cls));
        const tag = document.createElement('span');
        tag.textContent = C.CLASS_NAMES[r.cls];
        li.append(tag);
        return li;
      }));
      lobbyNote.textContent = msg.playing ? 'Run in progress - dropping you in...' : '';
      if (!msg.playing && mode !== 'lobby') setMode('lobby');
    }
  };
}

function onSnapshot(buf: ArrayBuffer): void {
  const s = decodeState(buf);
  if (!s) return;
  if (mode !== 'game') {
    enterGame(s);
    return;
  }
  const old = new Map<number, { x: number; y: number; z: number }>();
  for (const a of state.actors) {
    const o = offsets.get(a.id);
    old.set(a.id, { x: a.x + (o?.x ?? 0), y: a.y + (o?.y ?? 0), z: a.z + (o?.z ?? 0) });
  }
  // Reconcile: take the server's world, then replay every input it has not consumed yet.
  const me = s.players.find((p) => p.slot === you);
  if (me) {
    pending = pending.filter((p) => p.seq > me.ack);
    for (const p of pending) { me.inp = p.inp; step(s); }
    for (const inp of batch) { me.inp = inp; step(s); }
  }
  state = s;
  offsets.clear();
  for (const a of s.actors) {
    const o = old.get(a.id);
    if (!o) continue;
    const dx = o.x - a.x, dy = o.y - a.y, dz = o.z - a.z;
    if (Math.abs(dx) > 40 || Math.abs(dy) > 30 || Math.abs(dz) > 40) continue;
    if (Math.abs(dx) + Math.abs(dy) + Math.abs(dz) > 0.2) offsets.set(a.id, { x: dx, y: dy, z: dz });
  }
}

function flush(): void {
  sinceSend += batch.length;
  const idle = batch.every((b) => b === lastSent);
  // Held or empty input costs nothing: the server repeats the last input. A heartbeat keeps the room awake.
  if (idle && sinceSend < 90) {
    batch = [];
    return;
  }
  for (const inp of batch) pending.push({ seq: ++seq, inp });
  if (ws && ws.readyState === WebSocket.OPEN) ws.send(encodeInput(seq, batch));
  lastSent = batch[batch.length - 1];
  batch = [];
  sinceSend = 0;
}

// --- Loop -------------------------------------------------------------------

function tick(): void {
  if (mode !== 'game') {
    for (const p of state.players) p.inp = botInput(state, p.slot);
    step(state);
    if ((state.phase === C.PH_WIPE || state.phase === C.PH_END) && state.phaseT > 200) {
      state = newAttract();
      renderer.reset();
    }
    return;
  }
  const inp = touchPortrait.matches ? 0 : input.read();
  if (autoplay && params.has('boon') && state.phase === C.PH_BOON) return;
  if (autoplay) {
    for (const p of state.players) p.inp = botInput(state, p.slot);
  } else {
    const me = state.players.find((p) => p.slot === you);
    if (me) me.inp = inp;
  }
  if (online) {
    batch.push(inp);
    if (batch.length >= C.NET_TICKS) flush();
  }
  step(state);
  if (!online && run?.observe(camp.home,state)) camp.save();
  if (!online && (state.phase === C.PH_WIPE || state.phase === C.PH_END) && state.phaseT > (run ? 4 : 9) * C.TICK_HZ) {
    finishSolo();
  }
}

let last = performance.now();
let acc = 0;
function frame(now: number): void {
  // Solo time stops here. A live room keeps ticking and receives neutral input.
  if (touchPortrait.matches && !online) {
    acc = 0;
    last = now;
    requestAnimationFrame(frame);
    return;
  }
  if (mode !== 'game') {
    // Character select runs at sprite cadence. Only ?demo runs a fight behind it.
    if (lastPaint === -Infinity || (!still.matches && now - lastPaint >= 1000 / 15)) {
      scene.paint(demo ? null : menuBackground, still.matches ? 0 : Math.floor(now / C.TICK_MS), cls);
      lastPaint = now;
    }
    if (!demo) {
      last = now;
      acc = 0;
      requestAnimationFrame(frame);
      return;
    }
  }
  acc += Math.min(250, now - last);
  last = now;
  let steps = 0;
  while (acc >= C.TICK_MS && steps < 8) {
    tick();
    acc -= C.TICK_MS;
    steps++;
  }
  if (steps === 8) acc = 0;
  for (const [id, o] of offsets) {
    o.x *= 0.8; o.y *= 0.8; o.z *= 0.8;
    if (Math.abs(o.x) + Math.abs(o.y) + Math.abs(o.z) < 0.3) offsets.delete(id);
  }
  if (mode === 'game' && touchLandscape.matches) {
    const hero = byId(state, state.players.find(p => p.slot === you)?.actor ?? 0);
    input.touch.reveal(hero ? renderer.screenX(hero,state.camX) : C.VIEW_W / 2);
  }
  renderer.draw({ state, you, roster, revs, offsets, over, attract: mode !== 'game',
    progress: run && !online ? { home: camp.home, run } : undefined });
  requestAnimationFrame(frame);
}

// Debug hooks for screenshots: ?demo=N fast-forwards the attract fight, ?autoplay=N starts a bot-driven run.
const skip = Number(params.get('demo') ?? params.get('autoplay') ?? 0);
if (params.has('autoplay')) {
  autoplay = true;
  roster = HEROES.map(({ name }, slot) => ({ slot, cls: slot, name }));
  const s = newAttract();
  if (params.has('rev')) {
    s.revs[0] = { cls: 2, style: 0, flasks: 3 };
    revs = [{ stage: 0, name: 'Mara', cls: 1, title: 'Mara the Ash-Sworn', taunt: 'I fell here. So will you!', style: 0 }];
  }
  if (params.has('flasks')) for (const p of s.players) p.flasks = 4;
  if (params.has('wpn')) s.players.forEach((p, i) => { p.wpn = 1 + ((i + Number(params.get('wpn'))) % (C.WEAPONS.length - 1)); p.uses = 99; });
  enterGame(s);
}
for (let i = 0; i < Math.min(skip, 100000); i++) {
  for (const p of state.players) { p.inp = botInput(state, p.slot); if (params.has('immortal')) p.lives = 3; }
  const castAt = skip - Number(params.get('cast') ?? -1);
  if (params.has('cast') && (i === castAt || i === castAt + 8)) for (const p of state.players) if (i === castAt ? p.slot === 0 : p.slot > 0) p.inp = C.IN_MAGIC;
  step(state);
  if (state.phase === C.PH_WIPE || state.phase === C.PH_END) break;
  if (params.has('boon') && state.phase === C.PH_BOON && state.phaseT > 5) break;
  if (params.has('boss') && state.actors.some((a) => a.kind === C.K_BOSS && a.x < state.camX + C.VIEW_W - 60 && a.hp < a.maxHp * 0.8)) break;
}
const openingStage=Promise.allSettled(['horizon-'+state.stage,'districts','surfaces'].map(name=>sceneImage(name).decode()));
Promise.all([renderer.spritesReady,menuArt,openingStage]).then(() => {
  last = performance.now();
  requestAnimationFrame(frame);
});
