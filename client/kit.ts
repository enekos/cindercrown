import { DETAIL, INK, rect, type Ctx } from '@cindercrown/sprites/pixels';

// The interface shares one plate, one gauge, one key cap and one typeface.
// These colours mirror the custom properties at the top of index.html.
export const ui = {
  panel: '#1b1123', line: '#794455', lift: '#ffffff14', well: '#42172e',
  text: '#fff1d2', dim: '#ceb6bc', gold: '#ffd672', ember: '#ff843c', curse: '#ff95d4',
  heal: '#8dffa0', hurt: '#ff8a8a',
} as const;

const FACE = 'Jersey, ui-monospace, "SF Mono", Menlo, Consolas, monospace';

export function lettering(h: Ctx, str: string, x: number, y: number, size: number, color: string,
  align: CanvasTextAlign = 'left', edge = true): void {
  h.font = `${size * 1.48}px ${FACE}`;
  h.textAlign = align;
  h.textBaseline = 'top';
  y -= size * .1;
  if (edge) {
    h.lineWidth = Math.max(1.5, size / 4);
    h.strokeStyle = INK;
    h.lineJoin = 'round';
    h.strokeText(str, x, y);
  }
  h.fillStyle = color;
  h.fillText(str, x, y);
}

export function measure(h: Ctx, str: string, size: number): number {
  h.font = `${size * 1.48}px ${FACE}`;
  return h.measureText(str).width;
}

/** A notched panel with an inked rim. Selection and ownership change only the rim. */
export function plate(h: Ctx, x: number, y: number, w: number, height: number, rim: string = ui.line, fill: string = ui.panel): void {
  rect(h, INK, x, y + 1, w, height - 2);
  rect(h, INK, x + 1, y, w - 2, height);
  rect(h, rim, x + 1, y + 1, w - 2, height - 2);
  rect(h, fill, x + 1.7, y + 1.7, w - 3.4, height - 3.4);
  rect(h, ui.lift, x + 1.7, y + 1.7, w - 3.4, .7);
}

const gems = {
  jade: ['#c1ffc3', '#50d695', '#3caa75', '#155256'],
  ruby: ['#ffc486', '#ff6756', '#d13a4a', '#7f2341'],
  violet: ['#ffc6fc', '#e268ee', '#b12fdb', '#551c83'],
  frost: ['#efffff', '#a5e8ff', '#62b4e6', '#2b5794'],
  gold: ['#fff6bd', '#ffd45e', '#f79a35', '#8c4030'],
};

export function gauge(g: Ctx, x: number, y: number, w: number, h: number, fraction: number, key: keyof typeof gems, cells = 5): void {
  const full = Math.min(1, Math.max(0, fraction)) * w;
  const [light, mid, base, shade] = gems[key];
  rect(g, INK, x - 1, y - 1, w + 2, h + 2);
  if (cells) rect(g, '#815569', x - .5, y - .5, w + 1, h + 1);
  rect(g, ui.well, x, y, w, h);
  rect(g, shade, x, y, full, h);
  rect(g, base, x, y, full, h * .77);
  rect(g, mid, x, y, full, h * .39);
  rect(g, light, x, y, full, h * .15);
  for (let i = 1; i < cells; i++) {
    rect(g, '#190d29a6', x + i * w / cells - .5, y, .7, h);
    rect(g, '#ffffff50', x + i * w / cells + .2, y, .4, h);
  }
  if (cells) for (const u of [x - 1, x + w]) {
    rect(g, '#c18255', u, y, 1, h);
    rect(g, '#ffe5ac', u, y + 1, 1, h - 2);
  }
}

/** Hits left on anything breakable. Centred on the prop. */
export function pips(g: Ctx, hp: number, max: number, y: number): void {
  const left = Math.round(-max * 2 * DETAIL) / DETAIL;
  for (let i = 0; i < max; i++) {
    const x = left + i * 4, lit = i < hp;
    rect(g, INK, x, y, 4, 3);
    rect(g, lit ? '#e58a34' : '#4a2f42', x + 2/3, y + 2/3, 8/3, 5/3);
    rect(g, lit ? '#ffda62' : '#5f3f52', x + 2/3, y + 2/3, 8/3, 1);
    if (lit) rect(g, '#fff6c4', x + 2/3, y + 2/3, 1, 1/3);
  }
}

function cap(h: Ctx, label: string, x: number, y: number, size: number): number {
  const w = capWidth(h, label, size);
  const height = size * 1.7;
  y -= size * .1;
  rect(h, INK, x, y - .7, w, height + 2.4);
  rect(h, '#78526b', x + .7, y, w - 1.4, height + 1);
  rect(h, '#2a1b31', x + 1.2, y + .5, w - 2.4, height - 1);
  lettering(h, label, x + w / 2, y + size * .23, size, ui.text, 'center', false);
  return w;
}

const capWidth = (h: Ctx, label: string, size: number) => Math.max(size * 1.7, measure(h, label, size) + size * 1.15);
export function legendWidth(h: Ctx, key: string, label: string, size: number): number {
  return (key ? capWidth(h, key, size) + size * .55 : 0) + measure(h, label, size);
}

/** A centred row of key caps, each followed by what it does. */
export function legend(h: Ctx, entries: readonly (readonly [string, string])[], x: number, y: number, size: number,
  color: string = ui.text, edge = true): void {
  const inner = size * .55, gap = size * 1.5;
  const widths = entries.map(entry => legendWidth(h, ...entry, size));
  let u = x - (widths.reduce((a, b) => a + b, 0) + gap * (entries.length - 1)) / 2;
  entries.forEach(([key, label], i) => {
    const start = u;
    if (key) u += cap(h, key, u, y, size) + inner;
    lettering(h, label, u, y + size * .13, size, color, 'left', edge);
    u = start + widths[i] + gap;
  });
}

const grid = (n: number) => Math.round(n * DETAIL) / DETAIL;

/** An ellipse cut on the art grid. Leave out the thickness for a filled disc. */
export function hoop(g: Ctx, color: string, x: number, y: number, rx: number, ry: number, thickness = rx): void {
  const step = 1 / DETAIL;
  const ix = rx - thickness, iy = ry - thickness * ry / Math.max(rx, .1);
  g.fillStyle = color;
  x = grid(x); y = grid(y);
  for (let v = -grid(ry); v < ry; v += step) {
    const mid = v + step / 2;
    const out = 1 - (mid / ry) ** 2;
    if (out <= 0) continue;
    const w = grid(rx * Math.sqrt(out));
    const hole = ix > 0 && iy > 0 ? 1 - (mid / iy) ** 2 : 0;
    if (hole <= 0) { g.fillRect(x - w, y + v, 2 * w, step); continue; }
    const i = Math.min(w - step, grid(ix * Math.sqrt(hole)));
    g.fillRect(x - w, y + v, w - i, step);
    g.fillRect(x + i, y + v, w - i, step);
  }
}

/** A column of magic. The edges waver a texel at a time. */
export function column(g: Ctx, x: number, y: number, w: number, h: number, tick: number, colors: readonly string[]): void {
  const step = 1 / DETAIL;
  x = grid(x); y = grid(y);
  for (let v = 0; v < h; v += step) {
    const u = v / h;
    const taper = (1 - u * u * .55) * (u < .06 ? 1.35 - u * 5 : 1);
    const sway = Math.sin(v * .31 - tick * .8) * w * .09 + Math.sin(v * .83 + tick * 1.7) * w * .06;
    colors.forEach((color, i) => {
      const half = grid(w / 2 * taper * (1 - i / colors.length) + (i ? 0 : Math.sin(v * 2.1 + tick) * .4));
      if (half > 0) rect(g, color, x - half + grid(sway), y - v - step, half * 2, step);
    });
  }
}
