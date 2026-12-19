import { foundry, cottage, watchtower, sentinel } from './landmarks.ts';
import { GROUND_TOP, VIEW_W } from '../shared/constants.ts';

type Brush = CanvasRenderingContext2D;
const ink = '#190f23';
const iron = '#523249';
const rust = '#903e39';
const glint = '#d37545';

function box(g: Brush, c: string, x: number, y: number, w = 1, h = 1): void {
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
}

function chain(g: Brush, x: number, y: number, links: number): void {
  for (let i = 0; i < links; i++) {
    const top = y + i * 6;
    box(g, ink, x - 1, top, 4, 5);
    box(g, iron, x, top + 1, 2, 3);
    box(g, glint, x + 2, top + 1, 1, 2);
    box(g, ink, x, top + 4, 2, 3);
  }
}

function winch(g: Brush): void {
  for (let i = 0; i < 36; i++) {
    box(g, ink, 5 + i, -43 - i, 8, 7);
    box(g, '#8e3b38', 12 + i, -38 - i, 2, 1);
  }
  box(g, ink, -6, -88, 16, 88);
  box(g, '#462137', -4, -86, 6, 86);
  box(g, '#874339', 8, -82, 2, 82);
  box(g, ink, -15, -81, 80, 10);
  box(g, '#843335', -14, -80, 78, 3);
  box(g, glint, -11, -81, 66);
  for (const y of [-69, -62, -24, -16, -6]) {
    box(g, ink, -9, y, 22, 6);
    box(g, iron, -8, y, 20, 2);
    box(g, rust, 7, y + 1, 2, 2);
  }
  for (const x of [1, 52]) {
    for (let i = -10; i <= 10; i++) {
      const w = Math.round(Math.sqrt(106 - i * i));
      box(g, ink, x - w, i - 76, 2 * w);
      if (w > 2) box(g, rust, x - w + 2, i - 76, 2 * w - 4);
      if (w > 4) box(g, '#30172c', x - w + 3, i - 76, 2 * w - 6);
    }
    box(g, rust, x - 1, -84, 2, 16);
    box(g, rust, x - 8, -77, 16, 2);
    box(g, '#bd6038', x - 3, -79, 6, 6);
    box(g, ink, x - 2, -78, 4, 4);
  }
  chain(g, 58, -69, 4);
  for (let i = 0; i < 12; i++) {
    for (const d of [-1, 1]) box(g, ink, 57 + d * i, -46 + i, 3, 3);
  }
  for (let i = 0; i < 19; i++) {
    const w = 15 - (i >> 2);
    box(g, ink, 58 - w, -35 + i, w * 2);
    box(g, '#70303a', 60 - w, -35 + i, w * 2 - 4);
    box(g, '#381a2e', 60 - w, -35 + i, w - 2);
  }
  box(g, '#f14d1b', 42, -36, 32, 4);
  box(g, '#ffbe50', 43, -36, 30, 2);
  box(g, '#431931', 40, -32, 36, 4);
  box(g, '#ad4b2a', 41, -32, 34, 1);
  for (const x of [44, 49, 60, 67, 69]) {
    box(g, '#cf3f1e', x, -35, 2, x % 9 + 3);
    box(g, '#ffac28', x, -35, 1, x % 7 + 1);
  }
}

function fungus(g: Brush, x: number, h: number, r: number): void {
  box(g, '#163b3b', x - 4, -h, 8, h);
  box(g, '#32726a', x, -h, 3, h);
  for (let i = -r; i <= r; i++) {
    const height = Math.round(Math.sqrt(r * r - i * i) * 0.62);
    box(g, '#17403b', x + i, -h - height, 1, height + 5);
    box(g, i > 0 ? '#3d8d62' : '#2d7356', x + i, -h - height, 1, height + 1);
    box(g, '#7aba6e', x + i, -h - height, 1, 2);
    box(g, i % 3 ? '#80e7ae' : '#56be94', x + i, -h + 2, 1, 2);
  }
  for (const p of [-6, 0, 7]) box(g, '#d4f798', x + p, -h - (p ? 3 : 6), p ? 2 : 4, 2);
}

function standard(g: Brush, palace: boolean): void {
  const edge = palace ? '#d88a2b' : '#8298c2';
  const base = palace ? '#881d36' : '#243873';
  const light = palace ? '#bb2e32' : '#385292';
  box(g, ink, -2, -76, 4, 76);
  box(g, edge, 0, -76, 1, 70);
  box(g, ink, -19, -64, 38, 4);
  box(g, edge, -17, -64, 34);
  box(g, edge, -2, -74, 5, 6);
  for (let i = -13; i <= 13; i++) {
    const h = 45 - Math.abs(i) - (!palace && i % 5 === 0 ? 5 : 0);
    box(g, Math.abs(i) === 13 ? edge : Math.abs(i) < 8 ? light : base, i, -60, 1, h);
    box(g, edge, i, -63 + h, 1, 2);
  }
  if (palace) {
    for (let i = 0; i < 8; i++) {
      box(g, edge, -i, -51 + i, 1, 4);
      box(g, edge, i, -51 + i, 1, 4);
    }
    box(g, edge, -7, -50, 2, 9);
    box(g, edge, 6, -50, 2, 9);
    box(g, edge, -6, -42, 13, 4);
    box(g, edge, -6, -37, 13);
  } else {
    for (let i = 0; i < 9; i++) {
      box(g, edge, 2 - i, -51 + i, 6, 2);
      box(g, edge, 1 - i, -43 + i, 5, 2);
    }
    box(g, edge, -6, -43, 12, 2);
  }
}

function camp(g: Brush): void {
  // A retired soldier's helm on the snowman.
  const blue = '#7596c9';
  for (let i = 0; i < 14; i++) {
    box(g, '#4b3341', -10 - i, -16 - i, 3, 3);
    box(g, '#4b3341', 10 + i, -16 - (i >> 1), 3, 3);
  }
  for (const [cy, r] of [[-8, 14], [-27, 10]]) {
    for (let i = -r; i <= r; i++) {
      const w = Math.floor(Math.sqrt(r * r - i * i));
      box(g, blue, -w, cy + i, w * 2);
      if (w > 3) box(g, '#e3f6ff', -w + 4, cy + i, w * 2 - 4);
    }
  }
  box(g, '#982642', -12, -20, 24, 5);
  box(g, '#c3413d', 8, -20, 16, 4);
  box(g, '#dd7431', 2, -27, 12, 2);
  for (const [x, y] of [[0, -11], [0, -6], [-3, -30], [5, -30]]) box(g, ink, x, y, 3, 3);
  box(g, '#22335b', -9, -38, 18, 7);
  box(g, '#3a4f7e', -6, -41, 12, 10);
  box(g, '#af7740', -11, -34, 22, 3);
  box(g, '#e2b664', 1, -41, 3, 10);
  box(g, '#efffff', -7, -42, 15, 2);
}

function wreckage(g: Brush, stage: number, r: () => number): void {
  for (let i = 0; i < 4; i++) {
    const x = i * 10;
    const h = 10 + Math.floor(r() * 18);
    g.save();
    g.translate(x, 0);
    g.rotate((r() - 0.5) * 1.15);
    box(g, ink, -2, -h, 5, h);
    box(g, '#646388', 0, -h, 2, h);
    box(g, ink, -6, -h - 3, 14, 4);
    box(g, '#bc8751', -5, -h - 3, 12, 2);
    box(g, '#503042', -1, -h - 10, 4, 7);
    box(g, '#d88d4a', -1, -h - 11, 4, 3);
    g.restore();
  }
  for (let i = 0; i < 17; i++) {
    const x = Math.floor(r() * 60) - 12;
    const h = Math.floor(r() * 7) + 2;
    box(g, ink, x, -h, 11, h);
    box(g, stage === 3 ? '#b7cdea' : iron, x - 1, -h, 10, 2);
    box(g, stage === 3 ? '#f5ffff' : '#916071', x + 1, -h, 6);
  }
}

export function paintRoadside(g: Brush, stage: number, r: () => number): number[] {
  const ladles: number[] = [];
  let index = 0;
  for (let x = 0; x < g.canvas.width; x += stage === 4 ? 420 : 408 + Math.round(68 * r()), index++) {
    g.save();
    g.translate(x, GROUND_TOP);
    if (stage === 0) {
      const kiln = index % 2 ? 195 : 211;
      const crane = index % 2 ? 335 : 42;
      g.translate(kiln, 0);
      foundry(g, r, index % 2 === 0);
      g.translate(crane - kiln, 0);
      winch(g);
      ladles.push(x + crane + 58);
      g.translate((index % 2 ? 22 : 356) - crane, 0);
    } else if (stage === 1 || stage === 3) {
      g.translate(index % 2 ? 158 : 270, 0);
      cottage(g, r, stage === 3);
      g.translate(index % 2 ? 148 : -179, 0);
      if (stage === 1) {
        fungus(g, 0, 25, 16);
        fungus(g, 22, 46, 22);
        fungus(g, 45, 16, 12);
      } else if (index % 2 === 0) camp(g);
      else wreckage(g, stage, r);
    } else if (stage === 2) {
      g.translate(200 + Math.floor(r() * 56), 0);
      watchtower(g, r);
      g.translate(index % 2 ? -92 : 87, 0);
      standard(g, false);
      g.translate(index % 2 ? 224 : -260, 0);
      wreckage(g, stage, r);
    } else {
      g.translate(164, 0);
      sentinel(g);
      g.translate(88, 0);
      standard(g, true);
      g.translate(73, 0);
      for (let j = 0; j < 65; j++) {
        const dx = Math.round(r() * 76);
        const h = Math.round(r() * (21 - Math.abs(dx - 38) / 2));
        box(g, '#823729', dx, -h, 6, h);
        box(g, '#c4652c', dx, -h, 5, 2);
        box(g, '#f5af3e', dx, -h, 4);
      }
    }
    if (stage === 0) {
      // A low stack of pig iron leaves the skyline open behind the works.
      for (let i = 0; i < 16; i++) {
        const col = i % 6;
        const row = Math.floor(i / 6);
        const dx = col * 15 + row * 7;
        const dy = -6 * (row + 1);
        box(g, ink, dx, dy, 16, 6);
        box(g, iron, dx + 2, dy + 1, 13, 4);
        box(g, '#75343d', dx + 2, dy + 2, 8, 3);
        box(g, col % 2 ? '#f28435' : '#b14b27', dx + 2, dy, 10);
      }
    }
    g.restore();
  }
  return ladles;
}

export function slag(g: Brush, cam: number, frame: number, positions: number[]): void {
  for (const worldX of positions) {
    const x = worldX - cam;
    if (x < -40 || x > VIEW_W + 40) continue;
    for (let i = 0; i < 5; i++) {
      const t = (frame + i * 17) % 46;
      if (t > 26) continue;
      const dx = (i * 13 % 25) - 12;
      box(g, '#ff6f1a', x + dx, GROUND_TOP - 31 + Math.floor(t * t / 24), 2, 4);
      box(g, '#ffcf58', x + dx, GROUND_TOP - 29 + Math.floor(t * t / 24), 1, 2);
    }
    box(g, '#903225', x - 17, GROUND_TOP - 4, 34, 4);
    box(g, '#ff752b', x - 14, GROUND_TOP - 4, 28, 2);
    box(g, '#ffd354', x - 7, GROUND_TOP - 4, 14 + (frame % 3), 1);
  }
}
