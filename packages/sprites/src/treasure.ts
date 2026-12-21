import { fill, path } from '../art/ink.ts';
import { ELEMENT_COLORS } from './heroes.ts';
import { INK, line, makeCanvas, oval, rect, type Ctx } from './pixels.ts';
import { DETAIL } from './refine.ts';

const ivory='#fffce3', gold='#ffc75b', bronze='#ac562a', umber='#582236';
const dark='#34233d', steel='#587499', silver='#b2def2', pale='#e6feff';

// Draw on the final art grid once. Pivots, hand positions and reach are
// still given to the caller in world units.
function tile(w:number, h:number, x:number, y:number, paint:(g:Ctx)=>void) {
  const [canvas, g]=makeCanvas(w,h);
  g.translate(x,y);
  paint(g);
  return canvas;
}

const flask=tile(30,36,15,35,g=>{
  oval(g,INK,0,-12,14,12);
  rect(g,INK,-7,-34,15,15);
  rect(g,bronze,-5,-33,11,7);
  rect(g,gold,-5,-33,11,2);
  rect(g,'#9b6163',-2,-30,3,6);
  oval(g,'#784569',0,-12,12,10);
  oval(g,'#db1e38',0,-11,11,8);
  oval(g,'#ff6320',-1,-13,10,6);
  oval(g,gold,-1,-15,10,3);
  oval(g,'#ff8e1e',0,-15,8,2);
  fill(g,'#ffdf67',-2,-4,-6,-8,-2,-13,0,-10,3,-15,5,-8,2,-4);
  fill(g,ivory,-3,-5,1,-9,2,-5);
  path(g,silver,-12,-12,-10,-17,-5,-21,-5,-24);
  path(g,'#ef938e',11,-12,9,-7,4,-3);
  rect(g,umber,-9,-28,19,6);
  rect(g,bronze,-8,-27,17,4);
  rect(g,gold,-8,-27,16,2);
  rect(g,ivory,-6,-27,6,2);
  rect(g,ivory,-10,-16,3,6);
  rect(g,ivory,-8,-18,3,3);
  rect(g,ivory,6,-14,2,2);
});

const loaf=tile(42,26,21,25,g=>{
  oval(g,INK,0,-10,20,10);
  oval(g,INK,-1,-14,17,10);
  oval(g,umber,0,-11,19,9);
  oval(g,bronze,-1,-13,17,9);
  oval(g,'#e58537',-2,-14,15,8);
  oval(g,'#ffbf57',-3,-16,13,6);
  for (const x of [-10,-2,6]) {
    fill(g,'#8e3a23',x,-21,x+5,-20,x+3,-16,x+2,-12,x-2,-15);
    path(g,'#ffeaa0',x,-21,x-2,-17,x,-13,x+2,-12);
    line(g,gold,x+3,-17,x+5,-19,2);
  }
  path(g,'#ffac49',-18,-10,-15,-7,1,-6,14,-9);
  for (const [x,y] of [[-13,-15],[-7,-10],[3,-8],[13,-13],[9,-11]]) rect(g,ivory,x,y,2,1);
});

const shard=tile(28,48,14,32,g=>{
  fill(g,INK,0,-32,13,-13,8,3,-1,15,-13,-5,-11,-18);
  fill(g,'#a02589',0,-29,11,-12,7,2,-1,12,-11,-5,-9,-17);
  fill(g,'#fe65cf',0,-29,-3,-11,-11,-5,-9,-17);
  fill(g,'#ffe5f8',0,-29,5,-15,-3,-11);
  fill(g,'#f63396',-3,-11,5,-15,7,1,-1,12);
  fill(g,'#ffce80',-3,-11,2,-7,-1,9);
  path(g,ivory,-8,-17,0,-29,-3,-11,-10,-6);
  path(g,'#f7a5ff',5,-14,10,-12,7,1,-1,11);
});

const glyphs=ELEMENT_COLORS.map((color,i)=>tile(34,40,17,23,g=>{
  fill(g,INK,-16,-15,-8,-22,9,-22,16,-14,16,9,7,16,-8,16,-16,8);
  fill(g,bronze,-14,-14,-8,-20,8,-20,14,-14,14,8,7,14,-7,14,-14,8);
  path(g,gold,-14,5,-14,-14,-8,-20,8,-20,13,-15);
  fill(g,dark,-12,-13,-7,-18,7,-18,12,-13,12,6,6,11,-6,11,-12,6);
  path(g,steel,-10,6,-5,9,5,9,10,5);
  for (const x of [-10,9]) rect(g,ivory,x,-15,2,2);
  if (i===0) {
    fill(g,color,-9,5,-6,-4,-2,-5,0,-14,6,-10,9,5);
    path(g,ivory,-6,-4,-3,1,1,-12,5,-9);
  } else if (i===1) {
    fill(g,color,-7,1,-6,-8,-3,-4,-1,-15,6,-7,7,1,3,6,-3,6);
    fill(g,ivory,-3,4,0,-4,3,4,0,6);
  } else if (i===2) {
    fill(g,color,0,-14,7,-14,1,-5,8,-5,-5,8,-1,-1,-8,-1);
    line(g,ivory,-4,-2,3,-12,2);
  } else {
    for (const d of [-1,1]) {
      line(g,color,-8,-3+d*6,7,-3-d*6,2);
      rect(g,color,-1,-14,3,22);
      rect(g,color,d*6-1,-5,2,5);
    }
    oval(g,ivory,0,-2,2,2);
  }
}));

export function drop(g:Ctx, sprite:HTMLCanvasElement, x:number, y:number):void {
  const w=sprite.width/DETAIL, h=sprite.height/DETAIL;
  g.drawImage(sprite,x-w/2,y-h,w,h);
}

function grip(g:Ctx, from:number, end:number) {
  rect(g,INK,from,-4,end-from,9);
  rect(g,'#733346',from+1,-3,end-from-2,7);
  rect(g,bronze,from+2,-3,end-from-4,2);
  for(let x=from+6;x<end-3;x+=7) line(g,'#d88748',x,-3,x-3,2);
  for (const x of [from+1,end-5]) {
    rect(g,bronze,x,-5,4,11);
    rect(g,gold,x,-5,4,4);
    rect(g,ivory,x,-5,3);
  }
}

function gem(g:Ctx,x:number,y:number,r:number,color:string) {
  fill(g,bronze,x,y-r-2,x+r+2,y,x,y+r+2,x-r-2,y);
  fill(g,color,x,y-r,x+r,y,x,y+r,x-r,y);
  path(g,ivory,x-r,y,x,y-r,x+1,y-r+1);
  rect(g,ivory,x-1,y-2,2,3);
}

// A flamberge with a forked sun guard.
const brand=tile(78,36,2,18,g=>{
  grip(g,0,26);
  fill(g,INK,22,-9,43,-9,55,-6,74,-2,61,4,42,8,23,9);
  fill(g,'#ce2930',24,-7,43,-7,54,-4,70,-2,59,3,41,6,24,7);
  fill(g,'#ff7128',25,-6,38,-5,49,-2,63,-2,48,2,29,4);
  fill(g,gold,26,0,51,-1,69,-2,43,4,27,6);
  path(g,ivory,26,6,43,5,60,2,70,-2);
  for (const d of [-1,1]) {
    fill(g,bronze,19,0,17,13*d,26,16*d,33,12*d,25,11*d,27,0);
    path(g,gold,19,3*d,19,12*d,25,15*d,31,12*d);
  }
  gem(g,23,0,6,'#ff3524');
});

const lance=tile(158,32,26,16,g=>{
  grip(g,-24,87);
  rect(g,steel,28,-2,57,5);
  rect(g,silver,28,-2,57,2);
  fill(g,INK,84,0,93,-14,99,-8,110,-6,129,0,106,8,97,8,89,13);
  fill(g,'#3076bd',85,0,93,-11,98,-6,107,-5,126,0,105,6,97,6,91,10);
  fill(g,'#7beeff',88,0,96,-4,110,-4,126,0,103,1,92,7);
  path(g,ivory,91,-1,95,-5,110,-4,126,0);
  path(g,silver,96,6,106,5,120,1);
  gem(g,87,0,5,pale);
});

const maul=tile(84,54,1,27,g=>{
  grip(g,2,55);
  fill(g,INK,47,-22,51,-26,78,-26,81,-23,81,23,78,26,51,26,47,22);
  rect(g,steel,49,-22,30,45);
  rect(g,dark,53,-16,21,33);
  for(const d of [-1,1]){
    const y=d*20;
    rect(g,'#364261',49,y-4,30,9);
    rect(g,silver,49,y-4,30,4);
    rect(g,pale,49,y-4,23);
    for(const x of [51,73]) rect(g,gold,x,y,4,3);
    path(g,silver,55,13*d,62,7*d,71,13*d);
  }
  rect(g,silver,76,-16,2,32);
  rect(g,'#4890ba',62,-17,3,34);
  gem(g,63,0,8,'#49d5ff');
  gem(g,63,0,4,pale);
});

const bows=[false,true].map(drawn=>tile(94,76,21,38,g=>{
  const string=drawn ? -18 : 17;
  path(g,'#ffdea6',18,-33,string,0,18,33);
  for(const d of [-1,1]){
    fill(g,INK,24,0,23,12*d,15,25*d,16,36*d,25,29*d,34,11*d,35,0);
    fill(g,bronze,26,0,25,12*d,17,25*d,18,33*d,23,28*d,32,11*d,33,0);
    path(g,gold,29,0,29,10*d,19,26*d,18,33*d);
    path(g,ivory,27,11*d,18,26*d,18,32*d);
    gem(g,28,12*d,3,'#77c089');
  }
  rect(g,umber,16,-4,12,9);
  rect(g,gold,16,-4,12,2);
  rect(g,umber,24,-7,10,15);
  for(let i=-6;i<7;i+=4) line(g,gold,24,i,33,i+2);
  if(drawn) {
    rect(g,bronze,string,-1,78,3);
    rect(g,ivory,string,-1,78);
    fill(g,silver,53,-6,69,0,53,6,57,0);
    line(g,ivory,54,-5,69,0);
  }
}));

const ring=tile(36,36,-12,17,g=>{
  for (const [r,color] of [[17,INK],[15,pale],[13,'#6abddc'],[11,'#38557a'],[9,INK]] as const) {
    oval(g,color,30,0,r,r);
  }
  g.globalCompositeOperation='destination-out';
  oval(g,INK,30,0,8,8);
  g.globalCompositeOperation='source-over';
  for(const d of [-1,1]) {
    gem(g,30+12*d,0,3,'#a2fcff');
    gem(g,30,d*12,3,'#a2fcff');
  }
});

const bomb=tile(29,40,-15,25,g=>{
  path(g,gold,30,-10,30,-17,35,-20,35,-22);
  rect(g,bronze,25,-15,10,7);
  rect(g,gold,25,-15,10,2);
  oval(g,INK,29,1,13,13);
  oval(g,'#373351',29,0,11,11);
  oval(g,steel,26,-4,7,5);
  oval(g,pale,24,-6,4,2);
  path(g,'#ff5355',19,4,27,8,35,7,39,3);
  path(g,gold,32,-22,38,-22,35,-22,35,-25,35,-19);
  rect(g,ivory,34,-23,3,3);
});

const fan=tile(64,58,-7,29,g=>{
  for(let i=0;i<9;i++){
    const a=-.97+i*.216, b=a+.218;
    const x=12+Math.round(52*Math.cos(a)), y=Math.round(32*Math.sin(a));
    const u=12+Math.round(52*Math.cos(b)), v=Math.round(32*Math.sin(b));
    fill(g,i%2 ? '#f3382c' : '#a71842',12,0,x,y,u,v);
    line(g,bronze,12,0,x,y);
    line(g,gold,21,Math.round(y*.2),x,y);
    line(g,ivory,x,y,u,v,2);
    rect(g,gold,x-5,y-1,3,3);
  }
  gem(g,15,0,5,'#ff3e37');
  oval(g,gold,40,0,7,7);
  oval(g,ivory,39,-1,5,5);
});

const hook=tile(40,34,2,16,g=>{
  fill(g,INK,0,-5,21,-14,35,-8,35,7,21,16,10,9,22,6,20,0,0,5);
  fill(g,'#448657',1,-3,21,-12,33,-7,33,6,21,14,13,10,25,6,21,-2,1,3);
  path(g,'#d4ff78',1,-3,21,-12,32,-7,32,6,21,13,14,10);
  path(g,pale,4,-3,20,-11,30,-7);
  gem(g,25,-5,4,'#9dd44c');
});

const rod=tile(137,40,26,20,g=>{
  grip(g,-24,71);
  for (const d of [-1,1]) {
    fill(g,'#742e94',65,0,74,d*15,91,d*17,105,d*11,84,d*12,75,d*5);
    path(g,gold,68,0,75,d*14,91,d*16,105,d*11);
    path(g,'#ff95ed',70,0,78,d*11,91,d*12);
  }
  gem(g,86,0,9,'#db61ff');
  gem(g,86,0,4,'#fff2ff');
});

const drill=tile(68,36,-5,18,g=>{
  grip(g,6,35);
  rect(g,INK,20,-15,18,31);
  rect(g,'#42658a',22,-13,14,27);
  rect(g,pale,22,-12,14,4);
  for(const x of [22,33]) rect(g,gold,x,-13,3,27);
  fill(g,INK,38,-14,70,0,38,14);
  fill(g,steel,38,-12,67,0,38,12);
  fill(g,'#79d7de',38,-12,67,0,38,0);
  for (let i=0;i<4;i++) {
    const x=39+i*6,r=10-i*2;
    line(g,dark,x,-r,x+5,r,2);
    line(g,pale,x+2,-r,x+5,0);
  }
});

// Keep the thrown silhouette identical to the one in the player's hand.
export const treasure = { flask, loaf, shard, glyphs, ring, bomb };

const gear={emberbrand:brand,skylance:lance,maul,chakram:ring,bombhand:bomb,fan,rod,drill};
const reach={emberbrand:24,skylance:43,maul:27,chakram:15,bombhand:14,fan:22,rod:36,drill:23};
const origins={emberbrand:2,skylance:26,maul:1,chakram:-12,bombhand:-15,fan:-7,rod:26,drill:-5};

export function equipment(g:Ctx, weapon:string, tick:number, drawn:boolean, fold:boolean, extension:number) {
  if (weapon!=='hook' && weapon!=='bow' && !Object.hasOwn(gear,weapon)) return;
  g.save();
  g.scale(1/DETAIL,1/DETAIL);
  g.imageSmoothingEnabled=true;
  let length:number;
  if (weapon==='hook') {
    const count=3+Math.round(11*extension);
    let lastX=16, lastY=0;
    for (let i=0;i<count;i++) {
      const x=23+i*12, y=Math.round(Math.sin(Math.PI*i/count)*(1-extension)*14);
      line(g,dark,lastX,lastY-2,x,y-2,4);
      line(g,silver,lastX,lastY-1,x,y-1,2);
      lastX=x;
      lastY=y;
      oval(g,INK,x,y,8,5);
      oval(g,i%2 ? gold : silver,x,y,7,4);
      oval(g,dark,x,y,5,2);
      rect(g,ivory,x-4,y-4,7);
    }
    line(g,steel,lastX,lastY-2,16+count*12,-2,4);
    line(g,ivory,lastX,lastY,16+count*12,0);
    g.drawImage(hook,13+count*12,-16);
    length=16+count*4;
  } else if (weapon==='bow') {
    g.drawImage(bows[+drawn],-21,-38);
    length=16;
  } else {
    const id=weapon as keyof typeof gear;
    const art=gear[id];
    const h=id==='fan' && fold ? 16 : art.height;
    const y=id==='bombhand' ? -25 : -Math.floor(h/2);
    g.drawImage(art,-origins[id],y,art.width,h);
    if (id==='rod') {
      const offset=Math.round(5*Math.sin(tick*.28));
      path(g,'#f3a5ff',88,0,95,offset,98,-offset,106,0);
      rect(g,ivory,105,-1,3,3);
    } else if (id==='drill') {
      for (let x=40+(tick%6);x<61;x+=6) line(g,ivory,x,-4,x+2,1);
    }
    length=reach[id];
  }
  g.restore();
  return length;
}
