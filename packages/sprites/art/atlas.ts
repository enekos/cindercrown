import * as C from '../../../shared/constants.ts';
import { lookOf } from '../src/costumes.ts';
import { depthViews, strideTicks } from '../src/motion.ts';
import { depthStride } from '../src/turns.ts';
import { quarterMount } from '../src/saddle.ts';
import { stamp } from './ink.ts';
import { makeCanvas, type Ctx } from '../src/pixels.ts';
import { actors, artist } from './fighters.ts';
import { crab, mount, wisp } from './beasts.ts';
import { paceDrawing } from './stride.ts';
import { gestures } from './channel.ts';

type Frame = [cell: number, hold: number];
interface Move { action: string; combo: number; frames: Frame[]; hit?: number }
interface Drawing { hold: number; paint(g: Ctx): void }

// Index the finished sheet, including a transparent entry at zero. Reject
// blended edges here so they never creep into the checked-in pixel art.
function indexed(g: Ctx, name: string) {
  const { width, height } = g.canvas;
  const rgba = g.getImageData(0,0,width,height).data;
  const colors = new Map<number, number>();
  const palette = [0,0,0];
  const rows = new Uint8Array((width+1)*height); // PNG filter 0 on every row
  for (let i=0, p=0; i<rgba.length; i+=4, p++) {
    if (!rgba[i+3]) continue;
    if (rgba[i+3] !== 255) throw new Error('Translucent ink in ' + name);
    const key = rgba[i]<<16 | rgba[i+1]<<8 | rgba[i+2];
    let index = colors.get(key);
    if (!index) {
      index = palette.length/3;
      if (index > 255) throw new Error('Palette overflow in ' + name);
      colors.set(key,index);
      palette.push(rgba[i],rgba[i+1],rgba[i+2]);
    }
    rows[p+1+Math.floor(p/width)] = index;
  }
  let bytes = '';
  for (let i=0; i<rows.length; i+=16384) bytes += String.fromCharCode(...rows.subarray(i,i+16384));
  return { width, height, palette, data: btoa(bytes) };
}

function atlas(name: string, kind: number, sub: number, scale: number) {
  const cells: HTMLCanvasElement[] = [];
  const moves: Move[] = [];
  const [canvas, brush] = makeCanvas(280,160);
  const x = 128, y = 132;
  let left = x, right = x, top = y, bottom = y;
  function add(action: string, drawings: Drawing[], combo = 0, hit?: number) {
    const frames: Frame[] = [];
    for (const drawing of drawings) {
      brush.clearRect(0,0,canvas.width,canvas.height);
      brush.save();
      brush.translate(x,y);
      brush.imageSmoothingEnabled = false;
      drawing.paint(brush);
      brush.restore();
      const [copy, g] = makeCanvas(canvas.width,canvas.height);
      g.drawImage(canvas,0,0);
      frames.push([cells.length, drawing.hold]);
      cells.push(copy);
      const rgba = brush.getImageData(0,0,canvas.width,canvas.height).data;
      let empty = true;
      for (let i=3;i<rgba.length;i+=4) {
        if (!rgba[i]) continue;
        empty = false;
        const pixel = (i-3)/4;
        const dx = pixel % canvas.width, dy = Math.floor(pixel / canvas.width);
        left = Math.min(left,dx); right = Math.max(right,dx);
        top = Math.min(top,dy); bottom = Math.max(bottom,dy);
      }
      if (empty || !left || !top || right === canvas.width-1 || bottom === canvas.height-1) {
        throw new Error('Empty or clipped drawing in ' + name + ' ' + action);
      }
    }
    moves.push({action,combo,frames,hit});
  }
  function finish() {
    // All drawings on a sheet share the same floor mark. Keep two clear
    // pixels around the union, even on the widest smears.
    const pivotX = Math.ceil((x-left)*scale)+2, pivotY = Math.ceil((y-top)*scale)+2;
    const width = pivotX+Math.ceil((right+1-x)*scale)+2, height = pivotY+Math.ceil((bottom+1-y)*scale)+2;
    const cols = Math.min(cells.length,8);
    const [image, g] = makeCanvas(cols*width,Math.ceil(cells.length/cols)*height);
    g.imageSmoothingEnabled = false;
    cells.forEach((cel,i) => {
      g.save();
      g.beginPath();
      g.rect(i%cols*width,Math.floor(i/cols)*height,width,height);
      g.clip();
      g.translate(i%cols*width+pivotX,Math.floor(i/cols)*height+pivotY);
      g.drawImage(cel,-Math.round(x*scale),-Math.round(y*scale),Math.round(cel.width*scale),Math.round(cel.height*scale));
      g.restore();
    });
    return {name, ...indexed(g,name), manifest: {kind,sub,sheet:{width,height,pivotX,pivotY},moves}};
  }
  return { add, finish };
}

export function paintRoster() {
  const sheets = actors.map(model => {
    const { name, kind, sub } = model;
    const hero = kind === C.K_HERO;
    const paint = artist(model);
    const sheet = atlas(name,kind,sub,lookOf(model).scale);
    sheet.add('guard',[9,7,10,6,6,3,7,8].map((hold,n) => ({hold,paint: g => paint(g,model.guard,n)})));
    for (const gait of ['walk','run'] as const) {
      if (!hero && gait === 'run') continue;
      const count = gait === 'run' ? 10 : 8;
      const period = strideTicks(model,gait === 'run');
      const boundary = (n: number) => Math.ceil(n*period/count);
      sheet.add(gait,Array.from({ length: count },(_,n) => ({
        hold: boundary(n+1)-boundary(n),
        paint: g => paint(g,paceDrawing(model.guard,gait,n),n,undefined,gait),
      })));
      for (const view of depthViews) {
        sheet.add(gait+'-'+view,Array.from({length: count},(_,n) => ({
          hold: boundary(n+1)-boundary(n),
          paint: g => depthStride(g, model, view, n, gait === 'run', false, lookOf(model).weapon,
            (brush,angle,len,draw) => stamp(brush,angle,len,1,draw)),
        })));
      }
    }
    model.moves.forEach(({cut,cels},combo) => {
      const wind = hero ? 0 : C.FOE[kind].windup;
      const duration = hero ? C.HERO[sub].atkTicks : 22;
      const hit = hero ? C.heroHitTick(duration) : wind+C.FOE_HIT_TICK;
      const ready = hero ? [1,hit>5?2:1,hit>4?2:1,1] : [4,5,wind-6,1];
      const recover = hero ? [[2,1,2,3,3],[1,1,1,2,2],[2,1,2,2,2],[2,1,1,2,2]][sub]
        : kind === C.K_BOMBER ? [1] : [3,2,3,5,5];
      const holds = [...ready,...recover];
      if (cels.length !== holds.length || ready.reduce((a,b) => a+b) !== hit ||
        kind !== C.K_BOMBER && holds.reduce((a,b) => a+b) !== duration+wind) throw new Error(name);
      sheet.add('attack',cels.map((cel,n) => ({hold: holds[n], paint: g => paint(g,cel,n,cut)})),combo,hit);
    });
    for (const action of ['cast','recoil'] as const) {
      if (action === 'cast' && !hero && kind !== C.K_BOSS && kind !== C.K_REVENANT) continue;
      sheet.add(action, gestures(model,action).map(({cel,hold},n) => ({
        hold, paint: g => paint(g,cel,n,action),
      })));
    }
    return sheet.finish();
  });
  const frames = (count: number, hold: number, paint: (g: Ctx, n: number) => void) =>
    Array.from({length: count}, (_,n) => ({hold,paint: (g: Ctx) => paint(g,n)}));
  for (const [kind, name, ticks, hit] of [
    [C.K_RAM,'ram',30,1], [C.K_HOUND,'hound',30,6], [C.K_TOAD,'toad',24,9],
  ] as const) {
    const sheet = atlas(name,kind,0,1);
    sheet.add('guard',frames(8,8,(g,n) => mount(g,kind,'guard',n*8)));
    sheet.add('walk',frames(8,2,(g,n) => mount(g,kind,'walk',n*2)));
    for (const view of depthViews) {
      sheet.add('walk-'+view,frames(8,2,(g,n) => quarterMount(g,kind,view,n)));
    }
    sheet.add('mounted-strike',frames(ticks,1,(g,n) => mount(g,kind,'mounted-strike',n)),0,hit);
    sheets.push(sheet.finish());
  }
  const hoard = atlas('hoard-crab',C.K_CRAB,0,1);
  hoard.add('scuttle',frames(8,2,(g,n) => crab(g,n,false)));
  hoard.add('escape',frames(8,1,(g,n) => crab(g,n,true)));
  for (const [view,dir] of [['up',-1],['down',1]] as const) {
    hoard.add('scuttle-'+view,frames(8,2,(g,n) => crab(g,n,false,dir)));
    hoard.add('escape-'+view,frames(8,1,(g,n) => crab(g,n,true,dir)));
  }
  sheets.push(hoard.finish());
  for (const [sub,name] of ['cinder','willow','frost'].entries()) {
    const sprite = atlas(name+'-wisp',C.K_WISP,sub,1);
    sprite.add('hover',frames(8,3,(g,n) => wisp(g,sub,n,false)));
    sprite.add('hover-up',frames(8,3,(g,n) => wisp(g,sub,n,false,-1)));
    sprite.add('hover-down',frames(8,3,(g,n) => wisp(g,sub,n,false,1)));
    sprite.add('recoil',frames(8,2,(g,n) => wisp(g,sub,n,true)));
    sheets.push(sprite.finish());
  }
  return sheets;
}
