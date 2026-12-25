import * as C from '../../../shared/constants.ts';
import { rivals } from '../../../shared/rivals.ts';
import { steedOf } from '../../../shared/riding.ts';
import { isMount } from '../../../shared/combat.ts';
import { lookOf } from '../src/costumes.ts';
import { DETAIL } from '../src/refine.ts';
import { drawCrab, drawMount, drawWisp } from '../src/creatures.ts';
import { drawFigure } from '../src/figures.ts';
import { gather, discharge } from '../src/charges.ts';
import { ELEMENT_COLORS, HEROES } from '../src/heroes.ts';
import { depthViews, type Figure } from '../src/motion.ts';
import { INK, makeCanvas, outline, oval, rect } from '../src/pixels.ts';
import { cycleTicks, preloadSheets } from '../src/sheets.ts';
import { connectStrip, paintStrip, resetStrip, strip } from './strip.ts';

declare const EMBEDDED_SHEETS: Record<string, string>;
const spritesReady = preloadSheets(true, EMBEDDED_SHEETS);
const who = document.querySelector<HTMLSelectElement>('#who')!;
const move = document.querySelector<HTMLSelectElement>('#move')!;
const speed = document.querySelector<HTMLSelectElement>('#speed')!;
const scrub = document.querySelector<HTMLInputElement>('#scrub')!;
const stage = document.querySelector<HTMLCanvasElement>('#stage')!;
const screen = stage.getContext('2d')!;
const button = (id: string) => document.querySelector<HTMLButtonElement>('#' + id)!;
const [cel, g] = makeCanvas(256, 160);
const [mask, stencil] = makeCanvas(256, 160);
const pivotX = 128;
let pivotY = 132;
const density = DETAIL;
g.imageSmoothingEnabled = false;

interface Entry { name: string; kind: number; sub: number; study?: boolean }
const roster: Entry[] = [
  ...HEROES.map(({ name }, sub) => ({ name, kind: C.K_HERO, sub })),
  ...C.STAGES.map(({ boss }, sub) => ({ name: boss, kind: C.K_BOSS, sub })),
  ...HEROES.map(({ name }, sub) => ({ name: name + ' · revenant', kind: C.K_REVENANT, sub })),
];
for (const [kind, name] of [
  [C.K_HUSK, 'Husk'], [C.K_RAIDER, 'Raider'], [C.K_BRUTE, 'Brute'], [C.K_ARCHER, 'Archer'],
  [C.K_SHIELD, 'Shield-bearer'], [C.K_HEXER, 'Hexer'], [C.K_BOMBER, 'Bomber'],
  [C.K_RAM, 'Ram'], [C.K_HOUND, 'Hound'], [C.K_TOAD, 'Toad'], [C.K_CRAB, 'Hoard crab'],
] as const) roster.push({ kind, name, sub: 0 });
for (const {kind,name} of rivals) roster.push({kind,name,sub:0});
for (const [sub, name] of ['Cinder wisp', 'Willow wisp', 'Frost wisp'].entries()) {
  roster.push({ kind: C.K_WISP, name, sub });
}
roster.push({ name: 'Raider · CC0', kind: C.K_RAIDER, sub: 0, study: true },
  { name: 'Shield-bearer · CC0', kind: C.K_SHIELD, sub: 0, study: true });
for (const entry of roster) who.add(new Option(entry.name));

interface Take { name: string; length: number; state: number; hit?: number; wind?: number; combo?: number; speed?: number; vy?: number }
function takes({ kind, sub, study }: Entry): Take[] {
  const idle = { name: 'Guard', state: C.ST_FREE, length: 96 };
  const walk = { name: 'Walk', state: C.ST_FREE, length: 60, speed: 1 };
  const strides = (name: string, speed: number, state = C.ST_FREE, length = 60) => depthViews.map(view => ({
    state, length, name: name + ' ' + view, speed: view.endsWith('right') ? speed : 0,
    vy: (view.startsWith('up') ? -.6 : .6)*speed,
  }));
  const hurt = { name: 'Recoil', state: C.ST_HURT, length: 18 };
  const lanes = (take: Take) => [take, { ...take, name: take.name+' up', vy: -.5 }, { ...take, name: take.name+' down', vy: .5 }];
  if (kind === C.K_CRAB) return [...lanes({ ...walk, name: 'Scuttle' }), ...lanes({ ...walk, name: 'Escape', combo: 4 })];
  if (kind === C.K_WISP) return [...lanes({ ...idle, name: 'Hover' }), hurt];
  if (isMount(kind)) {
    const ride=steedOf(kind);
    return [
      { name:'Mounted strike', state:C.ST_MOUNTATK, length:ride.ticks,
        speed:kind===C.K_RAM ? 4 : 0, hit:ride.hits[0] },
      idle, {...walk,speed:ride.speed}, ...strides('Walk',ride.speed),
    ];
  }
  const hero = kind === C.K_HERO;
  const wind = hero ? 0 : C.FOE[kind].windup;
  const length = hero ? C.HERO[sub].atkTicks : 22;
  const hit = wind + (hero ? C.heroHitTick(length) : C.FOE_HIT_TICK);
  const count = hero || kind === C.K_REVENANT || study && kind === C.K_RAIDER ? 3 : 1;
  const attacks = Array.from({ length: count }, (_, combo) => ({
    name: count === 1 ? 'Attack' : 'Attack ' + (combo + 1), combo, state: C.ST_ATTACK, hit, wind,
    length: wind + (kind === C.K_BOMBER ? C.FOE_HIT_TICK + 1 : length),
  }));
  const actions: Take[] = [...attacks, idle, walk];
  if (!study) actions.push(...strides('Walk',1));
  if (hero) actions.push(
    { name: 'Run', state: C.ST_FREE, length: 48, speed: 2 },
    ...strides('Run',2),
    { name: 'Roll', state: C.ST_ROLL, length: C.ROLL_TICKS, speed: 2 },
    ...strides('Roll',1,C.ST_ROLL,C.ROLL_TICKS),
    { name: 'Jump', state: C.ST_AIR, length: 36 },
    ...strides('Jump',1,C.ST_AIR,36),
    { name: 'Air slash', state: C.ST_AIRATK, length: 18 },
    { name: 'Spin', state: C.ST_SPIN, length: 28, hit: 6 },
    { name: 'Charge', state: C.ST_CHARGE, length: C.CHARGE_TICKS+16 },
    { name: 'Release', state: C.ST_RELEASE, length: C.RELEASE_TICKS, hit: C.RELEASE_HIT },
    { name: 'Kneel', state: C.ST_KNEEL, length: 30 });
  if (hero || kind === C.K_BOSS || kind === C.K_REVENANT) actions.push({ name: 'Cast', state: C.ST_CAST, length: hero ? 20 : 30 });
  if (hero || kind === C.K_BOSS || kind===C.K_IRONBACK || kind === C.K_RAIDER || kind === C.K_REVENANT) {
    actions.push({ name: 'Tackle', state: C.ST_TACKLE, length: hero ? 22 : kind === C.K_BOSS ? 46 : 28, speed: 2 });
  }
  actions.push(hurt, { name: 'Knockdown', state: C.ST_DOWN, length: 36 }, { name: 'Get up', state: C.ST_GETUP, length: 18 });
  return actions;
}

let entry = roster[0], take = takes(entry)[0];
let frame = 0, playing = !matchMedia('(prefers-reduced-motion: reduce)').matches;
let mirror = false, ghosts = false;

function paint(i: number, flip = mirror): void {
  const { kind, sub } = entry;
  const wind = take.wind ?? 0;
  const st = i < wind ? C.ST_WINDUP : take.state;
  const t = i < wind ? i : i - wind;
  const spin = st === C.ST_SPIN && i >= 6 && (i < 12 || i >= 18);
  const air = st === C.ST_DOWN && t < 20 || st === C.ST_AIR;
  const a: Figure = {
    kind, sub, id: 0, face: spin ? -1 : 1, st, t, combo: take.combo ?? 0,
    vx: take.speed ?? 0, vy: take.vy ?? 0, run: take.speed === 2 || Math.abs(take.vy ?? 0) > 1 ? 1 : 0, flash: 0,
    vz: air ? (st === C.ST_DOWN ? 10 : 18) * 0.4 - t * 0.4 : 0, z: air ? 1 : 0,
    buf: st === C.ST_DOWN ? Math.max(0, t - 20) : 0,
    atkN: (take.combo ?? 0) + (st === C.ST_ATTACK ? 1 : 0),
  };
  g.clearRect(0, 0, cel.width, cel.height);
  g.save();
  g.scale(density, density);
  g.translate(pivotX, pivotY);
  if (flip) g.scale(-1, 1);
  if (!paintStrip(g, i)) paintActor(a);
  g.restore();
  stencil.globalCompositeOperation = 'copy';
  stencil.drawImage(cel, 0, 0);
  stencil.globalCompositeOperation = 'source-in';
  rect(stencil, kind === C.K_REVENANT ? '#ec37cc' : INK, 0, 0, cel.width, cel.height);
}

function paintActor(a: Figure): void {
  const { kind, sub, study } = entry;
  if (isMount(kind)) {
    const speed=Math.max(Math.abs(a.vx),Math.abs(a.vy)/.6);
    const ride={kind,tick:a.t,time:a.t,weight:speed?1:0,phase:a.t*speed/steedOf(kind).stride,landing:0};
    drawMount(g,a,{...a,kind:C.K_HERO,ride});
  } else if (kind === C.K_WISP) drawWisp(g, { ...a, aiT: 0 }, [0, 1, 3][sub], ['#ffb85a', '#9dff7a', '#afffff'][sub]);
  else if (kind === C.K_CRAB) drawCrab(g, a);
  else {
    const look = lookOf(a);
    const color = kind === C.K_HERO ? ELEMENT_COLORS[sub] : kind === C.K_REVENANT ? '#ff4be0' : look.trim;
    drawFigure(g, a, look, 0, look.weapon, color, undefined, study);
  }
}

function show(): void {
  const i = Math.floor(frame);
  const w = stage.width/density, h = stage.height/density;
  const center = w/2;
  screen.setTransform(density, 0, 0, density, 0, density*(Math.floor(h*.83) - pivotY));
  screen.imageSmoothingEnabled = false;
  rect(screen, '#241e34', 0, 0, w, cel.height/density);
  for (let x = center % 16; x < w; x += 16) rect(screen, '#302841', x, 0, 1, cel.height/density);
  for (let y = pivotY; y >= 0; y -= 16) rect(screen, '#302841', 0, y, w);
  rect(screen, '#392c42', 0, pivotY, w, h);
  rect(screen, '#86606c', 0, pivotY, w);
  oval(screen, '#140f20', center, pivotY + 1, 20, 3);
  if (ghosts) {
    screen.globalAlpha = 0.25;
    for (const n of [i - 2, i + 2]) {
      if (n < 0 || n >= take.length) continue;
      paint(n);
      screen.drawImage(cel, center - pivotX, 0, cel.width/density, cel.height/density);
    }
    screen.globalAlpha = 1;
  }
  paint(i);
  outline(screen, mask, center - pivotX, 0, density);
  screen.drawImage(cel, center - pivotX, 0, cel.width/density, cel.height/density);
  // Effects are separate from the exportable pose, as they are in combat.
  if (take.state === C.ST_CHARGE || take.state === C.ST_RELEASE) {
    screen.save();
    screen.translate(center,pivotY);
    if (mirror) screen.scale(-1,1);
    if (take.state === C.ST_CHARGE) gather(screen,entry.sub,i);
    else discharge(screen,entry.sub,i);
    screen.restore();
  }
  if (entry.kind === C.K_REVENANT) {
    screen.globalAlpha = 0.28;
    screen.drawImage(mask, center - pivotX, 0, mask.width/density, mask.height/density);
    screen.globalAlpha = 1;
  }
  const contact=take.state===C.ST_MOUNTATK ? steedOf(entry.kind).hits.some(t=>t===i) : i===take.hit;
  document.querySelector('#action')!.textContent=contact ? 'Contact' : take.name;
  document.querySelector('#count')!.textContent = 'Tick ' + i + ' / ' + (take.length - 1);
  scrub.value = String(i);
}

function select(): void {
  resetStrip();
  take = takes(entry)[move.selectedIndex];
  stage.width = take.state===C.ST_RELEASE ? Math.max(2*stage.height,2*density*(C.CHARGED[entry.sub].reach+20)) : 2*stage.height;
  if (!entry.study) take.length = cycleTicks(entry.kind, entry.sub, take.name.toLowerCase().replaceAll(' ', '-')) ?? take.length;
  frame = playing ? 0 : take.hit ?? 0;
  scrub.max = String(take.length - 1);
  button('hit').hidden = take.hit === undefined;
  show();
}
function choose(): void {
  entry = roster[who.selectedIndex];
  const boss = entry.kind === C.K_BOSS;
  pivotY = boss ? 172 : 132;
  cel.width = mask.width = pivotX * 2 * density;
  cel.height = mask.height = (pivotY + 28) * density;
  g.imageSmoothingEnabled = false;
  stage.height = density * (boss ? 204 : entry.kind === C.K_REVENANT ? 142 : 114);
  move.replaceChildren(...takes(entry).map(a => new Option(a.name)));
  select();
}

function play(on: boolean): void {
  playing = on;
  button('play').textContent = playing ? 'Pause' : 'Play';
}
function seek(i: number): void {
  play(false);
  frame = (i + take.length) % take.length;
  show();
}

function exportTake(png: boolean): void {
  const columns = 8;
  const file = (entry.name + '-' + take.name).toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const { width, height } = cel;
  const link = document.createElement('a');
  link.download = file + (png ? '.png' : '.json');
  const custom = strip(take);
  if (png && custom) {
    link.href = custom.url;
  } else if (png) {
    const [atlas, dest] = makeCanvas(columns * width, Math.ceil(take.length / columns) * height);
    for (let i = 0; i < take.length; i++) {
      paint(i, false);
      dest.drawImage(cel, i % columns * width, Math.floor(i / columns) * height);
    }
    link.href = atlas.toDataURL();
  } else {
    const action = take.state === C.ST_ATTACK ? 'attack' : take.name.toLowerCase().replaceAll(' ', '-');
    const data = { sheet: { width, height, pivotX: pivotX*density, pivotY: pivotY*density, density: custom ? 1 : density, ...custom?.sheet, file },
      kind: entry.kind, sub: entry.sub, action, combo: action === 'attack' ? take.combo : 0, hit: take.hit,
      frames: custom?.frames ?? Array.from({ length: take.length }, (_, i) => [i, 1]) };
    link.href = 'data:application/json,' + encodeURIComponent(JSON.stringify(data));
  }
  link.click();
}

who.onchange = choose;
move.onchange = select;
button('play').onclick = () => play(!playing);
button('prev').onclick = () => seek(Math.floor(frame) - 1);
button('next').onclick = () => seek(Math.floor(frame) + 1);
button('hit').onclick = () => seek(take.hit ?? 0);
button('flip').onclick = () => { mirror = !mirror; button('flip').setAttribute('aria-pressed', String(mirror)); show(); };
button('ghost').onclick = () => { ghosts = !ghosts; button('ghost').setAttribute('aria-pressed', String(ghosts)); show(); };
button('png').onclick = () => exportTake(true);
button('json').onclick = () => exportTake(false);
scrub.oninput = () => seek(Number(scrub.value));
window.onkeydown = e => {
  if (e.target instanceof HTMLSelectElement || e.target instanceof HTMLInputElement) return;
  if (e.key === ' ' && e.target instanceof HTMLButtonElement) return;
  if (e.key === ' ') play(!playing);
  else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') seek(Math.floor(frame) + (e.key === 'ArrowLeft' ? -1 : 1));
  else return;
  e.preventDefault();
};
let previous = performance.now();
function animate(now: number): void {
  if (playing) {
    // The first rAF timestamp can precede script initialization. Negative
    // frames would send a playable character into a foe-only windup.
    const next = (frame + Math.max(0, now - previous) / C.TICK_MS * Number(speed.value)) % take.length;
    const changed = Math.floor(next) !== Math.floor(frame);
    frame = next;
    if (changed) show();
  }
  previous = now;
  requestAnimationFrame(animate);
}
connectStrip(() => take, show);
play(playing);
spritesReady.then(() => {
  choose();
  previous = performance.now();
  requestAnimationFrame(animate);
});
