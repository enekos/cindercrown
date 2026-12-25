import * as C from '../../../shared/constants.ts';
import { wardrobe } from './wardrobe.ts';
import type { Look, Weapon } from './costumes.ts';
import { depthView, gait, guards, rigTicks, type Figure, type Pose } from './motion.ts';
import { drawWeapon } from './weapons.ts';
import { strikeLight, trail } from './trails.ts';
import { combos } from '../art/combos.ts';
import { rubble } from '../art/effects.ts';
import { sigil } from '../art/channel.ts';
import { dyes, ghost } from '../art/silks.ts';
import { menagerie } from './menagerie.ts';
import { boot, part } from './parts.ts';
import { costumeTexture, cellAt, type Clip } from './sheets.ts';
import { swingIndex } from './strikes.ts';
import { INK, pixels, type Ctx } from './pixels.ts';

type Part = keyof typeof wardrobe;
type Point = readonly [number, number];
type Joint = readonly [Point, Point, Point];
const rad = Math.PI / 180;
const unit = 6;
const floor = 569;

// Retain the full drawing grid in the atlas. Six source pixels cover
// one world unit, leaving two samples across each screen pixel.
interface Pattern {
  id: 'b' | 's' | 'o' | 'y';
  waist: Point;
  neck: Point;
  grip: number;
  near: Joint;
  far: Joint;
  left: Joint;
  right: Joint;
  cloth: string;
  trim: string;
}
const patterns: Pattern[] = [
  { id:'b', waist:[183,444], neck:[183,366], grip:-69,
    near:[[137,371],[113,407],[100,435]], far:[[221,370],[238,419],[272,412]],
    left:[[156,454],[123,510],[101,546]], right:[[206,452],[245,497],[241,548]],
    cloth:'#432c28', trim:'#975a38' },
  { id:'s', waist:[541,427], neck:[551,357], grip:-52,
    near:[[512,365],[482,391],[474,419]], far:[[579,373],[600,407],[628,406]],
    left:[[526,436],[485,495],[453,547]], right:[[560,437],[603,491],[628,548]],
    cloth:'#781934', trim:'#d23933' },
  { id:'o', waist:[879,435], neck:[885,361], grip:-70,
    near:[[844,378],[799,414],[826,408]], far:[[909,374],[930,411],[960,408]],
    left:[[858,445],[827,500],[793,548]], right:[[896,443],[944,494],[951,548]],
    cloth:'#1b2b63', trim:'#395ab0' },
  { id:'y', waist:[1233,427], neck:[1233,357], grip:-66,
    near:[[1192,369],[1159,413],[1181,400]], far:[[1261,373],[1280,411],[1304,413]],
    left:[[1210,436],[1182,494],[1148,550]], right:[[1251,435],[1284,486],[1292,548]],
    cloth:'#162537', trim:'#315c65' },
];

function add([x,y]: Point, dx: number, dy: number): Point { return [x+dx,y+dy]; }
function angle(a: Point, b: Point) { return Math.atan2(b[1]-a[1],b[0]-a[0]); }
function distance(a: Point, b: Point) { return Math.hypot(b[1]-a[1],b[0]-a[0]); }
function project(p: Point, direction: number, length: number) {
  return add(p,Math.cos(direction)*length,Math.sin(direction)*length);
}

// Keep the boots and bracers rigid as the knee or elbow bends. Clamp at
// full reach so the solver stays defined even on a deep lunge.
function bend([a,b,c]: Joint, root: Point, tip: Point, side: number): Point {
  const upper = distance(a,b), lower = distance(b,c), reach = Math.max(1,distance(root,tip));
  const cos = (reach*reach + lower*lower - upper*upper) / (2*reach*lower);
  return project(tip, angle(tip,root) + side*Math.acos(Math.max(-1,Math.min(1,cos))), lower);
}

function piece(g: Ctx, image: CanvasImageSource, part: Part, anchor: Point, position: Point, turn = 0) {
  const [u,v,w,h,x,y] = wardrobe[part];
  g.save();
  g.translate(...position);
  if (turn) g.rotate(turn);
  g.drawImage(image,u,v,w,h,x-anchor[0],y-anchor[1],w,h);
  g.restore();
}

// On the sheet, the shield, blade and coat cover parts of the limbs.
// Continue their fabric under the moving joints so a raised arm never opens a hole.
function seam(g: Ctx, a: Point, b: Point, width: number, shade: string, trim?: string) {
  // Put the fold at the joint. A long highlight across the entire sleeve
  // would also show through gaps in the bracer when it rotates.
  g.lineCap='round';
  g.beginPath();
  g.moveTo(...a); g.lineTo(...b);
  g.strokeStyle='#1a1223'; g.lineWidth=width+3; g.stroke();
  g.strokeStyle=shade; g.lineWidth=width; g.stroke();
  if (trim) {
    g.fillStyle=trim;
    g.beginPath();
    g.ellipse(b[0],b[1]-width*.14,width*.32,width*.16,-.5,0,2*Math.PI);
    g.fill();
  }
}

// The closed gauntlet covers the same grip on a captured weapon or a
// casting hand. Leave the thumb on the near side of the haft.
const gloves = ['#b26839','#c98455','#975136','#f1af98'].map((skin,i)=>pixels({
  k:INK, d:['#472627','#421a27','#3f1e2b','#673443'][i],
  m:skin, h:['#ffbb67','#ffc084','#ec9954','#ffe1c1'][i], w:'#ffe4a0',
  c:patterns[i].cloth, t:patterns[i].trim,
},`
  .....kkkkkk...
  ...kkhwhhmhk..
  ..kmhhhmmmmhk.
  .ktmhmmddmdmk.
  kctmmdmmhmddk.
  kctddhmhmmmdk.
  kcttmmdmdmdmk.
  .kctdmdmdmddk.
  .kcctdmddmdk..
  ..kkctddddk...
  ....kkkkkk....`));

const crests = patterns.map((_, sub) => sigil({kind:C.K_HERO,sub,colors:dyes[sub]}));
const coldCrests = patterns.map((_, sub) => sigil({kind:C.K_REVENANT,sub,colors:ghost}));

function expression(g: Ctx, sub: number, blink: boolean, glow?: string) {
  if (!blink && !glow) return;
  const [x,y,far] = [[178,322,0],[546,317,21],[881,327,24],[1231,321,21]][sub];
  for (const pos of far ? [0,far] : [0]) {
    const w=pos ? 8 : 13;
    g.fillStyle=glow ?? ['#f39958','#e67940','#b75838','#f1a699'][sub];
    g.fillRect(x+pos-w/2,y-2,w,6);
    g.fillStyle=glow?'#ffffee':'#24152b';
    g.fillRect(x+pos-w/2,y+1,w,2);
  }
}

export function portrait(g: Ctx, image: CanvasImageSource, sub: number, x: number, y: number,
  blink: boolean, glow?: string) {
  const {id,neck} = patterns[sub];
  const [cx,cy,size] = [[183,330,160],[552,304,98],[875,316,106],[1230,309,111]][sub];
  g.save();
  g.beginPath();
  g.imageSmoothingEnabled=true;
  g.rect(x-12,y-11,24,23);
  g.clip();
  g.translate(x,y);
  g.scale(23/size,23/size);
  g.translate(-cx,-cy);
  piece(g,image,`${id}Body`,neck,neck);
  piece(g,image,`${id}Head`,neck,neck);
  expression(g,sub,blink,glow);
  g.restore();
}

export function dress(g: Ctx, image: CanvasImageSource, a: Figure, look: Look, p: Pose,
  mounted: boolean, weapon: Weapon, color: string, salute: number, clip?: [Clip, number]) {
  const {sub,st,t} = a;
  const {id, waist, neck, left, right, near, far, grip, cloth, trim} = patterns[sub];
  // Use the baked move's retimed exposure so hitstop, sped-up attacks
  // and windups put the steel and its effects on the same tick.
  const attack = st===C.ST_ATTACK || st===C.ST_WINDUP;
  const frame = clip && (attack || st===C.ST_CAST) ? cellAt(...clip)-clip[0].frames[0][0] : -1;
  const sequence = attack && frame>=0 ? combos[sub][a.kind===C.K_HERO ? a.combo : swingIndex(a)%3] : undefined;
  if (sequence?.cels[frame]) {
    const [,dx,dy,hx,hy,angle,ox,oy,offAngle] = sequence.cels[frame];
    p.key = [hx,hy,angle,p.key[3]+dx,p.key[4]+dy,p.key[5]];
    p.off = [ox,oy,offAngle];
  }
  const quiet = st===C.ST_FREE && !p.moving && !mounted;
  const [x,y,degrees,shift,drop,tilt] = quiet ? guards[weapon] : p.key;
  const view = depthView(a);
  const reverse = !!view?.startsWith('up') || p.back;
  const straight = view === 'up' || view === 'down';
  const base = st === C.ST_FREE && !mounted;
  // Absorb the landing in the knees and shoulders. The planted feet and
  // world position stay put and the next input can interrupt immediately.
  const settle=base ? a.stride?.settle??0 : 0;
  const rest = base && !p.moving && !settle;
  const ready = base && weapon === look.weapon;
  const step = base && p.moving ? gait(a) : undefined;
  const weight = step?.weight??0;
  const idle = (t + a.id*5)*2*Math.PI/rigTicks.guard;
  const phase = step?.theta??idle;
  const sway = st===C.ST_FREE ? Math.sin(phase) : p.hair;
  const walkingAway = reverse && !p.tuck;
  const rush = step ? step.sprint*weight : p.moving && a.run ? 1:0;
  const breathing = base ? 2.6*Math.sin(idle)*(1-weight) : 0;
  const hover = p.hover ? 4+.95*Math.sin(idle)+weight*.65*Math.cos(phase) : 0;
  const lateral = step ? weight*step.depth : 0;
  const lean = step ? (tilt-guards[weapon][5])*.82+weight*1.7*Math.sin(phase-.48) :
    quiet ? 0 : tilt;
  const theta=(lean+settle*8)*rad*(straight?.25:.85);
  const prone = st===C.ST_DOWN || st===C.ST_DEAD || st===C.ST_GETUP;
  const depthShift=lateral*Math.sin(phase)*8;
  const hip = add(waist, base ? depthShift : shift*unit, mounted ? floor-waist[1]-9*unit/look.scale : base ? 30*settle+(step ? 5*drop : 0) : p.tuck ? 23 : 5*drop);
  const follow = (q: Point): Point => project(hip,angle(waist,q)+theta,distance(waist,q));
  const collar = add(follow(neck),0,breathing+5*settle);
  const head = add(collar, step ? rush*5-depthShift*.42 : p.profile ? 5 : 0, (quiet ? 0 : p.nod*4) - (p.tuck ? 0 : 1));
  const flour = salute<1 ? Math.sin(Math.PI*salute) : 0;
  const stamp = (part: Part, anchor: Point, at: Point, r=0) => piece(g,image,part,anchor,at,r);

  g.save();
  // Sample each part at its actual joint. Rounding each anchor separately
  // separates adjacent pieces and makes narrow features wink out on rotation.
  // The atlas has a transparent texel border around every cut.
  g.imageSmoothingEnabled=true;
  g.scale(look.scale/unit,look.scale/unit);
  if (p.turn) {
    const center = st===C.ST_ROLL ? 119 : 98;
    g.translate(0,-center);
    g.rotate(p.turn*rad);
    g.translate(0,center);
  }
  g.translate(-waist[0],-floor-hover*unit);
  if (!p.tuck) {
    const wind = .19*settle+(step ? weight*(.23+step.sprint*.31+.06*Math.sin(phase*2-.82))+.03*sway :
      (p.moving ? .25 : 0)+sway*.026);
    if (id==='s') {
      if (!walkingAway) stamp('sHair',[527,283],add(head,-24,-74),wind*.85+theta*.35+weight*.055*Math.sin(phase*2-1.6));
      stamp('sScarf',neck,collar,wind*.58);
      stamp('sTailR',waist,hip,wind);
      stamp('sTail',waist,hip,wind);
    } else if (id==='o') {
      stamp('oScarf',neck,collar,wind*.6);
      stamp('oCape',waist,hip,wind);
    } else if (id==='y') stamp('yCape',neck,collar,wind);
  }

  function leg(side: 'L'|'R', joint: Joint) {
    const [root,knee,ankle] = joint;
    const [stride,lift] = side==='L' ? p.rear : p.front;
    const start = add(root,hip[0]-waist[0],hip[1]-waist[1]);
    let foot = ankle;
    if (p.tuck) {
      foot = add(hip,side==='L' ? -18 : 30,side==='L' ? 54 : 67);
    } else if (mounted) {
      const sideX=(side==='L'?-1:1)*(straight?77:71);
      foot=add(hip,view ? sideX : 21, view ? 67 : 88);
    } else if (step) {
      const d=side==='L'?-1:1;
      const footstep=side==='L'?step.rear:step.front;
      const span=1/look.scale;
      const strideX=p.hover ? stride*5 : footstep.x*unit*span;
      const spread=12+19*Math.abs(step.depth);
      const x=waist[0]+d*spread+strideX*step.floorX;
      const y=ankle[1]-(side==='L'?3:sub===0?-3:0)+strideX*step.floorY-lift*unit;
      foot=add(ankle,(x-ankle[0])*weight,(y-ankle[1])*weight);
    } else if (p.moving || st===C.ST_AIR || st===C.ST_AIRATK) {
      const spread = side==='L' ? -1 : 1;
      const travel = straight ? spread*(reverse ? 37 : 30) : stride*(view?4:6) + spread*(view?24:12);
      const depth = view ? (reverse ? -1 : 1)*stride*(straight?1.9:1.1) : 0;
      foot = [waist[0]+travel,ankle[1]-lift*unit+depth];
    } else if (!rest) {
      foot = add(ankle, (stride - (side==='L'?-1:1)*[10,12,10,6][sub])*5,-lift*unit);
    }
    if (prone && !a.z) foot = add(foot,(waist[0]-foot[0])*.65*Math.abs(Math.sin(p.turn*rad)),0);
    let mid = rest ? knee : bend(joint,start,foot,mounted && view && side==='L' ? -1 : 1);
    if (step) {
      // As the view turns into the lane, project the bent knee outward.
      const outward=side==='L' ? -1:1;
      const facing=Math.abs(step.depth)*(1-.55*Math.abs(step.across));
      const projected=(start[0]+foot[0])*.5+outward*(9+lift*1.4);
      mid=[knee[0]+(mid[0]+(projected-mid[0])*facing-knee[0])*weight,
        knee[1]+(mid[1]-knee[1])*weight];
    }
    seam(g,start,mid,id==='b'?36:25,id==='o'?'#19274d':id==='b'?'#432e29':'#251f2a');
    if (!rest) seam(g,mid,foot,id==='b'?24:15,id==='o'?'#19274d':id==='b'?'#432e29':'#251f2a');
    stamp(`${id}Thigh${side}`,root,start,angle(start,mid)-angle(root,knee));
    const shin=angle(foot,mid)-angle(ankle,knee);
    if (mounted) {
      boot(g,image,wardrobe[`${id}Leg${side}`],ankle,foot,shin,view?0:.18,1);
    } else if (step && !p.hover) {
      const roll=(side==='L'?step.rear:step.front).roll;
      boot(g,image,wardrobe[`${id}Leg${side}`],ankle,foot,shin,roll*weight*(1-.45*Math.abs(step.depth)),1);
    } else stamp(`${id}Leg${side}`,ankle,foot,shin);
  }
  leg('R',right);
  if (!mounted || view) leg('L',left);

  const swing = step ? step.swing*weight*([13,23,19,10][sub]+6*step.sprint) : 0;
  const hand: Point = ready ? add(far[2],collar[0]-neck[0]-swing,collar[1]-neck[1]+swing*.42-24*flour)
    : add(collar,x*unit,y*unit);
  const off: Point = ready || quiet ? add(near[2],collar[0]-neck[0]+swing,collar[1]-neck[1]-swing*.46)
    : add(collar,p.off[0]*unit,p.off[1]*unit);
  const mainAngle = ready ? grip+settle*11+rush*26+swing*.32+breathing*.35-20*flour : degrees+breathing*.35;
  const empty = p.unarmed || (st===C.ST_CAST && p.charge>.42);
  function arm(joint: Joint, target: Point, sleeve: Part) {
    const [shoulder,elbow,wrist] = joint;
    const start = add(follow(shoulder),0,breathing);
    let mid = rest && ready && !flour ? add(elbow,0,breathing) : bend(joint,start,target,-1);
    if (step && ready) mid=add(elbow,(mid[0]-elbow[0])*weight,(mid[1]-elbow[1])*weight+breathing);
    seam(g,start,mid,id==='b'?30:21,cloth,trim);
    seam(g,mid,target,id==='b'?27:18,cloth,trim);
    const from = id==='s' && joint===near ? shoulder : wrist;
    const to = from===shoulder ? start : target;
    stamp(sleeve,from,to,angle(to,mid)-angle(from,elbow));
  }
  function fist(at: Point) {
    g.drawImage(gloves[sub],at[0]-14,at[1]-11,28,22);
  }
  if (!p.tuck) {
    arm(far,hand,id==='o'?'oArmR':`${id}Arm`);
    if (empty) fist(hand);
    if (id==='b') seam(g,follow(near[0]),off,30,cloth,trim);
  }

  // The moving breastplate covers both shoulder joints, but the left cuff
  // and the nearer blade are always in front of the belt.
  seam(g,add(collar,0,10),hip,id==='b'?68:47,id==='s'?'#401c29':cloth);
  if (!walkingAway) stamp(`${id}Body`,neck,collar,theta);
  if (id!=='s' && !p.tuck) stamp(`${id}Skirt`,waist,hip,theta*.32+sway*(.009+.04*weight));
  if (!p.tuck) {
    if (id==='b') {
      if (walkingAway) {
        stamp('bShield',near[2],add(off,-9,-8),theta-.14);
      } else {
        const handle = ready ? off : add(off,-3,6);
        stamp('bShield',near[2],handle,theta*.5);
        if (base && a.kind===C.K_HERO) {
          const hop=(t+a.id*4)%132;
          stamp('bBird',near[2],add(handle,0,(hop<16 ? -Math.sin(hop*Math.PI/16)*18 : 0)-rush*6));
        }
      }
    } else {
      arm(near,off,id==='s'?'sJacket':id==='o'?'oArmL':'ySleeve');
      if (id==='s' && !empty && weapon==='sabres') {
        stamp('sSabre',near[2],off,ready ? -(breathing*.35+swing*.54)*rad : (p.off[2]-10)*rad);
      } else if (id==='s') fist(off);
      if (id==='y') stamp('yFur',neck,collar,theta);
      if (id==='o' && !walkingAway) stamp('oWing',near[0],follow(near[0]),theta+sway*.015);
    }
  }

  if (p.tuck) {
    const elbow = add(hip,-27,-13);
    seam(g,add(collar,-14,8),elbow,28,cloth,trim);
    seam(g,elbow,add(hip,19,-3),24,cloth,trim);
    fist(add(hip,27,-4));
  }
  if (!walkingAway) {
    g.save();
    g.translate(...head);
    g.rotate(theta*.54+rad*(rest?0:p.nod*2));
    g.translate(-neck[0],-neck[1]);
    stamp(`${id}Head`,neck,neck);
    const bright = st===C.ST_CAST || p.charge>=1 || a.kind===C.K_REVENANT;
    expression(g,sub,(t+a.id*41)%193<5 || st===C.ST_HURT,bright ? color : undefined);
    g.restore();
  } else {
    const sheet=costumeTexture('menagerie');
    if (sheet) {
      const cloak=[menagerie.brakka,menagerie.sirel,menagerie.oona,menagerie.ysolde][sub];
      const origin:Point=[130,[109,95,96,116][sub]];
      part(g,sheet,cloak,origin,collar,theta,[1.34,1.3,1.31,1.27][sub]);
    } else {
      stamp(`${id}Back`,neck,collar,theta);
      if (id==='s') stamp('sHair',[527,283],add(head,-16,-69),sway*.035-.44);
      if (id==='o') stamp('oWing',near[0],follow(near[0]),theta+sway*.015);
    }
  }
  if (id==='y' && !p.tuck && a.kind===C.K_HERO) {
    const flap=Math.sin(idle*3);
    const owl=add(head,-109+4*sway,-33+9*flap);
    stamp('yWingL',[1117,308],add(owl,-7,8),-.57+.55*flap);
    stamp('yWingR',[1147,304],add(owl,23,4),.6-.61*flap);
    stamp('yOwl',[1124,300],owl,sway*.03);
  }

  if (!empty) {
    // Class weapons include their own gauntlet and the complete haft.
    // Pickups keep using the normal attachment and strike definitions.
    let reach = [23,23,34,32][sub];
    if (weapon===look.weapon) {
      stamp(`${id}Weapon`,far[2],hand,(mainAngle-grip)*rad);
    } else {
      g.save();
      g.translate(...hand);
      g.rotate(mainAngle*rad);
      g.scale(unit,unit);
      g.translate(-6,0);
      reach = drawWeapon(g,weapon,a,t,p.drawn,p.contact ? 1 : p.trail ? .45 : 0)-6;
      g.restore();
      fist(hand);
    }
    if (sequence) {
      g.save();
      g.translate(...hand);
      g.scale(unit,unit);
      if (sequence.cut==='thrust') g.rotate(mainAngle*rad);
      if (sequence.cut==='up') g.scale(1,-1);
      strikeLight(g,sequence.cut,frame,color,dyes[sub][3]);
      g.restore();
      if (sequence.cut==='burst') {
        g.save();
        g.translate(hand[0]+unit*19,floor-unit);
        g.scale(unit,unit);
        rubble(g,frame,color);
        g.restore();
      }
    } else if (p.trail) {
      g.save();
      g.translate(hand[0]-x*unit,hand[1]-y*unit);
      g.scale(unit,unit);
      trail(g,p,t,reach,color);
      g.restore();
    }
  }
  if (st===C.ST_CAST && frame>=0) {
    g.translate(...collar);
    g.scale(unit,unit);
    (a.kind===C.K_HERO ? crests : coldCrests)[sub](g,frame);
  }
  g.restore();
}
