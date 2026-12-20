import type { Ctx } from '../src/pixels.ts';
import { attackTick, cellAt, type Clip } from '../src/sheets.ts';

const field = (name: string) => document.querySelector<HTMLInputElement>('#' + name)!;
const source = field('source'), cells = field('cells'), px = field('px'), py = field('py'), contact = field('contact');
const panel = document.querySelector<HTMLElement>('#strip-options')!;
const guide = document.querySelector<HTMLElement>('#guide')!;
const notice = document.querySelector<HTMLElement>('#notice')!;
const png = document.querySelector<HTMLButtonElement>('#png')!;
const json = document.querySelector<HTMLButtonElement>('#json')!;
const instructions = guide.textContent;
let image: HTMLImageElement | undefined;
let url = '';

interface Timing { length: number; hit?: number }

// A strip keeps its native dimensions. The JSON maps the artist's cells to
// game time, so even a long idle only needs one copy of each drawing.
export function strip(take: Timing) {
  if (!image) return;
  const count = cells.valueAsNumber, height = image.naturalHeight, width = image.naturalWidth / count;
  const pivotX = px.valueAsNumber, pivotY = py.valueAsNumber;
  const impact = contact.valueAsNumber - 1;
  if (![count, width, pivotX, pivotY].every(Number.isInteger) || count < 1 || width < 1 ||
    pivotX < 0 || pivotX > width || pivotY < 0 || pivotY > height ||
    take.hit !== undefined && (!Number.isInteger(impact) || impact < 0 || impact >= count)) return;
  const frames: [number, number][] = [];
  const sheet = { file: '', width, height, pivotX, pivotY };
  const raw = { sheet, hit: impact, frames: Array.from({ length: count }, (_, n): [number, number] => [n, 1]) };
  for (let i = 0; i < take.length; i++) {
    const n = take.hit === undefined ? Math.floor(i * count / take.length) : attackTick(raw, i, take.hit, take.length);
    const last = frames.at(-1);
    if (last && last[0] === n) last[1]++;
    else frames.push([n, 1]);
  }
  return { sheet, frames, url };
}

let preview: Clip | undefined;

export function paintStrip(g: Ctx, tick: number): boolean {
  if (!image || !preview) return false;
  const { width, height, pivotX, pivotY } = preview.sheet;
  g.drawImage(image, cellAt(preview, tick) * width, 0, width, height, -pivotX, -pivotY, width, height);
  return true;
}

export function resetStrip(): void {
  if (url) URL.revokeObjectURL(url);
  url = source.value = '';
  preview = image = undefined;
  panel.hidden = true;
  guide.textContent = instructions;
  notice.textContent = '';
  png.disabled = json.disabled = false;
}

// The first stance suggests the ground line. For right-facing attacks, the
// first frame with the farthest reach is a useful starting contact pose.
function align(take: Timing): void {
  if (!image) return;
  const n = cells.valueAsNumber;
  const w = image.naturalWidth / n, h = image.naturalHeight;
  if (!Number.isInteger(w) || w < 1 || n < 1) return;
  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth;
  canvas.height = h;
  const g = canvas.getContext('2d')!;
  g.drawImage(image, 0, 0);
  const rgba = g.getImageData(0, 0, canvas.width, h).data;
  let ground = 0, reach = -1, hit = 0;
  for (let i = 3; i < rgba.length; i += 4) {
    if (rgba[i] <= 64) continue;
    const pixel = (i - 3) / 4;
    const x = pixel % canvas.width, cell = Math.floor(x / w);
    if (cell === 0) ground = Math.floor(pixel / canvas.width) + 1;
    if (x % w > reach || x % w === reach && cell < hit) {
      hit = cell;
      reach = x % w;
    }
  }
  px.valueAsNumber = Math.floor(w / 2);
  py.valueAsNumber = ground || h;
  contact.max = String(n);
  contact.valueAsNumber = take.hit === undefined ? 1 : hit + 1;
}

export function connectStrip(current: () => Timing, redraw: () => void): void {
  const update = () => {
    preview = strip(current());
    png.disabled = json.disabled = !preview;
    notice.textContent = preview ? '' : 'Use a frame count that divides the strip width and a pivot inside the cell.';
    redraw();
  };
  document.querySelector('#open')!.addEventListener('click', () => source.click());
  document.querySelector('#restore')!.addEventListener('click', () => { resetStrip(); redraw(); });
  panel.oninput = e => {
    if (e.target === cells) align(current());
    update();
  };
  source.onchange = async () => {
    const file = source.files?.[0];
    if (!file) return;
    if (file.type !== 'image/png') { notice.textContent = 'Choose a PNG file.'; return; }
    resetStrip();
    const img = new Image();
    const pending = url = URL.createObjectURL(file);
    img.src = pending;
    try {
      await img.decode();
    } catch {
      if (url === pending) { resetStrip(); notice.textContent = 'Cannot open this PNG.'; }
      return;
    }
    if (url !== pending) return;
    image = img;
    // Square cells are common. Guess the closest evenly divisible count for
    // rectangular art and let the artist adjust it before export.
    const ratio = img.naturalWidth / img.naturalHeight;
    let guess = 1;
    for (let i = 2; i <= img.naturalWidth; i++) {
      if (img.naturalWidth % i === 0 && Math.abs(i - ratio) < Math.abs(guess - ratio)) guess = i;
    }
    cells.valueAsNumber = guess;
    align(current());
    document.querySelector<HTMLElement>('#contact-option')!.hidden = current().hit === undefined;
    panel.hidden = false;
    guide.textContent = file.name + ' · ' + img.naturalWidth + '×' + img.naturalHeight +
      '. Frames start at 1. Save both files before switching moves.';
    update();
  };
}
