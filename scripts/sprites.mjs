import { spriteSheets } from './sprite-sheets.mjs';
import { build } from 'esbuild';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';

const sheets = {};
for (const name of readdirSync('client/sprites', { recursive: true })) {
  if (!name.endsWith('.png')) continue;
  const bytes = readFileSync('client/sprites/' + name);
  sheets[name.slice(0, -4).replaceAll('\\', '/')] = 'data:image/png;base64,' + bytes.toString('base64');
}

const { outputFiles } = await build({
  entryPoints: ['client/lab.ts'], bundle: true, format: 'iife', target: 'es2022',
  minify: true, write: false, define: { SPRITE_SHEETS: JSON.stringify(spriteSheets()), EMBEDDED_SHEETS: JSON.stringify(sheets) },
});
const template = readFileSync('scripts/sprites.html', 'utf8');
mkdirSync('dist', { recursive: true });
writeFileSync('dist/sprites.html', template.replace('<!-- lab -->', () => '<script>' + outputFiles[0].text + '</script>'));
console.log('Open dist/sprites.html to inspect and export the roster offline.');
