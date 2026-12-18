import * as C from '../shared/constants.ts';
import type { Actor } from '../shared/types.ts';
import { pixels, INK, rect, type Ctx } from './pixels.ts';

const alloy = {
  k: INK, w: '#ffffed', G: '#ffe881', g: '#fba33b', b: '#9e4632', B: '#602436',
  h: '#bed7e5', m: '#8297ae', d: '#495175', D: '#313151', s: '#794330',
};

const hammer = pixels({ ...alloy, v: '#147051', l: '#7ddd66', j: '#eaff8d' }, `
..................wwwwwwwww
.................whhhhhhhhmh
.................mGGGGGGGGgm
.................dbgggggggbd
..................DmmggmmDd
..................dhgllghmd
.g.............g..dgljjlgmd
GgbggbggbggbgggGgbgvlwwjvgbG
gbsssssssssssssgbsbvlwljvgbg
.bBBBBBBBBBBBBBb..Dgvljlgdd
..................DmbvvbmdD
..................DddggddDD
.................dGGGGGGGGgm
.................mbgggggggbd
.................dhmmmmmmmdD
..................ddddddddD`);

const sabre = pixels({ ...alloy, r: '#ee3433', o: '#ff8322' }, `
........g...............w
........Gg............wwG
........gGg........wwwGGo
.........gGwwwwwwwwGGGor
.g.....G.gGgGGGGGGGoor
gGbbbbbbGgGboooooorr
.grBrBrbgGgbrrrrr
........gbg
.......gb
......b`);

const spear = pixels({ ...alloy, c: '#5fdfff', l: '#4953bf' }, `
...................................c..c
..................................cc.GGwww
...................................GGwwwwwwwww
.gg........g...............g..gg.ccgGwwccccccwwwww
GGggmmmmmmmgmmmlgllgllglllgGggGGggGgccccchhhhhhhwwwww
.gbddddddddbdddlblblbllbllbgllbblllgGllllcccccc
...................................GGhhhhh
..................................cl.gglll
.................................cl`);

const glaive = pixels({ ...alloy, c: '#6afff4', l: '#239cb4', p: '#8269ca' }, `
...........................chhwwwwww
........................ccwwwwwwwc
.......................cwwwwwcll
......................cwwwcccl
......................wwccll
......................wccl.........w
......................wcll..l.....wc
.c....................wcclcl.....wwl
chhppppppppppppppppphccwchhwc...wwl
hwhhhllhllhllhllhllhcwwwwwwwwccwwcl
.cddddddddddddddddddllhwchhwccwwcl
......................lcccllccwcl
.......................lccccccl
......................llccclll
.....................lccccl
...................ccwwcl
..................wwccl
................wwwcl
..............wwcl`);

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

/** Draws along +x from the hand; returns the tip distance for the swing trail. */
export function drawWeapon(g: Ctx, weapon: string, a: Pick<Actor, 'kind' | 'st' | 't'>, tick: number): number {
  switch (weapon) {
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
      const drawn = a.st === C.ST_WINDUP || (a.st === C.ST_ATTACK && a.t < 5);
      g.fillStyle = '#7a5230';
      g.fillRect(8, -9, 2, 4); g.fillRect(10, -6, 2, 5); g.fillRect(11, -2, 2, 5); g.fillRect(10, 2, 2, 5); g.fillRect(8, 6, 2, 4);
      g.fillStyle = '#e8dcc0';
      if (drawn) { g.fillRect(4, -1, 1, 2); g.fillRect(5, -5, 1, 4); g.fillRect(6, -8, 1, 3); g.fillRect(5, 1, 1, 4); g.fillRect(6, 5, 1, 4); g.fillRect(4, 0, 12, 1); g.fillStyle = '#dfe6f0'; g.fillRect(15, -1, 3, 3); }
      else g.fillRect(8, -8, 1, 17);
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
