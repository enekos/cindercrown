import { strict as assert } from 'node:assert';
import { chromium } from 'playwright-core';

const base = process.argv[2] ?? 'http://127.0.0.1:8787';
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const portrait = { width: 390, height: 844 };
  const page = await browser.newPage({ viewport: portrait, hasTouch: true, isMobile: true });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', r => { if (r.url().includes('/sprites/') && !r.ok()) errors.push(r.url()); });
  await page.goto(base);
  const rotate = page.locator('#rotate');
  await rotate.waitFor();
  assert.ok(await page.locator('#screen').evaluate(e => e.inert));
  const landscape = { width: 844, height: 390 };
  for (const [width,height] of [[568,320],[667,375],[844,390]]) {
    await page.setViewportSize({width,height});
    const practice=await page.locator('#practiceBtn').boundingBox();
    const settings=await page.locator('#bar').boundingBox();
    assert.ok(settings.x>=practice.x+practice.width || settings.y>=practice.y+practice.height, 'practice clear of settings at '+width);
    await page.tap('#practiceBtn');
    await page.locator('#practice nav button').last().tap();
    await page.locator('.mounts button').last().tap();
    assert.match(await page.textContent('.tactics'),/fire/);
    assert.ok(await page.locator('#practice').evaluate(el=>el.clientHeight>=el.scrollHeight-1),'stage picker fits at '+width);
    await page.tap('#practice header form button');
  }
  await page.locator('#solo').tap();
  const stick = page.locator('#stick');
  await stick.waitFor();
  await page.waitForFunction(()=>!!document.fullscreenElement);
  assert.equal(await page.getAttribute('#fullBtn','aria-pressed'),'true');
  for (const [width, height] of [[568, 320], [667, 375], [932, 430], [1024, 768], [844, 390]]) {
    await page.setViewportSize({ width, height });
    const field = await page.locator('#scenicEdge').boundingBox();
    assert.equal(field.width,width);
    const gameArea=await page.locator('#game').boundingBox();
    assert.ok(Math.abs(gameArea.width/gameArea.height-16/9)<.01,'square pixels');
    if (width/height>2) {
      assert.ok((await stick.boundingBox()).x<gameArea.x,'stick uses space beside the fight');
    }
    for (const id of ['stick', 'jump', 'attack', 'roll', 'use', 'magic', 'quit', 'fullBtn', 'muteBtn', 'crtBtn']) {
      const area = await page.locator('#' + id).boundingBox();
      assert.ok(area.x >= field.x && area.y >= field.y &&
        area.x + area.width <= field.x + field.width && area.y + area.height <= field.y + field.height, id);
      assert.ok(await page.locator('#' + id).evaluate(el => {
        const { x, y, width, height } = el.getBoundingClientRect();
        return el.contains(document.elementFromPoint(x + width / 2, y + height / 2));
      }), id);
    }
  }
  const input = await page.context().newCDPSession(page);
  const pad = await stick.boundingBox();
  const button = await page.locator('#attack').boundingBox();
  await input.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [
    { x: pad.x + pad.width * .8, y: pad.y + pad.height / 2, id: 1 },
    { x: button.x + button.width / 2, y: button.y + button.height / 2, id: 2 },
  ] });
  await page.locator('#attack.down').waitFor();
  const game = () => page.locator('#game').evaluate(canvas => canvas.toDataURL());
  await page.setViewportSize(portrait);
  await rotate.waitFor();
  await page.waitForFunction(() => document.getElementById('screen').inert);
  const paused = await game();
  await page.waitForTimeout(300);
  assert.ok(await game() === paused, 'solo time stopped');
  await input.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.setViewportSize(landscape);
  await stick.waitFor();
  assert.equal(await page.locator('#touch .down').count(), 0);
  assert.equal(await page.locator('#cap').evaluate(el => el.style.transform), '');
  await page.waitForTimeout(200);
  assert.ok(await game() !== paused, 'resumed');
  await page.tap('#fullBtn');
  await page.waitForFunction(()=>!document.fullscreenElement && localStorage.getItem('cc.fullscreen')==='off');
  await page.tap('#quit');
  await page.tap('#practiceBtn');
  await page.tap('#rivalsTab');
  assert.equal(await page.locator('#practice nav button').count(),4);
  await page.tap('#magicTab');
  let count=0;
  for(const book of await page.locator('.books button').all()) {
    await book.tap();
    count+=await page.locator('#practice nav button').count();
    await page.locator('#practice nav button').last().tap();
    assert.ok(await page.locator('#practice').evaluate(el=>el.clientHeight>=el.scrollHeight-1));
  }
  assert.equal(count,27);
  await page.tap('#stagePractice');
  await stick.waitFor();
  assert.equal(await page.evaluate(()=>!!document.fullscreenElement),false,'manual exit is respected');
  await page.tap('#fullBtn');
  await page.waitForFunction(()=>!!document.fullscreenElement);
  await page.tap('#fullBtn');
  await page.waitForFunction(()=>!document.fullscreenElement);
  await page.evaluate(()=>Object.defineProperty(document,'fullscreenEnabled',{value:false}));
  await page.tap('#fullBtn');
  await page.waitForSelector('#fullscreenHelp[open]');
  assert.match(await page.textContent('#displayHelp'),/Home screen/i);
  assert.deepEqual(errors, []);
  console.log('Touch controls, rotation, pause, practice and fullscreen passed.');
} finally {
  await browser.close();
}
