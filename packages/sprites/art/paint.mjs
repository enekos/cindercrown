import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { crc32, deflateSync } from 'node:zlib';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';
import { assets } from '../build.mjs';

function chunk(type, data) {
  const bytes = Buffer.alloc(data.length + 12);
  bytes.writeUInt32BE(data.length);
  bytes.write(type, 4);
  bytes.set(data, 8);
  bytes.writeUInt32BE(crc32(bytes.subarray(4, -4)), bytes.length - 4);
  return bytes;
}

function png({ width, height, palette, data }) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = 3; // 8-bit palette indices
  return Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'), chunk('IHDR', header),
    chunk('PLTE', palette), chunk('tRNS', [0]),
    chunk('IDAT', deflateSync(Buffer.from(data, 'base64'), { level: 9 })), chunk('IEND', []),
  ]);
}

// Run only when the authored drawings change. The game and workshop use
// checked-in PNGs and don't require a browser during the normal build.
const output = assets + '/painted';
const { outputFiles } = await build({
  entryPoints: [fileURLToPath(new URL('./atlas.ts', import.meta.url))],
  bundle: true, write: false, format: 'iife', globalName: 'book',
});
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage();
  await page.addScriptTag({ content: outputFiles[0].text });
  const sheets = await page.evaluate(() => book.paintRoster());
  mkdirSync(output, { recursive: true });
  let count = 0;
  for (const sheet of sheets) {
    const { name, manifest } = sheet;
    for (const move of manifest.moves) count += move.frames.length;
    writeFileSync(output + '/' + name + '.png', png(sheet));
    const lines = manifest.moves.map(move => '    ' + JSON.stringify(move));
    const json = JSON.stringify({ ...manifest, moves: [] }, null, 2).replace('"moves": []', '"moves": [\n' + lines.join(',\n') + '\n  ]');
    writeFileSync(output + '/' + name + '.json', json + '\n');
  }
  console.log(count + ' exposures on ' + sheets.length + ' sprite sheets');
} finally {
  await browser.close();
}
