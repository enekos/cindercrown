import { loaded, sceneImage } from './gallery.ts';
import { drawIdle, CLASS_COLORS } from '@cindercrown/sprites';
import { INK, makeCanvas, mulberry, outline, pixels, rect, type Ctx } from '@cindercrown/sprites/pixels';

const icons = [
  '..###../.#+++#./#++.++#/#+...+#/#######/.#...#./..###..',
  '...#.../...##../.#.##../.####.#/#######/###++##/.#+++#./..###..',
  '...####/..####./.####../######./..###../..##.../.##..../.#.....',
  '...#.../#..#..#/.#.#.#./..###../#######/..###../.#.#.#./#..#..#/...#...',
];

export function elementIcon(i: number): HTMLCanvasElement {
  return pixels({ '#': CLASS_COLORS[i], '+': '#fff9cb' }, icons[i].replaceAll('/', '\n'));
}

const brass = { w: '#fff5ad', y: '#ffcb45', o: '#e57722', d: '#923326', r: '#ee3030', h: '#ff9070' };
export const crown = pixels(brass, `
  ............w
  ...........wyw
  ..........wyoyw
  ...........wyw
  w....w.....wyw.....w....w
  yw...yw...wyyyw...wy...wy
  oyw..oyw..wyoyw..wyo..wyo
  .oyyw.yyw.wyryw.wyy.wyyo
  .oyyywyoywyrhrywyoywyyyo
  ..oyyyyooyyrhryyooyyyyo
  ..oyoyyyyyyryyyyyyyoyyo
  ..odoyoooooooooooooyodo
  ...owwwwwwwwwwwwwwwww
  ...oyyyyyyyyyyyyyyyyo
  ...oddddddddddddddddo`);

export const trophy = pixels(brass, `
  ..wwwwwww
  yywywwwyywy
  y.yywyyyy.y
  o.yyyyyyy.o
  .oyyyyyyyo
  ...oyyyo
  ....oyo
  .....y
  ....wyw
  ...yyyyy`);

export const gamepad = pixels({ w: '#fff4dc', d: '#ae91a3', r: '#f55945', k: INK, y: '#ffcb53' }, `
  ..www.....www
  .wwwwwwwwwwwww
  wwwkwwwwwwwrwww
  wwkkkwwwwywwwww
  wwwkwwwwwwwwwww
  wwwwwddddddwwww
  dwww.......wwwd
  .dd.........dd`);

function sky(g: Ctx, colors: string[]): void {
  const gradient = g.createLinearGradient(0, 0, 0, g.canvas.height);
  colors.forEach((c, i) => gradient.addColorStop(i / (colors.length - 1), c));
  g.fillStyle = gradient;
  g.fillRect(0, 0, g.canvas.width, g.canvas.height);
}

// A ruined keep on either side of the road. Side towers stay visible behind the roster.
function fortress(g: Ctx, x: number, y: number, r: () => number): void {
  const wall = '#1b1022';
  for (let i = -3; i <= 3; i++) {
    const cx = x + i * 11;
    const top = y + Math.abs(i) * 13 + Math.floor(r() * 18);
    rect(g, wall, cx - 6, top, 13, 135);
    rect(g, '#32162a', cx + 4, top, 3, 106);
    rect(g, wall, cx - 7, top, 15, 5);
    rect(g, '#633047', cx - 7, top + 5, 15);
    const roof = i % 2 === 0;
    if (roof) {
      for (let j = 0; j < 9; j++) rect(g, wall, cx - j, top - 27 + j * 3, j * 2 + 1, 3);
      rect(g, wall, cx, top - 36, 1, 15);
      rect(g, '#cb4031', cx + 1, top - 35, 7, 4);
      rect(g, '#95302f', cx + 8, top - 34, 5, 3);
    } else for (let j = -6; j <= 6; j += 4) rect(g, wall, cx + j, top - 3, 2, 4);
    for (let j = 0; j < 35; j += 11) {
      rect(g, r() > 0.6 ? '#ffa13f' : '#57253a', cx - 3, top + 9 + j, 1, 4);
      rect(g, r() > 0.7 ? '#ff6732' : '#57253a', cx + 1, top + 9 + j, 1, 4);
    }
  }
}

function valley(): HTMLCanvasElement {
  const [canvas, g] = makeCanvas(480, 270);
  const r = mulberry(2701);
  sky(g, ['#100c20', '#3b1936', '#bc3536', '#ff8844', '#320e21', '#0a0813']);
  for (let i = 0; i < 190; i++) rect(g, i % 5 ? '#884461' : '#f0a368', Math.floor(r() * 480), Math.floor(r() * 95));
  for (let i = 0; i < 45; i++) {
    const x = Math.floor(r() * 540 - 50);
    const y = Math.floor(39 + r() * 83);
    for (let j = 0; j < 7; j++) rect(g, '#29122d33', x + Math.floor(r() * 52), y + Math.floor(r() * 8), 18 + Math.floor(r() * 52), 1 + Math.floor(r() * 4));
  }
  for (let layer = 0; layer < 3; layer++) {
    let v = 0;
    for (let x = 0; x < 480; x++) {
      v = v * 0.95 + r() * 4 - 2;
      const top = Math.floor(119 + layer * 24 + v + Math.sin(x / 12 + layer) * 7);
      rect(g, ['#832039', '#5a1833', '#31142a'][layer], x, top, 1, 120);
    }
  }
  fortress(g, 26, 93, r);
  fortress(g, 454, 83, r);
  for (let x = 0; x < 480; x++) {
    const top = Math.round(213 - 60 * Math.pow((x - 240) / 240, 6) + Math.sin(x * 0.2) * 3 + r() * 4);
    rect(g, '#0f0b19', x, top, 1, 130);
    if (r() < 0.2) rect(g, '#0f0b19', x, top - Math.floor(r() * 12), 1, 16);
  }
  return canvas;
}

const landscapes = [
  ['#102226', '#235442', '#95bd51', '#203632', '#122623', '#759d55'],
  ['#34112a', '#982337', '#ff9c32', '#682033', '#321626', '#e25a27'],
  ['#161435', '#3f4393', '#aca1f5', '#352961', '#231d43', '#837ce0'],
  ['#10243c', '#156579', '#80f5ec', '#226281', '#153151', '#66ccc8'],
];

function vignette(cls: number): HTMLCanvasElement {
  const [canvas, g] = makeCanvas(68, 66);
  const [dark, mid, light, far, near, edge] = landscapes[cls];
  const r = mulberry(173 + cls);
  sky(g, [dark, mid, light]);
  for (let i = 0; i < 24; i++) {
    const x = Math.floor(r() * 76) - 8;
    const y = 11 + Math.floor(r() * 36);
    rect(g, '#160d2824', x, y, 4 + Math.floor(r() * 23), 2);
    rect(g, '#ffefbf12', x, y + 2, 7);
  }
  for (let i = 0; i < 12; i++) {
    const x = Math.floor(r() * 76) - 5;
    const y = 52 - Math.floor(r() * 17);
    for (let j = 0; j < 18; j++) {
      const w = Math.ceil(j * 0.7);
      rect(g, far, x - w, y + j, w * 2 + 1);
      if (cls === 3 && j < 5) rect(g, light, x - w, y + j, w + 1);
    }
  }
  for (const x of [3, 13, 51, 60]) {
    const y = Math.floor(r() * 12) + (x === 3 || x === 60 ? 26 : 40);
    if (cls === 0 || cls === 3) {
      for (let j = 0; j < 28; j++) {
        const w = Math.floor(j / 5 + (j % 5) * 0.6);
        rect(g, near, x - w, y + j, w * 2 + 1);
        if (cls === 3 && j % 5 === 0) rect(g, edge, x - w + 1, y + j, w + 1);
      }
    } else {
      rect(g, near, x - 2, y + 3, 6, 27);
      for (let j = 0; j < 8; j++) rect(g, near, x - Math.round(j / 2), y - 4 + j, j, 1);
      rect(g, edge, x, y + 6, 1, 4);
    }
  }
  for (let i = 0; i < 68; i++) {
    const y = Math.round(55 - Math.abs(34 - i) / 6 + r() * 2);
    rect(g, near, i, y, 1, 16);
  }
  rect(g, INK, 0, 59, 68, 7);
  for (let x = 0; x < 68; x += 6) {
    const y = 57 + Math.floor(r() * 2);
    rect(g, far, x, y, 6, 3);
    rect(g, edge, x, y, 5);
    rect(g, near, x, y + 2, 5, 1);
  }
  rect(g, '#100b1b', 0, 63, 68, 3);
  return canvas;
}

export function selectionScene() {
  const density = 5;
  const [background,land]=makeCanvas(1440,810);
  const title=sceneImage('title');
  const cards=sceneImage('cards');
  function paintLandscape() {
    land.drawImage(loaded(title)?title:valley(),0,0,background.width,background.height);
    // Keep the lettering clear of lava and foreground highlights.
    const shade=land.createLinearGradient(0,0,0,background.height);
    shade.addColorStop(0,'#10071994');
    shade.addColorStop(.28,'#170c2582');
    shade.addColorStop(.63,'#1d0a233a');
    shade.addColorStop(1,'#0b0615dd');
    land.fillStyle=shade;
    land.fillRect(0,0,background.width,background.height);
  }
  if (title.complete) paintLandscape();
  else {
    title.addEventListener('load',paintLandscape,{once:true});
    title.addEventListener('error',paintLandscape,{once:true});
  }
  const panel = () => makeCanvas(68 * density, 66 * density);
  const views = CLASS_COLORS.map((_, cls) => {
    const [canvas, g] = panel();
    g.imageSmoothingEnabled = false;
    g.scale(density, density);
    canvas.setAttribute('aria-hidden', 'true');
    const [scene,landscape]=panel();
    function paintCard() {
      if (!loaded(cards)) {
        landscape.drawImage(vignette(cls),0,0,scene.width,scene.height);
        return;
      }
      const w=cards.naturalWidth/4;
      landscape.imageSmoothingEnabled=true;
      landscape.drawImage(cards,cls*w,0,w,cards.naturalHeight,0,0,scene.width,scene.height);
      const shade=landscape.createLinearGradient(0,0,0,scene.height);
      shade.addColorStop(0,'#100b20c2');
      shade.addColorStop(.52,CLASS_COLORS[cls]+'24');
      shade.addColorStop(.87,'#170d27a0');
      shade.addColorStop(1,'#0d0716');
      landscape.fillStyle=shade;
      landscape.fillRect(0,0,scene.width,scene.height);
      rect(landscape,CLASS_COLORS[cls]+'66',5*density,59*density,58*density);
      rect(landscape,'#ffe8b860',20*density,59*density+1,28*density);
    }
    if (cards.complete) paintCard();
    else {
      cards.addEventListener('load',paintCard,{once:true});
      cards.addEventListener('error',paintCard,{once:true});
    }
    return { canvas, g, scene };
  });
  const [sprite, brush] = panel();
  const [mask, stencil] = panel();
  brush.scale(density, density);
  brush.imageSmoothingEnabled = false;
  function paintValley(g: Ctx, tick: number): void {
    // The title shares the match canvas and may inherit its camera.
    g.save();
    g.setTransform(g.canvas.width/480,0,0,g.canvas.height/270,0,0);
    g.drawImage(background,0,0,480,270);
    for (let i = 1; i < 94; i++) {
      const x = i * 217 % 480 + Math.sin(tick / 46 + i) * 6;
      const y = 260 - (i * 193 + tick * (0.18 + i % 3 / 10)) % 264;
      rect(g, ['#ffcc6a', '#ea5b2b', '#a3322b'][i % 3], x, y, .65, .9 + (i % 2)*.7);
    }
    g.restore();
  }
  let previous = -1;
  let changed = -Infinity;
  function paint(back: Ctx | null, tick: number, selected: number): void {
    if (previous !== selected) {
      if (previous !== -1) changed = tick;
      previous = selected;
    }
    if (back) paintValley(back, tick);
    views.forEach(({ g, scene }, cls) => {
      g.drawImage(scene, 0, 0, 68, 66);
      for (let i = 0; i < 24; i++) {
        const x = (i * 37 + cls * 23) % 68;
        const y = 57 - (i * 27 + tick * (0.08 + i % 2 / 10)) % 46;
        rect(g, i % 3 ? CLASS_COLORS[cls] + '8a' : '#fff3b1', x, y);
        if (cls === selected && i % 6 === 0) {
          rect(g, '#fff3b1', x - 1, y, 3); rect(g, '#fff3b1', x, y - 1, 1, 3);
        }
      }
      const x = [34, 36, 34, 37][cls];
      g.fillStyle='#0f0718b3';
      g.beginPath();
      g.ellipse(x,59,15,2.4,0,0,Math.PI*2);
      g.fill();
      brush.clearRect(0, 0, 68, 66);
      brush.save();
      brush.translate(x, cls === 3 ? 61 : 59);
      const salute = cls === selected && tick > 0 ? Math.min(1, (tick - changed) / 42) : 1;
      drawIdle(brush, cls, tick, salute);
      brush.restore();
      stencil.globalCompositeOperation = 'copy';
      stencil.drawImage(sprite, 0, 0);
      stencil.globalCompositeOperation = 'source-in';
      rect(stencil, INK, 0, 0, mask.width, mask.height);
      outline(g, mask, 0, 0, density);
      g.drawImage(sprite, 0, 0, 68, 66);
    });
  }
  return { cards: views.map(v => v.canvas), paint, background };
}
