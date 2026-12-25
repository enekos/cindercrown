import { costumeTexture } from './sheets.ts';
import { menagerie } from './menagerie.ts';
import { makeCanvas, type Ctx } from './pixels.ts';

export type Point = readonly [number, number];
// Atlas rectangle and its offset from the upper left of a 260-unit cell,
// all in texture pixels. Source art is sampled at 390 pixels per cell.
export type Cut = readonly [number,number,number,number,number,number];
const samples = 390 / 260;

// Tiny wings and feet can cover five source pixels per screen pixel.
// Filter each of those parts once in isolation so a rotating feather
// cannot sample colour from the next part of the sheet.
// Choose a level by piece. Never switch sampling levels during a zoom.
const tiny = new Set<Cut>([
  menagerie.spark,menagerie.sparkL,menagerie.sparkR,
  menagerie.sprite,menagerie.spriteL,menagerie.spriteR,
  menagerie.owl,menagerie.owlL,menagerie.owlR,
  menagerie.crab,menagerie.pincerL,menagerie.pincerR,menagerie.feetL,menagerie.feetR,
]);
// These full-size summons use up to 210 screen pixels in height.
// A half-size mip would already be too small at standard game zoom.
const summons=new Set<Cut>([
  menagerie.giant,menagerie.frost,menagerie.magma,menagerie.stag,menagerie.dragon,
  menagerie.phoenix,menagerie.frostbird,menagerie.eye,menagerie.iceEye,
]);
const miniatures = new WeakMap<Cut, HTMLCanvasElement>();
function miniature(image:CanvasImageSource,cut:Cut) {
  let stamp=miniatures.get(cut);
  if (!stamp) {
    const [u,v,w,h]=cut;
    const step=tiny.has(cut) ? 4 : 2;
    const [canvas,brush]=makeCanvas(w/step,h/step);
    brush.imageSmoothingQuality='high';
    brush.drawImage(image,u,v,w,h,0,0,canvas.width,canvas.height);
    stamp=canvas;
    miniatures.set(cut,stamp);
  }
  return stamp;
}

export function part(g: Ctx, image: CanvasImageSource, cut: Cut, anchor: Point,
  at: Point, turn=0, sx=1, sy=sx) {
  const [u,v,w,h,x,y]=cut;
  g.save();
  g.translate(...at);
  if (turn) g.rotate(turn);
  g.scale(sx/samples,sy/samples);
  const left=x-anchor[0]*samples, top=y-anchor[1]*samples;
  if (tiny.has(cut)) g.drawImage(miniature(image,cut),left,top,w,h);
  else g.drawImage(image,u,v,w,h,left,top,w,h);
  g.restore();
}

// Boots and shin guards share one painted cut. Overlap the two
// samples around the ankle so knee flexion never tips a planted sole.
// The hero and enemy atlases use different source pixels per joint unit.
export function boot(g:Ctx, image:CanvasImageSource, cut:Cut, ankle:Point,
  at:Point, shin:number, toe:number, density=samples) {
  const [u,v,w,h,x,y]=cut;
  const split=Math.round(ankle[1]*density-y);
  const left=x-ankle[0]*density;
  g.save();
  g.translate(...at);
  g.scale(1/density,1/density);
  g.rotate(shin);
  g.drawImage(image,u,v,w,split+3,left,-split,w,split+3);
  g.rotate(toe-shin);
  g.drawImage(image,u,v+split-6,w,h-split+6,left,-6,w,h-split+6);
  g.restore();
}

export function decoration(g:Ctx, id:keyof typeof menagerie, x:number,y:number,width:number,height:number) {
  const image=costumeTexture('menagerie');
  if (!image) return false;
  const smooth=g.imageSmoothingEnabled;
  g.imageSmoothingEnabled=true;
  const cut=menagerie[id];
  const [u,v,w,h]=cut;
  if (summons.has(cut))
    g.drawImage(image,u,v,w,h,x,y,width,height);
  else g.drawImage(miniature(image,cut),x,y,width,height);
  g.imageSmoothingEnabled=smooth;
  return true;
}
