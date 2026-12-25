import { drawHead } from './expressions.ts';
import * as C from '../../../shared/constants.ts';
import type { Player } from '../../../shared/types.ts';
import { BACK_HEADS, GUARD_HEADS, LEAD_HEADS, HERO_TORSOS, LEAD_COATS, FEATHER, MANE, MANTLE, OAK, OWL, PAULDRON, ROBIN } from './heroes.ts';
import { BOSS_HEADS, FOE_HEADS, BOSS_COATS, FOE_COATS } from './foes.ts';
import { INK, makeCanvas, rect, type Ctx } from './pixels.ts';
import { lookOf, type Look, type Weapon } from './costumes.ts';
import { depthView, poseOf, strideTicks, type Figure, type Pose } from './motion.ts';
import { depthStride, depthRoll } from './turns.ts';
import { arm, fist, leg } from './limbs.ts';
import { drawWeapon } from './weapons.ts';
import { glint, trail } from './trails.ts';
import { skeleton } from './rivals.ts';
import { adversary } from './adversary.ts';
import { dress } from './dress.ts';
import { costumeTexture, fighterFrame, blit, studyFrame } from './sheets.ts';

const rad = Math.PI / 180;
const [cel, brush] = makeCanvas(176, 140);
brush.imageSmoothingEnabled = false;

export function drawIdle(g: Ctx, sub: number, tick: number, salute: number): void {
  const look = lookOf({ kind: C.K_HERO, sub });
  drawFigure(g, {
    kind: C.K_HERO, sub, id: sub + 1, face: 1, st: C.ST_FREE,
    t: tick, vx: 0, vy: 0, vz: 0, z: 0, run: 0, combo: 0, flash: 0, buf: 0, atkN: 0,
  }, look, 0, look.weapon, look.trim, undefined, false, salute);
}

// Assemble at 1:1 before scaling. Even the largest bosses, reflections and
// selection cards share the same integer grid and the same sole pivot.
export function drawFigure(g: Ctx, a: Figure, look: Look, footY: number, weapon: Weapon,
  color: string, player?: Player, study = false, salute = 1): void {
  const mounted = footY < 0;
  g.save();
  g.translate(0, footY);
  const clip = mounted || salute < 1 ? undefined : (study ? studyFrame(a) : undefined) ?? fighterFrame(a, player);
  // Exported spins already contain the simulation's turns. Mirror the whole
  // sheet relative to the starting direction instead of flipping twice.
  const turned = a.st === C.ST_SPIN && a.t >= 6 && (a.t < 12 || a.t >= 18);
  g.scale(a.face, 1);
  // A workshop override still wins. The costume rig also works with picked
  // up weapons, mounts and other poses which have no baked animation.
  const art = (a.kind === C.K_HERO || a.kind === C.K_REVENANT) && costumeTexture();
  if (art && !clip?.[0].sheet.file.startsWith('clips/')) {
    dress(g, art, a, look, poseOf(a, look, weapon, mounted, player, salute), mounted, weapon, color, salute, clip);
    g.restore();
    return;
  }
  const enemy = a.kind!==C.K_HERO && a.kind!==C.K_REVENANT && costumeTexture('company');
  if (enemy && costumeTexture('menagerie') && (!clip || clip[0].sheet.file.startsWith('painted/')) &&
      adversary(g,enemy,a,look,poseOf(a,look,weapon,mounted),mounted)) {
    g.restore();
    return;
  }
  if (clip && turned) g.scale(-1, 1);
  if (clip && blit(g, clip[0], clip[1])) {
    g.restore();
    return;
  }
  if (clip && turned) g.scale(-1, 1);
  if (skeleton[a.kind]) a={...a,kind:skeleton[a.kind]};
  const view = depthView(a);
  // Match the sheet keys while carrying a pickup, riding, or waiting on the PNG.
  const blocking = a.buf && (a.kind === C.K_SHIELD || a.kind === C.K_BOSS && a.sub === 2);
  if (view && !blocking && salute === 1) {
    const run = !!a.run && !mounted && a.st === C.ST_FREE;
    const period = mounted ? 16 : strideTicks(a,run);
    const n = Math.floor((a.t % period) * (run ? 10 : 8) / period);
    g.scale(look.scale,look.scale);
    if (a.st === C.ST_ROLL) depthRoll(g,a,view);
    else {
      const leap = a.st === C.ST_AIR ? Math.min(5,Math.max(0,Math.floor((6-a.vz)/2))) : undefined;
      depthStride(g, a, view, leap ?? n, run, mounted, weapon, undefined, leap);
    }
    g.restore();
    return;
  }
  const pose = poseOf(a, look, weapon, mounted, player, salute);
  brush.clearRect(0, 0, cel.width, cel.height);
  brush.save();
  brush.translate(88, 98 - pose.hover);
  paint(brush, a, look, pose, mounted, weapon, color, salute);
  brush.restore();
  g.scale(look.scale, look.scale);
  g.drawImage(cel, -88, -98);
  g.restore();
}

function paint(g: Ctx, a: Figure, look: Look, pose: Pose, mounted: boolean, weapon: Weapon, color: string, salute: number): void {
  const { st, t: tick, sub, kind } = a;
  const isHero = kind === C.K_HERO || kind === C.K_REVENANT;
  const [x, y, angle, hip, drop, tilt] = pose.key;
  const [offX, offY, offAngle] = pose.off;
  const hipY = drop - look.leg;
  const cx = hip + Math.round(look.torso * Math.sin(tilt * rad));
  const cy = hipY - Math.round(look.torso * Math.cos(tilt * rad));
  const shoulder = Math.floor(look.w / 3);
  const flourish = salute < 1 ? Math.sin(Math.PI * salute) : 0;
  const { moving, hair: sway } = pose;
  if (pose.turn) {
    if (st === C.ST_ROLL) {
      g.translate(0, pose.tuck ? -20 : -18);
      g.rotate(pose.turn * rad);
      g.translate(0, 18);
    } else {
      const lying = Math.abs(Math.sin(pose.turn * rad));
      g.translate(0, Math.round((look.leg - shoulder - 4) * lying) - look.leg);
      g.rotate(pose.turn * rad);
      g.translate(0, look.leg);
    }
  }

  g.save();
  g.translate(cx, cy);
  if (!pose.tuck) {
    if (isHero) {
      mantle(g, sub, moving || pose.profile, sway);
      if (sub === C.CLS_DANCER) {
        const flow = moving || pose.profile;
        const tieX = Math.round(tilt / 9) - 4;
        const tieY = -12 + pose.nod;
        rect(g, '#8e143d', tieX - 4, tieY - 5, 6, 8);
        g.drawImage(MANE, tieX - (flow ? 21 : 19), tieY - 5 + sway - (flow ? 2 : 0));
        for (let i = 0; i < 3; i++) {
          const rise = (tick + i * 11) % 33;
          rect(g, rise < 16 ? '#ffc03f' : '#f74623', -24 - (rise >> 3), -6 - (rise >> 1), 1, 2);
        }
      } else if (sub === C.CLS_RIME) {
        for (let i = 6; i >= 0; i--) {
          const px = -9 - i - Math.round(Math.sin(i * 0.66 + tick * 0.08) * i * 0.42) - (moving ? i : 0);
          rect(g, '#5577b0', px - 1, i * 3 - 10, 6, 5);
          rect(g, '#89dbfa', px, i * 3 - 11, 5, 4);
          rect(g, i === 6 ? '#28f7df' : '#edfffc', px, i * 3 - 11, 3, 3);
        }
        g.drawImage(MANTLE, -12, -5);
      }
    } else if (kind === C.K_BOSS) {
      regalia(g, sub, tick, sway);
    } else if (kind === C.K_RAIDER) {
      for (let i = 0; i < 14; i++) {
        const row = Math.round(i * 0.35 + sway * i * 0.15);
        rect(g, '#8a1633', -6 - i, row - 4, 1, 4);
        rect(g, '#fc4232', -6 - i, row - 4);
      }
    } else if (kind === C.K_BRUTE) {
      for (let i = 0; i < 3; i++) {
        rect(g, '#837589', -14 + i * 4, -1 - i, 3, 5);
        rect(g, '#ffefbf', -14 + i * 4, -3 - i, 1, 5);
      }
    } else if (kind === C.K_ARCHER) {
      rect(g, '#964936', -11, -2, 5, 11);
      for (let i = 0; i < 3; i++) {
        rect(g, '#c48135', -12 + 2 * i, i - 10, 1, 8);
        rect(g, '#ffefbc', -13 + 2 * i, i - 10, 2, 3);
      }
      rect(g, '#ffcb53', -12, -3, 7, 2);
    }
  }
  const overhead = !pose.unarmed && x < 6 && y < 0;
  if (overhead) {
    arm(g, look, shoulder, x, y, true);
    held(g, a, weapon, x, y, angle, pose.drawn);
    fist(g, look, x, y, true);
  }
  const twin = weapon === 'sabres' && !pose.unarmed;
  if (twin && !pose.contact) held(g, a, weapon, offX, offY, offAngle, false);
  if (isHero || kind === C.K_ARCHER) {
    arm(g, look, -shoulder, offX, offY, false);
    fist(g, look, offX, offY, false);
  }
  g.restore();

  if (!(kind === C.K_BOSS && sub === 1)) {
    leg(g, look, hip, hipY, pose.rear, false);
    leg(g, look, hip, hipY, pose.front, true);
  }
  g.translate(cx, cy);
  g.save();
  g.rotate(tilt * rad);
  if (isHero) {
    const body = pose.profile ? LEAD_COATS[sub] : HERO_TORSOS[sub];
    g.drawImage(body, -Math.floor(body.width / 2), 0);
    if (sub === C.CLS_DANCER && !pose.tuck) {
      for (let i = 0; i < 15; i++) {
        const row = 11 + Math.round(i * (moving || pose.profile ? 0.08 : 0.55) + Math.sin(i * 0.44 + tick * 0.11) * i / 6);
        rect(g, '#8e143d', -6 - i, row, 1, 5);
        rect(g, i === 10 ? '#ffda54' : '#ff5232', -6 - i, row, 1, 2);
      }
    }
  } else {
    const boss = kind === C.K_BOSS;
    const coat = boss ? BOSS_COATS[sub] : FOE_COATS[kind];
    const off = boss ? [-17, -15, -16, -16, -18, -16, -15, -16, -16, -15][sub] : kind === C.K_BRUTE ? -15 : -10;
    g.drawImage(coat, off, boss || kind === C.K_BRUTE ? -2 : -1);
    if (boss && sub === 1) {
      for (let i = -10; i <= 10; i += 4) {
        const d = Math.round(Math.sin(i + tick * 0.1) * 2);
        rect(g, '#31733b', i, 21, 2, 7);
        rect(g, '#1d4431', i + d, 26, 3, 4);
        rect(g, '#b8e07a', i + d, 28);
      }
    }
  }
  g.restore();
  if (kind === C.K_HUSK) {
    for (let i = 0; i < 4; i++) {
      const h = Math.round(3 + 2 * Math.sin(i * 2 + tick * 0.27));
      rect(g, '#c52322', i * 2, -11 - h, 2, h + 1);
      rect(g, '#ff9429', i * 2, -10 - h, 1, h);
    }
  }
  const head = isHero ? (pose.back ? BACK_HEADS : pose.profile ? LEAD_HEADS : GUARD_HEADS)[sub] : kind === C.K_BOSS ? BOSS_HEADS[sub] : FOE_HEADS[kind];
  const hx = -Math.floor(head.width / 2) + (kind === C.K_HUSK ? 4 : 1) + Math.round(tilt / 9);
  const hy = -look.head + pose.nod;
  rect(g, look.shade, Math.round(tilt / 10) - 3, -4, 7, 9);
  const hurt = st === C.ST_HURT || st === C.ST_DOWN || st === C.ST_DEAD;
  const blink = !pose.profile && ((tick + a.id * 47) % 211 < 5 || sub === C.CLS_DANCER && flourish > .72);
  const channel = st === C.ST_CAST || st === C.ST_CHARGE && tick >= C.CHARGE_TICKS;
  const expression = hurt ? 'recoil' : channel ? 'channel' : pose.contact ? 'cry' : blink ? 'blink' : 'rest';
  const warden = isHero && sub === C.CLS_WARDEN;
  if (warden && !overhead) arm(g,look,shoulder,x,y,true);
  if (!warden) drawHead(g,head,hx,hy,kind,sub,expression,tick>>2,pose.back);
  if (isHero) {
    if (sub === C.CLS_SPEAR && !pose.tuck) g.drawImage(FEATHER, hx - 6, hy + 1);
    if (pose.back) cape(g, look.legs, look.shade, look.trim, sway, true);
    if (sub === C.CLS_WARDEN) {
      const sy = pose.tuck ? 0 : offY - 9;
      const sx = pose.tuck ? -12 : offX - 10;
      g.drawImage(OAK, sx, sy);
      if (kind === C.K_HERO && st === C.ST_FREE && !moving && !mounted) {
        const hop = Math.max(Math.round(5 * flourish), 6 - Math.abs(6 - (tick % 140)));
        g.drawImage(ROBIN, sx + 1, sy - 8 - hop);
      }
      drawHead(g,head,hx,hy,kind,sub,expression,tick>>2,pose.back);
    } else if (sub === C.CLS_SPEAR) {
      g.drawImage(PAULDRON, -16, -3 + Math.round(sway / 2));
    } else if (sub === C.CLS_RIME && kind === C.K_HERO && !pose.unarmed) {
      const ox = -22 + Math.round(Math.sin(tick * 0.05));
      const oy = -8 + Math.round(Math.sin(tick * 0.1) * 3) - (st === C.ST_CAST ? 8 : Math.round(10 * flourish));
      for (const dir of [-1, 1]) {
        const flap = Math.round(Math.sin(tick * 0.32) * 4);
        for (let i = 0; i < 5; i++) {
          const wy = oy + 6 + Math.round(flap * i / 4);
          rect(g, '#66b6dd', ox + dir * (6 + i), wy, 1, 6 - i);
          rect(g, '#dcfffc', ox + dir * (6 + i), wy, 1, 2);
        }
      }
      g.drawImage(OWL, ox - 6, oy);
      if (tick % 134 < 8) rect(g, '#62a1cd', ox - 4, oy + 4, 9);
    }
  }
  if (twin && pose.contact) {
    held(g, a, weapon, offX, offY, offAngle, false);
    fist(g, look, offX, offY, false);
  }
  if (!overhead && !warden) arm(g, look, shoulder, x, y, true);
  if (!pose.unarmed && !overhead) {
    const tip = held(g, a, weapon, x, y, angle, pose.drawn, pose.contact ? 1 : pose.trail ? .45 : 0);
    trail(g, pose, tick, tip, color);
    if (pose.charge > 0.45 || weapon === 'spear' && (flourish || st === C.ST_FREE && tick % 120 > 102)) {
      glint(g, x + Math.round(Math.cos(angle * rad) * tip), y + Math.round(Math.sin(angle * rad) * tip),
        color, 3 + (tick >> 1) % 4);
    }
  }
  if (!overhead) fist(g, look, x, y, true);
  if (pose.drawn) fist(g, look, x - 12, y, false);
  if (kind === C.K_SHIELD || (kind === C.K_BOSS && sub === 2)) {
    const block = a.buf > 0 && (st === C.ST_FREE || st === C.ST_WINDUP);
    g.save();
    g.translate(block ? 7 : pose.profile ? -11 : 0, block ? -4 : 0);
    shield(g, block && a.buf > 5);
    g.restore();
  }
  if (kind === C.K_HEXER) glint(g, -12, sway - 2, '#c461ff', 4);
}

function held(g: Ctx, a: Figure, weapon: Weapon, x: number, y: number, angle: number, drawn: boolean, extension = 0): number {
  g.save();
  g.translate(x, y);
  g.rotate(angle * rad);
  g.translate(-6, 0);
  const reach = drawWeapon(g, weapon, a, a.t, drawn, extension);
  g.restore();
  return reach - 6;
}

function cape(g: Ctx, dark: string, mid: string, light: string, sway: number, moving: boolean): void {
  for (let y = 0; y < 22; y++) {
    const x = -6 - Math.round(y * (moving ? 0.87 : 0.5) + sway * (y / 22));
    const w = Math.min(14, 6 + y, (23 - y) * 3);
    rect(g, dark, x, y, w, 1);
    rect(g, mid, x + 1, y, Math.ceil(w / 3), 1);
    if (y === 18 || y === 19) rect(g, light, x, y, w, 1);
  }
}

function mantle(g: Ctx, sub: number, moving: boolean, sway: number): void {
  if (sub === C.CLS_SPEAR) cape(g, '#222051', '#3b46b6', '#76cfff', sway, moving);
  if (sub === C.CLS_RIME) cape(g, '#31426b', '#528cb6', '#a8fff7', sway, moving);
  if (sub === C.CLS_WARDEN || sub === C.CLS_RIME) return;
  const [edge, fold] = sub === C.CLS_DANCER ? ['#ff4a26', '#aa1537']
    : ['#ffd34c', '#ea641e'];
  for (let i = 0; i < 21; i++) {
    const y = Math.round(1 + Math.sin(i * 0.26) * 2 + i * ((moving ? 0 : 0.36) + sway / 17));
    rect(g, fold, -5 - i, y, 1, i > 17 ? 2 : 4);
    rect(g, edge, -5 - i, y, 1, 2);
    if (i > 6 && i < 20) rect(g, fold, -5 - i, y + Math.floor(i / 3), 1, 2);
  }
}

export function regalia(g: Ctx, sub: number, tick: number, sway: number): void {
  if (sub === 0 || sub === 4) {
    // A row of smoking chimneys on Vesh, ragged burning banners on the king.
    for (let i = 0; i < 3; i++) {
      const x = -21 + 4 * i;
      const y = -5 - i * 4 + sway;
      if (!sub) {
        rect(g, '#4c2533', x, y, 4, 20);
        rect(g, '#b25032', x, y, 1, 19);
        rect(g, '#923133', x - 1, y - 1, 5, 3);
        rect(g, '#ff9129', x - 1, y - 1, 5);
      }
      const heat = Math.round(3 + 2 * Math.sin(tick * 0.28 + i * 2));
      rect(g, '#ed3016', x, y - heat, 3, heat);
      rect(g, '#ffd749', x + 1, y + 1 - heat, 1, heat - 1);
    }
    if (sub === 4) {
      for (let i = 0; i < 17; i++) {
        const bottom = 25 - (i * 3 % 5);
        const x = -i - 7;
        rect(g, '#54122d', x, -Math.floor(i / 2), 1, bottom + Math.floor(i / 2));
        rect(g, '#9e1730', x, bottom - 7, 1, 7);
        rect(g, '#fb4817', x, bottom - 2, 1, 2);
      }
    }
  } else if (sub === 1) {
    for (let i = 0; i < 5; i++) {
      const x = -15 - Math.round(Math.sin(i + tick * 0.05) * 3);
      rect(g, '#539736', x, -3 + 4 * i, 2, 6);
      rect(g, '#d7e874', x - 1, -3 + 4 * i, 2);
    }
  } else if (sub === 2) {
    cape(g, '#1b214c', '#2542ab', '#fcc351', sway, false);
    for (let j = 0; j < 3; j++) {
      for (let i = 0; i < 12 - j * 2; i++) {
        const x = -11 - i;
        const y = 2 + j * 5 - i;
        rect(g, '#3864ae', x, y, 1, 6);
        rect(g, '#83f1ff', x, y, 1, 3);
        rect(g, '#fff', x, y);
      }
    }
  } else if (sub >= C.DUNES) {
    const cloth = sub===C.DUNES ? '#30396a' : sub===C.MINES ? '#483261' : '#9d1439';
    cape(g, '#27122e', cloth, sub===C.MINES ? '#74ecf9' : '#ffd685', sway, false);
  } else if (sub === C.QUAY || sub === C.OBSERVATORY) {
    const sea = sub === C.QUAY;
    cape(g, sea ? '#18163e' : '#2c1444', sea ? '#30396a' : '#653393', '#ffcc51', sway, false);
  } else {
    cape(g, '#254691', '#4686c4', '#befaff', sway, false);
    for (let i = -2; i <= 2; i++) {
      const x = -16 + i * 2;
      const y = Math.abs(i * 2) - 7;
      rect(g, '#709ada', x, y, 2, 16);
      rect(g, '#8effff', x, y - 1, 1, 10);
      rect(g, '#fff', x, y - 2, 1, 4);
    }
  }
}

export function shield(g: Ctx, glint: boolean): void {
  for (let y = 0; y < 19; y++) {
    const w = Math.min(6, y + 3, 19 - y);
    rect(g, INK, 6 - w, y, w * 2 + 2);
    rect(g, glint ? '#fff' : '#f1b458', 7 - w, y, w * 2);
    if (w > 1 && y > 0) rect(g, glint ? '#fff' : '#476087', 8 - w, y, w * 2 - 2);
    if (w > 2 && y > 1) rect(g, glint ? '#fff' : '#283556', 8 - w, y, w - 1);
  }
  rect(g, '#fff2b0', 6, 4, 2, 9);
  rect(g, '#fff2b0', 4, 7, 6, 3);
  rect(g, '#ef5941', 6, 7, 2, 3);
}
