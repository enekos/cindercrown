// Run from the repository root with Chrome installed. Compare the raw rigs
// before stage lighting, particles, camera movement or intentional hit flashes.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';
import { assets, spriteSheets } from '@cindercrown/sprites/build';

const { outputFiles } = await build({
  stdin: { resolveDir: process.cwd(), contents: `
    export * as C from './shared/constants.ts';
    export { drawFigure, drawCrab, drawWisp, drawMount, lookOf, HEROES, DETAIL, preloadSheets } from '@cindercrown/sprites';
    export { cycleTicks, costumeTexture } from '@cindercrown/sprites/sheets';
  ` },
  define: { SPRITE_SHEETS: JSON.stringify(spriteSheets()) },
  bundle: true, write: false, format: 'iife', globalName: 'art',
});
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage();
  await page.addScriptTag({ content: outputFiles[0].text });
  const sheets=['wardrobe','company','menagerie','regents','overlords','arcs'];
  const embedded=Object.fromEntries(sheets.map(key=>[key,
    'data:image/png;base64,'+readFileSync(assets+'/'+key+'.png').toString('base64')]));
  await page.evaluate(async images => {
    await art.preloadSheets(false,images);
    for(const key of ['wardrobe','company','menagerie','regents','overlords']) {
      if (!art.costumeTexture(key)) throw Error('Missing '+key);
    }
  },embedded);
  const result = await page.evaluate(() => {
    const { C, DETAIL }=art;
    const cases=[];
    for (const [i,{name}] of art.HEROES.entries()) {
      cases.push([name,C.K_HERO,i],[name+' revenant',C.K_REVENANT,i]);
    }
    for (const name of ['HUSK','RAIDER','BRUTE','ARCHER','SHIELD','HEXER','BOMBER','KEGKICKER','RIMECALLER','BINDER','IRONBACK','RAM','HOUND','TOAD','CRAB']) {
      cases.push([name,C['K_'+name],0]);
    }
    for (let i=0;i<C.STAGES.length;i++) cases.push(['Boss '+i,C.K_BOSS,i]);
    for (const stage of [0,1,3]) cases.push(['Wisp '+stage,C.K_WISP,stage]);
    const canvas = document.createElement('canvas');
    const g = canvas.getContext('2d',{willReadFrequently:true});
    return cases.map(([name,kind,sub])=>{
      const boss=kind===C.K_BOSS;
      const small=kind===C.K_CRAB || kind===C.K_WISP;
      const size=boss?480:small?144:kind===C.K_REVENANT?324:256;
      canvas.width=canvas.height=size;
      g.imageSmoothingEnabled=false;
      const a={kind,sub,id:sub+1,face:1,st:C.ST_FREE,vx:0,vy:0,vz:0,z:0,run:0,combo:0,flash:0,buf:0,atkN:0,aiT:0};
      const look=art.lookOf(a);
      const mount=[C.K_RAM,C.K_HOUND,C.K_TOAD].includes(kind);
      function render(tick) {
        a.t=tick;
        g.fillStyle='#302a3d';
        g.fillRect(0,0,size,size);
        g.save();
        g.translate(size/2,size-36);
        g.scale(DETAIL,DETAIL);
        if (kind===C.K_CRAB) art.drawCrab(g,a);
        else if (kind===C.K_WISP) art.drawWisp(g,a,sub,'#ffffbb');
        else if (mount) art.drawMount(g,a,{...a,kind:C.K_HERO});
        else art.drawFigure(g,a,look,0,look.weapon,look.trim);
        g.restore();
        return g.getImageData(0,0,size,size).data;
      }
      let previous=render(0), peak=0, motion=0, area=0, worst=0;
      const held=render(0);
      for (let i=0;i<held.length;i+=4) {
        if (held[i]!==48 || held[i+1]!==42 || held[i+2]!==61) area++;
      }
      for (let tick=1;tick<=120;tick++) {
        const current=render(tick);
        let count=0;
        for (let i=0;i<current.length;i+=4) {
          const delta=Math.abs(current[i]-previous[i])+Math.abs(current[i+1]-previous[i+1])
            +Math.abs(current[i+2]-previous[i+2]);
          if (delta>120) count++;
          motion+=delta;
        }
        if (count>peak) {peak=count;worst=tick;}
        previous=current;
      }
      // A replay of the held pose must be pixel-identical, even after
      // other poses have used the same canvas and changed its transform.
      const replay=render(0);
      if (!held.every((v,i)=>v===replay[i])) throw Error(name+' changed at identical simulation time');
      // Test every step at native display scale. A blinking or missing
      // part leaves a sharp drop in the area covered by the silhouette.
      const moving=small ? [] : ['walk','walk-up','walk-down','walk-up-right','walk-down-right'];
      if (kind===C.K_HERO) moving.push('run','run-up','run-down');
      let steps=0, drop=0, failure='';
      for (const action of moving) {
        const length=art.cycleTicks(kind,sub,action);
        if (!length) throw Error(name+' has no '+action+' cycle');
        a.vy=action.includes('up') ? -.6 : action.includes('down') ? .6 : 0;
        a.vx=!a.vy || action.endsWith('right') ? 1 : 0;
        a.run=Number(action.startsWith('run'));
        let last=0;
        for (let i=0;i<=length;i++) {
          const pixels=render(i%length);
          let coverage=0;
          for (let j=0;j<pixels.length;j+=4) {
            if (pixels[j]!==48 || pixels[j+1]!==42 || pixels[j+2]!==61) coverage++;
          }
          if (last && Math.abs(coverage-last)/last > drop) {
            drop=Math.abs(coverage-last)/last;
            failure=action+' tick '+i;
          }
          if (coverage<area*.40) throw Error(name+' lost its silhouette at '+action+' tick '+i);
          last=coverage;
          steps++;
        }
      }
      return {name,area,peak,motion,worst,limit:small ? .29 : boss ? .11 : .14,
        hero:kind===C.K_HERO,steps,drop,failure};
    });
  });
  const failures=[];
  let total=0;
  for (const {name,area,peak,motion,worst,limit,hero,steps,drop,failure} of result) {
    total+=steps;
    if (drop>.19) failures.push(name+' silhouette jumped by '+Math.round(drop*100)+'% on '+failure);
    console.log(name,peak,'peak changes at',worst,'of',area,'pixels');
    if (!motion || area<400) failures.push(name+' missing or static');
    if (peak>=limit*area || (hero && peak>=800)) failures.push(name+' sharp change on tick '+worst);
  }
  console.log(result.length,'poses replayed,',total,'movement frames checked');
  assert.deepEqual(failures,[]);
} finally {
  await browser.close();
}
