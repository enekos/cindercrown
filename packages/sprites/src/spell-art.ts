import { fill, path } from '../art/ink.ts';
import { DETAIL, INK, makeCanvas, line, oval, rect, type Ctx } from './pixels.ts';

const ivory='#fff9ce';
const {round}=Math;

// Geometry is in world units. Walk diagonal strokes in texture pixels
// so animated edges have the same staircase as the painted pieces.
export function thread(g:Ctx,c:string,x:number,y:number,u:number,v:number,width=1) {
  const count=Math.max(1,Math.ceil(Math.max(Math.abs(u-x),Math.abs(v-y))*DETAIL));
  const dx=(u-x)*DETAIL/count,dy=(v-y)*DETAIL/count;
  const w=Math.max(1,round(width*DETAIL))/DETAIL;
  g.fillStyle=c;
  for(let i=0;i<=count;i++)
    g.fillRect(round(x*DETAIL+i*dx)/DETAIL,round(y*DETAIL+i*dy)/DETAIL,w,w);
}

// Paint each moving part once at display density. The pivot belongs
// to the part, so a change of angle never changes its attachment point.
export function tile(w:number,h:number,x:number,y:number,paint:(g:Ctx)=>void) {
  const [canvas,g]=makeCanvas(w,h);
  g.translate(x,y);
  paint(g);
  return (ctx:Ctx,u:number,v:number,angle=0,sx=1,sy=sx)=>{
    ctx.save();
    ctx.translate(u,v);
    if(angle) ctx.rotate(angle);
    ctx.scale(sx/DETAIL,sy/DETAIL);
    ctx.drawImage(canvas,-x,-y);
    ctx.restore();
  };
}

function plume(ice:boolean) {
  const shadow=ice?'#282773':'#71143c', base=ice?'#395dcb':'#db2e24';
  const face=ice?'#589eed':'#ff751e',light=ice?'#9cfaff':'#ffc040';
  return tile(160,34,4,16,g=>{
    fill(g,shadow,-2,0,9,-10,38,-14,78,-13,118,-9,153,-2,132,5,81,12,52,15,14,10);
    fill(g,base,0,-1,12,-9,42,-12,84,-11,151,-2,113,6,58,13,16,8);
    fill(g,face,2,0,19,-9,46,-11,100,-8,149,-2,93,3,44,10,19,6);
    fill(g,light,4,-3,25,-9,58,-9,116,-6,148,-2,88,0,49,6,17,4);
    for(let i=0;i<9;i++) {
      const x=18+12*i, h=10-Math.floor(i*.82);
      path(g,face,x,3,x+13,h-2,x+18,h-2);
      path(g,base,x+4,-h,x+20,-h+1,x+12,-h+2);
      if(i%3===0) fill(g,shadow,x+11,h+2,x+1,h-2,x+18,h);
    }
    path(g,ivory,2,-3,34,-5,73,-4,120,-3,152,-2);
    fill(g,ice?'#fff':'#fffca4',7,-3,49,-6,116,-3,62,-1,19,2);
    path(g,ivory,18,-9,41,-12,73,-11);
    path(g,light,60,11,101,6,146,0);
  });
}
const fireFeather=plume(false), iceFeather=plume(true);
export function feather(g:Ctx,ice:boolean,x:number,y:number,u:number,v:number,width:number) {
  const dx=u-x,dy=v-y;
  (ice?iceFeather:fireFeather)(g,x,y,Math.atan2(dy,dx),Math.hypot(dx,dy)/51,width/10);
}

export const scalePlate=tile(76,80,38,43,g=>{
  fill(g,'#2b114e',-30,-6,-27,-21,-17,-29,-3,-42,5,-29,24,-22,31,-5,27,17,0,32,-21,23);
  fill(g,'#5d27a2',-28,-5,-25,-19,-6,-29,-2,-37,6,-26,20,-21,29,-5,23,16,1,29,-21,19);
  fill(g,'#9b56dc',-26,-10,-14,-23,3,-26,24,-15,25,-5,-3,13,-21,6);
  for(let i=0;i<3;i++) {
    const x=-17+17*i, y=Math.abs(i-1)*6;
    fill(g,'#492283',x-8,-10+y,x+8,-10+y,x+9,y,x+1,y+10,x-8,y+3);
    fill(g,'#9960db',x-7,-11+y,x+8,-12+y,x+7,y-2,x+1,y+6,x-7,y);
    path(g,'#d7a6ff',x-6,-9+y,x,-14+y,x+7,-11+y);
    line(g,'#ebe2ff',x-4,-9+y,x+1,-12+y);
  }
  path(g,'#c781ff',-25,-18,-10,-26,0,-29,14,-24);
  path(g,'#ed96fa',-21,15,0,25,24,12);
  path(g,'#ffc079',-13,22,0,29,17,20);
});

export const crownLeaf=tile(75,67,37,35,g=>{
  oval(g,'#102937',0,3,32,28);
  for(let i=0;i<14;i++) {
    const x=round(22*Math.cos(i*2.39)),y=round(16*Math.sin(i*2.39));
    oval(g,'#175244',x,y,13,13);
    oval(g,'#32804e',x-1,y-2,12,10);
  }
  for(let i=0;i<9;i++) {
    const x=round(20*Math.cos(i*2.4)),y=round(14*Math.sin(i*2.4))-6;
    oval(g,'#53a143',x,y,12,10);
    oval(g,'#8dc645',x-2,y-2,10,7);
    for(let j=0;j<4;j++) {
      const u=x-8+(i*7+j*11)%16, v=y-7+(i*4+j*3)%11;
      fill(g,j%2?'#378342':'#bbdf56',u-4,v-2,u+1,v,u+3,v-3,u,v+3);
    }
    path(g,'#eff79b',x-9,y-6,x-5,y-8,x-3,y-7,x+3,y-10);
  }
});

export const petal=tile(38,165,19,160,g=>{
  fill(g,'#64315a',0,0,-14,-56,-17,-103,-12,-132,0,-158,13,-135,17,-101,14,-64);
  fill(g,'#d45083',0,-2,-12,-53,-15,-100,-10,-131,0,-155,11,-135,14,-101,11,-64);
  fill(g,'#fe8c96',-1,-11,-11,-75,-12,-114,0,-154,9,-130,13,-98);
  fill(g,'#ffc4ac',0,-40,-10,-108,0,-152,8,-114);
  fill(g,'#fff1c8',0,-58,-4,-119,0,-154,3,-123);
  path(g,ivory,-13,-103,-9,-131,0,-154,9,-135);
  for(const d of [-1,1]) for(let i=0;i<3;i++)
    line(g,'#f97594',0,-27-i*9,8*d,-57-i*12);
});

export const cloud=tile(94,71,47,44,g=>{
  for(const [x,y,r] of [[-21,-4,21],[14,-9,25],[31,2,14],[-7,-15,26],[-17,4,20],[10,6,17]]) {
    oval(g,'#24244e',x,y,r,r);
    oval(g,'#48498a',x,y-2,r-1,r-2);
    oval(g,'#6e75c6',x-2,y-4,r-3,r-5);
    oval(g,'#a1aefb',x-3,y-8,r-6,r-9);
    path(g,'#defaff',x-r+3,y-7,x-r+7,y-14,x-6,y-r+2,x+2,y-r+1);
    line(g,'#b3cafa',x-4,y+r-3,x+6,y+r-5);
  }
});

export const moon=tile(112,112,56,56,g=>{
  oval(g,'#211d4d',0,0,51,51);
  oval(g,'#bb7b5b',0,0,49,49);
  oval(g,'#ffcb71',-1,-2,48,48);
  oval(g,ivory,-2,-2,46,46);
  for(const [x,y,r] of [[-32,-18,5],[-40,-9,2],[-29,17,7],[-34,10,2],[-23,25,3],[-1,39,2],[5,32,4]]) {
    oval(g,'#fff',x,y+1,r+1,r+1);
    oval(g,'#d68b53',x,y,r,r);
    oval(g,'#ffcd72',x+1,y+1,r-1,r-1);
  }
  oval(g,'#efaa5a',16,-14,44,44);
  oval(g,'#716dc5',17,-15,43,43);
  oval(g,'#3f357b',18,-17,41,41);
  for(let i=0;i<18;i++) {
    const x=17+round(31*Math.cos(i*2.4)),y=-15+round(30*Math.sin(i*2.4));
    rect(g,'#abaefb',x,y,2,2);
  }
  fill(g,'#b7dfff',17,-38,20,-20,32,-16,20,-13,17,6,14,-13,1,-16,14,-19);
  fill(g,'#fff',17,-29,19,-18,26,-16,18,-14,17,-3,16,-14,8,-16,16,-18);
});

export const haloBlade=tile(39,81,19,44,g=>{
  fill(g,INK,0,-43,8,-31,7,9,16,7,18,14,4,17,5,28,0,35,-5,28,-4,17,-18,14,-16,7,-7,9,-8,-31);
  fill(g,'#288477',0,-40,6,-30,5,12,-5,12,-6,-30);
  fill(g,'#98fabe',0,-39,5,-28,3,4,0,10,-4,3);
  fill(g,'#fffcdc',0,-39,-1,6,-5,-28);
  path(g,'#fff',5,-29,5,-12,4,6);
  rect(g,'#b96532',-2,14,5,14);
  for(let i=0;i<3;i++) line(g,'#ffd56a',-3,18+i*4,2,16+i*4);
  fill(g,'#da9130',-16,9,0,11,16,9,15,13,0,17,-15,13);
  path(g,ivory,-15,10,0,12,15,10);
  fill(g,'#fff595',0,5,5,12,0,18,-5,12);
  oval(g,'#56dc93',0,12,3,3);
  oval(g,'#ffd35a',0,29,3,3);
});

function peak(material:'ice'|'stone'|'jade') {
  const ice=material==='ice',jade=material==='jade';
  const rim=ice?'#262865':'#3e2132',dark=ice?'#385cd0':jade?'#335347':'#6a3831';
  const base=ice?'#6098f2':jade?'#548644':'#a35a36',mid=ice?'#6bddff':jade?'#87c951':'#c77d42';
  const light=ice?'#abffff':jade?'#bbf679':'#e9ad5b', top=ice?'#ffffff':'#ffe6a1';
  return tile(72,187,36,184,g=>{
    fill(g,rim,-35,-5,-25,-72,-23,-83,-11,-124,0,-182,18,-100,27,-59,35,-6,9,0);
    fill(g,dark,-32,-7,-24,-74,-19,-87,-10,-122,0,-177,17,-90,26,-54,32,-7,9,-2);
    fill(g,base,-29,-12,-12,-111,0,-172,10,-34,3,-4);
    fill(g,mid,-31,-11,-22,-76,-13,-100,0,-176,-2,-37,-16,-7);
    fill(g,light,-24,-68,-9,-124,0,-174,-7,-89,-19,-47);
    fill(g,mid,0,-175,16,-92,8,-54);
    fill(g,base,14,-85,24,-57,30,-12,7,-46);
    fill(g,light,-2,-36,0,-154,6,-67,1,-17);
    path(g,top,-28,-35,-22,-77,-10,-121,0,-179,11,-127);
    path(g,light,4,-42,10,-58,17,-79);
    for(let i=0;i<5;i++) {
      const x=9+i*3,y=-99+i*17;
      fill(g,dark,x,y,x+2,y+7,x-5,y+16);
      line(g,mid,x+1,y+7,x-5,y+16);
      line(g,top,-x,y+4,-x-3,y+14);
    }
    for(const x of [-21,18,-3]) {
      const h=14+Math.abs(x)%7;
      fill(g,rim,x-12,-1,x-10,-h+6,x+2,-h,x+11,-7,x+12,1);
      fill(g,base,x-10,-4,x-8,-h+7,x+2,-h+2,x+10,-5);
      fill(g,light,x-9,-5,x-8,-h+7,x+2,-h+2,x-1,-8);
      path(g,top,x-7,-h+7,x+2,-h+2,x+5,-h+5);
    }
  });
}
const peaks={ice:peak('ice'),stone:peak('stone'),jade:peak('jade')};
export function spike(g:Ctx,material:keyof typeof peaks,x:number,y:number,width:number,h:number,lean:number) {
  if(h<2) return;
  g.save();
  g.transform(1,0,-lean,1,x,y);
  peaks[material](g,0,0,0,width/11,h/60);
  g.restore();
}

export const link=tile(37,23,18,11,g=>{
  for(const [r,c] of [[10,INK],[9,'#984125'],[7,'#ffc949'],[5,'#fffbbb'],[4,'#814333']] as const)
    oval(g,c,0,0,r+7,r);
  g.globalCompositeOperation='destination-out';
  oval(g,INK,0,0,10,3);
  g.globalCompositeOperation='source-over';
  rect(g,ivory,-8,-7,10);
});

export const blossom=tile(15,10,7,5,g=>{
  fill(g,'#c2467c',-7,-3,-2,-1,7,-5,4,2,-1,4,-5,2);
  fill(g,'#ff9aca',-7,-3,-2,-1,7,-5,4,0,-1,3,-4,1);
  path(g,'#fff3d4',-6,-3,-2,0,5,-4);
});

export const floret=tile(30,26,15,18,g=>{
  oval(g,'#1c5e53',0,1,14,5);
  oval(g,'#80ba46',-2,0,11,3);
  path(g,'#e1ff78',-12,-1,-5,-3,9,-2);
  fill(g,'#963e68',-8,-9,-4,-7,1,-15,6,-7,11,-10,8,-1,0,1,-6,-2);
  fill(g,'#ff809c',-6,-8,-3,-5,1,-13,6,-5,10,-8,6,-1,-4,-1);
  fill(g,'#fff4c4',-3,-7,2,-4,6,-7,4,-2,0,-1);
});

export const meteorCore=tile(76,76,38,38,g=>{
  for(const [r,c] of [[35,'#83173a'],[33,'#f6361c'],[29,'#ff8b23'],[25,'#ffc52d'],[19,ivory]] as const)
    oval(g,c,0,0,r,r);
  for(let i=0;i<7;i++) {
    g.rotate(Math.PI*2/7);
    const y=i%2 ? 18 : 15;
    fill(g,'#913230',-10,y,-4,y-5,10,y+2,8,26,-7,30);
    fill(g,'#cc4420',-8,y,-4,y-3,9,y+3,4,24,-6,26);
    path(g,'#ffbc37',-10,y+1,-4,y-5,9,y+2);
    line(g,ivory,0,y,5,y+3);
  }
});

export const gatePillar=tile(21,168,10,165,g=>{
  fill(g,'#301a53',-9,0,-6,-37,-6,-136,-10,-156,0,-165,9,-156,6,-136,6,-37,9,0);
  rect(g,'#7844bf',-4,-149,9,146);
  rect(g,'#bb88fa',-2,-150,3,142);
  rect(g,'#d7efff',-2,-148,1,136);
  for(const y of [-154,-144,-42,-23,-9]) {
    rect(g,'#4e2f5b',-8,y,17,7);
    rect(g,'#b7714b',-7,y+1,15,4);
    rect(g,'#ffc969',-6,y+1,13,2);
    rect(g,ivory,-5,y+1,6);
  }
  for(const y of [-122,-94,-66]) {
    fill(g,'#584089',-5,y,0,y-9,5,y,0,y+9);
    path(g,'#b3c2ff',-5,y,0,y-9,5,y,0,y+9,-5,y);
    rect(g,'#fff',-1,y-2,3,4);
  }
});

export const trunk=tile(86,164,43,161,g=>{
  fill(g,'#241c2a',-42,0,-19,-22,-9,-87,-15,-125,-24,-154,3,-143,18,-158,14,-85,20,-21,41,-2,10,-8,3,-2,-13,-10);
  fill(g,'#633338',-34,-4,-16,-23,-7,-87,-12,-126,-19,-150,3,-138,15,-154,12,-82,17,-22,35,-6,9,-12,4,-5,-11,-13);
  fill(g,'#ab5540',-26,-11,-12,-24,-4,-93,-12,-139,1,-127,10,-142,7,-90,12,-20,2,-11,-8,-17);
  for(let i=0;i<4;i++) {
    const x=i*6-8;
    path(g,i%2 ? '#f5ae41':'#662d2e',x*2,-16,x,-41,x-3,-83,x+1,-121,x*2,-140);
  }
  fill(g,'#483128',-9,-57,0,-90,10,-58,0,-35);
  path(g,'#ffb03d',-9,-57,0,-90,10,-58,0,-35,-9,-57);
  fill(g,'#86cd50',-5,-57,0,-79,6,-58,0,-42);
  fill(g,'#fff782',-2,-57,0,-70,2,-55,0,-49);
});

export const debris=tile(21,18,10,9,g=>{
  fill(g,INK,-10,-1,-4,-8,4,-7,9,-2,7,5,-2,8,-9,4);
  fill(g,'#5e3b45',-8,-1,-3,-6,3,-6,8,-1,5,4,-3,6,-7,3);
  fill(g,'#a85e3b',-7,-1,-3,-6,3,-6,1,1,-5,3);
  fill(g,'#eda65a',-7,-1,-3,-6,3,-6,-2,-2);
  path(g,'#d27a46',3,-4,7,-1,4,3);
  line(g,ivory,-4,-5,0,-5);
});
export const leaf=tile(20,14,10,7,g=>{
  fill(g,'#337039',-9,3,-3,-5,8,-6,5,2,-1,5,-8,6);
  fill(g,'#9ccf44',-8,3,-3,-4,7,-5,0,2);
  path(g,'#fff789',-8,4,0,0,6,-4);
});
