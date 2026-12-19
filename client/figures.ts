import * as C from '../shared/constants.ts';
import { swingOf } from '../shared/simulation.ts';
import type { Actor, Player } from '../shared/types.ts';
import { HERO_ARMS, HERO_HEADS, HERO_TORSOS, FEATHER, MANE, MANTLE, OAK, OWL, PAULDRON, ROBIN, SPROUT, WRAITH } from './heroes.ts';
import { BOSS_HEADS, FOE_HEADS, BOSS_COATS, FOE_COATS } from './foes.ts';
import { INK, rect, type Ctx } from './pixels.ts';
import { drawWeapon } from './weapons.ts';

interface Look {
  w: number; torso: number; leg: number; head: number; scale: number;
  skin: string; body: string; trim: string; legs: string; weapon: string;
  shade: string;
}
interface Pose { flash: boolean; sweep: [number, number] | null; shoulderY: number; shoulderX: number; reach: number }

const HERO_LOOKS: Look[] = [
  { w: 20, torso: 16, leg: 12, head: 16, scale: 1.06, skin: '#e0a878', body: '#5f7a4a', shade: '#48603a', trim: '#c9953a', legs: '#3d3226', weapon: 'hammer' },
  { w: 12, torso: 14, leg: 16, head: 18, scale: 1, skin: '#d99a6c', body: '#c8443c', shade: '#9a2c30', trim: '#f2c14e', legs: '#4a1f2a', weapon: 'sabres' },
  { w: 15, torso: 16, leg: 16, head: 20, scale: 1, skin: '#c8b8a8', body: '#3f5fb0', shade: '#2c4488', trim: '#9fe8ff', legs: '#232c4f', weapon: 'spear' },
  { w: 14, torso: 15, leg: 14, head: 21, scale: 1, skin: '#e8c8b0', body: '#2f8a8a', shade: '#1f6468', trim: '#f4fbff', legs: '#1c3c48', weapon: 'glaive' },
];
const FOE_LOOKS: Record<number, Look> = {
  [C.K_HUSK]: { w: 10, torso: 12, leg: 10, head: 12, scale: 1.14, skin: '#5c5662', body: '#3b3540', shade: '#2a2530', trim: '#ff7a2a', legs: '#2a2530', weapon: 'claws' },
  [C.K_RAIDER]: { w: 12, torso: 13, leg: 12, head: 13, scale: 1.18, skin: '#c9a27a', body: '#6e1f2e', shade: '#4e1420', trim: '#d8c8a0', legs: '#2e1a20', weapon: 'blade' },
  [C.K_BRUTE]: { w: 19, torso: 15, leg: 11, head: 14, scale: 1.35, skin: '#9a8f6a', body: '#4a5a3a', shade: '#38462c', trim: '#2c2a22', legs: '#33301f', weapon: 'club' },
  [C.K_ARCHER]: { w: 10, torso: 12, leg: 12, head: 12, scale: 1.14, skin: '#c9a27a', body: '#4a5a34', shade: '#364226', trim: '#b89a5a', legs: '#2a2a1e', weapon: 'bow' },
  [C.K_SHIELD]: { w: 13, torso: 14, leg: 10, head: 15, scale: 1.14, skin: '#b0a090', body: '#5a6880', shade: '#434e64', trim: '#c8d4e8', legs: '#2c3444', weapon: 'blade' },
  [C.K_HEXER]: { w: 12, torso: 14, leg: 11, head: 15, scale: 1.14, skin: '#a890b8', body: '#4a2a6a', shade: '#341c4e', trim: '#d08aff', legs: '#341c4e', weapon: 'staff' },
  [C.K_BOMBER]: { w: 10, torso: 10, leg: 8, head: 10, scale: 1.16, skin: '#8ab06a', body: '#6a4a2a', shade: '#4e3620', trim: '#2c2a22', legs: '#3a2a1a', weapon: 'bomb' },
};
const BOSS_LOOKS: Look[] = [
  { w: 20, torso: 17, leg: 13, head: 17, scale: 1.65, skin: '#d08a5a', body: '#7a2a1a', shade: '#541a10', trim: '#f2c14e', legs: '#3a1810', weapon: 'greataxe' },
  { w: 18, torso: 16, leg: 11, head: 17, scale: 1.65, skin: '#7a9a6a', body: '#2a4a34', shade: '#1c3424', trim: '#b8e07a', legs: '#1a2a1c', weapon: 'staff' },
  { w: 20, torso: 17, leg: 13, head: 17, scale: 1.65, skin: '#9fb0c8', body: '#22304f', shade: '#162238', trim: '#9fe8ff', legs: '#141c30', weapon: 'greataxe' },
  { w: 20, torso: 17, leg: 13, head: 17, scale: 1.7, skin: '#b8d4e8', body: '#4a6a9a', shade: '#344e78', trim: '#f4fbff', legs: '#2a3a5a', weapon: 'maul' },
  { w: 21, torso: 19, leg: 13, head: 20, scale: 1.85, skin: '#3a2a30', body: '#1a1016', shade: '#0c0608', trim: '#ff7a2a', legs: '#120a0e', weapon: 'greataxe' },
];
const REVENANT_TINT = { skin: '#8b6fb0', body: '#2a1040', shade: '#180828', legs: '#180828', trim: '#ff4be0' };

export function lookOf(a: Pick<Actor, 'kind' | 'sub'>): Look {
  if (a.kind === C.K_HERO) return HERO_LOOKS[a.sub] ?? HERO_LOOKS[0];
  if (a.kind === C.K_REVENANT) return { ...(HERO_LOOKS[a.sub] ?? HERO_LOOKS[0]), ...REVENANT_TINT, scale: 1.25 };
  if (a.kind === C.K_BOSS) return BOSS_LOOKS[a.sub] ?? BOSS_LOOKS[0];
  return FOE_LOOKS[a.kind] ?? FOE_LOOKS[C.K_HUSK];
}

type Figure = Pick<Actor, 'kind' | 'sub' | 'id' | 'face' | 'st' | 't' | 'vx' | 'vy' | 'z' |
  'run' | 'combo' | 'frz' | 'flash' | 'buf'>;

export function drawIdle(g: Ctx, sub: number, tick: number, salute: number): void {
  const look = HERO_LOOKS[sub];
  drawFigure(g, {
    kind: C.K_HERO, sub, id: sub + 1, face: 1, st: C.ST_FREE,
    t: 0, vx: 0, vy: 0, z: 0, run: 0, combo: 0, frz: 0, flash: 0, buf: 0,
  }, look, 0, tick, look.weapon, undefined, salute);
}

export function drawFigure(g: Ctx, a: Figure, look: Look, footY: number, tick: number, weapon: string, p?: Player, salute = 1): Pose {
  const mounted = footY < 0;
  const flourish = salute < 1 ? Math.sin(Math.PI * salute) : 0;
  if (a.frz) tick = 0;
  const flash = a.flash > 2 || (a.kind === C.K_BOMBER && a.st === C.ST_WINDUP && (a.t & 7) < 3);
  const st = a.st;
  const moving = Math.abs(a.vx) + Math.abs(a.vy) > 0.15 && a.z <= 0 && (st === C.ST_FREE || st === C.ST_TACKLE) && a.frz === 0;
  const idle = st === C.ST_FREE && !moving;
  const breath = Math.sin(tick * [0.049, 0.10, 0.055, 0.069][a.sub % 4] + a.id);
  const pace = a.kind === C.K_HERO ? [0.24, 0.36, 0.29, 0.26][a.sub] : 0.3;
  const phase = moving ? tick * (a.run || st === C.ST_TACKLE ? pace * 1.65 : pace) : 0;
  let legA = Math.round(Math.sin(phase) * 4);
  let legB = -legA;
  let bob = moving ? Math.round(Math.abs(Math.sin(phase))) : 0;
  let arm = 0.9;
  let lean = 0;
  let lying = false;
  let crouch = 0;
  let L = look.leg;
  let flip = 1;
  let spin = 0;
  let thrust = 0;
  let sweep: [number, number] | null = null;
  const isHero = a.kind === C.K_HERO || a.kind === C.K_REVENANT;
  const ranged = weapon === 'bow' || weapon === 'chakram' || weapon === 'bombhand';

  if (st === C.ST_ATTACK) {
    if (a.kind === C.K_HERO) {
      const dur = p ? swingOf(p).ticks : C.HERO[a.sub].atkTicks;
      const k = Math.min(1, a.t / (dur * 0.5));
      if (ranged) {
        arm = weapon === 'bow' ? -0.1 : -1.8 + k * 2.2;
      } else if (weapon === 'spear' || weapon === 'skylance') {
        // Extend to full reach on the same tick as the melee strike.
        const hit = Math.max(2, Math.floor(dur * 0.4));
        thrust = Math.max(0, 1 - Math.abs(a.t - hit) / hit);
        arm = (a.combo === 1 ? -0.15 : 0.12) - (1 - thrust) * 0.45;
        lean = thrust * 0.18;
      } else {
        let from = -2.0, to = 0.6;
        if (a.combo === 1) { from = 0.9; to = -1.4; }
        if (a.combo === 2) { from = -2.7; to = 1.0; lean = 0.15; }
        if (weapon === 'hammer') {
          lean = -0.14 + k * 0.34;
          crouch = Math.round(k * 2);
        } else if (weapon === 'sabres') {
          legA = a.combo === 1 ? -2 : 2;
          legB = -legA;
        }
        arm = from + (to - from) * k;
        if (k > 0.15 && a.t < dur * 0.8) sweep = [from, arm];
      }
    } else if (weapon === 'bow') {
      arm = -0.05;
    } else if (weapon === 'staff') {
      arm = -1.2;
    } else {
      const k = Math.min(1, a.t / 7);
      arm = -2.3 + k * 3.1;
      lean = 0.12;
      if (a.t < 12) sweep = [-2.3, arm];
    }
  } else if (st === C.ST_WINDUP) {
    arm = weapon === 'bow' ? -0.05 : weapon === 'bomb' ? -1.57 : -2.4 + Math.sin(a.t * 0.9) * 0.12;
    lean = weapon === 'bow' ? 0 : -0.1;
  } else if (st === C.ST_TACKLE) {
    arm = -0.1; lean = 0.35;
  } else if (st === C.ST_AIR) {
    legA = 3; legB = -2; arm = -0.6;
  } else if (st === C.ST_AIRATK) {
    const k = Math.min(1, a.t / 8);
    arm = -2.2 + k * 3.4; legA = 4; legB = -3; lean = 0.2;
    if (a.t < 14) sweep = [-2.2, arm];
  } else if (st === C.ST_SPIN) {
    arm = 0; flip = Math.floor(a.t / 3) % 2 ? -1 : 1;
    sweep = [0, Math.PI * 2];
  } else if (st === C.ST_ROLL) {
    spin = (a.t / C.ROLL_TICKS) * Math.PI * 2 * (a.vx * a.face < 0 ? -1 : 1); crouch = 7; arm = -1.35;
  } else if (st === C.ST_MOUNTATK) {
    arm = -0.3; lean = 0.2;
  } else if (st === C.ST_CAST) {
    arm = -1.24 + Math.sin(a.t * 0.45) * 0.08;
  } else if (st === C.ST_HURT) {
    lean = -0.3; arm = 1.3;
  } else if (st === C.ST_DOWN || st === C.ST_DEAD) {
    lying = a.z <= 0;
    lean = lying ? 0 : -0.9;
    arm = 1.5;
  } else if (st === C.ST_GETUP) {
    crouch = 4; lean = 0.3;
  } else if (st === C.ST_KNEEL) {
    crouch = 5; arm = 1.4; lean = 0.1;
  } else if (st === C.ST_FALL) {
    arm = -2.6; legA = 3; legB = -3;
  } else {
    if (!moving) bob = Math.sin(tick * 0.06 + a.id) > 0.3 ? 1 : 0;
    if (moving && a.run) lean = 0.13;
    if (isHero) {
      if (idle) bob = Math.round(breath * 0.75);
      if (a.sub === C.CLS_DANCER) {
        crouch = moving ? 3 : 2;
        lean = moving ? 0.22 : 0;
        if (moving) bob *= 2;
      } else if (a.sub === C.CLS_WARDEN) {
        if (moving) lean += 0.06;
      } else if (a.sub === C.CLS_RIME && !mounted) {
        // Ysolde skates just clear of the ground, toes trailing her cape.
        footY -= 3 + Math.round(breath * 1.5);
        legA = moving ? -5 : -1;
        legB = moving ? -6 : 1;
        bob = 0;
      }
    }
    if (a.kind === C.K_HUSK) {
      lean = 0.2 + 0.07 * breath;
      legA = Math.round(legA * 0.5);
      crouch = Math.round(1.5 + 1.5 * breath);
    }
    if (a.kind === C.K_BRUTE) { lean = 0.12; crouch = 2; bob *= 2; }
    if (a.kind === C.K_ARCHER) { lean = 0.095; crouch = 2; }
    if (a.kind === C.K_BOMBER) { lean = 0.13; bob *= 3; }
    if (a.kind === C.K_HEXER || (a.kind === C.K_BOSS && a.sub === 4)) {
      footY -= 3 + Math.round(2 * breath);
    }
    arm = guardAngle(weapon, moving);
    if (isHero && idle) {
      arm += breath * [0.055, 0.18, 0.034, 0.09][a.sub];
      if (flourish) {
        if (a.sub === C.CLS_DANCER) arm += salute * Math.PI * 2;
        if (a.sub === C.CLS_WARDEN) arm -= flourish * 0.2;
        if (a.sub === C.CLS_SPEAR) arm -= flourish * 0.28;
        if (a.sub === C.CLS_RIME) arm -= flourish * 0.32;
      }
    }
  }
  if (mounted) { L = 4; legA = 3; legB = 3; crouch = 0; }
  L -= crouch;

  g.save();
  g.translate(0, footY);
  g.scale(a.face * flip * look.scale, look.scale);
  if (lying) {
    g.translate(14, -9);
    g.rotate(-Math.PI / 2);
  } else if (spin) {
    const center = Math.round((L + look.torso + look.head) / 2);
    g.translate(0, -center);
    g.rotate(spin);
    g.translate(0, center);
  } else if (lean) {
    g.rotate(lean);
  }
  // Pose from the hips up. Feet stay planted through the breathing cycle.
  const top = -L - look.torso - bob;
  const sway = Math.round(Math.sin(phase || tick * 0.08 + a.id) * (moving ? 3 : 1));
  g.translate(0, top);
  if (isHero) {
    mantle(g, a.sub, moving, sway);
    if (a.sub === C.CLS_DANCER) {
      rect(g, '#8e143d', -10, -16 + sway, 6, 6);
      g.drawImage(MANE, -25, -21 + sway);
      for (let i = 0; i < 3; i++) {
        const rise = (tick + i * 11) % 33;
        rect(g, rise < 16 ? '#ffc03f' : '#f74623', -25 - (rise >> 3), -9 - (rise >> 1), 1, 2);
      }
    } else if (a.sub === C.CLS_WARDEN) {
      g.drawImage(SPROUT, -16, -18 + sway);
      g.drawImage(SPROUT, 5, -19);
    } else if (a.sub === C.CLS_RIME) {
      // Overlapping plaits curve independently behind the ruff.
      for (let i = 6; i >= 0; i--) {
        const x = -10 - i - Math.round(Math.sin(i * 0.66 + tick * 0.08) * i * 0.42);
        rect(g, '#5577b0', x - 1, i * 3 - 10, 6, 5);
        rect(g, '#89dbfa', x, i * 3 - 11, 5, 4);
        rect(g, i === 6 ? '#28f7df' : '#edfffc', x, i * 3 - 11, 3, 3);
      }
      g.drawImage(MANTLE, -12, -5);
    }
  } else if (a.kind === C.K_BOSS) {
    regalia(g, a.sub, tick, sway);
  } else if (a.kind === C.K_RAIDER) {
    for (let i = 0; i < 10; i++) {
      const row = Math.round(i * 0.5 + sway * i * 0.15);
      rect(g, '#8a1633', -6 - i, row - 4, 1, 4);
      rect(g, '#fc4232', -6 - i, row - 4);
    }
  } else if (a.kind === C.K_BRUTE) {
    for (let i = 0; i < 3; i++) {
      rect(g, '#837589', -14 + i * 4, -1 - i, 3, 5);
      rect(g, '#ffefbf', -14 + i * 4, -3 - i, 1, 5);
    }
  } else if (a.kind === C.K_ARCHER) {
    rect(g, '#964936', -11, -2, 5, 11);
    for (let i = 0; i < 3; i++) {
      rect(g, '#c48135', -12 + 2 * i, i - 10, 1, 8);
      rect(g, '#ffefbc', -13 + 2 * i, i - 10, 2, 3);
    }
    rect(g, '#ffcb53', -12, -3, 7, 2);
  }
  const floating = isHero && a.sub === C.CLS_RIME;
  const stride = moving && !mounted && !floating ? Math.cos(phase) * (a.run ? 6 : 4) : 0;
  const spread = mounted ? 2 : Math.floor(look.w / 3);
  const hip = look.torso - 2;
  const stance = isHero && !mounted ? [2, 5, 2, 0][a.sub] : 0;
  boot(g, look, hip, -spread - stance + legB, -top - Math.max(0, Math.round(stride)) - (floating && !mounted ? 4 : 0), false);
  boot(g, look, hip, spread + stance + legA, -top + Math.min(0, Math.round(stride)), true);
  if (isHero) {
    const body = HERO_TORSOS[a.sub];
    g.drawImage(body, -Math.floor(body.width / 2), 0);
    if (a.sub === C.CLS_DANCER) {
      for (let i = 0; i < 12; i++) {
        const y = 11 + Math.round(i * (moving ? 0.08 : 0.55) + Math.sin(i * 0.44 + tick * 0.11) * i / 6);
        rect(g, '#8e143d', -6 - i, y, 1, 5);
        rect(g, i === 10 ? '#ffda54' : '#ff5232', -6 - i, y, 1, 2);
      }
    }
    if (mounted) boot(g, look, hip, 3, -top + 5, true);
  } else {
    const boss = a.kind === C.K_BOSS;
    const coat = boss ? BOSS_COATS[a.sub] : FOE_COATS[a.kind];
    const off = boss ? [-17, -15, -16, -16, -18][a.sub] : a.kind === C.K_BRUTE ? -15 : -10;
    g.drawImage(coat, off, boss || a.kind === C.K_BRUTE ? -2 : -1);
    if (boss && a.sub === 1) {
      // Roots drag along the bog in place of feet.
      for (let i = -10; i <= 10; i += 4) {
        const d = Math.round(Math.sin(i + tick * 0.1) * 2);
        rect(g, '#31733b', i, 20, 2, 5);
        rect(g, '#1d4431', i + d, 23, 3, 3);
        rect(g, '#b8e07a', i + d, 24);
      }
    }
  }

  if (a.kind === C.K_HUSK) {
    for (let i = 0; i < 4; i++) {
      const h = Math.round(3 + 2 * Math.sin(i * 2 + tick * 0.27));
      rect(g, '#c52322', i * 2, -11 - h, 2, h + 1);
      rect(g, '#ff9429', i * 2, -10 - h, 1, h);
    }
  }
  const head = isHero ? HERO_HEADS[a.sub] : a.kind === C.K_BOSS ? BOSS_HEADS[a.sub] : FOE_HEADS[a.kind];
  const nod = isHero && st === C.ST_HURT ? -2 : isHero && st === C.ST_ATTACK ? 2 : 0;
  const hx = -Math.floor(head.width / 2) + (a.kind === C.K_HUSK ? 4 : 1) + nod;
  const hy = -look.head + (st === C.ST_KNEEL ? 4 : 0);
  g.drawImage(head, hx, hy);
  if (isHero) {
    g.save();
    g.translate(nod, 0);
    if (a.sub === C.CLS_SPEAR) g.drawImage(FEATHER, -16, hy + 2);
    const eyes = [11, 12, 14, 15][a.sub] + hy;
    if (a.kind === C.K_REVENANT) {
      g.drawImage(WRAITH, -3, eyes - 6);
    } else if (st === C.ST_HURT || st === C.ST_ATTACK && a.combo === 2) {
      for (const x of [0, 6]) {
        rect(g, INK, x, eyes, 3, 2);
        rect(g, '#fff1be', x, eyes + 1, 2);
      }
      if (a.sub !== C.CLS_WARDEN) rect(g, '#75223c', 2, eyes + 3, 4, 2);
    } else if (st === C.ST_CAST) {
      const color = look.trim;
      rect(g, color, 0, eyes, 5, 2); rect(g, color, 6, eyes, 3, 2);
      rect(g, '#fff', 3, eyes, 1, 2); rect(g, '#fff', 7, eyes, 1, 2);
    } else if (a.sub === C.CLS_DANCER && flourish > 0.72) {
      rect(g, INK, -1, eyes, 4, 2);
      rect(g, '#ffb060', -1, eyes + 1, 4);
    } else if ((tick + a.id * 47) % 211 < 6 || lying) {
      rect(g, INK, 0, eyes, 4, 2); rect(g, INK, 6, eyes, 3, 2);
    }
    g.restore();
    const back = HERO_ARMS[a.sub];
    g.drawImage(back, -spread - back.width + 2, (moving ? legB >> 1 : 0) + 1);
    const life = a.kind === C.K_HERO && !lying && st !== C.ST_ROLL && st !== C.ST_DOWN;
    if (a.sub === C.CLS_WARDEN) {
      const lifted = st === C.ST_TACKLE || st === C.ST_ATTACK || st === C.ST_CAST;
      const sy = lifted ? -3 : 3 + (moving ? legB >> 1 : 0);
      g.drawImage(OAK, -22, sy);
      if (life && idle && !mounted) {
        const hop = Math.max(Math.round(5 * flourish), 6 - Math.abs(6 - (tick % 140)));
        g.drawImage(ROBIN, -21, sy - 8 - hop);
      }
    } else if (a.sub === C.CLS_SPEAR) {
      g.drawImage(PAULDRON, -17, -3 + (moving ? legB >> 1 : 0));
    } else if (a.sub === C.CLS_RIME && life) {
      const x = -21 + Math.round(Math.sin(tick * 0.05));
      const y = -8 + Math.round(Math.sin(tick * 0.1) * 3) - (st === C.ST_CAST ? 8 : Math.round(10 * flourish));
      for (const dir of [-1, 1]) {
        const flap = Math.round(Math.sin(tick * 0.32) * 4);
        for (let i = 0; i < 5; i++) {
          const wy = y + 6 + Math.round(flap * i / 4);
          rect(g, '#66b6dd', x + dir * (6 + i), wy, 1, 6 - i);
          rect(g, '#dcfffc', x + dir * (6 + i), wy, 1, 2);
        }
      }
      g.drawImage(OWL, x - 6, y);
      if (tick % 134 < 8) rect(g, '#62a1cd', x - 4, y + 4, 9);
    }
    if (weapon === 'sabres' && st !== C.ST_ROLL) {
      g.save();
      g.translate(-8, 12 + (moving ? legB >> 1 : 0));
      g.rotate(st === C.ST_ATTACK ? arm + 0.55 : moving ? 3.25 : 2.79 + breath * 0.16);
      g.translate(-6, 0);
      drawWeapon(g, weapon, a, tick);
      g.restore();
    }
  }

  if (st === C.ST_ROLL) {
    g.restore();
    return { flash, sweep: null, shoulderY: 0, shoulderX: 0, reach: 0 };
  }
  // The wrist turns independently at rest, leaving the face and both hands visible.
  const braced = st === C.ST_FREE || st === C.ST_MOUNTATK || st === C.ST_TACKLE || st === C.ST_CAST;
  const extension = weapon === 'staff' || weapon === 'maul' ? 10 : isHero ? 8 : 5;
  const gripX = braced ? spread + extension : 1 + Math.round(9 * Math.cos(arm) + thrust * 4);
  const restY = isHero && idle
    ? [9, 6, 10, 10][a.sub] + Math.round(breath - [6, 3, 0, 4][a.sub] * flourish) : 9;
  const gripY = st === C.ST_CAST ? 0 : braced ? (st === C.ST_TACKLE ? 5 : restY) : 4 + Math.round(9 * Math.sin(arm));
  const shoulder = spread - 1;
  g.save();
  g.translate(shoulder, 4);
  g.rotate(Math.atan2(gripY - 4, gripX - shoulder));
  const length = Math.round(Math.hypot(gripY - 4, gripX - shoulder));
  rect(g, INK, -1, -3, length + 2, 6);
  rect(g, look.shade, 0, -2, length, 4);
  rect(g, look.body, 0, -2, length, 2);
  if (isHero) {
    rect(g, look.skin, 1, -1, Math.max(1, length - 5), 2);
    rect(g, look.legs, length - 3, -2, 3, 4);
    rect(g, look.trim, length - 1, -2, 1, 4);
  }
  rect(g, look.trim, length - 4, -2, 2, 4);
  g.restore();

  g.save();
  g.translate(gripX, gripY);
  g.rotate(arm);
  g.translate(-6, 0);
  const reach = drawWeapon(g, weapon, a, tick);
  if (weapon === 'spear' && (flourish || (idle && tick % 120 > 94))) {
    for (let i = 0; i < 10; i++) {
      const row = (i % 3) - 7;
      rect(g, i % 2 ? '#6fdfff' : '#f1fffb', 18 + i * 2, row + (tick & 1), 2, 2);
    }
  }
  if (thrust > 0.5) {
    rect(g, '#79e9ff', reach - 11, -4, 17);
    rect(g, '#e1fbff', reach + 1, -1, 7, 2);
    rect(g, '#9cb2ff', reach - 17, 3, 21);
  }
  g.restore();
  rect(g, INK, gripX - 2, gripY - 2, 5, 5);
  rect(g, look.skin, gripX - 1, gripY - 2, 4, 3);
  rect(g, '#fff2c69c', gripX, gripY - 2, 2, 1);
  rect(g, look.shade, gripX - 1, gripY + 1, 3, 1);
  if (a.kind === C.K_SHIELD || (a.kind === C.K_BOSS && a.sub === 2)) shield(g, a.buf > 0);
  if (a.kind === C.K_HEXER) {
    const y = -2 + Math.round(breath * 2);
    rect(g, '#ae55ff', -14, y, 7, 3);
    rect(g, '#dd67ff', -12, y - 2, 3, 7);
    rect(g, '#fff0f8', -12, y, 3, 3);
  }
  g.restore();
  const shoulderY = (top + 4) * look.scale;
  return {
    flash, sweep: sweep && [sweep[0] + lean, sweep[1] + lean],
    shoulderY: Math.cos(lean) * shoulderY, shoulderX: look.scale - Math.sin(lean) * shoulderY,
    reach: (reach + 3) * look.scale,
  };
}

function guardAngle(weapon: string, moving: boolean): number {
  switch (weapon) {
    case 'hammer': return moving ? -0.97 : -1.24;
    case 'sabres': return moving ? 0.27 : -0.87;
    case 'spear': case 'skylance': return moving ? -0.43 : -1.32;
    case 'glaive': return moving ? -0.55 : -1.07;
    case 'bomb': return -1.44;
    case 'staff': return -1.15;
    case 'bow': case 'claws': return 0.15;
    case 'club': case 'maul': case 'greataxe': return -1.12;
    default: return -0.54;
  }
}

function boot(g: Ctx, look: Look, hip: number, x: number, floor: number, near: boolean): void {
  const width = look.w >= 20 ? 8 : look.w > 15 ? 6 : 5;
  const start = (near ? 1 : -1) * Math.floor(look.w / 4);
  const height = floor - hip;
  const shin = Math.min(7, height - 1);
  // Bend at the knee, keeping the thigh attached even at full stride.
  for (let i = 0; i < height; i++) {
    const t = i / height;
    const dx = Math.round(start + (x - start) * t + Math.sin(t * Math.PI) * (near ? 2 : 1));
    const left = dx - 2;
    const greave = height - i <= shin;
    rect(g, INK, left - 1, hip + i, width + 1);
    rect(g, greave ? look.shade : look.legs, left, hip + i, width);
    if (greave) {
      rect(g, near ? look.body : look.legs, left + 2, hip + i, width - 2);
      if (i === height - shin || (i === height - shin + 2 && look.weapon === 'sabres')) rect(g, look.trim, left, hip + i, width);
      else if (near) rect(g, '#ffffff40', left + 2, hip + i);
    }
  }
  const left = x - 2;
  rect(g, INK, left - 1, floor - 3, width + 3, 3);
  rect(g, look.legs, left, floor - 2, width + 2);
  rect(g, '#8e5353', left + 1, floor - 4, 2);
  rect(g, near ? look.legs : '#332137', left + 1, floor - 3, width, 2);
  rect(g, near ? look.trim : look.body, left + width - 2, floor - 3, 3, 1);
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

function regalia(g: Ctx, sub: number, tick: number, sway: number): void {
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

function shield(g: Ctx, glint: boolean): void {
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
