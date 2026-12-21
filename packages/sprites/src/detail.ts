import { makeCanvas, type Ctx } from './pixels.ts';
import { DETAIL, refine } from './refine.ts';

// Expanding every boss atlas up front would allocate hundreds of MB. Keep
// only recently drawn cells, shared by every instance of the same creature.
const frames = new Map<string, HTMLCanvasElement>();
const decorations = new WeakMap<HTMLCanvasElement, HTMLCanvasElement>();
const limit = 4 * 1024 * 1024; // RGBA pixels, 16 MiB
let used = 0;
let read: Ctx | undefined;

function trace(source: ImageData, lightEdges = true): HTMLCanvasElement {
  const { width, height } = source;
  const [canvas, g] = makeCanvas(width*DETAIL, height*DETAIL);
  const result = g.createImageData(canvas.width, canvas.height);
  refine(new Uint32Array(source.data.buffer), width, height, new Uint32Array(result.data.buffer),lightEdges);
  g.putImageData(result,0,0);
  return canvas;
}

// A stage has its own fixed lighting painted into its parallax layers.
export function sceneryLayer(source: Ctx): HTMLCanvasElement {
  return trace(source.getImageData(0,0,source.canvas.width,source.canvas.height),false);
}

export function detailedFrame(file: string, image: HTMLImageElement, cell: number,
  x: number, y: number, w: number, h: number): HTMLCanvasElement {
  const key = file + '/' + cell;
  const cached = frames.get(key);
  if (cached) {
    frames.delete(key);
    frames.set(key,cached);
    return cached;
  }
  read ??= document.createElement('canvas').getContext('2d',{willReadFrequently:true})!;
  if (read.canvas.width<w) read.canvas.width=w;
  if (read.canvas.height<h) read.canvas.height=h;
  read.clearRect(0,0,w,h);
  read.drawImage(image,x,y,w,h,0,0,w,h);
  const cel = trace(read.getImageData(0,0,w,h));
  frames.set(key,cel);
  used += cel.width*cel.height;
  while (used>limit && frames.size>1) {
    const oldest = frames.keys().next().value!;
    const evicted = frames.get(oldest)!;
    used -= evicted.width*evicted.height;
    frames.delete(oldest);
    evicted.width = 0;
  }
  return cel;
}

// For immutable, hand-pixelled scenery pieces only. Width and pivot are
// always in world units, including for pieces stretched by a machine.
export function detail(g: Ctx, source: HTMLCanvasElement, x: number, y: number,
  w = source.width, h = source.height): void {
  let sprite = decorations.get(source);
  if (!sprite) {
    sprite = trace(source.getContext('2d')!.getImageData(0,0,source.width,source.height));
    decorations.set(source,sprite);
  }
  g.drawImage(sprite,x,y,w,h);
}
