import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const assets = fileURLToPath(new URL('./assets', import.meta.url));

const motions = new Set(['attack', 'guard', 'walk', 'run', 'roll', 'jump', 'air-slash', 'spin', 'kneel',
  'cast', 'tackle', 'recoil', 'knockdown', 'get-up', 'mounted-strike', 'scuttle', 'escape', 'hover']);
const positive = n => Number.isInteger(n) && n > 0;
const index = n => Number.isInteger(n) && n >= 0;

// The workshop writes a pair of files per move. Catch mismatched grids and
// missing cels here, before they can hide a character during a match.
export function spriteSheets(dir = assets + '/clips') {
  const clips = {};
  if (!existsSync(dir)) return clips;
  for (const file of readdirSync(dir).filter(name => name.endsWith('.json'))) {
    const base = file.slice(0, -5);
    const { kind, sub, action, combo = 0, hit, frames, sheet = {} } = JSON.parse(readFileSync(dir + '/' + file, 'utf8'));
    const { width, height, pivotX, pivotY } = sheet;
    const png = readFileSync(dir + '/' + base + '.png');
    const cols = png.readUInt32BE(16) / width;
    const rows = png.readUInt32BE(20) / height;
    const id = [kind, sub, action, combo].join('/');
    if (clips[id] || !motions.has(action) || !positive(kind) || ![sub, combo, pivotX, pivotY].every(index)
      || combo > (action === 'attack' ? 2 : 0) || pivotX > width || pivotY > height
      || png.readUInt32BE(0) !== 0x89504e47 || ![width, height, cols, rows].every(positive)
      || !Array.isArray(frames) || !frames.length
      || !frames.every(pair => Array.isArray(pair) && index(pair[0]) && pair[0] < cols * rows && positive(pair[1]))
      || (action === 'attack' || hit !== undefined) && (!positive(hit) || hit >= frames.reduce((sum, [, hold]) => sum + hold, 0))) {
      throw new Error('Invalid or duplicate sprite clip in ' + file);
    }
    clips[id] = { sheet: { file: 'clips/' + base, width, height, pivotX, pivotY }, frames, hit,
      loop: ['guard', 'walk', 'run', 'scuttle', 'escape', 'hover'].includes(action) };
  }
  return clips;
}
