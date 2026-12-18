import * as C from '../shared/constants.ts';
import { useTarget } from '../shared/simulation.ts';
import type { Actor, State } from '../shared/types.ts';
import { PROPS } from './details.ts';
import { INK, pixels, rect, type Ctx } from './pixels.ts';

const palette = {
  k: INK, d: '#352039', m: '#554766', s: '#86829b', S: '#d3d5d9', w: '#fffbd5',
  b: '#773435', a: '#b75830', A: '#ea954b', g: '#ffac28', G: '#ffe275',
  r: '#ee2832', R: '#931134', h: '#ff7040', v: '#22588a', l: '#2aaace', L: '#6cfff7',
  p: '#236259', P: '#51d97e', j: '#caff98',
};

const keg = pixels(palette, `
  .........ddGG
  ........daG
  .......ggAg
  ..AAAAAbbbbaAAAA
  .ggGGGGggggggggga
  .abbRRRbbbbRRRRba
  .rhrRrrrRrrrRrhrr
  .rhrRrrrRrrrRrhrr
  sSssmmsssssmmssSSs
  mmmkkmmmmmmmkmmmmd
  RrhrRrwwwwwwRrhrrR
  RrhrRwwwwwwwwrhrrR
  RrhrRwkwwwkkwrhrrR
  RrhrRwkkwwkkwrhrrR
  RrhrRrwwwkwwRrhrrR
  RrhrRrRwkwkwRrhrrR
  RrhrRrrrRrrrRrhrrR
  sSssmmsssssmmssSSs
  mmkkmdmmmddmkmmmmd
  .RrrRrrrRrrrRrrrR
  .RRRRRrrRrrRRRRRR
  ..bbbbbbbbbbbbbb`);

const crystal = pixels(palette, `
  ...........w
  ..........wwL
  .........wwLLl
  ........wwLLLlv
  .......wwLLLllv
  .......wLwLlLlv
  .......wLwLlllv
  .......LwwLlllv
  ..w....LLwLlllv....w
  ..wL...LLwLllvv...wL
  .wwwLl.LLwLllvv..wwLl
  .LLwLllLLwLlwvv.LwLlv
  ..LLwLllLwLwLvvLwLllv
  ..lLLwLllLwLLvLwLllv
  ...lLLwLllLLvLwLllv
  ...vlLLwLlLvLwLllvv
  ....vllLwllLwlllvv
  .L..vvllLllLllvvv..L
  .lLLvvvvllllvvvvvLLl
  ..vlLLvvvvvvvvvLLlv
  ..vmdslLLlllLLlsdmv
  .mmssmdvllllvmmmsmm
  ddmmmdmmdvvddmmdmddd`);

const stake = pixels(palette, `
  ...G
  ..wGA
  ..GGg
  .wGGga
  .GAgaa
  GAAgabb
  Aaaabbk
  aAaaabk
  aAaaabk
  aAaabbk
  aAbaabk
  aAbaabk
  aAbaabk
  aAbaabk
  aAaaabk
  aAaabbk
  aAbaabk
  aAbaabk
  aAbaabk
  aAaabbk
  aAaaabk
  aAaaabk
  aaabbbk
  abbbbbk`);

const smith = pixels(palette, `
  .....gga
  ....gGGgb
  ...gGgggag
  .aAAgGggAAAa
  agggGGGGGggga
  bbabbbbbbbbaa
  .bsskkAkkssb
  .bswkAGwksab
  ..bAGGGGAab
  .sSSwwSSwSsm
  .smSsskssSsm
  ..pSwwwSSmp
  .pPpSSSSpPPp
  .pPApsmpaPPp
  .aAppaaaappA
  ..ppbaaaapp
  ..kkkgGgkkk
  ..pppbbpppp
  ..pppp.pppp`);

const barrel = pixels(palette, `
  ............................GGGG
  ........gg...........gg....Gggggb
  ....ssSGGGgSSSSSSSSSGGGgsssGgaggb
  ..sSSSSggggssssssssssgggsssgaaaak
  .msSSssgggassssssssssggasssgaakkd
  msmmsssgggammmmmmmmmmggammmgaakkk
  smmmmmmgggammmmmmmmmmggammmgaakkk
  mmmmmmmagadmmmmmmmmmmagbdmmgaakkd
  dmmddddagbdmmmdmmdmmmagbdddagabbk
  .dddmddabbdddddddddddabbdddabbabb
  ...ddddabbdkkkkkkkkkkabbbbbbbbbbb
  ......kbb.............bb....bbbb`);
const wheel = pixels(palette, `
  ....sssssss
  ..ssSAAGAAAss
  .sSAaabbbbaAms
  .sAabdddddbbAs
  sAabbdmmmdabbAm
  sAabdsSSSmdbaAm
  mAaadsSGgsdaaam
  mAabdmgggsdbbam
  mabbdmsasmdbbam
  mabbbdmmmdbbbam
  mabbaadddaabbam
  .maabbbbbbbamm
  .dmmAaaaaaammd
  ..dmmaaaaammd
  ....dmmmmmd`);

const bell = pixels(palette, `
  .....gggg
  ....gGGggb
  ...gGwwGGgb
  ..gGwGGGggab
  ..gGwGggggab
  ..gGGgPPggab
  ..gGgPjjPgab
  ..gGgPjjPgab
  .gGgggPPgggab
  .gGgggggggaab
  gGwwGGGGGGGggb
  GGgggggggggaaa
  bbbbbbbbbbbbbb
  .....gGga
  .....bggb`);

function cage(g: Ctx, a: Actor, tick: number): void {
  if (a.hp) {
    rect(g, '#321931', -13, -27, 26, 26);
    for (let i = 0; i < 6; i++) rect(g, '#59405b', -12 + i * 5, -24, 1, 21);
  }
  const running = a.hp === 0 && a.t < 65;
  const wave = a.hp === 0 && !running;
  const step = Math.round(Math.sin(tick * 0.46) * 3);
  const hop = running ? Math.abs(step) : wave ? Math.max(0, Math.round(8 * Math.sin((110 - a.t) * 0.22))) : 3;
  g.save();
  g.translate(0, -hop);
  g.scale(running ? -1 : 1, 1);
  for (const dir of [-1, 1]) {
    const x = dir * (3 + (running ? step : 0));
    rect(g, '#451f2d', x - 2, -4, 4, 4);
    rect(g, '#aa5030', x - 2, -2, 5, 2);
    const hand = (wave || (a.hp && tick % 110 < 35)) ? -16 + step : -9;
    rect(g, '#267767', dir * 7 - 1, Math.min(-12, hand), 3, 5);
    rect(g, '#ffc366', dir * 8 - 1, hand - 1, 3, 3);
  }
  g.drawImage(smith, -6, -22);
  g.restore();
  if (!a.hp) return;
  for (const x of [-13, -7, 5, 11]) {
    rect(g, '#544967', x, -25, 3, 24);
    rect(g, '#aca1a7', x, -24, 1, 22);
  }
  for (const y of [-28, -5]) {
    rect(g, '#342d47', -14, y, 29, 5);
    rect(g, '#8e8da4', -14, y, 29, 2);
    for (let x = -12; x < 15; x += 8) rect(g, '#ffcf68', x, y + 1, 2, 2);
  }
  rect(g, '#ab6d3e', -4, -11, 9, 8);
  rect(g, '#ffca40', -3, -11, 7, 6);
  rect(g, '#fff3aa', -3, -11, 7);
  rect(g, INK, -1, -10, 3, 2);
  rect(g, INK, 0, -8, 1, 2);
  if (a.hp === 1) rect(g, INK, -3, -7, 5);
  if (tick % 96 < 64) {
    const y = -40 - Math.round(Math.sin(tick * 0.15));
    rect(g, '#fff7cd', -6, y, 13, 9);
    rect(g, '#fff7cd', -4, y + 9, 3, 2);
    for (const x of [-3, 1]) {
      rect(g, '#c4212c', x, y + 1, 2, 4);
      rect(g, '#c4212c', x, y + 6, 2, 2);
    }
  }
}

function spikes(g: Ctx, t: number): void {
  const active = t < C.SPIKE_ACTIVE;
  const warning = t <= C.SPIKE_ACTIVE + C.SPIKE_WARNING;
  const glow = active || (warning && (t & 4)) ? '#ff4b23' : '#873247';
  rect(g, '#544767', -17, -6, 34, 9);
  rect(g, '#aba1a9', -17, -6, 34);
  rect(g, INK, -16, -4, 32, 4);
  for (let x = -13; x <= 13; x += 5) {
    const h = active ? 16 : 4;
    rect(g, glow, x - 1, 1, 3, 2);
    rect(g, '#af3346', x - 1, -h, 4, h - 1);
    rect(g, '#ffc994', x - 1, -h, 2, h - 1);
    rect(g, '#fff9b7', x, -h - 3, 1, 5);
    if (warning && !active) rect(g, glow, x - 1, -10 - (t % 9), 2, 2);
  }
}

export function paintProp(g: Ctx, a: Actor, tick: number): void {
  const active = a.hp === 0;
  switch (a.sub) {
    case C.PROP_CAGE: return cage(g, a, tick);
    case C.PROP_SPIKES: return spikes(g, a.t);
    case C.PROP_KEG:
      g.save();
      g.translate(0, -11);
      if (a.vx) g.rotate(a.t * -0.3 * Math.sign(a.vx));
      g.drawImage(keg, -9, -11);
      rect(g, '#ff531c', 2, -14, 5, 4);
      rect(g, tick & 4 ? '#fff7a4' : '#ffb42c', 4, -16, 1, 6);
      rect(g, '#fff7a4', 2, -13, 5);
      g.restore();
      return;
    case C.PROP_CRYSTAL:
      g.drawImage(crystal, -11, -crystal.height);
      rect(g, '#fff', -2, -22 + (tick % 42 >> 1), 3);
      return;
    case C.PROP_BARRIER:
      for (let i = 0; i < 4; i++) {
        const height = 22 + (i % 3) * 3 - (i > a.hp ? 9 : 0);
        g.drawImage(stake, -15 + 8 * i, -height, 7, height);
      }
      for (const y of [-15, -7]) {
        rect(g, '#381c29', -17, y, 34, 6);
        rect(g, '#99502d', -17, y, 34, 4);
        rect(g, '#eb984c', -17, y, 34);
        for (let i = -13; i < 17; i += 8) rect(g, '#d4c9bd', i, y + 1, 2, 2);
      }
      for (let i = 0; i < 3; i++) rect(g, i < a.hp ? '#ffce4d' : INK, -5 + i * 4, -11, 3, 3);
      return;
    case C.PROP_CANNON: {
      const kick = Math.max(0, a.t - 22);
      rect(g, '#84402d', -20, -8, 33, 6);
      rect(g, '#df8f3d', -19, -8, 32, 2);
      g.drawImage(barrel, -13 - kick, -22);
      g.drawImage(wheel, -10, -15);
      if (!active) {
        rect(g, '#d22b32', -17, -22, 8, 6);
        rect(g, '#ffe972', -15, -20, 6, 2);
        rect(g, '#ffe972', -12, -21, 2, 4);
      } else if (a.t > 0) {
        for (let i = 0; i < 4; i++) rect(g, '#ad97a3', 18 + i + ((tick + i) % 4), -19 - i * 3, 4, 3);
      }
      return;
    }
    case C.PROP_BELL:
      for (const x of [-11, 9]) {
        rect(g, '#903f2e', x, -28, 4, 28);
        rect(g, '#ffad4b', x, -26, 1, 25);
        rect(g, '#77607a', x - 2, -5, 8, 5);
      }
      rect(g, '#854332', -14, -29, 30, 5);
      rect(g, '#ffba56', -14, -29, 30, 2);
      g.save();
      g.translate(1, -25);
      g.rotate(a.t * 0.018 * Math.sin(a.t * 0.52));
      g.drawImage(bell, -7, 0);
      g.restore();
      if (!active) {
        rect(g, '#afffa7', -3, -35, 9, 3);
        rect(g, '#afffa7', 0, -38, 3, 9);
      }
      return;
    default: {
      const sprite = PROPS[a.sub];
      g.drawImage(sprite, -Math.floor(sprite.width / 2), -sprite.height);
    }
  }
}

export function interactionHint(s: State, hero: Actor): { x: number; y: number; action: string; use: boolean } | undefined {
  if (hero.st !== C.ST_FREE || hero.mount || hero.frz || s.phase === C.PH_DUEL) return;
  const target = useTarget(s, hero);
  if (target) {
    const action = 'own' in target ? 'Take ' + C.WEAPONS[target.a].name : target.kind !== C.K_PROP ? 'Ride'
      : target.sub === C.PROP_CANNON ? 'Fire cannon' : target.sub === C.PROP_BELL ? 'Heal party' : 'Kick keg';
    return { x: target.x, y: target.y, action, use: true };
  }
  for (const v of s.actors) {
    if (v.kind !== C.K_PROP || v.hp <= 0 || Math.abs(v.y - hero.y) > 10 || Math.abs(v.x - hero.x) > 28) continue;
    const action = v.sub === C.PROP_BARRIER ? 'Break fence' : v.sub === C.PROP_CAGE ? 'Free smith'
      : v.sub === C.PROP_CRYSTAL ? 'Freeze' : v.sub === C.PROP_SPIKES ? 'Disarm' : '';
    if (action) return { x: v.x, y: v.y, action, use: false };
  }
}

// A hot core, several overlapping fireballs and a rising column of cooled soot.
export function plume(g: Ctx, x: number, y: number, age: number, radius: number): void {
  for (let i = 0; i < 10; i++) {
    const t = age * 1.4 - (i % 5) * 0.085;
    if (t <= 0 || t >= 1) continue;
    const cx = x + Math.round(Math.sin(i * 5) * radius * (0.25 + t * 0.65));
    const cy = y - Math.round(radius * (0.45 + t * (i % 3 + 1.3)));
    const size = Math.round(radius * (i % 2 ? 0.55 : 0.74) * Math.sin(Math.sqrt(t) * Math.PI));
    const colors = t < 0.3 ? ['#d73317', '#ff9428', '#ffed81', '#fffde6']
      : t < 0.53 ? ['#591d32', '#c43620', '#ff7921', '#ffd442']
      : ['#2a192a', '#503045', '#764048', '#985245'];
    for (let j = 0; j < 4; j++) {
      const r = Math.round(size * (1 - 0.23 * j));
      const d = Math.round(r * 0.65);
      const top = cy - j;
      rect(g, colors[j], cx - d, top - r, 2 * d, 2 * r);
      rect(g, colors[j], cx - r, top - d, 2 * r, 2 * d);
      if (r > 5) rect(g, colors[j], cx - r + 2, top - r + 2, 2 * r - 4, 2 * r - 4);
    }
  }
}
