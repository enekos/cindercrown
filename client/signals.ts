import { INK, rect, type Ctx } from '@cindercrown/sprites/pixels';

const arrow = new Path2D('M-25 -8 H8 V-11 L23 0 8 11 V8 H-25 L-20 0 Z');
const chevron = new Path2D('M-3 -5 H1 L7 0 1 5 H-3 L2 0 Z');
const shield = new Path2D('M-7 -5 L-3 -6 0 -8 3 -6 7 -5 6 3 0 8 -6 3 Z');
const alert = new Path2D('M-1.6 -4.5 H1.6 L.8 1 H-.8 Z M0 1.6 L1.6 3 0 4.5 -1.6 3 Z');

// Same gilt edge on world markers and the HUD, at their own display scales.
function enamel(g: Ctx, shape: Path2D) {
  g.lineJoin = 'round';
  g.lineWidth = 3;
  g.strokeStyle = INK;
  g.stroke(shape);
  const gold = g.createLinearGradient(0, -7, 0, 8);
  gold.addColorStop(0, '#fff3ba');
  gold.addColorStop(.45, '#e58a42');
  gold.addColorStop(.6, '#ffd769');
  gold.addColorStop(1, '#85403a');
  g.lineWidth = 1.5;
  g.strokeStyle = gold;
  g.stroke(shape);
  const red = g.createLinearGradient(0, -7, 0, 7);
  red.addColorStop(0, '#ce3945');
  red.addColorStop(.48, '#802034');
  red.addColorStop(.5, '#581634');
  red.addColorStop(1, '#892235');
  g.fillStyle = red;
  g.fill(shape);
}

export function advanceMarker(g: Ctx, x: number, y: number, tick: number) {
  g.save();
  g.translate(x, y);
  enamel(g, arrow);
  for (const offset of [2, 10]) {
    g.save();
    g.translate(offset, 0);
    g.strokeStyle = '#380f25';
    g.stroke(chevron);
    g.fillStyle = '#f69932';
    g.fill(chevron);
    g.translate(0, -.8);
    g.fillStyle = '#ffda65';
    g.fill(chevron);
    g.globalAlpha *= .5 + .5 * Math.sin(tick * .1 - offset / 8);
    g.fillStyle = '#fff6b8';
    g.fill(chevron);
    g.restore();
  }
  g.restore();
}

// The windup call shares the rescue badge's alert, without its shield.
export function strikeMarker(g: Ctx, x: number, y: number, tick: number) {
  g.save();
  g.translate(x, y);
  g.scale(1.15, 1.15);
  g.lineJoin = 'round';
  g.lineWidth = 2.4; g.strokeStyle = INK; g.stroke(alert);
  g.lineWidth = 1; g.strokeStyle = '#a5273a'; g.stroke(alert);
  g.fillStyle = tick & 4 ? '#ff7048' : '#ffe27a'; g.fill(alert);
  g.restore();
}

export function rescueMarker(g: Ctx, tick: number) {
  g.save();
  g.translate(0, -57 + Math.sin(tick * .09) * 1.3);
  enamel(g, shield);
  for (const side of [-1, 1]) {
    rect(g, '#ffb948', side * 4.5 - .5, -2, 1, 2);
    rect(g, '#fffbd5', side * 4.5 - .5, -2, 1, 1);
  }
  g.strokeStyle = '#501035';
  g.stroke(alert);
  g.fillStyle = '#fffaad';
  g.fill(alert);
  g.restore();
}
