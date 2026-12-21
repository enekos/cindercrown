import { drawHead } from './expressions.ts';
import * as C from '../../../shared/constants.ts';
import { lookOf, type Look, type Weapon } from './costumes.ts';
import { BACK_HEADS, FEATHER, FRONT_HEADS, GUARD_HEADS, HERO_TORSOS, MANTLE, OAK, OWL,
  PAULDRON, SPROUT } from './heroes.ts';
import { BOSS_BACKS, BOSS_COATS, BOSS_HEADS, FOE_BACKS, FOE_COATS, FOE_HEADS } from './foes.ts';
import { INK, line, oval, pixels, rect, type Ctx } from './pixels.ts';
import type { DepthView, Figure } from './motion.ts';
import { drawWeapon } from './weapons.ts';

// Distances along the line of travel, positive towards the leading foot.
// The far leg uses the same keys half a cycle later. Hands counter the hips.
type Step = [sole: number, lift: number, knee: number, sink: number, sway: number, swing: number];
const walking: Step[] = [
  [ 9,0, 7,1, 0,-3], [ 5,0, 7,3, 1,-2], [ 0,0, 3,1, 2, 0], [-5,0,-1,0, 1, 2],
  [-9,1,-4,1, 0, 3], [-7,4, 1,3,-1, 2], [ 0,6, 8,1,-2, 0], [ 6,3,10,0,-1,-2],
];
const running: Step[] = [
  [13,2,10,0, 0,-4], [ 9,0,10,3, 1,-4], [ 2,0, 7,5, 2,-2], [-6,0, 1,3, 1,1], [-13,2,-5,1, 1,3],
  [-13,7,-6,0,0, 4], [-11,9,0,3,-1, 4], [-4,11,7,5,-2,2], [ 5,8,12,3,-1,-1], [10,5,13,1,-1,-3],
];
const soles = {
  toe: `
  .kvmtmk
  .kmttmk
  kvmaamvk
  kmattamk
  kvaaaavk
  .kkkkkk`,
  heel: `
  .kvmmmk
  .kttttk
  kvmvvvmk
  kvvvvvvk
  kkkkkkkk
  .kmmmmk`,
  tread: `
  .kvmtmk
  kmmttmmk
  kvkkkkvk
  kkdaaddk
  kkdvvddk
  kkdmmddk
  .kddddk
  ..kkkk`,
};
const cache = new Map<Look, Record<keyof typeof soles, HTMLCanvasElement>>();
function footwear(look: Look) {
  let art = cache.get(look);
  if (!art) {
    const dye = { k: INK, d: '#311d35', v: look.legs, m: look.shade, a: look.body, t: look.trim };
    art = { toe: pixels(dye,soles.toe), heel: pixels(dye,soles.heel), tread: pixels(dye,soles.tread) };
    cache.set(look,art);
  }
  return art;
}

function greave(g: Ctx, look: Look, sign: number, side: number, step: Step, near: boolean,
  hip: number, waist: number, back: boolean, diagonal: boolean, seated: boolean, floats: boolean) {
  const [sole,lift,knee] = step;
  const dir = back ? -1 : 1;
  const size = look.w >= 18 ? 9 : look.w < 12 ? 6 : 7;
  const foreshorten = Math.min(1,look.leg / 20);
  const x = sign * side + (diagonal ? Math.round(sole * .96) : 0);
  const y = Math.round(((diagonal ? .32 : .54) * sole * dir - lift) * foreshorten) + (diagonal ? -dir*sign*2 : 0);
  const footX = seated ? sign * 10 : floats ? sign*4 - (diagonal ? 6 : 0) : x;
  const footY = seated ? 7 : floats ? (near ? -1 : -4) : y;
  const kx = Math.round((seated ? 9 : side) * sign + (diagonal ? knee * .86 : 0) + hip * .5);
  const ky = Math.round((waist+footY)*.5 - (seated ? 1 : lift*.53) + (back ? -1 : 1));
  const sx = hip + (side-1)*sign;
  const w = size + (near ? 1 : 0);
  const mid = near ? look.body : look.shade;
  const shine = near ? look.trim : look.body;
  const bar = (color: string, a: number, b: number, c: number, d: number, width: number) => {
    const half = width >> 1;
    line(g,color,a-half,b-half,c-half,d-half,width);
  };
  bar(INK,sx,waist-1,kx,ky,w+1);
  bar(look.legs,sx,waist-1,kx,ky,w-1);
  bar(look.shade,sx+sign,waist,kx+sign,ky,w-4);
  line(g,mid,sx+sign*2,waist,kx+sign*2,ky);
  bar(INK,kx,ky,footX,footY-3,w);
  bar(look.shade,kx,ky,footX,footY-3,w-2);
  line(g,mid,kx+sign,ky,footX+sign,footY-4,2);
  line(g,shine,kx+sign*2,ky,footX+sign*2,footY-4);
  const boot = footwear(look)[!back ? 'toe' : lift >= 3 && !seated ? 'tread' : 'heel'];
  g.drawImage(boot,footX-(w>>1),footY-boot.height+1,w,boot.height);
  if (!back) {
    oval(g,INK,kx,ky-1,w>>1,3);
    oval(g,mid,kx,ky-1,(w>>1)-1,2);
    rect(g,shine,kx-2,ky-2,4);
    rect(g,'#fff2c0',kx+1,ky-2);
    rect(g,look.shade,kx-2,ky,4);
  } else {
    rect(g,look.legs,kx-2,ky-1,5,2);
    rect(g,shine,kx-2,ky+1,5);
  }
}

// A stitched mantle seen from behind. Each fold lags the shoulder by
// another drawing as the fabric approaches the split hem.
function train(g: Ctx, look: Look, length: number, drift: number, swing: number, width: number) {
  for (let i=0;i<length;i++) {
    const t = i / length;
    const dx = Math.round(drift*t + swing*t*t);
    const w = width + Math.round(4*t);
    const left = dx - w;
    const seam = dx + Math.round(2*t);
    rect(g,INK,left,i,w*2+1);
    rect(g,look.shade,left+1,i,w*2-1);
    rect(g,look.body,left+2,i,Math.ceil(w*.52));
    rect(g,look.body,seam-1,i,Math.ceil(w*.48));
    rect(g,look.legs,seam-2-Math.round(3*t),i,2);
    rect(g,look.trim,left+1,i);
    if (i===length-3 || i===length-2) rect(g,look.trim,left+1,i,2*w-1);
    if (i>length-5) rect(g,INK,dx-1,i,2);
  }
  // Faceted clasp on the spine.
  for (let y=-4;y<=4;y++) {
    const w = 4-Math.abs(y);
    rect(g,look.trim,-w,y+7,w*2+1);
    if (w>0) rect(g,look.legs,-w+1,y+7,w*2-1);
    if (w>1) rect(g,look.body,0,y+7,w-1);
  }
  rect(g,'#ffffe4',-1,5,2,3);
}

function locks(g: Ctx, sway: number, dx: number, ice: boolean) {
  const [shade,mid,high,light] = ice ? ['#28487c','#589ac6','#98e4ff','#edffff'] :
    ['#641337','#aa1940','#f43732','#ffaf3d'];
  for (const sign of [-1, 1, 0]) {
    const len = (ice ? 25 : 21) - Math.abs(sign)*5 + sign*2;
    for (let i=0; i<len; i++) {
      const t = i/len;
      const x = Math.round(sign*(3+3*t)+dx*t+sway*t*t+Math.sin(i*.32)*1.5);
      const y = i - 8;
      const w = Math.min(5,Math.round((1-t)*9));
      rect(g,shade,x-w,y,w*2+1);
      if (w>1) rect(g,mid,x-w+1,y,w*2-2);
      if (w>2) rect(g,high,x-w+1,y,w-1);
      if ((i+sign*2)%9 < 3) rect(g,light,x-w+1,y,2);
    }
  }
}

type WeaponInk = (g: Ctx, angle: number, length: number, paint: (brush: Ctx) => void) => void;
function liveInk(g: Ctx, angle: number, length: number, paint: (brush: Ctx) => void) {
  g.rotate(angle * Math.PI / 180);
  g.scale(length,1);
  paint(g);
}

type Model = Pick<Figure,'kind'|'sub'>;
// Leading knee lifts before the trailing foot. Open the legs again before landing.
const leap: [Step,Step][] = [
  [[5,4,8,2,1,-2],[-8,2,-3,2,-1,2]],
  [[8,9,10,3,1,-3],[-7,5,0,3,-1,3]],
  [[6,13,10,4,1,-4],[-5,8,2,4,-1,4]],
  [[4,11,8,3,0,-3],[-4,10,4,3,0,3]],
  [[4,7,5,2,0,-1],[-6,9,2,2,0,1]],
  [[5,2,4,0,0,0],[-7,4,1,0,0,0]],
];

export function depthStride(g: Ctx, a: Model, view: DepthView, n: number, run: boolean, seated: boolean,
  weapon: Weapon, ink: WeaponInk = liveInk, jump?: number) {
  const {kind,sub} = a;
  const look = lookOf(a);
  const back = view.startsWith('up'), diagonal = view.endsWith('right');
  const ghost = kind === C.K_REVENANT;
  const hero = ghost || kind === C.K_HERO;
  const boss = kind === C.K_BOSS;
  const roots = boss && sub === 1;
  const floats = !seated && jump === undefined && (hero && sub === 3 || kind === C.K_HEXER || boss && sub === 4 || roots);
  const cycle = run ? running : walking;
  const [lead,follow] = jump === undefined ? [cycle[n],cycle[(n+cycle.length/2)%cycle.length]] : leap[jump];
  const [, , ,sink,sway,swing] = lead;
  const swingBack = cycle[(n+cycle.length-2)%cycle.length][5];
  const dir = back ? -1 : 1;
  const hip = seated || floats ? 0 : sway;
  const waist = seated ? -3 : -look.leg + (floats ? 1 : sink);
  const cx = hip + (diagonal ? run ? 5 : 2 : 0) - Math.sign(swing);
  const cy = waist - look.torso + (run ? 2 : 0) + (kind === C.K_HUSK ? 4 : 0);
  const drift = diagonal ? run ? -15 : -9 : 0;
  const shoulder = Math.floor(look.w/2);
  const width = Math.max(diagonal ? 3 : 4,Math.round(look.w * (diagonal ? .19 : .32)));
  const panel = boss || kind === C.K_RAIDER || kind === C.K_HEXER || hero && sub > 1 || ghost;
  const hem = seated ? 15 : look.torso + (kind === C.K_RAIDER ? 3 : 8) + Math.sign(swingBack);
  const step = (sign: number) => sign === 1 ? lead : follow;
  const front = diagonal ? -dir : (lead[0] > follow[0] ? dir : -dir);
  const coat = hero ? HERO_TORSOS[sub] : boss ? BOSS_COATS[sub] : FOE_COATS[kind];
  const head = hero ? (back ? BACK_HEADS : diagonal ? GUARD_HEADS : FRONT_HEADS)[sub]
    : boss ? (back ? BOSS_BACKS : BOSS_HEADS)[sub] : (back ? FOE_BACKS : FOE_HEADS)[kind];
  const shield = kind === C.K_SHIELD || boss && sub === 2;
  const arm = (sign: number) => {
    // When the body turns away, the weapon passes to the other side of the silhouette.
    const holding = sign === dir;
    const swing = step(sign)[5];
    const near = diagonal ? sign === -dir : swing * dir > 0;
    const lift = seated ? 1 : Math.abs(swing);
    const sx = sign * (shoulder-1);
    const sy = 3 + Math.round(swing*dir/3) - (diagonal ? sign*dir : 0);
    const x = sign*(shoulder+5) + (diagonal ? swing + 2 : 0);
    const y = sy + (holding ? 7 : 10) - lift - (run ? 1 : 0) - (jump === undefined ? 0 : [4,9,10,7,4,1][jump]);
    const ex = sx + sign*4 - (diagonal ? 3 : 0);
    const ey = sy+6;
    const shade = near ? look.body : look.shade;
    const light = near ? look.trim : look.body;
    line(g, INK,sx-3,sy-3,ex-3,ey-3,7);
    line(g, look.shade,sx-2,sy-2,ex-2,ey-2,5);
    line(g, shade,sx-1,sy-2,ex-1,ey-2,3);
    line(g, INK,ex-3,ey-3,x-3,y-3,7);
    line(g, shade,ex-2,ey-2,x-2,y-2,5);
    line(g, light,ex,ey-2,x,y-2,2);
    oval(g,INK,sx,sy,4,4);
    oval(g,shade,sx,sy-1,4,3);
    rect(g,light,sx-2,sy-3,5);
    rect(g,look.trim,sx-3,sy+1,7);
    rect(g,'#fff8cd',sx+1,sy-3,2);
    if (holding || weapon === 'sabres') {
      const angle = weapon === 'bow' ? 8 : weapon === 'claws' ? 23 :
        weapon === 'sabres' || weapon === 'blade' ? -31 : weapon === 'hook' ? 12 : -63;
      g.save();
      g.translate(x,y);
      g.scale(sign,1);
      ink(g,angle+swing*3+(run ? 12 : 0), .88 + dir*swing*.035, brush => {
        brush.translate(-6,0);
        drawWeapon(brush,weapon,{ kind,st:C.ST_FREE,t:n },n*3);
      });
      g.restore();
    }
    oval(g,INK,x,y,3,3);
    rect(g,look.skin,x-2,y-2,5,4);
    rect(g,'#fff1c0',x-1,y-2,3);
    rect(g,look.trim,x-1,y+1,3);
    if (!holding && hero && sub===0) g.drawImage(OAK,x-10,y-9);
    if (!holding && shield) {
      oval(g,INK,x,y,8,11);
      oval(g,'#ffc156',x,y,7,10);
      oval(g,'#263257',x,y,6,9);
      rect(g,'#577bb1',x-4,y-6,4,12);
      rect(g,'#fff0aa',x-1,y-7,2,13);
      rect(g,'#fff0aa',x-4,y-3,8,2);
      rect(g,'#ef4e36',x-1,y-3,2,3);
    }
  };
  g.save();
  if (floats) g.translate(0,-4+swingBack);
  // From the front, cloth and the trailing wrist disappear behind the rib cage.
  g.save();
  g.translate(cx,cy);
  if (!back && panel) train(g,look,hem,drift,swingBack,shoulder);
  if (hero && sub===0) {
    g.drawImage(SPROUT,-16,-15+sway);
    g.drawImage(SPROUT,2,-16-sway);
  }
  if (hero && sub===1 && !back) locks(g,swingBack,drift-9,false);
  if (hero && sub===3) g.drawImage(MANTLE,-12,-6);
  if (kind===C.K_HUSK || boss && sub===0) {
    for (const k of [-1,0,1]) {
      const x = k*6-3, y = -look.head-1+Math.abs(k)*2+Math.sign(swing+k);
      line(g,'#de2724',x,0,x-3,y,4);
      line(g,'#ffb32a',x+2,0,x-2,y+2,2);
    }
  }
  const leadingArm = diagonal ? -dir : swing*dir >= 0 ? 1 : -1;
  arm(-leadingArm);
  g.restore();
  if (roots) {
    for (let i=-10;i<=10;i+=4) {
      const x = i+Math.round(Math.sin(n*.785+i)*3);
      line(g,'#15322f',i-1,waist-3,x-1,3,4);
      line(g,'#65984b',i,waist-3,x,4,2);
      line(g,'#cdfb71',x,3,x+2,1);
    }
  } else {
    for (const sign of [-front,front]) greave(g,look,sign,width,step(sign),sign===front,hip,waist,back,diagonal,seated,floats);
  }
  line(g,look.legs,hip-4,waist-5,cx-4,cy+4,9);
  g.translate(cx,cy);
  g.drawImage(coat,-Math.floor(coat.width/2),-1);
  if (back) {
    if (panel) train(g,look,hem,drift,swingBack,shoulder);
    else {
      // Overlapping back plates and a diagonal leather baldric.
      for (let i=0;i<look.torso-3;i++) {
        const w = shoulder-Math.floor(i/5);
        rect(g,look.shade,-w,i,2*w);
        rect(g,look.body,-w+1,i,w+1);
        if (i%5===0) rect(g,look.trim,-w+2,i,Math.max(1,w-2));
        if (i%5===4) rect(g,look.legs,-w,i,2*w);
        rect(g,look.body,w-2,i);
      }
      line(g,INK,-shoulder,0,shoulder-4,look.torso-4,4);
      line(g,'#88442e',-shoulder,0,shoulder-4,look.torso-4,3);
      line(g,look.trim,-shoulder,0,shoulder-4,look.torso-4);
      rect(g,look.trim,-2,5,5,5);
      rect(g,look.legs,-1,6,3,3);
      rect(g,'#fff2c0',0,6);
    }
    if (kind===C.K_ARCHER) {
      line(g,INK,-7,-3,1,10,7);
      line(g,'#904632',-6,-2,2,11,5);
      line(g,'#ffc74e',-5,-2,3,11);
      for (let j=0;j<3;j++) line(g,'#ffdf86',-12+j*3,-8-j,-6+j*2,0,2);
    }
    if (kind===C.K_BOMBER) {
      oval(g,INK,0,5,7,6);
      oval(g,'#553c53',0,4,5,4);
      rect(g,'#ffa532',-3,2,3,2);
    }
  }
  arm(leadingArm);
  const hx = -Math.floor(head.width/2)+(diagonal ? 3 : 0);
  const hy = -look.head + (run ? 2 : 0);
  rect(g,look.shade,-3,-5,7,8);
  drawHead(g,head,hx,hy,kind,sub,'rest',n,back);
  if (hero && sub===2) {
    g.drawImage(FEATHER,hx-6,hy+sway);
    g.drawImage(PAULDRON,-15,-1);
  }
  if (hero && (sub===1 || sub===3) && back) locks(g,swingBack,drift,sub===3);
  if (hero && sub===3 && !ghost) {
    const px = -26 + swingBack, py = -4 - sway*2;
    for (const s of [-1,1]) {
      line(g,'#77caff',px,py+4,px+10*s,py-swing*2,4);
      line(g,'#e1ffff',px,py+4,px+10*s,py-swing*2);
    }
    g.drawImage(OWL,px-6,py);
  }
  g.restore();
}

// In a lane roll the boots move behind the body, above it, then in front.
// The head follows the opposite path. Only the side component tilts the axis.
export function depthRoll(g: Ctx, a: Figure, view: DepthView) {
  const look = lookOf(a);
  const k = Math.min(8,Math.floor(a.t*9/C.ROLL_TICKS));
  const away = view.startsWith('up');
  const diagonal = view.endsWith('right');
  const sign = away ? -1 : 1;
  const phase = [0,.16,.29,.41,.53,.66,.77,.89,1][k]*2*Math.PI;
  const radius = [13,10,9,8,7,8,9,11,13][k];
  g.save();
  g.translate(0,-radius-7);
  const bootY = Math.round(Math.cos(phase)*radius);
  const headY = -Math.round(Math.cos(phase)*(radius+1));
  const dx = diagonal ? Math.round(Math.sin(phase)*7)*a.face*Math.sign(a.vx) : 0;
  const head = (Math.cos(phase)*sign > 0 ? FRONT_HEADS : BACK_HEADS)[a.sub];
  const boots = () => {
    const sole = footwear(look)[k>=3 && k<=6 ? 'tread' : away ? 'heel' : 'toe'];
    for (const side of [-1,1]) {
      const px = side*5-dx;
      const py = bootY+side*(k%2);
      line(g,INK,side*4-4,-3,px-4,py-4,9);
      line(g,look.shade,side*4-3,-3,px-3,py-3,7);
      oval(g,look.body,px,py,4,4);
      rect(g,look.trim,px-2,py-3,5);
      g.drawImage(sole,px-4,py-2);
    }
  };
  const crest = () => {
    g.save();
    g.translate(dx,headY);
    if (Math.cos(phase)<0) g.scale(-1,-1);
    drawHead(g,head,-Math.floor(head.width/2),-9,a.kind,a.sub,'rest',k,head===BACK_HEADS[a.sub]);
    g.restore();
  };
  const forward = Math.sin(phase)*sign > 0;
  if (forward) boots(); else crest();
  oval(g,INK,0,0,13,11);
  oval(g,look.shade,0,-1,12,10);
  oval(g,look.body,0,-2,10,7);
  g.drawImage(HERO_TORSOS[a.sub],-Math.floor(HERO_TORSOS[a.sub].width/2),-8);
  for (const side of [-1,1]) {
    const x = side*10, y = Math.round(headY*.4);
    oval(g,INK,x,y,5,6);
    oval(g,look.body,x,y-1,4,5);
    rect(g,look.trim,x-3,y-3,7,2);
    rect(g,look.skin,x-2,y+2,4,3);
  }
  if (forward) crest(); else boots();
  g.restore();
}
