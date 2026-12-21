// Browser round trip in a new, isolated profile. No server save or room required.
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const base = process.argv[2] ?? 'http://127.0.0.1:8794';
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage({viewport:{width:1152,height:648}});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.setDefaultTimeout(6000);
  await page.addInitScript(() => {
    window.words = new Set();
    const text = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function(word,...args) {
      window.words.add(word);
      return text.call(this,word,...args);
    };
  });
  const click = name => page.getByRole('button',{name,exact:true}).click();
  const save = () => page.evaluate(() => JSON.parse(localStorage.getItem('cc.hearth.v1')));
  const seen = word => page.waitForFunction(w=>window.words.has(w),word);
  await page.goto(base);
  await click('Solo Hearth');
  await click('Light for 1 spark');
  assert.deepEqual((await save()).stars,[0,1]);
  await page.click('#homeStart');
  await page.keyboard.down('ArrowRight');
  await seen('Sun Fan 18');
  await page.keyboard.up('ArrowRight');
  await page.keyboard.press('KeyJ',{delay:100});
  await seen('Sun Fan 17');
  assert.equal((await save()).ranks[7],1);
  await page.reload();
  await click('Solo Hearth');
  await click('Armory');
  await page.locator('.homeTile').filter({hasText:'Sun Fan'}).click();
  await click('Equip');
  assert.equal((await save()).weapon,7);
  await page.reload();
  await page.click('#solo');
  await seen('Sun Fan 18');
  await page.waitForTimeout(900);
  await page.keyboard.down('ArrowRight');
  await seen('J  Fire cannon');
  await page.keyboard.up('ArrowRight');
  await page.keyboard.press('KeyJ',{delay:90});
  // Run the clock faster while enemies finish the run.
  await page.evaluate(()=>{
    let now=performance.now();
    const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = cb=>raf(()=>cb(now+=133));
  });
  await page.locator('#hearth[open]').waitFor({timeout:60000});
  const result = await save();
  assert.ok(result.xp>=55 && result.sparks>0 && result.day===2 && result.ore>0);
  await click('Garden');
  await page.locator('#homeInfo button').filter({hasText:'Harvest'}).click();
  await page.locator('#homeInfo button').filter({hasText:'Ironberry'}).click();
  const after = await save();
  assert.equal(after.xp,result.xp+30);
  assert.deepEqual(after.plots[0],{crop:1,planted:2});
  await page.reload();
  assert.deepEqual(await save(),after);
  await page.goto(base+'/?autoplay=1800');
  await page.waitForTimeout(300);
  assert.deepEqual(await save(),after);
  assert.deepEqual(errors,[]);
  console.log('Solo save, restart, J attack, defeat, harvest, replant and autoplay isolation passed.');
} finally {
  await browser.close();
}
