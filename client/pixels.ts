import { makeCanvas } from './backdrop.ts';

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
export function outline(g: Ctx, mask: HTMLCanvasElement, x: number, y: number): void {
  g.drawImage(mask, x - 1, y); g.drawImage(mask, x + 1, y);
  g.drawImage(mask, x, y - 1); g.drawImage(mask, x, y + 1);
}
