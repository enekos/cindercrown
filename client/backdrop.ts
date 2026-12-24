import * as C from '../shared/constants.ts';
import { DETAIL, fork, jets, sceneryLayer } from '@cindercrown/sprites';
import { makeCanvas, mulberry } from '@cindercrown/sprites/pixels';
import { paintTerrain } from './terrain.ts';
import { MARGIN } from './camera.ts';
import { district, districtReady } from './districts.ts';
import { paintRoadside } from './roadside.ts';
import { loaded, sceneImage } from './gallery.ts';

/** Procedural scenery: every stage is painted once into parallax layers, then animated with weather and light. */

export interface Backdrop {
  sky: HTMLCanvasElement;
  far: HTMLCanvasElement;
  mid: HTMLCanvasElement;
  near: HTMLCanvasElement;
  ground: HTMLCanvasElement;
  fore: HTMLCanvasElement;
  ladles: number[];
}
export const FAR = 0.15;
export const MID = 0.4;
export const NEAR = 0.75;
export const FORE = 1.35;
const HORIZON = C.GROUND_TOP;

type Ctx = CanvasRenderingContext2D;

function gradient(ctx: Ctx, h: number, stops: [number, string][]): void {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  for (const [at, color] of stops) g.addColorStop(at, color);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, ctx.canvas.width, h);
}

/** A jagged silhouette band; `cap` paints a lighter top edge (snow, moonlight). */
function ridge(ctx: Ctx, r: () => number, base: number, amp: number, stepW: number, color: string, cap = '', rough = 0.5): void {
  let y = base - r() * amp;
  ctx.fillStyle = color;
  for (let x = 0; x < ctx.canvas.width; x += stepW) {
    const next = Math.max(base - amp, Math.min(base, y + (r() - 0.5) * amp * rough));
    for (let i = 0; i < stepW; i++) {
      const top = Math.round(y + (next - y) * i / stepW + Math.sin(x + i) * 1.2);
      ctx.fillStyle = color;
      ctx.fillRect(x + i, top, 1, ctx.canvas.height - top);
      if (cap) {
        ctx.fillStyle = cap;
        ctx.fillRect(x + i, top, 1, 3);
      }
    }
    y = next;
  }
}

function peaks(ctx: Ctx, r: () => number, base: number, minH: number, maxH: number, gap: number, color: string, cap: string): void {
  for (let x = -40; x < ctx.canvas.width; x += gap * (0.6 + r() * 0.8)) {
    const h = minH + r() * (maxH - minH);
    const w = h * (0.7 + r() * 0.5);
    for (let i = 0; i < h; i += 2) {
      const half = (w / 2) * (i / h) * (1 + Math.sin(i / 6 + x) * 0.09);
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(x - half), Math.round(base - h + i), Math.round(half * 2) + 1, 2);
      ctx.fillStyle = '#0a0a243d';
      const spine = Math.round(x + Math.sin(i / 7) * half / 4);
      ctx.fillRect(spine, Math.round(base - h + i), Math.round(x + half - spine), 2);
      if (cap && i < h * 0.32) {
        ctx.fillStyle = cap;
        ctx.fillRect(Math.round(x - half), Math.round(base - h + i), Math.round(half * (1.4 + Math.sin(i / 6) * 0.3)) + 1, 2);
      }
    }
  }
}

function deadTree(ctx: Ctx, r: () => number, x: number, base: number, h: number, color: string): void {
  ctx.fillStyle = color;
  const trunk = (i: number) => Math.round(x + Math.sin(i / 9) * 2 + i * 0.08);
  for (let i = 0; i < h; i++) ctx.fillRect(trunk(i), base - i, Math.ceil(5 - 4 * i / h), 1);
  for (let k = 0; k < 6; k++) {
    const start = Math.round(h * (0.25 + 0.11 * k));
    const len = Math.floor(11 + r() * 14);
    const dir = k % 2 ? 1 : -1;
    for (let i = 0; i < len; i++) {
      const y = Math.round(base - start - i * (i < 9 ? 0.5 : 1) + Math.sin(i * 0.3));
      const bx = trunk(start) + 1 + dir * (i - Math.max(0, i - 13) * 0.5);
      const bend = i === 9 ? 5 : 0;
      ctx.fillRect(Math.round(bx), y, i < len / 2 ? 3 : 1, 2 + bend);
      if (i === 6 || i === 13) ctx.fillRect(Math.round(bx), y - 6, 1, 7);
    }
  }
}

function pine(ctx: Ctx, r: () => number, x: number, base: number, h: number, color: string, snow: string): void {
  ctx.fillStyle = '#1a1420';
  ctx.fillRect(x - 1, base - 8, 3, 8);
  const tiers = 4 + Math.floor(r() * 2);
  for (let t = 0; t < tiers; t++) {
    const w = 8 + (t * h) / tiers / 2.2;
    const y = base - h + (t * (h - 8)) / tiers;
    for (let i = 0; i < 10; i += 2) {
      const half = (w / 2) * ((i + 2) / 10);
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(x - half), Math.round(y + i), Math.round(half * 2) + 1, 2);
      if (snow && i < 4) {
        ctx.fillStyle = snow;
        ctx.fillRect(Math.round(x - half), Math.round(y + i), Math.round(half * 1.3) + 1, 2);
      }
    }
  }
}

function mangrove(ctx: Ctx, r: () => number, x: number, base: number, h: number, color: string): void {
  ctx.fillStyle = color;
  const w = 7 + r() * 6;
  ctx.fillRect(x, base - h, w, h);
  for (let k = 0; k < 4; k++) {
    const off = (k - 1.5) * 7;
    ctx.fillRect(x + w / 2 + off, base - 16 + Math.abs(off) * 0.6, 3, 16);
  }
  // canopy and hanging moss
  const cw = 50 + r() * 50;
  for (let i = 0; i < 9; i++) {
    const bw = cw * (0.4 + r() * 0.6);
    ctx.fillRect(x + w / 2 - bw / 2 + (r() - 0.5) * 20, base - h - 6 + i * 3 - r() * 6, bw, 6);
  }
  for (let i = 0; i < 7; i++) {
    const mx = x + w / 2 - cw / 2 + r() * cw;
    ctx.fillRect(mx, base - h + 8, 1, 8 + r() * 26);
  }
}

export function buildBackdrop(stage: number): Backdrop {
  const def = C.STAGES[stage];
  const r = mulberry(1000 + stage * 77);
  const [sky, sk] = makeCanvas(C.VIEW_W, HORIZON);
  const [far, fa] = makeCanvas(def.len * FAR + C.VIEW_W, HORIZON);
  const [mid, mi] = makeCanvas(def.len * MID + C.VIEW_W, HORIZON);
  const [near, ne] = makeCanvas(def.len * NEAR + C.VIEW_W, HORIZON);
  const [, gr] = makeCanvas(def.len + 2*MARGIN, C.VIEW_H - HORIZON);
  const [fore, fo] = makeCanvas(def.len * FORE + C.VIEW_W, C.VIEW_H);

  // The blocky silhouettes stand in for the painted vista and buildings.
  // Never show the two together.
  if (districtReady() && loaded(sceneImage('horizon-'+stage))) {
    const ground = paintTerrain(gr, stage);
    return { sky, far, mid, ground, fore, ...paintRoadside(ne,stage,r) };
  }
  if (stage === 0) {
    // Kilnroad Outskirts: a burnt dusk over potters' chimneys.
    gradient(sk, HORIZON, [[0, '#1a1230'], [0.4, '#5a2448'], [0.72, '#c94f2e'], [0.9, '#f09a4c'], [1, '#ffd08a']]);
    for (let i = 0; i < 50; i++) { sk.fillStyle = `rgba(255,230,210,${0.2 + r() * 0.5})`; sk.fillRect(r() * C.VIEW_W, r() * 62, 1, 1); }
    const sun = sk.createRadialGradient(350, 96, 16, 350, 96, 137);
    sun.addColorStop(0, '#ffb737'); sun.addColorStop(0.5, '#ff602c77'); sun.addColorStop(1, '#ff454500');
    sk.fillStyle = sun; sk.fillRect(0, 0, C.VIEW_W, HORIZON);
    sk.fillStyle = '#ffcb68'; sk.beginPath(); sk.arc(350, 96, 27, 0, 7); sk.fill();
    sk.fillStyle = '#fff3c4'; sk.beginPath(); sk.arc(350, 96, 24, 0, 7); sk.fill();
    for (let i = 0; i < 36; i++) {
      const x = Math.floor(r() * 520) - 60;
      const y = Math.floor(r() * 90) + 18;
      const width = Math.floor(r() * 53) + 35;
      sk.fillStyle = '#4d1f4238';
      for (let j = 0; j < width; j++) {
        const h = Math.sin(Math.PI * j / width) * (5 + 2 * Math.sin(j * 0.26) + Math.cos(j * 0.47));
        sk.fillRect(x + j, y, 1, -Math.round(h));
      }
      sk.fillStyle = '#ff826433'; sk.fillRect(x, y, width, 1);
    }
    for (let i = 0; i < 6; i++) { sk.fillStyle = 'rgba(120,40,60,0.35)'; sk.fillRect(280 + r() * 150, 87 + i * 6, 40 + r() * 70, 2); }
    ridge(fa, r, HORIZON - 8, 53, 14, '#742844');
    ridge(fa, r, HORIZON - 4, 38, 9, '#4a1f40');
    for (let x = 60; x < far.width; x += 100 + r() * 90) {
      x = Math.round(x);
      const h = Math.round(44 + r() * 46);
      fa.fillStyle = '#2e1634';
      fa.fillRect(x, HORIZON - h, 12, h);
      fa.fillRect(x - 3, HORIZON - h, 18, 4);
      fa.fillRect(x - 8, HORIZON - 16, 28, 16);
      fa.fillStyle = '#4a1e3e'; fa.fillRect(x + 7, HORIZON - h + 4, 4, h - 20);
      for (let i = 8; i < h - 16; i += 9) {
        fa.fillStyle = '#190f25'; fa.fillRect(x - 1, HORIZON - h + i, 14, 2);
        fa.fillStyle = '#753453'; fa.fillRect(x + 6, HORIZON - h + i, 7, 1);
        fa.fillStyle = '#ef7946'; fa.fillRect(x + 2, HORIZON - h + i + 3, 1, 3);
      }
      fa.fillStyle = '#ffb347'; fa.fillRect(x + 2, HORIZON - h - 2, 8, 2);
      fa.fillStyle = '#ff7a2a'; fa.fillRect(x - 2, HORIZON - 9, 5, 5);
      fa.fillStyle = 'rgba(36,18,40,0.55)';
      for (let k = 0; k < 27; k++) {
        const sx = Math.round(x + 2 + k * 1.9 + Math.sin(k / 3) * 4);
        fa.fillStyle = `rgba(46,16,48,${0.46 - k * 0.016})`;
        fa.fillRect(sx, HORIZON - h - 4 - k * 2, 8 + Math.floor(k * 1.12), 2);
      }
    }
    for (let x = 20; x < mid.width; x += 70 + r() * 120) deadTree(mi, r, x, HORIZON, 44 + r() * 40, '#241228');
    for (let x = 140; x < mid.width; x += 260 + r() * 160) {
      // kiln hut with a glowing mouth
      mi.fillStyle = '#2c1830'; mi.fillRect(x, HORIZON - 34, 46, 34);
      for (let i = 0; i < 12; i += 2) mi.fillRect(x + i, HORIZON - 34 - i, 46 - i * 2, 2);
      mi.fillStyle = '#532037'; mi.fillRect(x + 2, HORIZON - 35, 42, 3);
      mi.fillStyle = '#1c1027'; mi.fillRect(x + 5, HORIZON - 29, 36, 2);
      for (let j = 0; j < 5; j++) {
        mi.fillStyle = '#d34a2b'; mi.fillRect(x + 10 + j * 6, HORIZON - 25, 2, 4);
      }
      mi.fillStyle = '#aa3427'; mi.fillRect(x + 13, HORIZON - 14, 20, 14);
      mi.fillStyle = '#ff8a2a'; mi.fillRect(x + 16, HORIZON - 17, 14, 17);
      mi.fillStyle = '#ffd24a'; mi.fillRect(x + 19, HORIZON - 9, 8, 9);
    }
    for (let x = 0; x < near.width; x += 30) { ne.fillStyle = '#1c0e20'; ne.fillRect(x, HORIZON - 15, 3, 15); ne.fillRect(x, HORIZON - 11, 30, 2); ne.fillRect(x, HORIZON - 5, 30, 1); }
    for (let x = 80; x < near.width; x += 300 + r() * 200) {
      // abandoned cart
      ne.fillStyle = '#1c0e20'; ne.fillRect(x, HORIZON - 20, 40, 10); ne.fillRect(x + 36, HORIZON - 26, 3, 16); ne.fillRect(x - 12, HORIZON - 14, 14, 2);
      ne.beginPath(); ne.arc(x + 10, HORIZON - 6, 7, 0, 7); ne.fill();
      ne.beginPath(); ne.arc(x + 30, HORIZON - 6, 7, 0, 7); ne.fill();
    }
    for (let x = 0; x < near.width; x += 5 + r() * 9) { ne.fillStyle = '#2a1626'; ne.fillRect(x, HORIZON - 2 - r() * 5, 1, 7); }
    for (let x = 100; x < fore.width; x += 330 + r() * 260) {
      fo.fillStyle = '#12080f';
      fo.fillRect(x, C.VIEW_H - 26, 46, 26); fo.fillRect(x + 6, C.VIEW_H - 34, 26, 10);
      for (let k = 0; k < 9; k++) fo.fillRect(x - 14 + k * 9, C.VIEW_H - 8 - r() * 14, 2, 22);
    }
  } else if (stage === 1) {
    // Mirefen Hollow: a drowned wood under a swollen moon.
    gradient(sk, HORIZON, [[0, '#06141a'], [0.5, '#0f3136'], [0.85, '#1f5a50'], [1, '#3d7a5c']]);
    for (let i = 0; i < 40; i++) { sk.fillStyle = `rgba(200,255,220,${0.2 + r() * 0.4})`; sk.fillRect(r() * C.VIEW_W, r() * 70, 1, 1); }
    sk.fillStyle = 'rgba(190,255,210,0.18)'; sk.beginPath(); sk.arc(130, 70, 44, 0, 7); sk.fill();
    sk.fillStyle = '#d8ffd8'; sk.beginPath(); sk.arc(130, 70, 30, 0, 7); sk.fill();
    sk.fillStyle = '#b4e8c0'; sk.beginPath(); sk.arc(122, 62, 6, 0, 7); sk.fill(); sk.beginPath(); sk.arc(140, 80, 4, 0, 7); sk.fill();
    ridge(fa, r, HORIZON, 70, 12, '#0e3034', '', 0.9);
    for (let x = 20; x < far.width; x += 60 + r() * 60) mangrove(fa, r, x, HORIZON, 90 + r() * 50, '#0b272b');
    for (let x = 10; x < mid.width; x += 90 + r() * 110) mangrove(mi, r, x, HORIZON, 100 + r() * 60, '#071a1c');
    for (let x = 0; x < mid.width; x += 40 + r() * 80) {
      // glowing caps on the roots
      mi.fillStyle = '#7dffb0'; mi.fillRect(x, HORIZON - 7, 5, 2);
      mi.fillStyle = '#c8ffe0'; mi.fillRect(x + 1, HORIZON - 8, 3, 1);
      mi.fillStyle = '#2a6a50'; mi.fillRect(x + 2, HORIZON - 5, 1, 5);
    }
    for (let x = 0; x < near.width; x += 3 + r() * 7) {
      const h = 8 + r() * 22;
      ne.fillStyle = r() < 0.5 ? '#04100f' : '#082018';
      ne.fillRect(x, HORIZON - h, 1, h);
      if (r() < 0.2) { ne.fillStyle = '#3a2a18'; ne.fillRect(x - 1, HORIZON - h - 5, 3, 6); }
    }
    for (let x = 60; x < fore.width; x += 240 + r() * 240) {
      fo.fillStyle = '#020a08';
      for (let k = 0; k < 16; k++) { const h = 20 + r() * 50; fo.fillRect(x + k * 5 + r() * 3, C.VIEW_H - h, 2, h); if (r() < 0.3) fo.fillRect(x + k * 5 - 1, C.VIEW_H - h - 6, 4, 8); }
    }
  } else if (stage === 2) {
    // The Sundered Span: a broken causeway in a storm.
    gradient(sk, HORIZON, [[0, '#05070f'], [0.55, '#141e38'], [1, '#34466c']]);
    for (let i = 0; i < 9; i++) { sk.fillStyle = `rgba(${40 + i * 6},${52 + i * 6},${84 + i * 6},0.5)`; sk.fillRect(r() * C.VIEW_W - 60, 8 + i * 13, 160 + r() * 200, 9 + r() * 8); }
    sk.fillStyle = '#dfe8ff'; sk.beginPath(); sk.arc(92, 46, 14, 0, 7); sk.fill();
    sk.fillStyle = '#0d1326'; sk.beginPath(); sk.arc(98, 42, 13, 0, 7); sk.fill();
    peaks(fa, r, HORIZON, 60, 140, 70, '#111a32', '#22304f');
    ridge(fa, r, HORIZON, 40, 8, '#0c1226');
    for (let x = 40; x < mid.width; x += 200) {
      mi.fillStyle = '#0b1020';
      mi.fillRect(x, HORIZON - 136, 24, 136); mi.fillRect(x - 6, HORIZON - 140, 36, 6); mi.fillRect(x - 3, HORIZON - 74, 30, 4);
      mi.fillRect(x + 4, HORIZON - 150, 4, 12); mi.fillRect(x + 16, HORIZON - 150, 4, 12);
      mi.fillStyle = '#1b2644'; mi.fillRect(x + 3, HORIZON - 130, 3, 124);
      mi.fillStyle = '#ffd98a'; mi.fillRect(x + 9, HORIZON - 110, 4, 6);
      mi.fillStyle = '#0b1020';
      for (let k = 0; k < 21; k++) { const t = k / 20; mi.fillRect(x + 24 + t * 176, HORIZON - 132 + Math.sin(t * Math.PI) * 62, 9, 2); }
      for (let k = 1; k < 8; k++) { const t = k / 8; mi.fillRect(x + 24 + t * 176, HORIZON - 132 + Math.sin(t * Math.PI) * 62, 1, 132 - Math.sin(t * Math.PI) * 62); }
    }
    for (let x = 0; x < near.width; x += 44) {
      ne.fillStyle = '#080c18'; ne.fillRect(x, HORIZON - 20, 6, 20); ne.fillRect(x - 2, HORIZON - 22, 10, 3);
      if (r() < 0.8) { ne.fillRect(x + 6, HORIZON - 15, 38, 2); ne.fillRect(x + 6, HORIZON - 7, 38, 2); }
      else { ne.fillRect(x + 6, HORIZON - 15, 14, 2); ne.fillRect(x + 20, HORIZON - 12, 8, 2); }
    }
    for (let x = 200; x < fore.width; x += 520 + r() * 200) {
      fo.fillStyle = '#04060c'; fo.fillRect(x, 0, 14, C.VIEW_H); fo.fillRect(x - 5, C.VIEW_H - 22, 24, 22);
      fo.fillStyle = '#0c1220'; fo.fillRect(x + 2, 0, 2, C.VIEW_H);
    }
  } else if (stage === 3) {
    // Frostspine Pass: snowfields under an aurora.
    gradient(sk, HORIZON, [[0, '#060818'], [0.5, '#141a40'], [0.85, '#2a3466'], [1, '#56609a']]);
    for (let i = 0; i < 110; i++) { sk.fillStyle = `rgba(230,240,255,${0.25 + r() * 0.7})`; sk.fillRect(r() * C.VIEW_W, r() * 120, 1, 1); }
    peaks(fa, r, HORIZON, 90, 160, 60, '#1c2450', '#c8d8f8');
    peaks(fa, r, HORIZON, 40, 90, 44, '#141a3c', '#9fb4e0');
    ridge(mi, r, HORIZON, 30, 10, '#dfe8fa', '#ffffff', 0.4);
    for (let x = 10; x < mid.width; x += 26 + r() * 60) pine(mi, r, x, HORIZON - r() * 8, 46 + r() * 44, '#10203a', '#e8f0ff');
    ridge(ne, r, HORIZON, 14, 12, '#eef4ff', '', 0.5);
    for (let x = 30; x < near.width; x += 120 + r() * 160) {
      // standing stones with rune light
      ne.fillStyle = '#2a3050'; ne.fillRect(x, HORIZON - 34, 10, 34); ne.fillRect(x + 2, HORIZON - 38, 6, 4);
      ne.fillStyle = '#ffffff'; ne.fillRect(x, HORIZON - 38, 8, 2);
      ne.fillStyle = '#7fe8ff'; ne.fillRect(x + 4, HORIZON - 26, 2, 6); ne.fillRect(x + 3, HORIZON - 16, 4, 2);
    }
    for (let x = 120; x < fore.width; x += 300 + r() * 280) {
      fo.fillStyle = '#eef4ff'; fo.beginPath(); fo.ellipse(x, C.VIEW_H + 4, 60 + r() * 40, 16 + r() * 8, 0, 0, 7); fo.fill();
      fo.fillStyle = '#0a1226'; pine(fo, r, x + 30, C.VIEW_H + 14, 46 + r() * 16, '#081020', '#dfe8fa');
    }
  } else if (stage>=C.DUNES) {
    const [sky,light,back,hill] = [
      ['#1498ca','#ffe7a9','#c2734a','#943e36'],
      ['#100934','#287a95','#132e57','#1a1434'],
      ['#9053ad','#ffd9ad','#bd6392','#572d58'],
    ][stage-C.DUNES];
    gradient(sk,HORIZON,[[0,sky],[1,light]]);
    peaks(fa,r,134,35,75,35,back,light);
    ridge(mi,r,145,12,8,hill);
  } else if (stage===C.QUAY || stage===C.OBSERVATORY) {
    const port=stage===C.QUAY;
    gradient(sk,HORIZON,port
      ? [[0,'#4772a9'],[.7,'#ffb070'],[.71,'#37a4ae'],[1,'#184e67']]
      : [[0,'#261e66'],[.8,'#ca84ba'],[1,'#4a376e']]);
    peaks(fa,r,128,20,66,34,port?'#965467':'#52447e',port?'#ffa67f':'#e5b7cd');
    if (!port) ridge(mi,r,141,16,8,'#392c5b');
  } else {
    // Hall of the Cinder Crown: a throne hall lit by its own ruin.
    gradient(sk, HORIZON, [[0, '#0a050c'], [1, '#24121e']]);
    for (let y = 8; y < HORIZON; y += 12) {
      sk.fillStyle = 'rgba(0,0,0,0.3)'; sk.fillRect(0, y, C.VIEW_W, 1);
      for (let x = (y / 12) & 1 ? 0 : 14; x < C.VIEW_W; x += 28) sk.fillRect(x, y - 11, 1, 11);
    }
    for (let x = 50; x < far.width; x += 120) {
      const g = fa.createLinearGradient(0, 30, 0, 130);
      g.addColorStop(0, '#ffc45a'); g.addColorStop(0.5, '#e8662a'); g.addColorStop(1, '#7a1a14');
      fa.fillStyle = g;
      fa.fillRect(x, 40, 28, 92);
      fa.beginPath(); fa.arc(x + 14, 40, 14, Math.PI, 0); fa.fill();
      fa.fillStyle = '#24121e';
      fa.fillRect(x + 13, 26, 2, 106); fa.fillRect(x, 70, 28, 2); fa.fillRect(x, 100, 28, 2);
      fa.fillRect(x + 6, 40, 1, 92); fa.fillRect(x + 21, 40, 1, 92);
      fa.fillStyle = '#3a1c2c'; fa.fillRect(x - 4, 132, 36, 5);
    }
    for (let x = 0; x < mid.width; x += 160) {
      mi.fillStyle = '#2c1a2e'; mi.fillRect(x, 0, 28, HORIZON);
      mi.fillStyle = '#3e2644'; mi.fillRect(x + 4, 0, 5, HORIZON);
      mi.fillStyle = '#20121f'; mi.fillRect(x + 22, 0, 6, HORIZON);
      mi.fillStyle = '#1e1020'; mi.fillRect(x - 5, HORIZON - 12, 38, 12); mi.fillRect(x - 5, 0, 38, 9); mi.fillRect(x - 2, 9, 32, 4);
      const bx = x + 66;
      mi.fillStyle = '#7a1f2b'; mi.fillRect(bx, 10, 32, 86);
      mi.fillStyle = '#5a1520'; mi.fillRect(bx + 26, 10, 6, 86);
      mi.fillStyle = '#7a1f2b'; mi.beginPath(); mi.moveTo(bx, 96); mi.lineTo(bx + 16, 112); mi.lineTo(bx + 32, 96); mi.fill();
      mi.fillStyle = '#f2c14e';
      mi.fillRect(bx, 10, 32, 2); mi.fillRect(bx + 9, 48, 14, 4);
      mi.fillRect(bx + 9, 42, 2, 6); mi.fillRect(bx + 15, 39, 2, 9); mi.fillRect(bx + 21, 42, 2, 6);
      mi.fillStyle = '#ff7a2a'; mi.fillRect(bx + 15, 40, 2, 2);
    }
    for (let x = 90; x < near.width; x += 210) {
      // brazier stands (flames are drawn live)
      ne.fillStyle = '#160c16'; ne.fillRect(x + 4, HORIZON - 30, 4, 30); ne.fillRect(x - 4, HORIZON - 4, 20, 4);
      ne.fillStyle = '#3a2440'; ne.fillRect(x - 5, HORIZON - 36, 22, 6);
      ne.fillStyle = '#f2c14e'; ne.fillRect(x - 5, HORIZON - 36, 22, 1);
    }
    for (let x = 260; x < fore.width; x += 560) {
      fo.fillStyle = '#080408'; fo.fillRect(x, 0, 30, C.VIEW_H);
      fo.fillStyle = '#140a14'; fo.fillRect(x + 6, 0, 6, C.VIEW_H);
      fo.fillStyle = '#080408'; fo.fillRect(x - 8, C.VIEW_H - 16, 46, 16); fo.fillRect(x - 8, 0, 46, 12);
    }
  }

  const ground = paintTerrain(gr, stage);
  if (districtReady()) ne.clearRect(0,0,near.width,near.height);
  const roadside=paintRoadside(ne,stage,r);
  return { sky, far, mid:sceneryLayer(mi), ground, fore, ...roadside };
}

interface Mote { x: number; y: number; v: number; p: number }

/** Live scenery: clouds, aurora, lightning, rain, snow, embers, fireflies, fog and brazier fire. */
export class Ambience {
  private motes: Mote[] = [];
  private bolt = 0;
  private boltX = 0;
  private lastCam = 0;
  private glows = new Map<string, HTMLCanvasElement>();
  private vignette: HTMLCanvasElement;

  constructor() {
    const r = mulberry(7);
    for (let i = 0; i < 90; i++) this.motes.push({ x: r() * C.VIEW_W, y: r() * C.VIEW_H, v: 0.4 + r() * 0.8, p: r() * 7 });
    const [v, c] = makeCanvas(C.VIEW_W, C.VIEW_H);
    const g = c.createRadialGradient(C.VIEW_W / 2, C.VIEW_H / 2, 110, C.VIEW_W / 2, C.VIEW_H / 2, 300);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(14,4,26,0.36)');
    c.fillStyle = g;
    c.fillRect(0, 0, C.VIEW_W, C.VIEW_H);
    this.vignette = v;
  }

  /** Soft additive light. */
  glow(g: Ctx, x: number, y: number, radius: number, color: string, alpha = 1): void {
    const size = Math.max(4, Math.round(radius / 4) * 4);
    const key = `${color}|${size}`;
    let c = this.glows.get(key);
    if (!c) {
      const [canvas, ctx] = makeCanvas(size * 2, size * 2);
      const grad = ctx.createRadialGradient(size, size, 0, size, size, size);
      grad.addColorStop(0, color);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size * 2, size * 2);
      c = canvas;
      this.glows.set(key, c);
    }
    const prev = g.globalCompositeOperation;
    const prevAlpha = g.globalAlpha;
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = alpha;
    const smoothing=g.imageSmoothingEnabled;
    g.imageSmoothingEnabled=true;
    g.drawImage(c,x-size,y-size);
    g.imageSmoothingEnabled=smoothing;
    g.globalCompositeOperation = prev;
    g.globalAlpha = prevAlpha;
  }

  /** Drawn right after the static sky. */
  sky(g: Ctx, stage: number, frame: number): boolean {
    let flash = false;
    if (stage===0 || stage===2) {
      const wind=stage===2 ? .18 : .06;
      for(let i=0;i<5;i++) {
        const x=((frame*(wind+i*.02)+i*151)%(C.VIEW_W+200))-100;
        this.glow(g,x,32+i*12,60,stage===2?'#848de8':'#e68462',.062);
      }
    }
    if (stage===2) {
      if (this.bolt === 0 && Math.random() < 0.004) { this.bolt = 14; this.boltX = 40 + Math.random() * 400; }
      if (this.bolt > 0) {
        this.bolt--;
        if (this.bolt > 8) {
          flash = true;
          fork(g, 0, this.boltX, 0, this.boltX + 24 * Math.sin(this.boltX), 150, '#a9c4ff');
        }
      }
    } else if (stage === 3) {
      // aurora: stacked sine ribbons
      const prev = g.globalCompositeOperation;
      g.globalCompositeOperation = 'lighter';
      for (let band = 0; band < 3; band++) {
        for (let x = 0; x < C.VIEW_W; x += 3) {
          const y = 26 + band * 16 + Math.sin(x * 0.02 + frame * 0.008 + band * 2) * 12 + Math.sin(x * 0.05 - frame * 0.013) * 5;
          const h = 26 + Math.sin(x * 0.07 + frame * 0.02 + band) * 12;
          const a = 0.05 + 0.04 * Math.sin(x * 0.03 + frame * 0.01 + band * 1.7);
          g.fillStyle = band === 1 ? `rgba(120,255,200,${a})` : band === 0 ? `rgba(90,200,255,${a})` : `rgba(190,120,255,${a})`;
          g.fillRect(x, y, 3, h);
        }
      }
      g.globalCompositeOperation = prev;
    }
    if (stage===C.QUAY) {
      // Sunlit wavelets and a small flock crossing the harbour.
      g.fillStyle='#ffecb592';
      for(let i=0;i<36;i++) {
        const x=(i*173+frame*.12)%500-10;
        g.fillRect(x,136+(i*47)%19,3+2*Math.cos(frame*.07+i),.55);
      }
      g.strokeStyle='#372239';
      g.lineWidth=.85;
      for(let i=0;i<5;i++) {
        const x=(frame*.32+31*i)%540-30, y=54+Math.sin(i*9+frame*.02)*9+i*3;
        const wing=Math.cos(frame*.15+i)*2-1;
        g.beginPath(); g.moveTo(x-4,y+wing); g.lineTo(x,y); g.lineTo(x+4,y+wing); g.stroke();
      }
    }
    return flash;
  }

  /** Lights that belong to the scenery (drawn after the near layer, before the actors). */
  lights(g: Ctx, stage: number, frame: number, cam: number): void {
    if (stage === 4) {
      for (let x = 90; x < C.STAGES[4].len * NEAR + C.VIEW_W; x += 210) {
        const sx = x - Math.round(cam*NEAR*DETAIL)/DETAIL + 6;
        if (sx < -40 || sx > C.VIEW_W + 40) continue;
        const top = HORIZON - 36;
        g.save();
        g.translate(sx,top+3);
        g.scale(.56,.47);
        jets(g,frame*.65+x,true,true);
        g.restore();
        g.fillStyle='#ffbc59';
        g.fillRect(sx-11,top,22,1);
        g.fillStyle='#662c24';
        for(let i=-9;i<11;i+=3) g.fillRect(sx+i,top-2,1,6);
        this.glow(g, sx, top - 6, 39, 'rgba(255,140,50,0.5)', 0.62 + Math.sin(frame * 0.16 + x) * 0.09);
      }
      // window light shafts
      const prev = g.globalCompositeOperation;
      g.globalCompositeOperation = 'lighter';
      for (let x = 50; x < C.STAGES[4].len * FAR + C.VIEW_W; x += 120) {
        const sx = x - Math.round(cam * FAR);
        if (sx < -120 || sx > C.VIEW_W + 40) continue;
        g.fillStyle = 'rgba(255,150,70,0.05)';
        g.beginPath(); g.moveTo(sx, 40); g.lineTo(sx + 28, 40); g.lineTo(sx + 110, C.VIEW_H); g.lineTo(sx + 40, C.VIEW_H); g.fill();
      }
      g.globalCompositeOperation = prev;
    } else if (stage === 0) {
      this.glow(g,194-cam*FAR,56,62,'rgba(255,190,110,0.28)',1);
    } else if (stage === 1) {
      this.glow(g, 130, 70, 80, 'rgba(160,255,200,0.22)', 1);
      for (let i = 0; i < 6; i++) {
        const x = ((i * 173 - cam * MID) % (C.VIEW_W + 80) + C.VIEW_W + 80) % (C.VIEW_W + 80) - 40;
        this.glow(g, x, HORIZON - 6, 14, 'rgba(120,255,180,0.5)', 0.5 + Math.sin(frame * 0.05 + i) * 0.3);
      }
    }
  }

  /** Weather and atmosphere over the actors, then vignette and colour grade. */
  weather(g: Ctx, stage: number, frame: number, cam: number, foreLayer: HTMLCanvasElement): void {
    const drift = cam - this.lastCam;
    this.lastCam = cam;
    const wrap = (m: Mote): void => {
      if (m.x < -10) m.x += C.VIEW_W + 20;
      if (m.x > C.VIEW_W + 10) m.x -= C.VIEW_W + 20;
      if (m.y < -10) m.y += C.VIEW_H + 20;
      if (m.y > C.VIEW_H + 10) m.y -= C.VIEW_H + 20;
    };
    if (stage === 1) {
      // low fog
      for (let i = 0; i < 5; i++) {
        const x = ((frame * (0.12 + i * 0.05) - cam * 0.9 + i * 140) % (C.VIEW_W + 300) + C.VIEW_W + 300) % (C.VIEW_W + 300) - 150;
        g.save();
        g.translate(x+80,HORIZON+i*14);
        g.scale(1,.17);
        this.glow(g,0,0,112,'#a4edd0',.18);
        g.restore();
      }
    }
    g.save();
    g.imageSmoothingEnabled=true;
    const scroll=Math.round(cam*FORE*DETAIL)/DETAIL;
    if (districtReady()) {
      // Only the fringe passes in front of boots. Draw visible pieces at
      // native resolution instead of enlarging the distant silhouettes.
      g.globalAlpha=.43;
      const pieces=['cart','reeds','lumber','fir','brazier','anchor','telescope','urn','amethyst','roses'] as const;
      const spacing=[448,277,390,350,490,398,474,475,384,394][stage];
      for(let i=Math.floor(scroll/spacing);i*spacing<scroll+C.VIEW_W+60;i++) {
        const u=spacing*i+107-scroll;
        const h=[42,38,33,57,51,39,47,37,42,37][stage]+7*Math.sin(i*17);
        const w=[53,53,60,44,35,43,35,29,44,59][stage];
        g.save();
        g.translate(u,C.VIEW_H+11);
        if(i%2) g.scale(-1,1);
        if(stage===3) district(g,'drift',-70,-25,126,56);
        district(g,pieces[stage],-w/2,-h,w,h);
        g.restore();
      }
    } else {
      g.globalAlpha = stage === 2 || stage === 4 ? .16 : .52;
      g.drawImage(foreLayer,-scroll,0);
    }
    g.restore();
    for (let i = 0; i < this.motes.length; i++) {
      const m = this.motes[i];
      m.x -= drift * (0.6 + m.v * 0.5);
      if (stage === 2) {
        m.x -= 2.2; m.y += 7 + m.v * 3;
        wrap(m);
        g.lineWidth=.42+.31*m.v;
        g.strokeStyle='rgba(180,213,255,.48)';
        g.beginPath();g.moveTo(m.x,m.y);g.lineTo(m.x-2,m.y+6+2*m.v);g.stroke();
      } else if (stage === 3) {
        m.x += Math.sin(frame * 0.02 + m.p) * 0.5 - 0.4; m.y += 0.5 + m.v * 0.7;
        wrap(m);
        g.fillStyle = `rgba(255,255,255,${0.5 + m.v * 0.4})`;
        const flake = m.v > .9 ? 1 : 2/3;
        g.fillRect(Math.round(m.x*DETAIL)/DETAIL,Math.round(m.y*DETAIL)/DETAIL,flake,flake);
      } else if (stage === 1) {
        if (i > 34) continue;
        m.x += Math.sin(frame * 0.013 + m.p) * 0.4; m.y += Math.cos(frame * 0.017 + m.p * 2) * 0.3;
        wrap(m);
        const a = 0.5 + Math.sin(frame * 0.06 + m.p * 3) * 0.5;
        if (a > 0.25) {
          g.fillStyle = `rgba(210,255,150,${a})`;
          g.fillRect(m.x,m.y,.85,.85);
          this.glow(g, m.x, m.y, 8, 'rgba(180,255,120,0.6)', a * 0.6);
        }
      } else if (stage===C.ABBEY) {
        if (i>29) continue;
        m.x+=.38+Math.sin(m.p+frame*.038)*.35;
        m.y+=.21+m.v*.4;
        wrap(m);
        const angle=frame*.048+m.p;
        g.fillStyle=i%2 ? '#ff8cb4cd' : '#ffe4dfde';
        g.beginPath();
        g.ellipse(m.x,m.y,1.4+m.v,.3+Math.abs(Math.cos(angle)),angle,0,7);
        g.fill();
      } else if (stage===C.MINES) {
        if (i>30) continue;
        m.y-=.2*m.v; m.x+=Math.cos(frame*.022+m.p)*.2;
        wrap(m);
        this.glow(g,m.x,m.y,5,'#29ffef',.32+.25*Math.sin(frame*.044+m.p));
        g.fillStyle='#b9ffffad'; g.fillRect(m.x,m.y,.86,.86);
      } else if (stage===C.DUNES) {
        m.x+=1.3+m.v; m.y+=.16*Math.sin(frame*.024+m.p);
        wrap(m);
        g.fillStyle=i%3?'#ffc66477':'#ffeba488';
        g.fillRect(m.x,m.y,1+m.v*2,.55);
      } else if (stage===C.OBSERVATORY || stage===C.QUAY) {
        if (i>38) continue;
        m.x+=stage===C.QUAY ? .45 : -.06;
        m.y-=.1+m.v*.25;
        wrap(m);
        const light=.5+.5*Math.cos(frame*.052+i);
        g.fillStyle='rgba(255,235,174,'+light+')';
        g.fillRect(m.x,m.y,1,1);
        if (stage===C.OBSERVATORY && light>.83) {
          g.fillRect(m.x-1,m.y+.33,3,.33);
          g.fillRect(m.x+.33,m.y-1.6,.33,4);
          this.glow(g,m.x,m.y,7,'#ac91ff',.4*light);
        }
      } else {
        if (i > 44) continue;
        m.x += Math.sin(frame * 0.03 + m.p) * 0.3; m.y -= 0.3 + m.v * 0.5;
        wrap(m);
        g.fillStyle = `rgba(255,${150 + Math.round(m.v * 70)},60,${0.35 + m.v * 0.4})`;
        g.fillRect(m.x,m.y,.6,.7+m.v);
      }
    }
    const tint = ['rgba(255,120,40,0.05)', 'rgba(40,170,120,0.07)', 'rgba(60,90,170,0.1)', 'rgba(120,170,255,0.06)', 'rgba(255,80,30,0.06)','#ffbf7610','#8c67ff13','#ffc3610f','#279dff10','#f8859812'][stage];
    g.fillStyle = tint;
    g.fillRect(0, 0, C.VIEW_W, C.VIEW_H);
    g.drawImage(this.vignette, 0, 0);
  }
}
