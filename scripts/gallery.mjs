// Run against a built game with Chrome installed. A fresh profile keeps
// the round trip in and out of solo separate from the player's save.
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { STAGES, VIEW_W, GROUND_TOP } from '../shared/constants.ts';

const base=process.argv[2] ?? 'http://127.0.0.1:8794';
const browser=await chromium.launch({channel:'chrome'});
try {
  const page=await browser.newPage({viewport:{width:1440,height:810},reducedMotion:'reduce'});
  page.setDefaultTimeout(9000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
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
  const names=['insignia','title','cards','observatory','garden','veil',...STAGES.map((_,i)=>'horizon-'+i),'districts','surfaces'];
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
  assert.deepEqual(art.size.at(-2),[2048,1114]);
  assert.deepEqual(art.size.at(-1),[2016,294*STAGES.length]);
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
  await page.click('#hearthBtn');
  await page.getByRole('button',{name:'Garden',exact:true}).click();
  await page.click('#homeStart');
  await page.waitForFunction(()=>document.querySelector('#game').getContext('2d').getTransform().a===3);
  assert.deepEqual(errors,[]);
  console.log('Verified the 13 WebP sheets, 48 symbols, Hearth layout and full-size title before and after a match.');
} finally {
  await browser.close();
}
