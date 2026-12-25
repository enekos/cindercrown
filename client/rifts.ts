import { DEPTH, GROUND_TOP, STAGES, VIEW_W } from '../shared/constants.ts';
import { hoop } from './kit.ts';
import { line, oval, rect, type Ctx } from '@cindercrown/sprites/pixels';

// The rear ledge exposes the structure below the road. Only the broken lips
// vary by a few pixels. The opening still follows the simulation's pit.
const stone = [
  [],
  ['#061620', '#185449', '#594333', '#171b20', '#ac9156', '#39542e'],
  ['#070c20', '#384373', '#394464', '#141b36', '#a4abca', '#636e93'],
  ['#091839', '#237fba', '#497ab8', '#193966', '#ecffff', '#9ad9f8'],
  ['#4c0c22', '#ff9122', '#832322', '#2b1123', '#ffbc46', '#d03d1d'],
  ['#081e38', '#1396a2', '#80402c', '#281829', '#ffca76', '#b6764e'],
  ['#0f0b2f', '#69428e', '#4c3b64', '#1d1434', '#e6bc76', '#65558b'],
  ['#421a20','#f48c33','#b7683c','#58222d','#ffcd70','#8d4737'],
  ['#090e25','#37dcc6','#334065','#141028','#72faff','#37375e'],
  ['#321128','#bd558a','#855571','#512246','#ffd6ab','#9c617a'],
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

// The same openings for the illustrated roads, broken at texture resolution.
// g is in world units; everything inside works in thirds of one.
export function carveRifts(g: Ctx, stage: number, r: () => number, height: number): void {
  const rand = (n: number) => Math.floor(r() * n);
  const [voidColor, glow, face, dark, edge, lip] = stone[stage];
  const wander = (n: number, depth: number, low = 5, span = 12) => {
    // Broken slabs: short level runs with a chipped texel here and there.
    const out: { d: number; seam: boolean }[] = [];
    while (out.length < n) {
      const d = rand(depth), run = low + rand(span);
      for (let i = 0; i < run && out.length < n; i++) out.push({ d: d + (i < 2 || i > run - 3 ? 1 : rand(9) ? 0 : 1), seam: i === 0 });
    }
    return out;
  };
  for (const [left, right, y, end] of STAGES[stage].pits) {
    const open = end === DEPTH;
    const w = (right - left) * 3, h = ((open ? height : end) - y) * 3;
    g.save();
    g.translate(left, y);
    g.scale(1/3, 1/3);
    const depth = g.createLinearGradient(0, 0, 0, h);
    depth.addColorStop(.2, voidColor);
    depth.addColorStop(1, glow);
    g.fillStyle = depth;
    g.fillRect(-2, -2, w + 4, h + 4);
    // The cut side of the road, seen across the gap.
    const wall = 27 + rand(6);
    wander(w, 6).forEach(({ d, seam }, x) => {
      const foot = wall + d * 2 + rand(3);
      rect(g, dark, x, d - 4, 1, foot - d + 9);
      rect(g, face, x, d, 1, foot - d);
      rect(g, '#ffffff16', x, d, 1, 6);
      for (let v = d + 9; v < foot; v += 9) rect(g, dark + 'aa', x, v, 1, 1);
      rect(g, dark + '66', x, foot - 9, 1, 9);
      if (seam) rect(g, dark, x, d, 1, foot - d);
      rect(g, lip, x, d - 2, 1, 2);
      rect(g, edge, x, d, 1, 1);
    });
    if (stage === 4) {
      // Heat creeps up the bottom of the gap.
      for (let x = 0; x < w; x++) {
        const swell = 13 + 5 * Math.sin(x * .11) + 3 * Math.sin(x * .37) + rand(3);
        ['#c92f17', '#ff6817', '#ffbd23', '#fff37b'].forEach((color, i) => rect(g, color, x, h - swell * (1 - i * .24), 1, swell * (1 - i * .24)));
      }
    }
    for (const dir of [-1, 1]) {
      g.save();
      g.translate(dir === 1 ? 0 : w, 0);
      g.scale(dir, 1);
      wander(h, 9, 4, 10).forEach(({ d, seam }, v) => {
        rect(g, dark, -3, v, d + 9, 1);
        rect(g, face, -3, v, d + 5, 1);
        rect(g, lip, -3, v, d + 2, 1);
        rect(g, edge, d - 1, v, 1, 1);
        if (seam) {
          rect(g, dark, -3, v, d + 7, 1);
          // Cracks run into the paving from the joints.
          if (rand(2)) {
            let x = -2, q = v;
            for (let j = 0; j < 4; j++) {
              const u = x - 4 - rand(9), k = q + rand(13) - 6;
              line(g, lip + '88', x, q + 1, u, k + 1);
              line(g, dark, x, q, u, k, j < 2 ? 2 : 1);
              x = u; q = k;
            }
          }
        }
      });
      if (stage === 1 || stage === 2) {
        // A torn girder and the brace that used to carry the deck.
        const n = 40 + rand(28);
        line(g, dark, 0, h - 22, 52, 16, 6);
        line(g, face, 1, h - 22, 53, 16, 3);
        line(g, edge + '99', 1, h - 22, 53, 16);
        rect(g, dark, -16, 9, n + 18, 15);
        rect(g, face, -15, 10, n + 14, 12);
        rect(g, edge, -15, 10, n + 14, 2);
        rect(g, dark + '88', -15, 18, n + 14, 4);
        for (let i = -10; i < n - 4; i += 13) {
          rect(g, dark, i, 13, 4, 4);
          rect(g, edge, i, 13, 3, 1);
        }
        for (let i = 24; i < Math.min(h - 18, 66); i += 9) {
          rect(g, dark, n - 8, i, 6, 8);
          rect(g, lip, n - 7, i + 1, 4, 6);
          rect(g, voidColor, n - 6, i + 3, 2, 2);
          rect(g, edge, n - 7, i + 1, 3, 1);
        }
      }
      g.restore();
    }
    if (stage === 1) {
      for (let x = 3; x < w - 3; x += 3 + rand(8)) {
        const n = 14 + rand(rand(3) ? 26 : 52);
        const tone = ['#2f5133', '#4a7438', '#7d9c47'][rand(3)];
        for (let v = 0; v < n; v++) {
          const u = x + Math.round(Math.sin(v * .09 + x) * 2);
          rect(g, voidColor, u + 1, v, 1, 1);
          rect(g, tone, u, v, v < n * .4 ? 2 : 1, 1);
          if (v % 7 === 5) rect(g, '#93ad50', u + (v % 2 ? 1 : -2), v, 2, 1);
        }
      }
    } else if (stage === 3) {
      for (let x = 2; x < w - 8;) {
        const n = 12 + rand(38), half = 3 + rand(3);
        for (let v = 0; v < n; v++) {
          const a = Math.max(0, Math.round(half * (1 - v / n)));
          rect(g, dark, x + half - a - 1, v, a * 2 + 3, 1);
          rect(g, '#5fa9dc', x + half - a, v, a * 2 + 1, 1);
          rect(g, '#b5ecff', x + half - a, v, a + 1, 1);
          rect(g, '#f6ffff', x + half - a + (a > 1 ? 1 : 0), v, 1, 1);
        }
        x += half * 2 + rand(9);
      }
    }
    if (!open) wander(w, 6).forEach(({ d, seam }, x) => {
      // Near lip: a lit edge, the slab's thickness and its shade on the road.
      const top = h - 4 - d;
      rect(g, dark, x, top - 1, 1, 8 + d);
      rect(g, lip, x, top + 1, 1, 5 + d);
      rect(g, edge, x, top, 1, 1);
      if (seam) rect(g, dark, x, top, 1, 6 + d);
    });
    g.restore();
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
        if (t < 24) rect(g, '#76c283', x, y - 3 + i, 2 + (t >> 2), 1/3);
      } else if (stage === 4) {
        hoop(g, t < 12 ? '#fff892' : '#ffbd21', x, y - 7 - Math.round(Math.sin(t * 0.25) * 6) / 3, 2.7, 1);
      } else if (t < 30) {
        rect(g, stage === 3 ? '#aef8ff' : '#6d82ac', x, GROUND_TOP + top + 9 + (t >> 1), 2/3, 5/3);
      }
    }
    if (stage === 1 && tick % 170 < 124) {
      const x = Math.round((left + right) / 2 - cam + Math.sin(tick / 39) * 7);
      oval(g, '#0c2527', x, y - 4, 9, 3);
      for (const u of [x - 5, x + 2]) {
        rect(g, '#b8791f', u - 1/3, y - 5, 11/3, 5/3);
        rect(g, '#ffee65', u, y - 16/3, 3, 5/3);
        rect(g, '#fffbd0', u, y - 16/3, 1, 2/3);
        rect(g, '#1a1420', u + 4/3, y - 16/3, 2/3, 5/3);
      }
    }
  }
}
