import * as C from '../shared/constants.ts';
import { botInput } from '../shared/bot.ts';
import { decodeState, encodeInput } from '../shared/protocol.ts';
import { addPlayer, byId, createState, practiceMount, practiceRival, step } from '../shared/simulation.ts';
import type { ClientMsg, RevenantInfo, RosterEntry, ServerMsg, State } from '../shared/types.ts';
import { Audio } from './audio.ts';
import { Input } from './input.ts';
import { inProgress, packRun, RUN_KEY, unpackRun } from './expedition.ts';
import { fullscreenControls } from './fullscreen.ts';
import { practicePicker } from './practice.ts';
import { hearth } from './hearth.ts';
import { Journey, loadout } from './progression.ts';
import { icon, menuArt, stageImages, symbols, loaded, sceneImage, heroBadge } from './gallery.ts';
import { crown, elementIcon, gamepad, selectionScene, trophy } from './selection.ts';
import { CLASS_COLORS, HEROES } from '@cindercrown/sprites';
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
const pause = $<HTMLDialogElement>('pause');
const quitBtn = $<HTMLButtonElement>('quit');

const input = new Input();
const touchLandscape = matchMedia('(pointer: coarse) and (orientation: landscape)');
const touchPortrait = matchMedia('(pointer: coarse) and (orientation: portrait)');
window.addEventListener('resize', () => {
  if (touchLandscape.matches && mode === 'game') input.touch.measure();
});
const audio = new Audio();
const renderer = new Renderer($<HTMLCanvasElement>('game'), $<HTMLCanvasElement>('hud'), audio);

const fullscreen=fullscreenControls(()=>{
  input.reset();
  renderer.resize();
  if (touchLandscape.matches && mode==='game') input.touch.measure();
});
type Mode = 'menu' | 'lobby' | 'game';
let mode: Mode = 'menu';
let online = false;
let autoplay = false;
let practicing = false;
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
  const id = Number(params.get('stage'));
  const s = createState(seed, C.CAMPAIGN.includes(id) ? id : 0);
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
  $('pauseBtn').hidden = next !== 'game' || online || autoplay;
  if (next === 'menu') updateSolo();
  if (next === 'game' && touchLandscape.matches) input.touch.measure();
  renderer.resize();
  lastPaint = -Infinity;
  if (next !== 'game') pause.close();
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
menuArt.then(()=>{
  const logo=sceneImage('wordmark');
  if (loaded(logo)) {
    logo.alt='Cindercrown';
    logo.className='wordmark';
    document.querySelector('.masthead h1')?.append(logo);
    document.querySelector('#rotate h1')?.append(logo.cloneNode());
  }
});
$('practiceBtn').prepend(icon(symbols.paths,gamepad));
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
  const art = document.createElement('span');
  art.className='art';
  art.append(scene.cards[i]);
  menuArt.then(()=>{
    if (!loaded(sceneImage('portraits'))) return;
    const portrait=heroBadge(i,384);
    portrait.className='portrait';
    art.append(portrait);
  });
  b.append(art, element, title, sub);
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

const openPractice=practicePicker($<HTMLDialogElement>('practice'),()=>cls,startSolo);
$('practiceBtn').addEventListener('click',openPractice);
$('solo').addEventListener('click',()=>startSolo());
function updateSolo() {
  const saved = unpackRun(preference(RUN_KEY));
  for (const id of ['solo','homeStart']) {
    $(id).lastChild!.textContent = saved ? 'Continue' : 'Solo run';
    $(id).title = saved ? C.CLASS_NAMES[saved.state.players[0].cls]+' · '+C.STAGES[saved.state.stage].name : '';
  }
}
updateSolo();
window.addEventListener('storage',e=>{ if (e.key===RUN_KEY) updateSolo(); });

function rest() {
  if (mode!=='game' || online || autoplay || pause.open || touchPortrait.matches) return;
  const stage = C.STAGES[state.stage];
  const index = C.chapter(state.stage);
  $('restLabel').textContent = (practicing ? 'Practice' : 'Run paused')+'  ·  Stage '+(index+1)+' / '+C.CAMPAIGN.length;
  $('restName').textContent=stage.name;
  $<HTMLImageElement>('restSky').src=sceneImage('horizon-'+state.stage).src;
  $('route').replaceChildren(...C.CAMPAIGN.map((_,i)=>{
    const node=document.createElement('i');
    node.className=i===index ? 'here' : i<index ? 'past' : '';
    return node;
  }));
  const player=state.players[0];
  const wave = Math.min(stage.waves.length, state.wave + 1);
  $('restStats').textContent=[C.CLASS_NAMES[player.cls], state.practiceFoe ? 'Rivals' : 'Wave '+wave+' / '+stage.waves.length,
    player.score+' pts',state.rescued+' smith'+(state.rescued===1?'':'s')].join('   ·   ');
  $('suspend').hidden=!run || !inProgress(state);
  $('saveError').textContent='';
  input.reset();
  audio.music(-1);
  pause.showModal();
}
$('pauseBtn').onclick=rest;
$('resume').onclick=()=>pause.close();
pause.addEventListener('close',()=>{
  input.reset();
  last=performance.now();
  acc=0;
  if (mode==='game' && !online) audio.music(state.stage);
});
window.addEventListener('keydown',e=>{
  if (mode!=='game' || online || autoplay || (e.code!=='Escape' && e.code!=='KeyP')) return;
  e.preventDefault();
  if (e.repeat) return;
  if (pause.open) pause.close();
  else rest();
});
document.addEventListener('visibilitychange',()=>{ if (document.hidden) rest(); });
$('suspend').onclick=()=>{
  if (!pause.open || !run || online || practicing || !inProgress(state)) return;
  try {
    if (unpackRun(localStorage.getItem(RUN_KEY)) || !camp.save()) {
      $('saveError').textContent='Save unavailable. Check for another open tab.';
      return;
    }
    const raw=packRun(state,run,roster[0].name);
    if (!unpackRun(raw)) throw new Error('Invalid run');
    localStorage.setItem(RUN_KEY,raw);
  } catch {
    $('saveError').textContent='Could not save on this device. Your run is still paused.';
    return;
  }
  run=undefined;
  const where=C.STAGES[state.stage].name;
  finishSolo();
  note.textContent='Saved at '+where+'. Choose Continue to return.';
};

function startSolo(stage?:number, boss=false, mount=0, foe=0, spell=0) {
  if (ws) disconnect('');
  audio.unlock();
  autoplay = false;
  online = false;
  you = 0;
  roster = [{ slot: 0, name: playerName(), cls }];
  revs = [];
  fullscreen.enter();
  practicing = stage!==undefined;
  const saved=practicing ? undefined : unpackRun(preference(RUN_KEY));
  if (saved) {
    try { localStorage.removeItem(RUN_KEY); }
    catch { note.textContent='Allow browser storage to continue the run.'; return; }
    run=saved.run;
    roster=[{slot:0,name:saved.name,cls:saved.state.players[0].cls}];
    enterGame(saved.state);
    rest();
    return;
  }
  const s = createState((Math.random() * 0xffffffff) >>> 0, stage, boss);
  run = practicing ? undefined : new Journey();
  addPlayer(s, 0, cls, loadout(camp.home,cls));
  if (practicing && spell) {
    s.practiceSpell=spell;
    if (spell>=C.OAK_WARD) s.players[0].solo!.spell=spell;
  }
  if (practicing && foe) practiceRival(s,foe);
  if (practicing && mount) practiceMount(s,mount);
  enterGame(s);
}

function finishSolo(): void {
  const completed = state.phase === C.PH_WIPE || state.phase === C.PH_END;
  const recap = run ? camp.report(run) : '';
  run = undefined;
  autoplay = false;
  setMode('menu');
  note.textContent = recap;
  if (practicing) {
    practicing=false;
    if (!touchPortrait.matches) openPractice();
  }
  if (completed && recap && !touchPortrait.matches) camp.open();
}

$('create').addEventListener('click', async () => {
  audio.unlock();
  fullscreen.enter();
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
  fullscreen.enter();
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
      $('fallen').replaceChildren(...fallen.rows.slice(0, 6).map((r) => row(r.corrupted_title, `stage ${C.chapter(r.stage_id) + 1} - slain ${r.times_slain}x`, 'taunt')));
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
        li.prepend(heroBadge(r.cls));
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
  const inp = touchPortrait.matches || fullscreen.help.open ? 0 : input.read();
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
  if (practicing && state.practiceSpell && !state.players[0].flasks &&
      !state.items.some(it=>it.kind===C.IT_RITUAL || it.kind===C.IT_SPELL && it.own===0)) {
    state.players[0].flasks=2;
  }
  if (practicing && state.phaseT >= 175 && (state.phase === C.PH_CLEAR || state.phase === C.PH_WIPE)) {
    finishSolo();
    return;
  }
  if (!online && run?.observe(camp.home,state)) camp.save();
  if (!online && (state.phase === C.PH_WIPE || state.phase === C.PH_END) && state.phaseT > (run ? 4 : 9) * C.TICK_HZ) {
    finishSolo();
  }
}

let edgeStage=-2;
const edge=$<HTMLCanvasElement>('scenicEdge').getContext('2d')!;
let last = performance.now();
let acc = 0;
function frame(now: number): void {
  // Solo time stops here. A live room keeps ticking and receives neutral input.
  if (pause.open || ((touchPortrait.matches || fullscreen.help.open) && !online)) {
    acc = 0;
    last = now;
    requestAnimationFrame(frame);
    return;
  }
  if (touchLandscape.matches) {
    const id=mode==='game' ? state.stage : -1;
    if (edgeStage!==id) {
      const image=sceneImage(id===-1?'title':'horizon-'+id);
      if (loaded(image)) {
        edge.drawImage(image,0,0,edge.canvas.width,edge.canvas.height);
        edgeStage=id;
      }
    }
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
  if (mode==='game') renderer.frameBudget(now-last);
  acc += Math.min(250, now - last);
  last = now;
  let steps = 0;
  while (acc >= C.TICK_MS && steps < 8) {
    tick();
    acc -= C.TICK_MS;
    steps++;
  }
  if (mode!=='game' && !demo) {
    acc=0;
    requestAnimationFrame(frame);
    return;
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
    practicing, progress: run && !online ? { home: camp.home, run } : undefined });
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
const openingStage=Promise.allSettled(stageImages(state.stage).map(i=>i.decode()));
Promise.all([renderer.spritesReady,menuArt,openingStage]).then(() => {
  last = performance.now();
  requestAnimationFrame(frame);
});
