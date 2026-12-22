import { makeCanvas, type Ctx } from '@cindercrown/sprites/pixels';

// WebP scenes are kept separate from the workshop's transparent character
// sheets. A visit to the title screen need not decode all five horizons.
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

const atlas=sceneImage('insignia');
const smallIcons=new Map<number,HTMLCanvasElement>();
export const menuArt=Promise.allSettled([atlas,sceneImage('title'),sceneImage('cards')].map(i=>i.decode()));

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
