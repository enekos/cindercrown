import { INK, line, makeCanvas, oval, rect, type Ctx } from './pixels.ts';
import { fill, path } from '../art/ink.ts';

const dark='#432039', bark='#753338', oak='#a7502d', honey='#e08d43';
const brass='#e5932b', gold='#ffdc60', gleam='#fff3c2';
const iron='#39314c', steel='#686384', nickel='#b9b1b8';

function paint(w:number,h:number,draw:(g:Ctx)=>void) {
  const [canvas,g]=makeCanvas(w,h);
  draw(g);
  return canvas;
}

function bolt(g:Ctx,x:number,y:number) {
  oval(g,INK,x,y,3,3);
  oval(g,brass,x,y-1,2,2);
  rect(g,gleam,x-1,y-2,2,2);
}

function band(g:Ctx,x:number,y:number,w:number) {
  rect(g,INK,x,y,w,9);
  rect(g,iron,x+1,y+1,w-2,6);
  rect(g,steel,x+1,y+1,w-5,4);
  rect(g,nickel,x+2,y+1,w-7);
  for (const d of [5,14,w-13]) {
    line(g,nickel,x+d,y+4,x+d+3,y+1,2);
    rect(g,gleam,x+d+3,y+1,3);
  }
  for(const d of [6,w-6]) bolt(g,x+d,y+5);
}

const barrel=paint(60,69,g=>{
  fill(g,dark,6,6,13,1,46,1,53,6,59,33,54,64,43,68,14,68,5,64,0,33);
  for(let y=6;y<65;y++) {
    const bulge=5-Math.floor((y-34)**2/175);
    for(let i=0;i<6;i++) {
      const x=6+8*i+Math.round((i-3)*bulge/3);
      rect(g,[bark,oak,honey,oak,bark,'#562738'][i],x,y,7+Math.floor(bulge/3));
      rect(g,i<3?honey:oak,x+1,y);
      if ((y+9*i)%22<12) rect(g,i===2?oak:bark,x+5,y);
    }
  }
  oval(g,honey,30,6,24,6);
  oval(g,dark,30,6,21,4);
  oval(g,oak,30,7,18,2);
  line(g,gold,9,7,19,10);
  rect(g,gold,19,10,14);
  band(g,2,15,56);
  band(g,2,48,56);
  path(g,dark,22,32,28,28,34,32,28,40,22,32);
  path(g,gold,23,32,28,29,33,32,28,38,23,32);
});

const crate=paint(66,63,g=>{
  rect(g,dark,1,1,64,61);
  for(let i=0;i<6;i++){
    const x=4+i*10;
    rect(g,i%2?oak:bark,x,3,9,56);
    rect(g,honey,x,4,1,54);
    rect(g,dark,x+5,9+(7*i)%15,1,19);
  }
  for(const side of [-1,1]){
    const a=side>0?6:54,b=60-a;
    line(g,dark,4,a,54,b,9);
    line(g,oak,4,a-1,54,b-1,7);
    line(g,honey,4,a-1,54,b-1,4);
    line(g,'#ffd678',4,a-1,54,b-1,2);
  }
  for(const y of [1,54]) {
    rect(g,oak,1,y,64,7);
    rect(g,honey,2,y,62,3);
    rect(g,'#ffc671',3,y,55);
    for(const x of [1,55]) {
      rect(g,iron,x,y,10,8);
      rect(g,nickel,x,y,10,2);
      bolt(g,x+5,y+5);
    }
  }
  bolt(g,33,32);
});

const urn=paint(66,90,g=>{
  for(const [color,x,y,rx,ry] of [
    [dark,33,49,32,36],[bark,34,47,30,35],['#bc5040',31,46,26,34],
    ['#e77952',26,44,19,29],['#ffa05e',23,39,14,23],
  ] as const) oval(g,color,x,y,rx,ry);
  rect(g,bark,19,5,29,13);
  rect(g,honey,23,8,14,9);
  oval(g,brass,33,6,18,6);
  oval(g,dark,33,4,16,3);
  rect(g,gleam,19,8,13);
  for(const y of [38,59]) {
    rect(g,dark,2,y,62,5);
    rect(g,brass,3,y,60,3);
    rect(g,gold,9,y,33);
  }
  rect(g,iron,1,43,64,16);
  for (const x of [6,17,31,45,57]) {
    const r=x===31?8:4;
    fill(g,'#20878e',x-r,50,x,50-r,x+r,50,x,50+r);
    path(g,'#85fff2',x-r,50,x,50-r,x+r,50);
    rect(g,gleam,x-1,49,2,3);
  }
  line(g,gleam,12,32,18,25,3);
  rect(g,gleam,11,35,3,2);
  band(g,13,80,40);
});

const chest=paint(96,72,g=>{
  fill(g,dark,0,14,8,1,87,1,95,14,95,68,91,71,4,71,0,68);
  for(let y=5;y<66;y+=10) {
    rect(g,y<26?oak:bark,6,y,84,9);
    rect(g,y<26?honey:oak,7,y,81,3);
    for (let x=13;x<74;x+=21) rect(g,dark,x+y%7,y+6,10);
  }
  for(const x of [5,77]) {
    rect(g,iron,x,5,14,62);
    rect(g,brass,x+1,4,11,59);
    rect(g,gold,x+2,4,4,56);
    rect(g,gleam,x+2,5,3,13);
    for(const y of [10,23,44,58]) bolt(g,x+6,y);
  }
  band(g,0,25,96);
  band(g,0,63,96);
  // The keyhole and gold wings sit above the three durability lamps.
  for(const d of [-1,1]) {
    for(let i=0;i<3;i++) {
      const y=25+i*6;
      fill(g,brass,48,y+8,48+d*(27-i*4),y-6,48+d*18,y+8,48,y+13);
      line(g,gold,48+d*9,y+3,48+d*(27-i*4),y-6,2);
    }
  }
  oval(g,dark,48,33,14,16);
  oval(g,brass,48,32,12,14);
  oval(g,gold,48,30,10,11);
  oval(g,gleam,46,26,7,5);
  oval(g,INK,48,29,4,4);
  fill(g,INK,48,28,52,39,44,39);
  rect(g,INK,28,52,41,11);
});

export const wheel=paint(66,66,g=>{
  for(const [r,color] of [[32,INK],[31,iron],[29,nickel],[28,steel],[25,oak],[23,honey],[21,dark]] as const) {
    oval(g,color,32,32,r,r);
  }
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    const dx=Math.round(20*Math.cos(a)),dy=Math.round(20*Math.sin(a));
    line(g,oak,30,30,30+dx,30+dy,5);
    line(g,honey,30,30,30+dx,30+dy,2);
    const x=32+Math.round(27*Math.cos(a)),y=32+Math.round(27*Math.sin(a));
    oval(g,iron,x,y,2,2);
    rect(g,gleam,x-1,y-1,2,2);
  }
  oval(g,INK,32,32,13,13);
  oval(g,brass,32,32,11,11);
  oval(g,iron,32,32,9,9);
  oval(g,steel,31,31,7,7);
  oval(g,nickel,30,29,5,4);
  rect(g,gleam,28,26,5,3);
});

export const fixtures=[barrel,crate,urn,chest];
