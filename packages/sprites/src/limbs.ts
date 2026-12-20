import { INK, pixels, rect, type Ctx } from './pixels.ts';
import type { Look } from './costumes.ts';
import type { Foot } from './motion.ts';

// Each piece is painted pointing down. Keep an overlap at both ends so the
// inside of a bent elbow or knee stays filled at the native resolution.
function parts(look: Look, near: boolean) {
  const palette = {
    k: INK, d: look.legs, v: look.shade, m: near ? look.body : look.shade,
    l: near ? look.trim : look.body, w: near ? '#fff3ce' : look.trim,
    f: near ? look.skin : look.shade, b: near ? '#8a4c47' : look.legs,
  };
  return {
    thigh: pixels(palette, `
    .kddvvdk
    kddvmvvk
    kddvvmvk
    kddvvmvk
    kdddvvmk
    kddvvmvk
    .kddvvdk
    .kddvvdk
    .kddvdk
    .kddvdk
    ..kddk`),
    greave: pixels(palette, `
    ..kllk
    .kvlwmk
    kdmmlmk
    kdvmmvk
    klllllk
    .kvmmdk
    .kvmmdk
    .kdvmdk
    ..kvmvk
    ..kdvmk
    ..klllk
    ..kdddk`),
    boot: pixels(palette, `
    .kvmmdk
    .kdvmmmk
    kddvmmlllk
    kdddddmmmlk
    kkk..kkkkkk`),
    upper: pixels(palette, `
    ..kmmk
    .kvmlmk
    kvmmlmk
    kdvmvmk
    .klllk
    .kbffk
    .kbffk
    .kbfk
    ..kk`),
    cuff: pixels(palette, `
    .kdddk
    kllwllk
    kdvmmlk
    kdvmmmk
    .kdmmk
    .kdmvk
    .klllk
    ..kdk`),
    fist: pixels(palette, `
    .kffk
    kfwffk
    kbffbk
    .kbbk
    ..kk`),
  };
}
type Pieces = ReturnType<typeof parts>;
const cache = new Map<Look, [Pieces, Pieces]>();
function kit(look: Look, near: boolean): Pieces {
  let pair = cache.get(look);
  if (!pair) {
    pair = [parts(look, false), parts(look, true)];
    cache.set(look, pair);
  }
  return pair[Number(near)];
}

function link(g: Ctx, sprite: HTMLCanvasElement, width: number, x: number, y: number, endX: number, endY: number): void {
  const dx = endX - x, dy = endY - y;
  const length = Math.round(Math.hypot(dx, dy));
  g.save();
  g.translate(x, y);
  g.rotate(-Math.atan2(dx, dy));
  g.drawImage(sprite, -Math.floor(width / 2), -2, width, length + 4);
  g.restore();
}

export function leg(g: Ctx, look: Look, hipX: number, hipY: number, foot: Foot, near: boolean): void {
  const width = look.w >= 18 ? 10 : look.w >= 13 ? 8 : 7;
  const art = kit(look, near);
  const x = hipX + (near ? 1 : -1) * Math.floor(look.w / 4);
  const y = hipY - 2;
  const [ankle, lift] = foot;
  const height = -lift - 3 - y;
  const slack = Math.max(0, look.leg - Math.hypot(ankle - x, height));
  const bend = Math.round(Math.sqrt(slack * look.leg) * (near ? 0.53 : 0.4));
  const kneeX = Math.round((x + ankle) / 2) + bend;
  const kneeY = Math.round(y + height * 0.51 - Math.min(3, (ankle - x) * 0.21));
  link(g, art.thigh, width + 1, x, y, kneeX, kneeY);
  link(g, art.greave, width, kneeX, kneeY, ankle, -lift - 3);
  g.drawImage(art.boot, ankle - 3, -lift - 5, width + 3, 5);
}

export function arm(g: Ctx, look: Look, shoulder: number, x: number, y: number, near: boolean): void {
  const art = kit(look, near);
  const width = look.w >= 18 ? 9 : look.w >= 13 ? 7 : 6;
  const slack = Math.max(0, 15 - Math.hypot(x - shoulder, y - 4));
  const elbowX = Math.round((x + shoulder) / 2) + (near ? -1 : -3);
  const elbowY = Math.round((y + 4) / 2 + slack * 0.64);
  link(g, art.upper, width + 1, shoulder, 4, elbowX, elbowY);
  link(g, art.cuff, width, elbowX, elbowY, x, y);
}

export function fist(g: Ctx, look: Look, x: number, y: number, near: boolean): void {
  const size = look.w >= 18 ? 7 : 6;
  g.drawImage(kit(look, near).fist, x - 2, y - 2, size, size - 1);
  if (near) rect(g, look.trim, x - 1, y + 1, 2);
}
