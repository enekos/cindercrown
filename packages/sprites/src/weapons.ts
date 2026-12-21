import * as C from '../../../shared/constants.ts';
import type { Actor } from '../../../shared/types.ts';
import { pixels, INK, line, rect, type Ctx } from './pixels.ts';

const alloy = {
  k: INK, w: '#ffffed', G: '#ffe881', g: '#fba33b', b: '#9e4632', B: '#602436',
  h: '#bed7e5', m: '#8297ae', d: '#495175', D: '#313151', s: '#794330',
};

// The four signature weapons share the original grip coordinates. Bright
// bevels trace the cutting edge even when a strike turns through the dark.
const hammer = pixels({ ...alloy, v:'#13635b', l:'#50ca91', j:'#deffb1' }, `
  ...............DwwwwwwwwwwwwD
  ...............whhhwwhhhhhhhm
  ...............hmmhmmmmmmddmd
  ...............GggGGGGggggggb
  ...............bDgddmGdmmdgbD
  ...............DmgdhGDGdmdgmD
  ...............DhghGbjbGhbgmD
  .ggbbbbbbbbbbggGhgGbjwjbGdgmg
  GgsssbsbsbsbsgGghgbGblbGmdgmg
  gbBBBbBbBbBbBbbDmgdmGbGdmdgmD
  .b............DDdgdddGdDddgdD
  ...............DbgbbbgbbbbgbD
  ...............GGggGGGGgggggb
  ...............whhhhhhhmmmmdD
  ...............hmmmmmmmmddddd
  ...............DddddddddddddD`);

const sabre = pixels({ ...alloy, r:'#b32235', o:'#ff8830' }, `
  ..........................w
  ........G...............wG
  .......gGg...........wwGGg
  ........gG.......wwwwGGgb
  ..G....b.gGwwwwwwGGGggo
  GggbBbBbGGggggggggob
  b..GrrrGgGboooobb
  .gG....gGg
  ..gGgggGb
  ...bbbb`);

const spear = pixels({ ...alloy, c:'#4ee6ff', l:'#4353dc' }, `
  ..................................G..w
  .................................GG.ww..w
  .................................ggGwcwwwww
  .G.......g......gg..g...gg...g..bGGGccccccwwwwwwwww
  GgGhhhmhhGmhmhhhGGhhGhhhGGhhgGGggGgwwwwwwwwwwwwwwwwww
  .gbddddddgddddddbbddgbddbbdddgGbgGgllllccccccwwwwwwww
  .................................gbGlllddddll
  .................................bG.ll..l
  ..................................G..l`);

const glaive = pixels({ ...alloy, c:'#adfff7', l:'#269998', p:'#50457b' }, `
  .............................hcwww
  ..........................hcwww
  ........................hcwwhh
  .......................hcwhm
  ......................hcwhm......w
  ......................cwhmd.....ww
  ......................whmd.....wwh
  .c.................w..hhmd....wwh
  cwcmllmllhmllmllhmhchwwwwhcwwwwhm
  mhmppdppdppdppdppdlwcclhcwwwwhhl
  .mdddddddddddddddddhlcllllhhhml
  ...................d..lllmhmd
  ......................hcldmd
  .....................hchmd
  ....................cwhml
  ..................ccwhhm
  .................cwwhm
  ...............cwwhm
  ..............whm`);

const axe = pixels(alloy, `
  ...........w..........w
  ...........ww........ww
  ...........whwwwwwwwwhw
  ............mhhhhhhhhm
  .............mmddddmm
  ..............DbggbD
  ...............bGGb
  ..gg..g..g..ggggGGgggg
  .GgbssbssbssbbbgGGgbbbmg
  ..bBBBsBBsBBBBbbggbDddm
  ..............DbggbD
  .............mmddddmm
  ............mhhhhhhhhm
  ...........whwwwwwwwwhw
  ...........ww........ww
  ...........w..........w`);

const scimitar = pixels(alloy, `
  .....................w
  ....................wh
  .......G..........wwhm
  .......g.......wwwhhmd
  .......gwwwwwwwhhhmmd
  ..gbbbgGhhhhhhmmdmd
  ...BBBgGmmddddddd
  .......g
  .......b`);

const fan = pixels({ ...alloy, r: '#dc1631', R: '#8f1339', o: '#ff5522' }, `
  ...........wG
  ..........GgrrG
  .........GorrroG
  .......GgoorrrroG
  ......GorrroGGrroG
  ......grrGGGwororG
  .....GroGwGoorroGg
  ....gRoGgggrrGGrrG
  ...gGRroorGGGrrroG
  bbbGGGGGGGGrroorrw
  .BBgGRroorGGGrrroG
  ....gRoGgggrrGGrrG
  .....GroGwGoorroGg
  ......grrGGGwororG
  ......GorrroGGrroG
  .......GgoorrrroG
  .........GorrroG
  ..........GgrrG
  ...........wG`);
const hook = pixels({ ...alloy, v: '#53882c', V: '#c4fa64' }, `
  .........V
  ........VV
  ....V..VvVw
  ....vVwvvVw
  .GgbgGVwVVw
  ggBbggvvvVw
  .GgbgBdvvVw
  ....v.wdvVw
  ...Vv..dvVw
  ...VVvvvVw
  ....Vwww`);
const fork = pixels({ ...alloy, v: '#a651f3', V: '#ffbcff' }, `
  .........w
  .....GggGw
  ...gGg...V
  ..Gg..vV..v
  .Gg..vVwV..V
  ggG.vVwwwVv
  BgGg.vVwV..V
  .BgGg.vV..v
  ...bgG...V
  .....ggggG
  .........w`);
const drill = pixels({ ...alloy, i: '#48eafa', I: '#196499' }, `
  .......G.....w
  ...mhhdg....wi
  ..mddmGgII.wiiw
  .mdmmhGghIwiIwiih
  ghhdhhGgIiiIwiIwiih
  BdmddhGgiiIwiIwiIiiiw
  ..ddddGgIIwiIwiIiih
  ...mhmGgIwiIwiIih
  ....dmGg...wiIh
  ....Ddg....iI
  ....Dg.....I`);

/** Draws along +x from the hand and returns the tip distance for the swing trail. */
export function drawWeapon(g: Ctx, weapon: string, a: Pick<Actor, 'kind' | 'st' | 't'>, tick: number, drawn = false, extension = 0): number {
  switch (weapon) {
    case 'fan': {
      const fold = a.st === C.ST_ATTACK && a.t < 4 ? 6 : 0;
      g.drawImage(fan, 4, -9 + fold, fan.width, fan.height - 2 * fold);
      if ((tick >> 2) % 3 === 1) rect(g, '#fffce1', 18, -4, 2, 2);
      return 22;
    }
    case 'hook': {
      const count = 3 + Math.round(11 * extension);
      for (let i = 0; i < count; i++) {
        const x = 6 + i * 4;
        const y = Math.round(Math.sin(Math.PI * i / count) * (1 - extension) * 6);
        rect(g, '#334251', x, y - 1, 6, 3);
        rect(g, i % 2 ? '#f5dc8e' : '#b4cfb5', x, y - 1, 5);
        rect(g, '#688054', x + 3, y, 2);
      }
      g.drawImage(hook, 5 + count * 4, -5);
      return 16 + count * 4;
    }
    case 'rod':
      rect(g, '#37184d', -8, -1, 34, 3);
      rect(g, '#baa3e1', -8, -1, 34);
      for (const x of [-7, 1, 16, 22]) rect(g, '#ffb942', x, -2, 2, 5);
      g.drawImage(fork, 22, -5);
      line(g, '#f3a5ff', 30, 0, 35, tick % 5 - 2);
      rect(g, '#fffcfb', 34, tick % 5 - 2, 2, 2);
      return 36;
    case 'drill':
      g.drawImage(drill, 2, -5);
      for (let i = 0; i < 3; i++) {
        const x = 13 + 3 * i + (tick % 3);
        line(g, '#ffffff', x, i - 2, x - 2, 2 - i);
      }
      return 23;
    case 'hammer':
      g.drawImage(hammer, 1, -8);
      return 29;
    case 'sabres':
      g.drawImage(sabre, 1, -6);
      return 26;
    case 'spear':
      g.drawImage(spear, -13, -4);
      return 38;
    case 'glaive':
      g.drawImage(glaive, -7, -9);
      return 31;
    case 'claws':
      g.fillStyle = '#ff9a3a'; g.fillRect(6, -2, 3, 1); g.fillRect(6, 0, 4, 1); g.fillRect(6, 2, 3, 1);
      return 12;
    case 'blade':
      g.drawImage(scimitar, 0, -5);
      return 22;
    case 'club':
      g.fillStyle = '#5a4030'; g.fillRect(5, -1, 6, 3); g.fillRect(10, -3, 9, 6);
      rect(g, '#ad6c47', 11, -3, 8, 2);
      for (const x of [11, 16]) {
        rect(g, '#928194', x, -4, 2, 8);
        rect(g, '#d6d9df', x, -6, 1, 3);
        rect(g, '#d6d9df', x, 3, 1, 2);
      }
      return 19;
    case 'emberbrand':
      g.fillStyle = '#3a2a20'; g.fillRect(5, -1, 3, 3); g.fillStyle = '#f2c14e'; g.fillRect(7, -3, 2, 7);
      g.fillStyle = '#ff6a2a'; g.fillRect(9, -2, 13, 4);
      g.fillStyle = '#ffd24a'; g.fillRect(9, -1, 13, 2); g.fillRect(21, -1, 3, 2);
      if (tick % 3 === 0) { g.fillStyle = '#ffb347'; g.fillRect(11 + (tick % 9), -4, 1, 2); }
      return 24;
    case 'skylance':
      g.fillStyle = '#c8d4e8'; g.fillRect(-8, -1, 40, 2);
      g.fillStyle = '#9fe8ff'; g.fillRect(30, -3, 8, 6); g.fillRect(37, -2, 4, 4); g.fillRect(40, -1, 3, 2);
      g.fillStyle = '#ffffff'; g.fillRect(31, -1, 8, 1);
      return 43;
    case 'maul':
      g.fillStyle = '#5a4030'; g.fillRect(5, -1, 16, 3);
      g.fillStyle = '#70788a'; g.fillRect(17, -8, 10, 16);
      g.fillStyle = '#c8c8d8'; g.fillRect(17, -8, 10, 3); g.fillRect(25, -8, 2, 16);
      rect(g, '#3a4050', 17, 5, 10, 3);
      rect(g, '#394363', 18, -5, 7, 10);
      rect(g, '#a2edff', 21, -6, 2, 12);
      rect(g, '#81a8ff', 19, -2, 6, 4);
      rect(g, '#fff', 21, -1, 2, 2);
      rect(g, '#c6e8ff', 17, 5, 10);
      rect(g, '#e3b764', 14, -2, 2, 5);
      return 27;
    case 'bow': {
      const string = drawn ? -6 : 6;
      line(g, '#e8dcc0', 6, -11, string, 0);
      line(g, '#e8dcc0', string, 0, 6, 11);
      for (let y = -11; y <= 11; y++) {
        const x = 9 - Math.round(3 * y * y / 121);
        rect(g, '#8a4433', x, y, 3);
        rect(g, Math.abs(y) > 8 ? '#fff1aa' : '#fcae42', x + 1, y);
      }
      if (drawn) {
        rect(g, '#fff0b0', string, 0, 28);
        rect(g, '#dfe6f0', 19, -1, 3, 3);
        rect(g, '#fff', 22, 0);
      }
      return 16;
    }
    case 'chakram':
      g.fillStyle = '#bfeaff'; g.fillRect(6, -4, 8, 2); g.fillRect(6, 3, 8, 2); g.fillRect(5, -3, 2, 7); g.fillRect(13, -3, 2, 7);
      g.fillStyle = '#ffffff'; g.fillRect(7, -4, 3, 1);
      return 15;
    case 'bombhand':
    case 'bomb': {
      const big = weapon === 'bomb';
      const r = big ? 5 : 3;
      g.fillStyle = '#2a2a32'; g.fillRect(7, -r, r * 2, r * 2); g.fillRect(6, -r + 1, r * 2 + 2, r * 2 - 2);
      g.fillStyle = '#70788a'; g.fillRect(8, -r + 1, 2, 2);
      g.fillStyle = (tick >> 2) & 1 ? '#ffd24a' : '#ff5a2a'; g.fillRect(7 + r, -r - 3, 2, 3);
      return 14;
    }
    case 'staff':
      g.fillStyle = '#4a3020'; g.fillRect(-6, -1, 26, 2);
      rect(g, '#ffb440', 16, -2, 2, 4);
      rect(g, '#993864', 18, -4, 6, 8);
      rect(g, '#ffb440', 19, -5, 6); rect(g, '#ffb440', 19, 4, 6);
      rect(g, a.kind === C.K_BOSS ? '#b8e07a' : '#d08aff', 19, -3, 6, 6);
      g.fillStyle = '#ffffff'; g.fillRect(20, -2, 2, 2);
      return 25;
    default:
      g.drawImage(axe, 0, -8);
      return 24;
  }
}
