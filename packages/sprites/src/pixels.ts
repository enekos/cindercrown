export { DETAIL } from './refine.ts';
export type Ctx = CanvasRenderingContext2D;
export const INK = '#160f23';

/** One character per pixel. Compile once, so animation only blits the moving parts. */
export function pixels(colors: Record<string, string>, art: string): HTMLCanvasElement {
  const rows = art.trim().split('\n').map(row => row.trim());
  const [canvas, g] = makeCanvas(Math.max(...rows.map(row => row.length)), rows.length);
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const key = row[x];
      if (key === '.') continue;
      if (!colors[key]) throw new Error(`Missing palette entry: ${key}`);
      g.fillStyle = colors[key];
      g.fillRect(x, y, 1, 1);
    }
  });
  return canvas;
}

export function rect(g: Ctx, color: string, x: number, y: number, w = 1, h = 1): void {
  g.fillStyle = color;
  g.fillRect(x, y, w, h);
}

/** Stamp a solid silhouette below an alpha sprite, including holes between limbs. */
export function outline(g: Ctx, mask: HTMLCanvasElement, x: number, y: number, density = 1): void {
  const w = mask.width / density, h = mask.height / density, d = 1 / density;
  g.drawImage(mask, x - d, y, w, h); g.drawImage(mask, x + d, y, w, h);
  g.drawImage(mask, x, y - d, w, h); g.drawImage(mask, x, y + d, w, h);
}

export function mulberry(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeCanvas(w: number, h: number): [HTMLCanvasElement, Ctx] {
  const c = document.createElement('canvas');
  c.width = Math.ceil(w);
  c.height = Math.ceil(h);
  return [c, c.getContext('2d')!];
}

/** Integer brush strokes keep fine details crisp at the native resolution. */
export function line(g: Ctx, color: string, x: number, y: number, toX: number, toY: number, size = 1): void {
  const dx = toX - x, dy = toY - y;
  const n = Math.max(1, Math.abs(dx), Math.abs(dy));
  g.fillStyle = color;
  for (let i = 0; i <= n; i++) {
    g.fillRect(Math.round(x + dx * i / n), Math.round(y + dy * i / n), size, size);
  }
}

export function oval(g: Ctx, color: string, x: number, y: number, rx: number, ry: number): void {
  g.fillStyle = color;
  for (let i = -ry; i <= ry; i++) {
    const w = Math.round(rx * Math.sqrt(1 - (i / (ry + 0.3)) ** 2));
    g.fillRect(x - w, y + i, 2 * w + 1, 1);
  }
}
