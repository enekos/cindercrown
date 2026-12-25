// Run against a built game with Chrome installed. A fresh profile keeps
// the round trip in and out of solo separate from the player's save.
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { CAMPAIGN, DUNES, MINES, ABBEY, QUAY, OBSERVATORY, STAGES, VIEW_W, GROUND_TOP } from '../shared/constants.ts';

const base=process.argv[2] ?? 'http://127.0.0.1:8794';
const browser=await chromium.launch({channel:'chrome'});
try {
  const page=await browser.newPage({viewport:{width:1440,height:810},reducedMotion:'reduce'});
  page.setDefaultTimeout(9000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(() => {
    window.words=new Set();
    const text=CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText=function(word,...args) {
      window.words.add(word);
      return text.call(this,word,...args);
    };
  });
  const seen=word=>page.waitForFunction(w=>window.words.has(w),word);
  const save=()=>page.evaluate(()=>localStorage.getItem('cc.hearth.v1'));
  // The hero layer should land on whole buffer pixels, even in a fractional
  // camera lane. Measure real draws, including the low-cost renderer.
  await page.addInitScript(()=>{
    const draw=CanvasRenderingContext2D.prototype.drawImage;
    window.poses={copies:0,filtered:0};
    CanvasRenderingContext2D.prototype.drawImage=function(source,...args) {
      if (this.canvas.id==='game' && source instanceof HTMLCanvasElement &&
          args.length===4 && args[2]===280 && args[3]===236) {
        const {a,b,c,d,e,f}=this.getTransform();
        if (!b && !c) { // Exclude the projected ground shadow.
          window.poses.copies++;
          const aligned=n=>Math.abs(n-Math.round(n))<.001;
          if (this.imageSmoothingEnabled || a*args[2]!==source.width || d*args[3]!==source.height ||
            !aligned(e) || !aligned(f)) window.poses.filtered++;
        }
      }
      return draw.call(this,source,...args);
    };
  });
  for (const [quality,width] of [['full',1440],['fast',960]]) {
    await page.goto(base+'/?autoplay=97&seed=7&quality='+quality);
    await page.waitForFunction(()=>window.poses.copies>=20);
    const report=await page.locator('#game').evaluate(canvas=>({
      width:canvas.width, scaling:getComputedStyle(canvas).imageRendering, filtered:window.poses.filtered,
    }));
    assert.deepEqual(report,{width,scaling:'pixelated',filtered:0},quality+' sprite composition');
  }
  await page.goto(base);
  const title=async()=>{
    await page.waitForFunction(()=>{
      const canvas=document.querySelector('#game');
      return canvas.width===1440 && canvas.height===810 &&
        canvas.getContext('2d').getImageData(1439,809,1,1).data[3]===255;
    });
    return page.locator('#game').evaluate(c=>c.toDataURL());
  };
  const initial=await title();
  const names=['insignia','title','cards','observatory','garden','veil',...STAGES.map((_,i)=>'horizon-'+i),'districts','surfaces',
    'details','portraits','wordmark','landmarks','paving','shrines','stoneways'];
  const art=await page.evaluate(async keys=>{
    const images=await Promise.all(keys.map(async key=>{
      const image=new Image();
      image.src='/sprites/'+key+'.webp';
      await image.decode();
      return image;
    }));
    const atlas=images[0];
    const c=document.createElement('canvas');
    c.width=c.height=160;
    const g=c.getContext('2d',{willReadFrequently:true});
    const coverage=[];
    for(let i=0;i<48;i++) {
      g.clearRect(0,0,160,160);
      g.drawImage(atlas,i%6*160,Math.floor(i/6)*160,160,160,0,0,160,160);
      const data=g.getImageData(0,0,160,160).data;
      let filled=0;
      for(let j=3;j<data.length;j+=4) if(data[j]>128) filled++;
      coverage.push(filled);
    }
    return {size:images.map(i=>[i.naturalWidth,i.naturalHeight]),coverage};
  },names);
  assert.deepEqual(art.size[0],[960,1280]);
  assert.deepEqual(art.size[1],[1440,810]);
  assert.deepEqual(art.size[2],[1224,297]);
  for(let i=3;i<6;i++) assert.deepEqual(art.size[i],[1080,642]);
  STAGES.forEach(({len},i)=>{
    const [w,h]=art.size[6+i];
    assert.ok(w>=3*(VIEW_W+(len-VIEW_W)*.15+8) && h>=3*(GROUND_TOP+6),names[6+i]);
  });
  const size=key=>art.size[names.indexOf(key)];
  assert.deepEqual(size('districts'),[2048,1114]);
  assert.deepEqual(size('surfaces'),[2016,294*QUAY]);
  assert.deepEqual(size('details'),[1774,887]);
  assert.deepEqual(size('portraits'),[800,800]);
  assert.deepEqual(size('wordmark'),[1450,385]);
  assert.deepEqual(size('landmarks'),[1254,1254]);
  assert.deepEqual(size('paving'),[2016,294*(DUNES-QUAY)]);
  assert.deepEqual(size('shrines'),[1254,1254]);
  assert.deepEqual(size('stoneways'),[2016,294*(STAGES.length-DUNES)]);
  art.coverage.forEach((n,i)=>assert.ok(n>600 && n<23000,'transparent icon '+i+' has '+n+' filled pixels'));
  for(const [width,height] of [[1440,810],[844,390]]) {
    await page.setViewportSize({width,height});
    await page.click('#hearthBtn');
    for(const name of ['Paths','Veil','Armory','Spells','Garden']) {
      await page.getByRole('button',{name,exact:true}).click();
      const clipped=await page.evaluate(()=>['home','homeTabs','homeStats'].filter(id=>{
        const el=document.getElementById(id);
        return el.scrollWidth>el.clientWidth+1;
      }));
      assert.deepEqual(clipped,[],name+' at '+width);
      if(name==='Spells') {
        const icons=page.locator('#homeArt .homeTile canvas');
        assert.equal(await icons.count(),12);
        assert.ok(await icons.evaluateAll(list=>list.every(c=>c.width>=120 && c.height>=120)));
      }
    }
    await page.click('#homeBack');
  }
  // Full-stage practice must leave even a newly discovered weapon out of the save.
  const before=await save();
  await page.click('#practiceBtn');
  const stages=page.locator('#practice nav button');
  assert.equal(await stages.count(),CAMPAIGN.length);
  await page.click('#stagePractice');
  await page.keyboard.down('ArrowRight');
  await seen('Sun Fan 18');
  await page.keyboard.up('ArrowRight');
  await page.click('#quit');
  await page.waitForSelector('#practice[open]');
  assert.equal(await save(),before);
  async function practiceBoss(stage) {
    await stages.nth(CAMPAIGN.indexOf(stage)).click();
    assert.equal(await page.locator('#practice h3').textContent(),STAGES[stage].boss);
    const clipped=await page.locator('#practice').evaluate(el=>el.scrollHeight>el.clientHeight+1 || el.scrollWidth>el.clientWidth+1);
    assert.ok(!clipped,STAGES[stage].name+' picker fits on screen');
    await page.evaluate(()=>window.words.clear());
    await page.click('#bossPractice');
    await seen(STAGES[stage].boss.toUpperCase());
    await seen('PRACTICE   '+STAGES[stage].name.toUpperCase());
    await page.click('#pauseBtn');
    const count=STAGES[stage].waves.length;
    assert.ok((await page.textContent('#restStats')).includes('Wave '+count+' / '+count));
    await page.click('#resume');
    await page.click('#quit');
    await page.waitForSelector('#practice[open]');
  }
  for(const id of [QUAY,DUNES,MINES,ABBEY]) await practiceBoss(id);
  await page.setViewportSize({width:1440,height:810});
  await practiceBoss(OBSERVATORY);
  assert.equal(await save(),before);
  await page.keyboard.press('Escape');
  await page.click('#solo');
  await page.waitForFunction(()=>document.querySelector('#game').getContext('2d').getTransform().a===3);
  await page.click('#quit');
  await page.waitForFunction(()=>document.querySelector('#menu').classList.contains('on'));
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  assert.ok(await title()===initial,'stationary title after the match camera is released');
  // Removing the extra artwork must leave a usable procedural game.
  await page.route('**/sprites/*.webp', route=>route.abort());
  await page.reload();
  await title();
  await page.click('#practiceBtn');
  for(const id of [QUAY,DUNES,MINES,ABBEY]) await practiceBoss(id);
  await practiceBoss(OBSERVATORY);
  await page.keyboard.press('Escape');
  await page.click('#hearthBtn');
  await page.getByRole('button',{name:'Garden',exact:true}).click();
  await page.click('#homeStart');
  await page.waitForFunction(()=>document.querySelector('#game').getContext('2d').getTransform().a===3);
  assert.deepEqual(errors,[]);
  console.log('Verified',names.length,'WebP sheets, 48 symbols, Hearth, Practice, fallbacks and title restoration.');
} finally {
  await browser.close();
}
