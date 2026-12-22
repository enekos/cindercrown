import { decoration, detail } from '@cindercrown/sprites';
import * as C from '../shared/constants.ts';
import { pairedPylon, sawOffset, traps } from '../shared/encounters.ts';
import { MARGIN, type RoadCamera } from './camera.ts';
import type { Actor, State } from '../shared/types.ts';
import { drawWeapon, WEAPON_SPRITE } from '@cindercrown/sprites';
import { INK, line, oval, pixels, rect, type Ctx } from '@cindercrown/sprites/pixels';

const colors = {
  k: INK, w: '#fffce1', G: '#ffe071', g: '#f48c28', b: '#9a4324', B: '#541f2b',
  h: '#dcffff', s: '#8195aa', m: '#434864', d: '#2a223d', V: '#c9ff70', v: '#6eae36',
  l: '#2c7145', L: '#1e3540', R: '#ff6173', r: '#c82352', p: '#780f48',
  I: '#83faff', i: '#419dea', t: '#264c91', e: '#a349d8', E: '#ff96ff',
};
const pod = pixels(colors, `
  ...V......wV.......V
  ...vV....VlvV.....Vl
  ....lv..Vvllv....Vl
  ..RRRrvvrrRRRrrvvlR
  .rRRrRrrrRwwwRrRRRrr
  prRGrprRrRwwRRrrrgRrp
  prrrrprrrrRRrrprrrRrp
  .pprRppprrrrrppprrpp
  .lVppprrppppprrrppVl
  ..lVvppprrrrrpppVvl
  ....lvvlppppplvvl
  ......llvvvvvll
  ........lVVll`);
const jaw = pixels(colors, `
  ...........V
  ......RRrrrV...V
  ...RRRwwwRRrrrVv
  .rRrrRRRRRrrprrr
  rrrprrrrpppppppprr
  ppppppppkkhwkhhpppr
  kppwkkhwkkhwk.hhkpk
  .kkwh.hh..h...h..wk
  ...h..h..........h`);
const tower = pixels(colors, `
  ..G..........G
  ..wg...G....Gw
  ..Ggg.GwG..gGG
  ..bgGGgwgGGggb
  ...bggbgbgggb
  ...bbGgggGbb
  ...smmhhhmms
  ...dmsssssmd
  ....mmsdsmm
  ...dsmEdEmsd
  ...msmEwEmsm
  ...msmEwEmsm
  ...msmeEemsm
  ...dsmEdEmsd
  ...dsmmsmmsd
  ..ssmmsGsmmsm
  .hsssgGwGgsssm
  .mmdsgGGGgsdmm
  .dmmddgbgddmmd
  sssmmmmmmmmmmss
  dmmsdddddmmmsmd`);
const dragon = pixels(colors, `
  .h........h
  .Ih.......Ih..h
  .iIh....hiIh.I
  ..tiIhshiIhhiI
  ...tihIhIIiiIih
  ..ihiiiIIhIhIhhIh
  ...tIhIiikGGkttiIiiIhh
  .hhIiIhittggktiiiIiihI
  ..titIihiiitthiihhwhh
  ....tihhhhhiihtk...h
  ...tiIIitIIttt
  ...tIiittttthiiiihh
  ..tiiIit..ttiiiiit
  .tiiIiit
  ttiiiitt`);
const rosette = pixels(colors, `
  ....hsh..h...
  ..s.shhssh.hh
  ..hsmmssmsssh
  sshmmGGGsmh..
  .hsmGgbgGsmsh
  ..mGgbdbggmhh
  hsmGgbdbggm..
  ..smGgggGmsmh
  shsmmsGGmmsmh
  .hhssmmmssh..
  ..h.ms.hh.h..
  ....sh..h....`);
const ivory = '#fff6b8';

function glimmer(g: Ctx, x: number, y: number, r: number, c: string) {
  rect(g,c,x-r,y,r*2+1); rect(g,c,x,y-r,1,2*r+1);
  rect(g,'#ffffeb',x-1,y-1,3,3);
}

function ring(g: Ctx, w: number, h: number, color: string, tick: number) {
  for (let i=0; i<28; i++) {
    const angle = i*Math.PI/14 + tick*.021;
    const x = Math.round(Math.cos(angle)*w), y = Math.round(Math.sin(angle)*h);
    rect(g,INK,x-1,y-1,4,3);
    rect(g,i%4 ? color : ivory,x,y,2);
  }
}

// Warning footprints live on the road, underneath boots and loose gear.
export function trapFloors(g: Ctx, s: State, cam: number) {
  for (const a of s.actors) {
    if (a.kind !== C.K_PROP || !traps[a.sub] || a.x > cam+C.VIEW_W+MARGIN) continue;
    const { live, warning } = traps[a.sub];
    const armed = a.t <= live+warning;
    const hot = a.t <= live;
    const color = hot ? '#ff5d3f' : a.t < live+12 ? '#fff7b2' : '#ffae36';
    g.save();
    g.translate(Math.round(a.x-cam), C.GROUND_TOP+a.y);
    if (a.sub === C.PROP_SAW) {
      for (const dy of [-3,2]) {
        rect(g,INK,-6,dy,105,4); rect(g,'#695170',-5,dy,103,2);
        for (let i=0; i<13; i++) rect(g,armed ? color : '#b59485',i*8,dy,5);
      }
      if (armed) for (let x=12; x<89; x+=12) {
        const d = a.t < live/2 ? -1 : 1;
        line(g,color,x,-7,x+3*d,-5);
        line(g,color,x+3*d,-5,x,-3);
      }
    } else if (a.sub === C.PROP_BLOOM && armed) {
      ring(g,29,14,'#ff4965',a.t);
      if (!hot) {
        const r = 30 + Math.round((a.t-live)*28/warning);
        ring(g,r,r>>1,'#c1ff46',-a.t);
      }
    } else if (a.sub === C.PROP_VENT && armed) {
      ring(g,18,10,color,a.t);
    } else if (a.sub === C.PROP_SENTRY && armed) {
      const beam = a.face === 1 ? '#82ffbb' : '#ff754a';
      for (let i=10; i<265; i+=9) {
        const x = (i + a.t%9)*a.face;
        rect(g,INK,x-1,0,7,3); rect(g,beam,x,1,5);
      }
    } else if (a.sub === C.PROP_PYLON) {
      const pair = pairedPylon(s.actors, a);
      if (pair && pair.y > a.y) {
        const len = pair.y-a.y;
        for (const dir of [-1,1]) {
          rect(g,INK,dir*8,0,3,len);
          for (let j=1; j<len; j+=5) rect(g,armed ? color : '#7b6790',dir*8+1,j,1,3);
        }
      }
    }
    g.restore();
  }
}

// The rails lie on the road, but the electric arc joins two raised sockets.
export function pylonArcs(g: Ctx, s: State, cam: number, lens: RoadCamera) {
  const {live, warning} = traps[C.PROP_PYLON];
  for (const a of s.actors) {
    if (a.kind !== C.K_PROP || a.sub !== C.PROP_PYLON || a.t > live+warning) continue;
    const pair = pairedPylon(s.actors,a);
    if (!pair || pair.y <= a.y) continue;
    const hot = a.t <= live;
    const steps = Math.ceil((pair.y-a.y)/4);
    let x = Math.round(lens.x(a.x-cam,a.y)), y = Math.round(lens.y(a.y)-18*lens.height(a.y));
    for (let i=1; i<=steps; i++) {
      const lane = a.y + (pair.y-a.y)*i/steps;
      const jitter = i===steps ? 0 : (hot ? 6 : 2)*Math.sin(i*32+(a.t>>1)*12);
      const u = Math.round(lens.x(a.x-cam+(pair.x-a.x)*i/steps,lane)+jitter);
      const v = Math.round(lens.y(lane)-18*lens.height(lane));
      line(g,hot ? '#ae3ff3' : '#faa650',x-1,y,u-1,v,hot ? 4 : 2);
      line(g,hot ? '#fff1fd' : '#ffdb66',x,y,u,v,hot ? 2 : 1);
      x=u; y=v;
    }
  }
}

function pedestal(g: Ctx, width: number, hot: boolean) {
  rect(g,'#2b1935',-width,-7,width*2,9);
  rect(g,'#735370',-width,-2,width*2,2);
  rect(g,'#bf9693',-width+1,-7,width*2-2,2);
  for (let x=-width+2; x<width-1; x+=5) {
    rect(g,hot ? '#ff6321' : '#4a3a50',x,-5,3,4);
    rect(g,hot ? '#ffdb5e' : '#aca2a7',x,-5,2);
  }
}

export function paintMachine(g: Ctx, a: Actor, tick: number, stage: number) {
  if (a.sub === C.PROP_RACK) {
    pedestal(g,14,!!a.hp);
    for (const sign of [-1,1]) {
      rect(g,'#773d2c',sign*10-1,-18,3,12);
      rect(g,'#ffb344',sign*10-1,-17,3,2);
      rect(g,'#ffc34a',sign*10-2,-20,5,3);
    }
    if (a.hp) {
      g.save();
      const h = -21+Math.round(Math.sin(tick*.09)*2);
      g.translate(-10,h);
      g.rotate(-.53);
      drawWeapon(g,WEAPON_SPRITE[C.RACK_WEAPON[stage]],a,tick);
      g.restore();
      glimmer(g,7,h-8,2+((tick>>2)%4),ivory);
      for (let i=0;i<4;i++) rect(g,'#ffd44a', -12+(i*11)%24, -6-(tick+i*8)%24,1,2);
    }
    return;
  }
  const {live,warning} = traps[a.sub];
  const hot = a.t <= live, armed = a.t <= live+warning;
  const phase = a.t>>1;
  const pulse = 1.5*Math.sin(a.t*.23);
  switch (a.sub) {
    case C.PROP_VENT:
      if (!decoration(g,'vent',-18,-16,36,21)) pedestal(g,15,armed);
      for (let i=-2; i<=2; i++) {
        const x = i*5, k = (phase+i*5+12)%6;
        const h = hot ? 36 - Math.abs(i)*6 + k : armed ? 4+k : 2;
        const curl = [1,3,2,-1,-3,-2][k];
        for (let j=0;j<h;j++) {
          const d = j/h;
          const u = x + Math.round(curl*d + 2*d*Math.sin(j*.33+phase));
          const size = 1+Math.round((1-d)*5);
          rect(g,d>.6?'#ff6022':'#ffb019',u-(size>>1),-j-7,size);
          if (d<.69) rect(g,d<.3?'#fffbd5':'#fff078',u-1,-j-7,3);
        }
        if (hot) line(g,'#ffb025',x+curl,-h-5,x+curl*2,-h-10,2);
        if (armed) rect(g,ivory,x+k-3,-h-8-k,2,2);
      }
      break;
    case C.PROP_BLOOM: {
      const bob = Math.sin(a.t*.105)*2;
      const height=(hot?29:armed?42:34)+bob;
      if (decoration(g,'maw',-16,-height,32,height)) {
        if (armed) for(const d of [-1,1]) {
          if (hot) {
            line(g,'#ff3355',d*5,-10,d*26,-16,2);
            line(g,ivory,d*10,-11,d*27,-20);
          }
          glimmer(g,d*(hot?22:14),-15+bob,4+pulse,'#ff9944');
        }
        break;
      }
      for (const sign of [-1,1]) {
        for (let i=0;i<3;i++) {
          const x = sign*(14+i*4);
          const y = -4-i*5 + bob;
          line(g,'#14342f',0,-2,x,y,4);
          line(g,'#409049',0,-2,x,y,2);
          line(g,'#dcff61',x,y,x+sign*3,y-4);
        }
      }
      rect(g,'#4e8d38',-3,-16,6,16);
      rect(g,'#cdff63',-2,-14,2,13);
      if (armed && !hot) {
        const gape = 2+Math.floor((live+warning-a.t)/7);
        detail(g, jaw,-10,-22-gape);
        g.save(); g.scale(1,-1); detail(g, jaw,-10,5); g.restore();
        for (let i=0;i<8;i++) {
          const x = (a.t+i*11)%39 + 10;
          rect(g,'#dcff89',i%2 ? x : -x, -12+Math.round(7*Math.sin(i+phase*.21)),3,1);
        }
      } else {
        detail(g, pod,-11,-22+bob);
        if (hot) for (const d of [-1,1]) {
          line(g,'#ff3355',d*5,-10,d*26,-16,2);
          line(g,ivory,d*10,-11,d*27,-20);
          glimmer(g,d*22,-15,4,'#ff9944');
        }
      }
      break;
    }
    case C.PROP_SAW: {
      const x = sawOffset(a.t);
      pedestal(g,10,armed);
      rect(g,'#444757',89,-5,8,7);
      rect(g,'#eba85b',91,-5,4,3);
      if (!hot) rect(g,'#765173',-6,-16,12,10);
      g.save();
      g.translate(x,-9);
      g.save();
      g.rotate(hot ? a.t*.22 : armed ? a.t*.1 : 0);
      if (!decoration(g,'saw',-11,-11,22,22)) {
        for (let i=0;i<10;i++) {
          const r=i*Math.PI/5;
          const u=7*Math.cos(r),v=7*Math.sin(r);
          line(g,armed?'#ff8b38':'#9dafc8',u-1,v-1,11*Math.cos(r+.27),11*Math.sin(r+.27),2);
          rect(g,ivory,u,v,2,2);
        }
        detail(g,rosette,-6,-6);
      }
      g.restore();
      if (hot) for (let i=1;i<6;i++) rect(g,i%2?ivory:'#ff9b27',i*(a.t>live/2?-4:4),4+(phase+i*8)%6,3);
      g.restore();
      break;
    }
    case C.PROP_SENTRY:
      pedestal(g,13,false);
      g.save();
      g.scale(a.face,1);
      if (!decoration(g,'turret',-10,-33,21,32)) {
        rect(g,'#225079',-6,-19,12,12);
        rect(g,'#529cd1',-5,-14,10,3);
        detail(g,dragon,-10,-27);
      }
      rect(g,a.face>0?'#64ffa4':'#ff4521',-4,-11,8,3);
      if (armed) glimmer(g,11,-24,4.5+pulse,a.face>0?'#86ff96':'#ff774f');
      g.restore();
      break;
    case C.PROP_PYLON:
      if (!decoration(g,'pylon',-10,-24,20,25)) detail(g,tower,-7,-21);
      if (armed) glimmer(g,0,-20,5.5+pulse,hot?'#ff92fe':'#ffd261');
      break;
  }
  if (a.hp < a.maxHp) {
    for (let i=0; i<a.maxHp; i++) rect(g,i<a.hp?'#facc72':'#573645',i*5-5,3,4,2);
  }
}
