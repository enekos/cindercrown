import { line, rect, makeCanvas, type Ctx } from '../src/pixels.ts';

// Plot closed shapes on pixel centres without antialiasing. Points are
// x,y pairs in the artist's 1:1 grid. Outline includes the end pixels.
export function fill(g: Ctx, color: string, ...xy: number[]): void {
  const ys = xy.filter((_, n) => n % 2);
  const end = Math.max(...ys);
  for (let y = Math.min(...ys); y < end; y++) {
    const cuts: number[] = [];
    for (let i = 0, j = xy.length - 2; i < xy.length; j = i, i += 2) {
      const a = xy[i + 1], b = xy[j + 1];
      if ((a > y) !== (b > y)) cuts.push(xy[i] + (xy[j] - xy[i]) * (y - a) / (b - a));
    }
    cuts.sort((a, b) => a - b);
    for (let i = 0; i < cuts.length; i += 2) {
      const x = Math.round(cuts[i]);
      rect(g, color, x, y, Math.round(cuts[i + 1]) - x + 1);
    }
  }
  path(g, color, ...xy, xy[0], xy[1]);
}

export function path(g: Ctx, color: string, ...xy: number[]): void {
  for (let i = 2; i < xy.length; i += 2) line(g, color, xy[i - 2], xy[i - 1], xy[i], xy[i + 1]);
}

// Rotating canvas primitives can add translucent edges even with image
// smoothing off. Sample the source pixel at the centre of each destination
// pixel so the palette survives oblique weapons and shortened smears.
const [, source] = makeCanvas(112,112);
const [ink, dest] = makeCanvas(112,112);
export function stamp(g: Ctx, angle: number, sx: number, sy: number, paint: (brush: Ctx) => void): void {
  const r = ink.width/2;
  source.setTransform(1,0,0,1,r,r);
  source.clearRect(-r,-r,r*2,r*2);
  paint(source);
  const src = new Uint32Array(source.getImageData(0,0,r*2,r*2).data.buffer);
  const image = dest.createImageData(r*2,r*2);
  const out = new Uint32Array(image.data.buffer);
  const cos = Math.cos(angle*Math.PI/180), sin = Math.sin(angle*Math.PI/180);
  for (let y=-r;y<r;y++) for (let x=-r;x<r;x++) {
    const u = Math.floor(r+((x+.5)*cos+(y+.5)*sin)/sx);
    const v = Math.floor(r+((y+.5)*cos-(x+.5)*sin)/sy);
    if (u>=0 && v>=0 && u<2*r && v<2*r) out[(y+r)*2*r+x+r] = src[v*2*r+u];
  }
  dest.putImageData(image,0,0);
  g.drawImage(ink,-r,-r);
}
