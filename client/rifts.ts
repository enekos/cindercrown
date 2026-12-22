import { DEPTH, GROUND_TOP, STAGES, VIEW_W } from '../shared/constants.ts';
import { line, oval, rect, type Ctx } from '@cindercrown/sprites/pixels';

// The rear ledge exposes the structure below the road. Only the broken lips
// vary by a few pixels. The opening still follows the simulation's pit.
const stone = [
  [],
  ['#061620', '#185449', '#594333', '#171b20', '#ac9156', '#39542e'],
  ['#070c20', '#384373', '#394464', '#141b36', '#a4abca', '#636e93'],
  ['#091839', '#237fba', '#497ab8', '#193966', '#ecffff', '#9ad9f8'],
  ['#4c0c22', '#ff9122', '#832322', '#2b1123', '#ffbc46', '#d03d1d'],
];

export function paintRifts(g: Ctx, stage: number, r: () => number, height=g.canvas.height): void {
  const rand = (n: number) => Math.floor(r() * n);
  const [voidColor, glow, face, dark, edge, lip] = stone[stage];
  for (const [left, right, y, end] of STAGES[stage].pits) {
    const bottom = end === DEPTH ? height : end;
    const h = bottom - y;
    const grad = g.createLinearGradient(0, y, 0, bottom);
    grad.addColorStop(0.25, voidColor);
    grad.addColorStop(1, glow);
    g.fillStyle = grad;
    g.fillRect(left, y, right - left, h);

    for (let x = left; x < right;) {
      const w = Math.min(right - x, 5 + rand(9));
      const top = y + rand(5) - 2;
      const length = 4 + rand(6);
      rect(g, dark, x, top - 1, w, length + 4);
      rect(g, face, x, top, w - 1, length);
      rect(g, lip, x, top - 2, w - 1, 4);
      rect(g, edge, x, top, w - 2);
      rect(g, dark, x + 2, top + 2, 1, rand(6));
      rect(g, lip, x + 1, top + length - 1, w - 3);
      if (stage === 1 || stage === 3) {
        for (let i = 0; i < w; i += 3) {
          const n = 6 + rand(13);
          line(g, lip, x + i, top, x + i - 1, top + n);
          rect(g, stage === 3 ? '#c1faff' : '#668538', x + i, top + 1, 1, n - 2);
          rect(g, edge, x + i + 1, top + 1, 1, rand(6));
        }
      }
      if (bottom < height) {
        const b = bottom - rand(5) + 2;
        rect(g, dark, x, b - 2, w, 5);
        rect(g, lip, x, b, w, 3);
        rect(g, edge, x + 1, b - 1, w - 1);
        rect(g, face, x, b + 3, 3);
      }
      x += w;
    }
    for (const dir of [-1, 1]) {
      g.save();
      g.translate(dir === 1 ? left : right, y);
      g.scale(dir, 1);
      for (let i = 0; i < h; i += 5) {
        const dx = rand(6) - 2;
        rect(g, dark, dx - 3, i, 6, 6);
        rect(g, face, dx - 4, i, 5, 5);
        rect(g, lip, dx - 5, i, 4, 4);
        rect(g, edge, dx, i, 1, 3);
        let x = dx - 2, v = i;
        for (let j = 0; j < 3; j++) {
          const u = x - 1 - rand(7), k = v + rand(11) - 5;
          line(g, lip, x, v + 1, u, k + 1);
          line(g, dark, x, v, u, k);
          x = u; v = k;
        }
      }
      if (stage === 2 || stage === 1) {
        // Torn girders, bent braces and snapped chain links.
        line(g, dark, 0, h - 7, 18, 5, 3);
        line(g, face, 0, h - 7, 18, 5);
        const n = 10 + rand(10);
        rect(g, dark, -7, 3, n + 9, 6);
        rect(g, face, -7, 4, n + 6, 3);
        rect(g, edge, -6, 3, n + 8);
        for (let i = 0; i < n; i += 6) rect(g, edge, i, 5, 2, 1);
        for (let i = 8; i < h - 6; i += 5) {
          rect(g, dark, n - 3, i, 4, 4);
          rect(g, lip, n - 2, i, 1, 6);
          rect(g, face, n, i, 1, 3);
        }
      }
      g.restore();
    }
    if (stage === 4) {
      for (let x = left + 4; x < right - 3; x += 2) {
        const v = bottom - 6 - rand(7);
        rect(g, '#ff6817', x, v, 2, bottom - v - 4);
        rect(g, '#ffbd23', x, v + 2, 2, 3);
        rect(g, '#fff37b', x, v + 3, 2);
      }
    }
  }
}

export function animateRifts(g: Ctx, stage: number, cam: number, tick: number): void {
  for (const [left, right, top, end] of STAGES[stage].pits) {
    if (left - cam > VIEW_W || right < cam) continue;
    const y = GROUND_TOP + end;
    for (let i = 0; i < 10; i++) {
      const x = left - cam + 8 + i * 31 % (right - left - 16);
      const t = (tick + i * 27) % 70;
      if (stage === 1) {
        if (t < 24) rect(g, '#76c283', x, y - 3 + i, 2 + (t >> 2));
      } else if (stage === 4) {
        oval(g, t < 12 ? '#fff892' : '#ffbd21', x, y - 7 - Math.round(Math.sin(t * 0.25) * 2), 3, 1);
      } else if (t < 30) {
        rect(g, stage === 3 ? '#aef8ff' : '#6d82ac', x, GROUND_TOP + top + 9 + (t >> 1), 1, 2);
      }
    }
    if (stage === 1 && tick % 170 < 124) {
      const x = Math.round((left + right) / 2 - cam + Math.sin(tick / 39) * 7);
      oval(g, '#0c2527', x, y - 4, 9, 3);
      rect(g, '#ffee65', x - 5, y - 5, 3, 2);
      rect(g, '#ffee65', x + 2, y - 5, 3, 2);
    }
  }
}
