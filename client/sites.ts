import * as C from '../shared/constants.ts';
import { district } from './districts.ts';
import type { State } from '../shared/types.ts';
import { INK, line, mulberry, oval, rect, type Ctx } from '@cindercrown/sprites/pixels';

function bag(g: Ctx, x: number, y: number): void {
  oval(g, '#271729', x, y, 9, 4);
  oval(g, '#835135', x, y - 1, 8, 3);
  oval(g, '#b6864c', x - 1, y - 2, 6, 2);
  rect(g, '#e2ac63', x - 5, y - 4, 7);
  for (let i = -6; i < 6; i += 3) rect(g, '#563234', x + i, y, 1, 2);
}

function chain(g: Ctx, x: number, y: number, length: number): void {
  for (let i = 0; i < length; i++) {
    const u = x + i * 5, v = y + Math.round(4 * Math.sin(i / 3));
    rect(g, INK, u, v, 6, 4);
    rect(g, '#6d6071', u, v, 5, 3);
    rect(g, '#ccb8a0', u, v, 3);
    rect(g, '#291b32', u + 1, v + 1, 7);
  }
}

// Low, walkable details stay behind after an object is broken or kicked.
// Bake them once into the road so they never slip relative to the actors.
export function paintSites(g: Ctx, stage: number): void {
  for (const [x, y, type] of C.STAGES[stage].props) {
    const r = mulberry(x + 197 * stage);
    g.save();
    g.translate(x, y);
    const wide = type >= C.PROP_BARRIER;
    const spread = wide ? 37 : 25;
    oval(g, '#150c215c', 1, 1, spread - 4, 7);
    for (let i = 0; i < 28; i++) {
      const u = Math.floor(r() * spread * 2) - spread, v = Math.floor(r() * 17) - 7;
      const w = Math.ceil(r() * 6);
      rect(g, '#170c2155', u, v, w + 1, 2);
      rect(g, stage === 3 ? '#c1e0f4' : '#955c43', u, v, w);
    }
    if (type === C.PROP_CANNON || type === C.PROP_CRATE || type === C.PROP_KEG) {
      const n = type === C.PROP_CANNON ? 4 : type === C.PROP_CRATE ? 3 : 2;
      for (let i = 0; i < n; i++) {
        const u = Math.floor(r() * 9) - 8 * n, v = i * 5 - 10;
        const w = n * 14 + Math.round(r() * 5);
        rect(g, '#211326', u, v, w, 6);
        rect(g, '#67332e', u, v, w, 4);
        rect(g, '#b16635', u + 1, v, w - 3);
        rect(g, '#8a4c30', u + 6, v + 2, w - 12);
        for (const d of [3, w - 6]) rect(g, '#36212b', u + d, v + 1, 2, 2);
      }
      if (type === C.PROP_CANNON) {
        for (let i = 0; i < 6; i++) {
          const u = -44 + (i % 3) * 7 + (i > 2 ? 3 : 0), v = i > 2 ? -7 : 0;
          oval(g, INK, u, v, 4, 4);
          oval(g, '#49435b', u - 1, v - 1, 3, 3);
          rect(g, '#a08e8b', u - 2, v - 3, 2, 1);
        }
        bag(g, 26, 3);
        bag(g, 36, 0);
      } else if (type === C.PROP_CRATE) chain(g, 5, 1, 5);
    } else if (type === C.PROP_BARRIER) {
      for (const dir of [-1, 1]) {
        bag(g, dir * 28, -3);
        bag(g, dir * 20, 2);
        bag(g, dir * 23, -5);
        line(g, '#311824', dir * 22, -9, dir * 33, 5, 3);
        line(g, '#b5723e', dir * 22, -9, dir * 33, 5);
      }
    } else if (type === C.PROP_CAGE) {
      chain(g, -42, 0, 9);
      oval(g, INK, -43, 0, 6, 3);
      rect(g, '#4d445a', -46, -8, 6, 9);
      rect(g, '#c08b60', -47, -8, 8, 2);
      rect(g, '#846c7e', -47, -5, 8, 2);
      for (const d of [-4, 4]) rect(g, '#230f2088', 0, d, 54, 2);
    } else if (type === C.PROP_SPIKES) {
      for (const dir of [-1, 1]) {
        for (let i = 0; i < 4; i++) {
          const u = dir * (18 + i * 4) - 2;
          rect(g, INK, u, -4, 5, 6);
          rect(g, '#664354', u, -4, 4, 5);
          rect(g, '#c77542', u, -3, 3);
        }
      }
    } else if (type === C.PROP_CRYSTAL) {
      for (let i = 0; i < 10; i++) {
        const u = Math.round(r() * 50) - 25, v = Math.round(r() * 24) - 12;
        line(g, '#193360', 0, 0, u, v, 2);
        line(g, '#508cae', 0, 0, u, v);
        line(g, '#7ce3f6', u, v, u + 4, v - 3);
      }
    } else {
      const shrine = type === C.PROP_BELL;
      for (let i = -2; i <= 2; i++) {
        const u = i * (shrine ? 11 : 7);
        const v = 5 - i * i * 2;
        oval(g, INK, u, v + 1, 7, 3);
        oval(g, '#61475b', u, v - 1, 7, 3);
        rect(g, '#b08b75', u - 4, v - 3, 8);
        if (shrine && Math.abs(i) === 2) {
          rect(g, '#eab879', u - 1, v - 6, 3, 6);
          rect(g, '#ff762a', u - 1, v - 10, 3, 4);
          rect(g, '#fff496', u, v - 11, 1, 5);
        }
      }
    }
    g.restore();
  }
}

export function drawRubble(g: Ctx, s: State, cam: number): void {
  for (const [x, y, type] of C.STAGES[s.stage].props) {
    if (x < cam - 46 || x > cam + C.VIEW_W + 46 || type === C.PROP_KEG ||
        type === C.PROP_CANNON || type === C.PROP_BELL) continue;
    if (s.actors.some(v => v.kind === C.K_PROP && v.sub === type && v.x === x && v.y === y &&
        (type !== C.PROP_CAGE || v.hp))) continue;
    const u = x - cam, v = C.GROUND_TOP + y;
    const metal = type === C.PROP_CAGE || (type >= C.PROP_SPIKES && type !== C.PROP_BLOOM);
    if (!metal && type!==C.PROP_CRYSTAL && type!==C.PROP_URN &&
      district(g,'lumber',u-22,v-8,44,16)) continue;
    const highlight = metal ? '#9a939f' : type === C.PROP_CRYSTAL ? '#89eaff' : '#dd9458';
    const base = metal ? '#584762' : type === C.PROP_CRYSTAL ? '#2b729c' : '#803e32';
    const r = mulberry(x);
    g.save();
    for (let i = 0; i < 13; i++) {
      const dx = u + Math.floor(r() * 42) - 21, dy = v + Math.floor(r() * 12) - 5;
      const end = dx + Math.floor(r() * 10) - 4, top = dy - Math.floor(r() * 8);
      g.strokeStyle=INK;g.lineWidth=2.3;
      g.beginPath();g.moveTo(dx,dy);g.lineTo(end,top);g.stroke();
      g.strokeStyle=base;g.lineWidth=1.6;g.stroke();
      g.strokeStyle=highlight;g.lineWidth=.55;
      g.beginPath();g.moveTo(dx-.4,dy-.55);g.lineTo(end-.4,top-.55);g.stroke();
    }
    g.restore();
  }
}
