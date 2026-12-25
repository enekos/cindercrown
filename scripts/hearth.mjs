// Browser round trip in a new, isolated profile. No server save or room required.
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { levelOf } from '../client/progression.ts';

const base = process.argv[2] ?? 'http://127.0.0.1:8794';
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage({viewport:{width:1152,height:648}});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.setDefaultTimeout(6000);
  page.setDefaultNavigationTimeout(20000);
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
  await page.click('#solo');
  await page.waitForTimeout(600);
  await page.keyboard.press('Escape');
  await page.waitForSelector('#pause[open]');
  assert.ok(await page.locator('#pause').evaluate(el=>
    el.querySelector('footer').getBoundingClientRect().top >= el.querySelector('#restStats').getBoundingClientRect().bottom
    && el.scrollHeight<=el.clientHeight+1));
  const frame = () => page.locator('#game').evaluate(g=>g.toDataURL());
  const paused = await frame();
  await page.waitForTimeout(280);
  assert.ok(await frame() === paused);
  await page.click('#suspend');
  const suspended = () => page.evaluate(()=>localStorage.getItem('cc.expedition.v1'));
  const slot = await suspended();
  assert.ok(JSON.parse(slot).state.tick > 0);
  await page.reload();
  await page.click('#practiceBtn');
  await click('Toad');
  assert.match(await page.textContent('.tactics'),/slam/);
  await page.click('#bossPractice');
  await page.click('#pauseBtn');
  assert.equal(await page.isVisible('#suspend'),false);
  await page.click('#resume');
  await page.click('#quit');
  await page.waitForSelector('#practice[open]');
  assert.equal(await page.textContent('.mounts [aria-pressed=true]'),'Toad');
  await click('Ram');
  await page.click('#stagePractice');
  await seen('Horn rush');
  await page.keyboard.press('KeyJ');
  await page.click('#quit');
  await page.waitForSelector('#practice[open]');
  await page.keyboard.press('Escape');
  assert.equal(await suspended(),slot);
  await click('Continue');
  await page.waitForSelector('#pause[open]');
  assert.equal(await suspended(),null);
  await page.keyboard.press('p');
  await page.click('#quit');
  await click('Solo Hearth');
  assert.equal(await page.locator('.homeXP').textContent(),'0 / 100 XP');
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
  await seen('Fire cannon');
  await page.keyboard.up('ArrowRight');
  await page.keyboard.press('KeyJ',{delay:90});
  // The cannon and a friendly flight can clear wave one. Keep moving
  // below the next fence so the party reaches the next fight in that case.
  await page.keyboard.down('ArrowDown');
  await page.keyboard.down('ArrowRight');
  // Run the clock faster while enemies finish the run.
  await page.evaluate(()=>{
    let now=performance.now();
    const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = cb=>raf(()=>cb(now+=133));
  });
  await page.locator('#hearth[open]').waitFor({timeout:60000});
  await page.keyboard.up('ArrowRight');
  await page.keyboard.up('ArrowDown');
  const result = await save();
  assert.ok(result.xp>=67 && result.day===2 && result.ore>0);
  assert.equal(result.sparks,levelOf(result)-1); // The starter spark was spent on Vigor.
  await click('Garden');
  await page.locator('#homeInfo button').filter({hasText:'Harvest'}).click();
  await page.locator('#homeInfo button').filter({hasText:'Ironberry'}).click();
  const after = await save();
  assert.equal(after.xp,result.xp+30);
  assert.equal(after.sparks,levelOf(after)-1);
  assert.deepEqual(after.plots[0],{crop:1,planted:2});
  await page.reload();
  assert.deepEqual(await save(),after);
  await page.goto(base+'/?autoplay=1800');
  await page.waitForTimeout(300);
  assert.deepEqual(await save(),after);
  // An old level 9 save with 50 of 125 XP should still be 40% of the way to level 10.
  await page.evaluate(()=>localStorage.setItem('cc.hearth.v1', JSON.stringify({xp:690, sparks:3})));
  await page.goto(base);
  await click('Solo Hearth');
  assert.equal(await page.locator('.homeXP').textContent(),'88 / 220 XP');
  await click('Light for 1 spark');
  const upgraded = await save();
  assert.equal(levelOf(upgraded),9);
  assert.equal(upgraded.sparks,2);
  await page.reload();
  await click('Solo Hearth');
  assert.equal(await page.locator('.homeXP').textContent(),'88 / 220 XP');
  assert.deepEqual(await save(),upgraded);
  assert.deepEqual(errors,[]);
  console.log('Pause, storage, Continue, Practice, Solo save, restart, J attack, defeat, garden, autoplay isolation and XP migration passed.');
} finally {
  await browser.close();
}
