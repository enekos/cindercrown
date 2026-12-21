import * as C from '../../../shared/constants.ts';
import { drawCrab, drawMount } from '../src/creatures.ts';
import { wispFace } from '../src/details.ts';
import { INK, line, oval, pixels, rect, type Ctx } from '../src/pixels.ts';
import { fill, path } from './ink.ts';

const fleece = pixels({
  k: INK, b: '#9e5537', d: '#593440', r: '#8e1830', s: '#ff5029', m: '#b67c48',
  c: '#e9b86b', w: '#fff3bb', g: '#ffcf53',
}, `
......ssrrrssrrrrrr
...wwcsgggggggggsgg.cwwccc
..wcwwwrrrrgggrrrrbwcwwcwwc
.cwmcwcmrrrgwgrrrrbwcccwmcm
.wcccmcbrsrgwgsrrrbccmmcccm
ccmcbmmbrrrgggrrrrbmmcmmmbb
mcbbmcmbrrrgbgrrrrbmcmbbmmd
bbmccmmbrrgbgbgrrrbccmmmbdd
.bmmbbdbrrrgbgrrrdbmmmbdd
..bdbdmdbbrrgrrbbdbbdd
.....dd..dbbgbbddd
...........dgd
............g`);

const ribs = pixels({
  k: INK, r: '#ae1228', d: '#47112c', a: '#fa3c15', h: '#ff8424', g: '#ffcd52', w: '#fff4af',
}, `
.........gggghhhhrrr
....ahhaarrrrghrdrrrraahh
..ahrrraardrrggdrddrahraa
.ahrddrdraharggdrdhhrdrd
ahrdrddrrdrhrggrarhrrd
ardddhddrdrarkkrahdrdd
rrddrrddrdrdrggarddradd
drddrddrdrrdrggdrddadr
ddrd.dddrrddgwgdrddrd
.drd....dddrgggrddd
..d.......ddgdgdd`);

const jaw = pixels({ d: '#530d29', r: '#cc2823', h: '#ff6433', w: '#fff4cc', k: INK }, `
rkkwwkkkwkkwk
drkkwkkkdkdk
ddrkkkhhkkk
.ddrwrrrwwwk
..ddrrrrrrr
...dddddd`);

const haunch = pixels({ k: INK, d: '#1e4248', m: '#29714d', v: '#64aa48', a: '#a3dc63', h: '#e3fa88', y: '#ffba44' }, `
.....ahhaaaav
...ahhvvaaaavv
..ahvvyvvmvvaav
.ahvvydvvvmvaav
.avvvmmvvaavvvm
aavvmvvvaavvvm
avvmvvvaavvvmd
avvmvaavvvmmdd
.vvvvmvvmmddd
.mvvvmmmdddd
..mmmmmdd
...dddd`);

const pincers = [`
.....w
..w..hg
.gh..hgg
.hh..rgh
hhr..rrh
ghhrrrg
.gghhrr
..rrdd`,`
....w....
...whhgg
..wgg...
..hgr..wh
..ghhrggg
...grrgr
....rdd`,`
..wwhgg..
.wghrrhg
wghr..rg
ghr..whg
ghhrgggh
.rrrgrr
..rrdd`].map(rows => pixels({w:'#ffee9a',g:'#ffa324',h:'#fa5522',r:'#b7272b',d:'#5a1729'},rows));

const carapace = pixels({k:INK,d:'#662246',v:'#942834',a:'#df4d27',r:'#ff872c',g:'#ffd05e',h:'#fff8ae'},`
  ..kgvvvvvvvgk
  .kagrrrgrrrgak
  kgagrrghgrrrgagk
  kaghggghgggghgak
  kavgrragaarvgvak
  .kvavvvgvvvavvk
  ..kvrrvgvrrvvk
  ....kddvdddk`);
export function crab(g: Ctx, n: number, escape: boolean, dir = 0): void {
  drawCrab(g,{t: n*(escape ? 1 : 2),combo: escape ? 4 : 0, flash:0});
  const rise = [0,-1,-3,-4,-3,0,1,1];
  const y = [0,1,0,-1][n%4];
  if (dir<0) g.drawImage(carapace,-8,y-10);
  for (const sign of [-1,1]) {
    const k = (n+(sign>0 ? 4 : 0))%8;
    g.save();
    g.scale(sign,1);
    g.drawImage(pincers[[0,0,1,2,2,1,1,0][k]],7-dir,-14+rise[k]-(escape?2:0)+dir*2);
    if (dir>0) {
      rect(g,INK,2,y-2,4,3);
      rect(g,'#ffb13e',2,y-2,3);
    }
    g.restore();
  }
  if (escape) rect(g,'#ffe159',-10+n,-20+rise[n],2,2);
}

export function mount(g: Ctx, kind: number, action: string, t: number) {
  const attack = action === 'mounted-strike';
  const moving = action === 'walk' || attack && kind === C.K_RAM;
  const ram = kind === C.K_RAM;
  const rider = { kind: C.K_HERO, st: attack ? C.ST_MOUNTATK : C.ST_FREE, face: 1, t, vx: Number(moving), vy: 0, z: 0 };
  const seat = drawMount(g,{ ...rider,kind,id:0 },rider);
  const k = Math.floor(t/(moving ? (attack ? 1 : 2) : attack ? 2 : 8)) % 8;
  const flick = [0,-1,-3,-4,-2,0,2,1][k];
  g.translate(0,-seat);
  if (ram) {
    g.drawImage(fleece,-16,-5);
    fill(g,'#fff2b0',-14,0,-20,-2+flick,-17,2+flick,-14,2);
    if (attack) {
      path(g,'#ffec8c',13,-6,20,-7,26,-11+flick);
      path(g,'#fffbed',14,-4,20,-5,25,-8+flick);
      rect(g,'#ffc035',-23-k,6-flick,5);
    }
  } else if (kind === C.K_HOUND) {
    g.drawImage(ribs,-15,-5);
    fill(g,'#ff4321',-12,-1,-25,-7+flick,-24,-12+flick,-20,-8+flick,-19,-12+flick,-16,-5);
    path(g,'#ffde47',-15,-4,-21,-8+flick,-21,-6+flick,-24,-10+flick);
    if (attack && t >= 3 && t < 26) {
      g.drawImage(jaw,15,-3);
      const d = [11,3,0,3,13,28,40,26][t%8];
      if (d) {
        fill(g,'#ff4a1f',23,-3,23+d,-8+flick,21+d,-2,23+d,1,27,-1);
        path(g,'#ffe755',22,-3,24+d,-5,20+d,-2);
        path(g,'#fffbe6',22,-2,21+d,-4);
      }
    }
  } else {
    const kick = moving && k >= 3 && k <= 6;
    g.drawImage(haunch,-16,kick ? -5 : -4);
    if (attack) {
      const dash = Math.round(80*Math.max(0,t<9?t/9:1-(t-9)/10));
      fill(g,'#530e31',6,0,18,-2,15,2,9,3);
      if (dash>0) {
        path(g,'#ffe9c2',10,0,13+dash,0,15+dash,1);
        path(g,'#ff587b',10,1,13+dash,1,15+dash,2);
      }
    }
    rect(g,'#ffda79',-9,-1+Math.sign(flick),2,2);
  }
}

// Flame, willow light and frost. Each drawing is inked for its own phase,
// including the pinched centre on recoil and the two split tail tips.
const shapes = [`
...h.........h
....h..w....hc
...ch.hwh..hc
h..cchhwhhhcc...h
chchhwwwwwwhhcch
.ccwwkkkkkkwwhc
..hwkcckkcckwh
..hwkhhkkhhkwh
..chwkkkkkkwhc
...chwwwwwwhc
....chhhwhhc
....hccwhhc
...hc..chc
........c`,`
.....h...h
.h..ch..hh
..hhcwhhwhh..h
..chwwwwwwhhc
.hwwkkkkkkwwh
chwkcckkcckwhc
hwkkhhkkhhkkwh
chwkkkkkkkkwhc
.chwwwwwwwwhc
h.cchhhwhhhcc.h
....chhwhhc
.....chhhc
.....chhc
....chc
...hc`,`
......h
....h.wh..h
..hh.hwh.hc
..chhwwhhh
..hwwwwwwh
.hwwkkkkwwh
hhwkcckcckwh
chwkwhkwhkwh
.chwkkkkkwhc
..chwwwwwhc
.h.chhwhhch
h....chhc..h
.....chhcc
....hc..chh
...hc......c`,`
....h....h
...chhhhchc
..hhwwwwwhhc
hhwkwwkkwwkwhh
.chwkkkkkkwhc
..chwwwwwwhc
...cchhhhcc
....c....c`];
const wisps = ['#ff9142','#74e660','#67dcff'].map((c, i) => shapes.map(rows =>
  pixels({k:INK,c,h:['#ffdf71','#dcff8c','#adfcff'][i],w:'#ffffee'},rows)));

export function wisp(g: Ctx, tint: number, n: number, hurt: boolean, dir = 0) {
  const art = wisps[tint][hurt && n<3 ? 3 : [0,1,2,1,0,1,2,1][n]];
  const h = hurt ? [0,2,1,0,-1,0,0,0][n] : [0,-1,-2,-1,0,1,2,1][n];
  g.drawImage(art,-Math.floor(art.width/2),h-6-Math.floor(art.height/2));
  if (dir) {
    const glow = ['#ff9142','#74e660','#67dcff'][tint];
    if (dir<0) {
      oval(g,glow,0,h-6,6,4);
      oval(g,'#ffffee',0,h-7,4,2);
    }
    const tilt = [0,2,3,2,0,-2,-3,-2][n];
    for (const sign of [-1,1]) {
      const tip = h-6-dir*(5+tilt);
      line(g,glow,4*sign,h-6,10*sign,tip,2);
      line(g,'#ffffee',4*sign,h-6,8*sign,tip);
      rect(g,glow,12*sign,tip-dir*3);
    }
  }
  wispFace(g,tint,n,h-6,dir<0 || hurt && n<3);
  rect(g,'#fff9ce',-9+n,h-11-(n%3));
}
