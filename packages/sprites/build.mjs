import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const assets = fileURLToPath(new URL('./assets', import.meta.url));

const cycles = new Set(['guard', 'walk', 'run', 'scuttle', 'escape', 'hover']);
const angles = ['up', 'up-right', 'down', 'down-right'];
for (const gait of ['walk', 'run']) {
  for (const view of angles) cycles.add(gait + '-' + view);
}
for (const gait of ['scuttle', 'escape', 'hover']) {
  for (const view of ['up', 'down']) cycles.add(gait + '-' + view);
}
const motions = new Set([...cycles, 'attack', 'charge', 'release', 'roll', 'jump', 'air-slash', 'spin', 'kneel',
  'cast', 'tackle', 'recoil', 'knockdown', 'get-up', 'mounted-strike']);
for (const action of ['roll', 'jump']) {
  for (const view of angles) motions.add(action + '-' + view);
}
const positive = n => Number.isInteger(n) && n > 0;
const index = n => Number.isInteger(n) && n >= 0;

// Both the artist's multi-move atlases and the workshop's single-move
// exports become the same runtime clips. Validate against the actual PNG.
export function spriteSheets(dir, folder = 'clips') {
  if (!dir) return { ...spriteSheets(assets + '/painted', 'painted'), ...spriteSheets(assets + '/clips') };
  const clips = {};
  if (!existsSync(dir)) return clips;
  for (const file of readdirSync(dir).filter(name => name.endsWith('.json'))) {
    const base = file.slice(0, -5);
    const data = JSON.parse(readFileSync(dir + '/' + file, 'utf8'));
    const { kind, sub, sheet = {}, moves = [data] } = data;
    const { width, height, pivotX, pivotY, density = 1 } = sheet;
    const png = readFileSync(dir + '/' + base + '.png');
    const cols = png.readUInt32BE(16) / width;
    const rows = png.readUInt32BE(20) / height;
    if (!positive(kind) || !positive(density) || ![sub, pivotX, pivotY].every(index) || pivotX > width || pivotY > height
      || png.readUInt32BE(0) !== 0x89504e47 || ![width, height, cols, rows].every(positive)
      || !Array.isArray(moves) || !moves.length) throw new Error('Invalid sheet in ' + file);
    for (const { action, combo = 0, hit, frames } of moves) {
      const id = [kind, sub, action, combo].join('/');
      if (clips[id] || !motions.has(action) || !index(combo) || combo > (action === 'attack' ? 2 : 0)
        || !Array.isArray(frames) || !frames.length
        || !frames.every(pair => Array.isArray(pair) && index(pair[0]) && pair[0] < cols * rows && positive(pair[1]))
        || (action === 'attack' || action === 'release' || hit !== undefined) && (!positive(hit) || hit >= frames.reduce((sum, [, hold]) => sum + hold, 0))) {
        throw new Error('Invalid or duplicate sprite clip in ' + file + ' (' + id + ')');
      }
      clips[id] = { sheet: { file: folder + '/' + base, width, height, pivotX, pivotY, density }, frames, hit, loop: cycles.has(action) };
    }
  }
  return clips;
}
