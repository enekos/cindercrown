import { drawHead } from '../src/expressions.ts';
import * as C from '../../../shared/constants.ts';
import { lookOf } from '../src/costumes.ts';
import { regalia, shield } from '../src/figures.ts';
import { BOSS_COATS, BOSS_HEADS, FOE_COATS, FOE_HEADS } from '../src/foes.ts';
import { ELEMENT_COLORS, FEATHER, GUARD_HEADS, HERO_TORSOS, LEAD_COATS, LEAD_HEADS,
  MANE, MANTLE, OAK, OWL, PAULDRON, ROBIN } from '../src/heroes.ts';
import { INK, line, pixels, rect, type Ctx } from '../src/pixels.ts';
import { drawWeapon } from '../src/weapons.ts';
import { combos, guards, type Cut, type Drawing } from './combos.ts';
import { effect, rubble } from './effects.ts';
import { fill, path, stamp } from './ink.ts';
import { rivals, type Rival } from './rivals.ts';
import { coatTails, costume, dyes, ghost, plume, train } from './silks.ts';
import { boots, type Ramp } from './stances.ts';
import { stride, type Gait } from './stride.ts';
import { sigil } from './channel.ts';

const heroes: Rival[] = ['brakka','sirel','oona','ysolde'].map((name, sub) =>
  ({ name, sub, kind: C.K_HERO, colors: dyes[sub], guard: guards[sub], moves: combos[sub] }));
export const actors = [...heroes, ...heroes.map(h => ({ ...h, kind: C.K_REVENANT, name: h.name + '-revenant', colors: ghost })), ...rivals];

function fist(skin: string, trim: string) {
  return pixels({ k: INK, s: skin, t: trim, h: '#ffefbe', m: '#a35537', d: '#532138' }, `
   ..kkk
   .khsstk
   ktsmmhk
   kstssmk
   .kdmmdk
   ..kkkk`);
}

// Short and foreshortened forearms have different cuff silhouettes.
function arm(g: Ctx, colors: Ramp, x: number, y: number, front: boolean) {
  const [,low,mid,high,light,shine] = colors;
  const sx = front ? 3 : -4;
  const bent = Math.abs(x - sx) < 11;
  const overhead = y < 0;
  const ex = overhead ? x+3 : bent ? x + (x < sx ? -4 : -2) : Math.round((sx+x)/2);
  const ey = Math.round((4+y)/2) + (overhead ? 2 : bent ? 5 : 2);
  const base = front ? high : low;
  const rim = front ? light : mid;
  line(g,INK,sx-3,1,ex-3,ey-3,6);
  line(g,INK,ex-3,ey-3,x-3,y-3,6);
  line(g,base,sx-3,1,ex-2,ey-2,5);
  line(g,low,sx-3,4,ex-2,ey,2);
  line(g,rim,sx-2,1,ex-1,ey-2,2);
  line(g,mid,ex-2,ey-2,x-2,y-2,5);
  line(g,rim,ex,ey-2,x,y-2,2);
  path(g,low,ex-2,ey-1,ex-1,ey+1,ex+1,ey+2);
  rect(g, shine,ex,ey-2,2);
  if (front) {
    fill(g,mid,-3,3,-2,0,2,-1,5,1,5,4,0,6,-3,5);
    fill(g,high,-2,3,-1,0,2,-1,5,1,4,3);
    path(g,rim,-2,2,-1,0,2,-1,4,0);
    path(g,shine,-2,5,1,5,5,3);
  }
  if (Math.abs(y-ey) > Math.abs(x-ex)) {
    const top = y + Math.sign(ey-y)*3;
    path(g, shine,x-3,top,x,top+1,x+2,top);
    rect(g, light, x+1,top-1,2);
  } else {
    const left = x + Math.sign(ex-x)*3;
    path(g, shine,left,y-3,left-1,y,left,y+2);
    rect(g, light,left-1,y+1,2);
  }
}

const drift = [0,-1,-2,-1,0,1,2,1];
const sway = [0,1,2,1,0,-1,-1,0];
export function artist(model: Rival) {
  const { kind, sub, colors } = model;
  const look = lookOf(model);
  const isGhost = kind === C.K_REVENANT;
  const hero = kind === C.K_HERO || isGhost;
  const boss = kind === C.K_BOSS;
  const heavy = boss || kind === C.K_BRUTE;
  const color = isGhost ? '#ff56e7' : hero ? ELEMENT_COLORS[sub] : colors[5];
  const glove = fist(look.skin, look.trim);
  const coat = hero ? costume(colors,sub) : (boss ? BOSS_COATS[sub] : FOE_COATS[kind]);
  const { weapon } = look;
  const legScale = look.leg / 22;
  const width = heavy || (hero && sub === C.CLS_WARDEN) ? 1.15 : hero ? 1 : .84;

  const crest = sigil(model);
  return (g: Ctx, cel: Drawing, n: number, cut?: Cut | 'cast' | 'recoil', gait?: Gait) => {
    const idle = !cut && !gait;
    const [stance, shift, drop, hand, height, angle, ox, oy, oa, lift] = cel;
    const floating = stance === 'float';
    const legs = gait && !floating ? stride(colors,gait,n) : boots(colors,stance);
    const breathing = idle ? drift[n] : gait && floating ? drift[Math.floor(n*8/(gait === 'run' ? 10 : 8))] : 0;
    const hover = floating ? 3-breathing : 0;
    const lean = stance === 'sweep' || stance === 'lunge' || gait === 'run';
    const attack = cut !== 'cast' && cut !== 'recoil' ? cut : undefined;
    const strike = !!attack && n >= 3 && n <= 6;
    const cx = legs.x + shift;
    const hipY = Math.round(legs.hipY * legScale);
    const cy = Math.min(hipY + (legs.y - legs.hipY) + drop + breathing + 16 - look.torso,
      heavy ? -25 : kind === C.K_BOMBER ? -16 : -20);
    const x = hand + (idle ? sway[n] : 0);
    const y = Math.min(height - (idle ? sway[n] : 0), -cy - (gripFloor(weapon,angle)));
    const grip = angle + (idle ? drift[n]*3 : 0);
    const tick = n * 4;
    const twin = weapon === 'sabres';
    const hammer = weapon === 'hammer';
    const bow = weapon === 'bow';
    const held = (px: number,py: number,degrees: number) => {
      if (cut === 'cast' && n >= 2 && n <= 6) {
        g.drawImage(glove,px-3,py-3);
        path(g,colors[5],px-4,py+1,px-2,py+3,px+2,py+3,px+4,py);
        return;
      }
      g.save();
      g.translate(px,py);
      stamp(g,degrees,1,1,brush => {
        brush.translate(-6,0);
        drawWeapon(brush,weapon,{kind, st: attack ? C.ST_ATTACK : C.ST_FREE, t: n},tick,bow && !!attack && n < 4);
        // Brief reflected light follows the steel in local grip coordinates.
        if (hero && idle && (n === 2 || n === 3)) {
          const u = [21,15,25,20][sub] + (n-2)*3;
          const v = twin ? -2 : 0;
          rect(brush,color,u-1,v,3);
          rect(brush,'#fffde7',u,v-1,1,3);
        }
      });
      g.restore();
      g.drawImage(glove,px-3,py-3);
    };
    g.save();
    g.translate(0,-hover);
    g.save();
    g.translate(cx,cy);
    if (hero) {
      if (sub === C.CLS_DANCER) {
        g.save();
        g.translate(legs.hipX-cx,hipY-cy-4);
        coatTails(g,colors,lift);
        g.restore();
      }
      if (sub > 0) train(g,colors,lift,sub === 1);
      if (sub === 1) {
        const mane = idle ? MANE : plume[lift];
        fill(g,'#ae1430',-10,-13,-4,-15,0,-11,-6,-8,-11,-10);
        path(g,'#ffb22b',-8,-14,-7,-13,-8,-10);
        g.drawImage(mane,-mane.width-3,-17 + (idle ? sway[n] : [3,0,-3][lift]));
      } else if (sub === 2) {
        train(g,['#2d1733','#6b1c28','#b43725','#ed7126','#ffcc44','#fff2ab'],lift,true);
      } else if (sub === 3) {
        g.drawImage(MANTLE,-12,-6);
        path(g,'#90ccff',-3,-7,-13,1,-17-lift*5,12-lift*6,-23-lift*6,16-lift*8);
      }
    } else if (boss) regalia(g,sub,tick,breathing);
    else if (kind === C.K_RAIDER) train(g,colors,lift,true);
    else if (bow) {
      fill(g,'#744331',-11,-6,-5,-3,-9,11,-14,8);
      for (let j = 0;j<3;j++) line(g, '#ffdf86',-14+j*3,-10-j,-10+j*2,-2);
    } else if (kind === C.K_HUSK) {
      fill(g,'#ff4321',-5,0,-10,-15,-5,-9,-3,-19+breathing,2,-4);
      fill(g,'#ff9933',-5,-2,-8,-11,-5,-7,-3,-14+breathing,0,-3);
      path(g,'#fff688',-5,-3,-4,-6,-3,-7);
    }
    // Carry the short blade across the sash until the first wind-up.
    const second = (twin && (idle || !!gait)) || (cut === 'cross' && strike);
    if (!second) {
      arm(g,colors,ox,oy,false);
      if (twin) held(ox,oy,oa);
      else g.drawImage(glove,ox-3,oy-3);
    }
    const high = x < 5 && y <= 0;
    if (high) {
      arm(g,colors,x,y,true);
      held(x,y,grip);
    }
    g.restore();

    if (boss && sub === 1) {
      for (let k=-10;k<=10;k+=4) {
        const tip = k + (n%3 - 1)*2;
        line(g,'#336c47',k,hipY-6,tip,-5,3);
        line(g,'#80a541',tip,-6,tip+2,-3);
      }
    } else {
      const h = Math.round(legs.art.height*legScale);
      g.drawImage(legs.art,Math.round(legs.left*width),-h,Math.round(legs.art.width*width),h);
    }
    // A solid waist holds together the deepest split poses.
    fill(g,colors[1],legs.hipX-6,hipY-2,cx-5,cy+4,cx+4,cy+5,legs.hipX+6,hipY+1);
    g.translate(cx,cy);
    if (hero) {
      const torso = lean ? coat : strike ? LEAD_COATS[sub] : HERO_TORSOS[sub];
      g.drawImage(torso,lean ? -16 : -Math.floor(torso.width/2),0);
    } else {
      const slide = lean ? -5 : 0;
      g.drawImage(coat,slide - Math.floor(coat.width/2),-1);
      if (lean) {
        fill(g,colors[3],-8,0,2,0,0,7,-6,10,-10,5);
        path(g,look.trim,-9,3,-4,6,0,3);
      }
    }
    const head = hero ? (strike || gait === 'run' ? LEAD_HEADS : GUARD_HEADS)[sub] : boss ? BOSS_HEADS[sub] : FOE_HEADS[kind];
    const hx = -Math.floor(head.width/2) + (lean ? 4 : kind === C.K_HUSK ? 5 : 1)
      + (cut === 'recoil' ? [-1,-3,-4,-1,3,2,0][n] : 0);
    const hy = -look.head + (lean && !hammer ? 2 : 0) - (idle && n === 2 ? 1 : 0);
    rect(g,look.shade,-3,-4,8,7);
    const expression = cut === 'recoil' && n<5 ? 'recoil' : cut === 'cast' && n>=2 && n<=6 ? 'channel'
      : strike ? 'cry' : idle && n===5 ? 'blink' : 'rest';
    // The Warden's beard falls over his raised pauldron. Keep the robin
    // perched on the outer shield rim, clear of the ear even at full hop.
    if (hammer) {
      if (!high) arm(g,colors,x,y,true);
      g.drawImage(OAK,ox-11,oy-9);
      if (!isGhost && idle) g.drawImage(ROBIN,ox-10,oy-17-(n===2?4:n===3?2:0));
    }
    drawHead(g,head,hx,hy,kind,sub,expression,n);
    if (hero && sub === 2) {
      g.drawImage(FEATHER,hx-7,hy+(idle ? Math.sign(sway[n]) : 0));
      g.drawImage(PAULDRON,-16,-2);
    }
    if (hero && sub === 3 && !isGhost) {
      const flap = [0,-5,-8,-4,0,3,5,3][n%8];
      const px = -24-lift*6, py = 2+flap-lift*3;
      for (const sign of [-1,1]) {
        fill(g,'#7cbeff',px,py+4,px+sign*13,py+flap-1,px+sign*8,py+6,px,py+9);
        line(g,'#e1ffff',px,py+4,px+sign*13,py+flap-1,2);
      }
      g.drawImage(OWL,px-6,py);
      if (idle && n === 3) {
        for (const dx of [-4,1]) {
          rect(g,'#defaff',px+dx,py+4,3,2);
          rect(g,'#426293',px+dx,py+6,3);
        }
      }
    }
    if (second) { arm(g,colors,ox,oy,false); held(ox,oy,oa); }
    if (!high) {
      if (!hammer) arm(g,colors,x,y,true);
      if (attack && strike) {
        g.save();
        g.translate(x,y);
        const sy = cut === 'up' ? -Math.min(1,(-cy-y)/39) : n >= 5 ? Math.min(1,(-cy-y)/26) : 1;
        const sx = weapon === 'club' || weapon === 'blade' ? .64 :
          weapon === 'greataxe' || weapon === 'staff' ? .78 : twin && cut !== 'cross' ? .8 : 1;
        stamp(g,cut === 'thrust' && weapon === 'spear' ? grip : 0,sx,sy,brush => effect(brush,attack,n,color,colors[3]));
        g.restore();
      }
      held(x,y,grip);
      if (bow && attack && n < 4) g.drawImage(glove,x-15,y-3);
    }
    if (kind === C.K_SHIELD || boss && sub === 2) {
      g.save(); g.translate(strike ? -12 : 0,1); shield(g,false); g.restore();
    }
    if (cut === 'cast') crest(g,n);
    if (cut === 'burst') {
      g.translate(x+19,-cy-1);
      rubble(g,n,color);
    }
    g.restore();
  };
}

// Keep the low blade and the heel of a maul above the floor on deep cels.
function gripFloor(weapon: string, angle: number): number {
  if (angle <= 0) return 4;
  if (weapon === 'hammer' || weapon === 'maul' || weapon === 'greataxe') return Math.min(22,8+Math.round(.33*angle));
  if (weapon === 'glaive') return Math.min(25,9+Math.round(.31*angle));
  return Math.min(21,3+Math.round(.4*angle));
}
