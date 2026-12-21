// Run from the repository root with Chrome installed. Compare the raw rig
// before stage lighting, particles, camera movement or intentional hit flashes.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';
import { assets } from '@cindercrown/sprites/build';

const { outputFiles } = await build({
  stdin: { resolveDir: process.cwd(), contents: `
    export { drawIdle, HEROES, DETAIL, preloadSheets } from '@cindercrown/sprites';
    export { costumeTexture } from '@cindercrown/sprites/sheets';
  ` },
  bundle: true, write: false, format: 'iife', globalName: 'art',
});
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage();
  await page.addScriptTag({ content: outputFiles[0].text });
  await page.evaluate(wardrobe => art.preloadSheets(false,{wardrobe}),
    'data:image/png;base64,'+readFileSync(assets+'/wardrobe.png').toString('base64'));
  await page.waitForFunction(() => !!art.costumeTexture());
  const result = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 256;
    const g = canvas.getContext('2d',{willReadFrequently:true});
    g.imageSmoothingEnabled=false;
    return art.HEROES.map(({name}, sub) => {
      let previous, peak=0, motion=0;
      for (let tick=0;tick<=120;tick++) {
        g.fillStyle='#302a3d';
        g.fillRect(0,0,256,256);
        g.save();
        g.translate(128,212);
        g.scale(art.DETAIL,art.DETAIL);
        art.drawIdle(g,sub,tick,1);
        g.restore();
        const current=g.getImageData(0,0,256,256).data;
        if (previous) {
          let count=0;
          for (let i=0;i<current.length;i+=4) {
            const delta=Math.abs(current[i]-previous[i])+Math.abs(current[i+1]-previous[i+1])
              +Math.abs(current[i+2]-previous[i+2]);
            if (delta>120) count++;
            motion+=delta;
          }
          peak=Math.max(peak,count);
        }
        previous=current;
      }
      return {name,peak,motion};
    });
  });
  for (const {name,peak,motion} of result) {
    assert.ok(motion>0,name+' has no motion');
    // Blinks and the hovering owl are intentional. A whole-body snap
    // produces well over 1,000 high-contrast changes in one idle tick.
    assert.ok(peak<800,name+' changed '+peak+' pixels sharply on one tick');
    console.log(name,peak,'peak sharp pixel changes per tick');
  }
} finally {
  await browser.close();
}
