import * as C from '../../../shared/constants.ts';
import { fill, path } from '../art/ink.ts';
import { INK, line, oval, rect, makeCanvas, type Ctx } from './pixels.ts';

// Rivals are 1.19–1.30 times the size of the standard rig. Give each
// attachment four texels per joint unit, keeping the collar at (0,0).
const grid=4;
const rust='#64352a', copper='#af6031', brass='#e29c44', gold='#ffd47c', pearl='#fff1bc';
const steel='#555367', pale='#b9c9d6', dark='#262338', silver='#81879d';
const pine='#173334', moss='#457148', leaf='#82a855', lime='#c8dd84';

function part(w:number,h:number,x:number,y:number,paint:(g:Ctx)=>void) {
  const [canvas,g]=makeCanvas(w,h);
  g.translate(x,y);
  paint(g);
  return (ctx:Ctx)=>ctx.drawImage(canvas,-x/grid,-y/grid,w/grid,h/grid);
}

function stud(g:Ctx,x:number,y:number,r=2) {
  oval(g,INK,x,y,r+1,r+1);
  oval(g,copper,x,y,r,r);
  oval(g,gold,x,y-1,r-1,r-1);
  rect(g,pearl,x-1,y-1,2);
}

function shard(g:Ctx,x:number,y:number,h:number,w:number,lean=0) {
  const u=x+lean,v=y-h;
  fill(g,'#0e1737',u,v-3,x+w+2,y-6,x+1,y+3,x-w-2,y-5);
  fill(g,'#3253a7',u,v,x+w,y-6,x,y+1,x-w,y-5);
  fill(g,'#5bc5ef',u,v,x+1,y-8,x-w,y-5);
  fill(g,'#9bfbff',u,v,x+w,y-6,x+1,y-8);
  fill(g,'#4883cb',u,v+4,x+w-2,y-7,x+2,y-9);
  fill(g,'#eaffff',u,v,x-2,y-10,x-w+2,y-6);
  path(g,'#ffffff',x-w,y-6,u,v,x+2,y-15);
  path(g,'#70edff',x-w,y-5,x+1,y-8,x,y);
}

function furnace(g:Ctx,back:boolean) {
  // Fluted copper boiler, enamel segments, rolled edge and miner's lamp.
  rect(g,INK,-24,-68,17,23);
  rect(g,rust,-22,-67,13,22);
  rect(g,copper,-21,-65,5,20);
  rect(g,brass,-19,-63,2,18);
  for(const y of [-68,-58,-53]) {
    rect(g,INK,-25,y,18,4);
    rect(g,brass,-24,y,16,2);
    rect(g,pearl,-22,y,6);
  }
  fill(g,INK,-30,-30,-26,-46,-18,-55,-10,-58,7,-58,20,-50,25,-40,26,-32,33,-29,29,-24,-31,-22,-34,-26);
  fill(g,'#752829',-27,-31,-24,-45,-16,-53,-9,-56,6,-56,18,-49,23,-39,23,-32);
  fill(g,'#be3d1c',-24,-36,-20,-47,-14,-52,-2,-55,9,-53,18,-46,19,-39,7,-41);
  fill(g,'#f16a29',-19,-43,-15,-50,-7,-53,6,-53,10,-49,-8,-48);
  for(const i of [-2,-1,0,1,2]) {
    const x=i*10-2;
    path(g,rust,x,-31,x-i,-42,x-3*i,-49,x-7*i,-55);
    path(g,brass,x+1,-33,x-i+1,-43,x-3*i+1,-49,x-7*i+1,-55);
    line(g,gold,x-3*i+1,-49,x-6*i+1,-54);
  }
  fill(g,copper,-31,-30,18,-36,31,-29,28,-25,-31,-24);
  path(g,gold,-31,-29,12,-34,29,-29,-21,-26);
  path(g,pearl,-27,-29,-13,-31,-9,-31);
  for(const x of [-24,-14,-4,6,16,25]) rect(g,rust,x,-27,2,2);
  if(back) return;
  for(const [r,c] of [[12,INK],[10,copper],[9,gold],[7,rust],[6,'#ef6524'],[5,'#ffc125'],[3,pearl]] as const) oval(g,c,11,-39,r,r);
  rect(g,'#fff',8,-43,4,3);
  stud(g,-22,-36);
  fill(g,INK,-27,1,-17,0,16,26,10,37,-26,13);
  fill(g,'#a34123',-25,3,-18,2,14,26,9,34,-25,12);
  path(g,brass,-24,5,-12,10,12,29);
  for(let n=0;n<4;n++) stud(g,n*9-19,n*6+10,1);
}

function tiara(g:Ctx,back:boolean) {
  fill(g,'#1a1736',-43,-36,-38,-59,-23,-76,4,-78,25,-57,31,-35,7,-39,-9,-36);
  fill(g,'#324878',-40,-39,-34,-58,-20,-71,4,-74,26,-44);
  for(const i of [-2,2,-1,1,0]) {
    const x=i*12-3,y=-38-2*Math.abs(i);
    shard(g,x,y,49-11*Math.abs(i),i ? 9 : 11,i*6);
  }
  for(const d of [-1,1]) {
    for(let i=0;i<3;i++) {
      const x=d*(15+9*i)-4,y=-39-2*i;
      path(g,'#5c82bb',x-6,y-3,x,y+4,x+6,y-3);
      path(g,'#defcff',x-6,y-4,x,y+2,x+6,y-4);
    }
  }
  path(g,'#95edff',-40,-39,-31,-36,-6,-37,24,-43);
  if(!back) shard(g,-4,-34,13,5);
  // Overlapping gorget scales with a hanging sapphire.
  fill(g,INK,-42,-10,-23,-13,-3,-2,24,-12,27,1,7,18,-2,40,-14,22,-34,28);
  for(const d of [-1,1]) for(let i=2;i>=0;i--) {
    const x=d*(6+i*9)-5,y=1-3*i;
    fill(g,'#284984',x-7,y-4,x+7,y-4,x+d*3,y+22,x-5,y+9);
    fill(g,'#438bb1',x-6,y-3,x+6,y-3,x+d*3,y+15);
    path(g,'#96edff',x-5,y-3,x+d*3,y+14,x+6,y-3);
  }
  path(g,'#d7faff',-40,-8,-22,-6,-4,5,24,-9);
  if(!back) shard(g,-4,30,27,9);
}

function mantle(g:Ctx,back:boolean) {
  fill(g,INK,-29,-13,-31,-37,-39,-63,-17,-51,0,-53,17,-67,22,-46,38,-33,34,-24,3,-25,-16,-20);
  fill(g,pine,-26,-19,-29,-40,-35,-58,-18,-47,2,-50,15,-62,19,-44,35,-32,31,-26,2,-27);
  fill(g,moss,-24,-30,-28,-48,-16,-43,3,-49,14,-56,14,-44,28,-34,9,-30,-15,-25);
  fill(g,'#d68c54',-32,-55,-22,-48,-27,-43);
  fill(g,'#eaac62',8,-49,14,-58,14,-49);
  for(let i=0;i<9;i++) {
    const x=i*5-24,y=-43-Math.round(6*Math.sin(i*.27));
    fill(g,i%2 ? '#597d42' : leaf,x,y+1,x+6,y,x-5,y+13,x-4,y+7,x-10,y+16);
    line(g,i%3 ? '#9eb865' : lime,x,y+2,x-6,y+9);
  }
  if(!back) {
    fill(g,pine,-4,-40,17,-39,34,-32,34,-27,9,-28,-9,-22);
    fill(g,leaf,9,-36,28,-34,33,-28,13,-29);
    fill(g,INK,26,-33,36,-34,31,-27,27,-29);
    path(g,pale,28,-33,33,-33,32,-32);
    fill(g,INK,-4,-43,18,-37,5,-33);
    fill(g,brass,0,-40,12,-38,5,-35);
    rect(g,pearl,4,-39,4,2);
    for(const x of [-14,22]) {
      fill(g,INK,x-6,-27,x+6,-29,x+3,-17,x-1,-9);
      fill(g,'#b48655',x-4,-26,x+4,-28,x-1,-12);
      fill(g,pearl,x-4,-26,x+1,-27,x-1,-15);
    }
  }
  fill(g,INK,-43,2,-27,-14,-8,0,7,1,24,-7,15,12,5,26,-20,17,-40,22);
  for(let i=0;i<10;i++) {
    const x=i*6-34,y=Math.round(4*Math.sin(i*.63-1.6));
    fill(g,pine,x-6,y,x+5,y,x-3,y+19,x-4,y+12,x-10,y+16);
    fill(g,moss,x-5,y,x+4,y,x-4,y+12,x-4,y+6,x-9,y+10);
    line(g,i%2 ? leaf : lime,x-4,y,x-8,y+7);
  }
  if(!back) {
    path(g,copper,-33,-6,-13,4,1,6,20,-3);
    for(const x of [-19,-10,-1]) {
      const y=x===-19 ? 3 : 6;
      fill(g,'#997349',x-3,y,x+3,y,x-1,y+14);
      line(g,pearl,x-1,y,x-1,y+9,2);
      stud(g,x,y,1);
    }
  }
}

function helm(g:Ctx,back:boolean) {
  fill(g,INK,-35,-21,-37,-44,-24,-62,5,-66,29,-50,34,-20,23,-5,4,3,-18,-3);
  fill(g,dark,-33,-22,-34,-44,-22,-60,5,-63,27,-49,31,-20,21,-7,4,0,-16,-5);
  fill(g,steel,-30,-44,-21,-59,4,-62,26,-48,23,-39,7,-34,-18,-39);
  fill(g,silver,-28,-45,-20,-56,0,-60,7,-56,-12,-54);
  path(g,pale,-27,-47,-20,-57,-7,-59);
  fill(g,steel,-27,-30,5,-22,27,-30,25,-16,18,-7,4,-2,-17,-8);
  fill(g,'#393544',8,-22,28,-30,24,-15,6,-4);
  path(g,silver,-25,-24,-19,-12,2,-5,22,-15);
  path(g,brass,-31,-21,-21,-8,4,1,24,-9);
  if(!back) {
    fill(g,INK,-24,-42,6,-36,29,-43,25,-30,6,-23,-22,-30);
    fill(g,'#ab231a',-19,-38,6,-32,26,-40,21,-32,7,-27,-13,-32);
    path(g,'#ff6921',-18,-37,4,-31,22,-37,17,-32,7,-29,-11,-33);
    line(g,gold,-13,-36,2,-32,2);
    line(g,pearl,8,-31,20,-36,2);
    for(const x of [-14,-7,0,7,14,21]) {
      const y=-22-Math.round(Math.abs(x-5)*.24);
      line(g,INK,x-1,y,x-2,y+9,3);
      line(g,silver,x+2,y+2,x+1,y+9);
    }
  }
  fill(g,rust,-12,-61,5,-66,14,-37,6,-30,-3,-34);
  fill(g,brass,-9,-60,3,-64,10,-36,6,-34,0,-36);
  path(g,pearl,-7,-60,0,-62,7,-37);
  path(g,copper,-5,-59,0,-59,6,-37);
  stud(g,2,-49,3);
  for(const d of [-1,1]) {
    g.save();
    g.scale(d,1);
    fill(g,INK,17,-46,34,-52,43,-60,51,-75,53,-53,45,-36,26,-22,19,-32);
    fill(g,rust,20,-45,35,-50,45,-59,50,-69,50,-52,42,-37,27,-25,22,-34);
    fill(g,copper,23,-44,37,-49,48,-61,46,-46,38,-37,28,-31);
    fill(g,brass,22,-44,37,-49,49,-65,45,-49,34,-41,24,-36);
    path(g,pearl,22,-43,38,-49,46,-59,49,-67);
    for(let i=0;i<4;i++) {
      const x=26+i*5,y=-46-i*i;
      path(g,rust,x,y,x+4,y+6,x+6,y+13-i);
      line(g,gold,x+1,y,x+4,y+4);
    }
    stud(g,23,-35,5);
    stud(g,23,-47);
    g.restore();
  }
  fill(g,rust,-37,0,5,15,26,4,10,26,-14,19);
  path(g,gold,-35,0,4,15,25,4);
  path(g,brass,-32,5,5,21,21,10);
  stud(g,4,17,4);
}

function suit(paint:(g:Ctx,back:boolean)=>void) {
  return [false,true].map(back=>part(120,144,60,98,g=>paint(g,back)));
}
const suits=new Map([
  [C.K_KEGKICKER,suit(furnace)], [C.K_RIMECALLER,suit(tiara)],
  [C.K_BINDER,suit(mantle)], [C.K_IRONBACK,suit(helm)],
]);

export function armor(g:Ctx,kind:number,away:boolean,t:number) {
  suits.get(kind)?.[Number(away)](g);
  if(kind===C.K_KEGKICKER) {
    const beat=Math.round(4*Math.sin(t*.25));
    g.save();
    g.scale(1/grid,1/grid);
    fill(g,'#c83b25',-22,-68,-25,-81,-19,-78,-13,-93+beat,-9,-80,-12,-69);
    fill(g,'#ff952e',-21,-68,-20,-77,-17,-75,-14,-86+beat,-12,-74,-14,-69);
    fill(g,pearl,-19,-69,-16,-79+beat,-14,-70);
    rect(g,gold,-24,-88-beat,2,3);
    g.restore();
  }
}

// A hammered head, a leather wrap and a bronze socket. Keep the end of
// the haft at the existing grip so the contact frame still lines up.
function haft(g:Ctx,end:number) {
  rect(g,INK,-19,-6,end+20,13);
  rect(g,'#62302a',-18,-4,end+18,9);
  rect(g,'#ac5934',-18,-4,end+18,4);
  line(g,'#eeaa63',-17,-3,end,-3);
  for(let x=-15;x<end-5;x+=8) {
    line(g,rust,x+4,-4,x,4,2);
    line(g,brass,x+6,-4,x+2,3);
  }
  for(const x of [-19,12,end-7]) {
    rect(g,INK,x,-7,7,15);
    rect(g,copper,x+1,-6,5,13);
    rect(g,gold,x+1,-5,5,4);
    rect(g,pearl,x+1,-4,4);
    rect(g,brass,x+2,3,4);
  }
}

const maul=part(120,76,23,38,g=>{
  haft(g,56);
  fill(g,INK,37,-31,45,-35,81,-35,88,-30,88,30,81,35,45,35,37,31);
  rect(g,dark,39,-30,48,61);
  for(const d of [-1,1]) {
    g.save();
    g.scale(1,d);
    fill(g,steel,39,11,45,8,79,8,86,13,86,28,40,28);
    fill(g,silver,39,24,53,10,57,9,47,24);
    fill(g,silver,67,24,80,11,83,13,73,24);
    rect(g,rust,39,21,48,6);
    rect(g,brass,40,22,46,3);
    rect(g,pearl,42,22,19);
    rect(g,silver,40,28,46,4);
    rect(g,pale,44,30,39);
    for(const x of [44,81]) stud(g,x,17);
    g.restore();
  }
  for(const [r,c] of [[19,INK],[17,copper],[14,gold],[12,rust],[9,'#b52e23'],[6,'#ff852c'],[3,pearl]] as const)
    fill(g,c,62-r,0,62,-r,62+r,0,62,r);
  path(g,pearl,46,0,62,-16,69,-9);
});

const staff=part(140,46,22,23,g=>{
  haft(g,70);
  for(const d of [-1,1]) {
    g.save();
    g.scale(1,d);
    fill(g,'#111a3c',48,0,63,15,84,20,99,15,83,12,70,0);
    path(g,'#65adeb',50,1,65,13,83,18,96,15,78,14);
    path(g,'#defaff',56,3,66,12,80,16);
    stud(g,67,11);
    g.restore();
  }
  g.translate(66,0);
  g.rotate(Math.PI/2);
  shard(g,0,0,43,12);
});

const hook=part(126,57,4,22,g=>{
  let lastX=0,lastY=0;
  for(let i=0;i<5;i++) {
    const x=6+i*13, y=Math.round(Math.sin(i*.8)*15);
    if(i) {
      line(g,INK,lastX-2,lastY-2,x-2,y-2,5);
      line(g,silver,lastX-1,lastY-1,x-1,y-1,3);
      line(g,pale,lastX,lastY-1,x,y-1);
    }
    lastX=x;
    lastY=y;
    const r=i%2 ? 3 : 6;
    oval(g,INK,x,y,10,r+1);
    oval(g,i%2 ? brass : silver,x,y,9,r);
    oval(g,dark,x,y,6,r-2);
    line(g,i%2 ? pearl : pale,x-5,y-r+1,x+5,y-r+1);
  }
  fill(g,INK,60,-4,89,-21,112,-13,114,10,94,23,79,14,96,9,92,-1,61,6);
  fill(g,pine,63,-3,89,-19,110,-12,112,9,94,20,84,15,99,10,93,-4,64,4);
  fill(g,moss,63,-3,89,-18,108,-10,106,5,94,17,88,15,101,10,94,-8,64,2);
  path(g,lime,63,-2,89,-18,109,-10,110,8,95,19,84,15);
  path(g,gold,65,0,91,-12,102,-7,105,6,95,14);
  path(g,pearl,66,-4,88,-17,103,-12);
  stud(g,99,-7,6);
  oval(g,leaf,99,-7,3,3);
  rect(g,'#f3ffc5',98,-9,2,2);
});

export function weapon(g:Ctx,kind:number) {
  if(kind===C.K_RIMECALLER) { staff(g); return 27; }
  if(kind===C.K_IRONBACK) { maul(g); return 22; }
  g.scale(.81,1);
  hook(g);
  return 23;
}
