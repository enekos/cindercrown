// Run against a local build in an otherwise idle Chrome instance.
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
const base=process.argv[2] ?? 'http://127.0.0.1:8796';
const browser=await chromium.launch({channel:'chrome',args:process.argv.includes('--software') ? ['--disable-gpu'] : []});
try {
  const page=await browser.newPage({viewport:{width:1440,height:810}});
  const errors=[];
  page.on('pageerror', e=>errors.push(e.message));
  await page.addInitScript(()=>{
    const next=requestAnimationFrame.bind(window);
    window.samples=[];
    window.requestAnimationFrame=cb=>next(t=>{
      const start=performance.now();
      cb(t);
      window.samples.push([t,performance.now()-start]);
    });
  });
  for (const [mode,query] of [
    ['solo',''], ['quay','?autoplay=5110&stage=5&seed=3&immortal'],['stars','?autoplay=5220&stage=6&seed=9&immortal'],
    ['dunes','?autoplay=6830&stage=7&seed=7&immortal'],
    ['mines','?autoplay=8840&stage=8&seed=7&immortal'],
    ['abbey','?autoplay=8260&stage=9&seed=7&immortal'],
  ]) {
    await page.goto(base+'/'+query);
    if (!query) {
      await page.click('#solo');
      await page.keyboard.down('ArrowRight');
    }
    await page.waitForTimeout(800);
    await page.evaluate(()=>window.samples=[]);
    await page.waitForTimeout(5000);
    const data=await page.evaluate(()=>window.samples);
    if (!query) await page.keyboard.up('ArrowRight');
    const timings=data.filter((v,i)=>!i || v[0]!==data[i-1][0]);
    assert.ok(timings.length>10,mode);
    const elapsed=timings.at(-1)[0]-timings[0][0];
    const intervals=timings.slice(1).map(([time],i)=>time-timings[i][0]);
    const tasks=timings.map(t=>t[1]);
    const percentile=(xs,f)=>+xs.slice().sort((a,b)=>a-b)[Math.floor(xs.length*f)].toFixed(1);
    const width=await page.locator('#game').evaluate(canvas=>canvas.width);
    console.log(mode,JSON.stringify({width,fps:+(1000*intervals.length/elapsed).toFixed(1),
      frameMsP95:percentile(intervals,.95),longFrames:intervals.filter(n=>n>50).length,
      drawMsMedian:percentile(tasks,.5),drawMsP95:percentile(tasks,.95)}));
  }
  assert.deepEqual(errors,[]);
} finally { await browser.close(); }
