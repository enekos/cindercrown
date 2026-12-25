import { assets, spriteSheets } from '@cindercrown/sprites/build';
import { build, context } from 'esbuild';
import { cpSync, mkdirSync } from 'node:fs';

const watch = process.argv.includes('--watch');
mkdirSync('dist/client', { recursive: true });
cpSync('client/index.html', 'dist/client/index.html');
for (const file of ['hearth.css','manifest.webmanifest','crown-192.png','crown-512.png'])
  cpSync('client/'+file,'dist/client/'+file);
cpSync('client/fonts', 'dist/client/fonts', { recursive: true });
cpSync(assets, 'dist/client/sprites', { recursive: true });

const options = {
  entryPoints: ['client/main.ts'],
  bundle: true,
  define: { SPRITE_SHEETS: JSON.stringify(spriteSheets()) },
  format: 'esm',
  target: 'es2022',
  minify: !watch,
  sourcemap: watch,
  outfile: 'dist/client/main.js',
  logLevel: 'info',
};

if (watch) {
  const ctx = await context(options);
  await ctx.watch();
} else {
  await build(options);
}
