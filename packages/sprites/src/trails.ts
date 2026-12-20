import { line, rect, type Ctx } from './pixels.ts';
import { blit, spin } from './sheets.ts';
import type { Pose } from './motion.ts';

const rad = Math.PI / 180;

export function glint(g: Ctx, x: number, y: number, color: string, radius: number): void {
  rect(g, color, x - radius, y, radius * 2 + 1);
  rect(g, color, x, y - radius, 1, radius * 2 + 1);
  rect(g, '#fffde7', x - 1, y - 1, 3, 3);
}

/** Draw at the same hand pivot and native resolution as the weapon. */
export function trail(g: Ctx, pose: Pose, tick: number, tip: number, color: string): void {
  if (!pose.trail) return;
  const [x, y, angle] = pose.key;
  g.save();
  if (pose.trail === 'spin') {
    blit(g, spin, tick - 6, 0, 6);
  } else if (pose.trail === 'pierce') {
    g.translate(x, y);
    g.rotate(angle * rad);
    for (const dir of [-1, 1]) {
      rect(g, color, tip - 21, dir * 4, 26);
      rect(g, '#ffffec', tip - 10, dir * 3, 14);
      rect(g, color, tip - 25, dir * 6, 8);
    }
    if (pose.contact) glint(g, tip + 2, 0, color, 5);
  } else if (pose.trail === 'hex') {
    glint(g, x + Math.round(tip * Math.cos(angle * rad)), y + Math.round(tip * Math.sin(angle * rad)), color, 7);
  } else {
    // Radial strokes grow from a broken one-pixel tail into a bright cutting edge.
    const span = (angle - pose.arc) * rad;
    const steps = Math.ceil(Math.abs(span) * (tip + 3) * 1.4);
    g.globalAlpha = pose.power;
    for (let i = 0; i < steps; i++) {
      const t = i / steps;
      const theta = pose.arc * rad + span * t;
      const dx = Math.cos(theta), dy = Math.sin(theta);
      const r = tip + 1 - (1 - t) * 3;
      const w = Math.round(t * 6 + 1);
      const px = (radius: number) => x + Math.round(radius * dx);
      const py = (radius: number) => y + Math.round(radius * dy);
      line(g, color, px(r - w), py(r - w), px(r), py(r));
      if (t > 0.21) rect(g, '#ffffe4', px(r), py(r), t > 0.65 ? 2 : 1, t > 0.65 ? 2 : 1);
      if (t > 0.33 && t < 0.81 && i % 4) rect(g, color, px(r + 3), py(r + 3));
    }
  }
  g.restore();
}
