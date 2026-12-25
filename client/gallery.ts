import { heroIcon } from '@cindercrown/sprites';
import { DUNES, OBSERVATORY, QUAY } from '../shared/constants.ts';
import { makeCanvas, type Ctx } from '@cindercrown/sprites/pixels';

// WebP scenes are kept separate from the workshop's transparent character
// sheets. A visit to the title screen need not decode every horizon.
const scenes=new Map<string,HTMLImageElement>();
export function sceneImage(name:string) {
  let image=scenes.get(name);
  if (!image) {
    image=new Image();
    if (name==='garden' || name==='observatory' || name==='veil') image.fetchPriority='low';
    image.src='/sprites/'+name+'.webp';
    scenes.set(name,image);
  }
  return image;
}

export function loaded(image:HTMLImageElement) {
  return image.complete && image.naturalWidth>0;
}

// The road strips are indexed by saved district ID in two separate sheets.
export function stageFloor(stage:number) {
  if (stage>=DUNES) return {image:sceneImage('stoneways'),row:stage-DUNES};
  const extra=stage===QUAY || stage===OBSERVATORY;
  return {image:sceneImage(extra?'paving':'surfaces'), row:extra ? stage-QUAY : stage};
}

export function stageImages(stage:number) {
  const keys=['horizon-'+stage,'districts','details'];
  if (stage===QUAY || stage===OBSERVATORY) keys.push('landmarks');
  if (stage>=DUNES) keys.push('shrines');
  return [...keys.map(sceneImage),stageFloor(stage).image];
}

const portraits=sceneImage('portraits');
export function heroBadge(cls:number,size=120) {
  if (!loaded(portraits)) return heroIcon(cls);
  const [canvas,g]=makeCanvas(size,size);
  const cell=portraits.naturalWidth/2;
  canvas.setAttribute('aria-hidden','true');
  g.imageSmoothingQuality='high';
  g.drawImage(portraits,cls%2*cell+2,Math.floor(cls/2)*cell+2,cell-4,cell-4,0,0,size,size);
  return canvas;
}

// Downsample once from the source portrait to the exact HUD pixel size.
// Keep at most one copy per hero when the window or display changes.
const faces: HTMLCanvasElement[]=[];
export function face(g:Ctx, cls:number, x:number, y:number, size:number, scale:number) {
  if (!loaded(portraits)) return false;
  const pixels=Math.max(1,Math.round(size*scale));
  if (faces[cls]?.width!==pixels) faces[cls]=heroBadge(cls,pixels);
  g.save();
  g.resetTransform();
  g.drawImage(faces[cls],Math.round(x*scale),Math.round(y*scale));
  g.restore();
  return true;
}

const atlas=sceneImage('insignia');
const smallIcons=new Map<number,HTMLCanvasElement>();
export const menuArt=Promise.allSettled([atlas,portraits,sceneImage('wordmark'),sceneImage('title'),sceneImage('cards')].map(i=>i.decode()));

// Rows of six. The first ten match BOON_* and the twelve spell emblems
// follow SPELL_NAMES starting at OAK_WARD. Keep these out of the save game.
export const symbols = {
  fire:10, crown:11, spell:12, technique:24, flask:27, bread:30, crop:32, eye:35,
  trophy:36, controls:37, use:38, roll:39, stone:40, flame:41, storm:42,
  frost:43, spark:44, ore:45, paths:46, armory:47,
} as const;

export function emblem(g:Ctx, id:number, x:number, y:number, w:number, h=w) {
  const size=160, u=(id%6)*size, v=Math.floor(id/6)*size;
  if (!loaded(atlas) || v+size>atlas.naturalHeight) return false;
  // Common loot and HUD icons repeat each frame. Filter the large
  // drawing once into an isolated cell to avoid sampling its neighbours.
  if (w<=16 && h<=16) {
    let sprite=smallIcons.get(id);
    if (!sprite) {
      const [c,ctx]=makeCanvas(48,48);
      ctx.imageSmoothingQuality='high';
      ctx.drawImage(atlas,u,v,size,size,0,0,48,48);
      sprite=c;
      smallIcons.set(id,c);
    }
    g.save();
    g.imageSmoothingEnabled=true;
    g.drawImage(sprite,x,y,w,h);
    g.restore();
    return true;
  }
  g.save();
  g.imageSmoothingEnabled=true;
  g.imageSmoothingQuality='medium';
  g.drawImage(atlas,u,v,size,size,x,y,w,h);
  g.restore();
  return true;
}

// The controls are constructed before the textures are decoded. Populate
// the same canvas in place without replacing any focused button.
export function icon(id:number, fallback:HTMLCanvasElement) {
  const [canvas,g]=makeCanvas(120,120);
  canvas.setAttribute('aria-hidden','true');
  const paint=()=>{
    if (!emblem(g,id,0,0,120)) {
      const k=108/Math.max(fallback.width,fallback.height);
      const w=fallback.width*k,h=fallback.height*k;
      g.imageSmoothingEnabled=false;
      g.drawImage(fallback,(120-w)/2,(120-h)/2,w,h);
    }
  };
  if (atlas.complete) paint();
  else menuArt.then(paint);
  return canvas;
}
