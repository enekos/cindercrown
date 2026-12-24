import { GROUND_TOP, STAGES, VIEW_W } from '../shared/constants.ts';
import { MARGIN } from './camera.ts';
import { line, mulberry, oval, rect, type Ctx } from '@cindercrown/sprites/pixels';

const brass=['#321d31','#704039','#b67a50','#eda85c'];
const steel=['#161f38','#334466','#677ca2','#a3c4d2'];

function grate(g:Ctx,x:number,y:number,n:number,hot:boolean) {
  const [ink,shade,edge,lit]=hot?brass:steel;
  rect(g,ink,x-3,y-3,n*6+8,23);
  rect(g,edge,x-2,y-2,n*6+6,21);
  rect(g,shade,x-2,y,n*6+6,18);
  for(let i=0;i<n;i++) {
    const u=x+i*6;
    rect(g,ink,u,y+1,4,14);
    rect(g,hot?'#913229':'#213950',u,y+3,3,11);
    rect(g,hot?'#e46526':'#53789c',u,y+7+(i*3%4),3,3);
    rect(g,lit,u+4,y+1,1,13);
    rect(g,ink,u,y-2,2);
  }
  rect(g,ink,x-2,y+7,n*6+6,3);
  rect(g,edge,x-2,y+7,n*6+6);
}

// Walkable smiths' disks, bridge bearings and royal mosaics.
function disk(g:Ctx,x:number,y:number,r:number,stage:number) {
  const [ink,shade,edge,lit]=stage===2?steel:brass;
  const ring=(size:number,c:string)=>oval(g,c,x,y,size,Math.round(size*.45));
  ring(r+3,ink); ring(r+1,edge); ring(r,shade); ring(r-4,ink); ring(r-6,edge);
  ring(r-8,stage===4?'#5e1d36':ink);
  for(let k=0;k<32;k++){
    const a=k*Math.PI/16,u=Math.round(x+(r-2)*Math.cos(a)),v=Math.round(y+(r-2)*.45*Math.sin(a));
    rect(g,k%2 ? ink : lit,u-1,v,2,1);
    if(k%4===0) rect(g,ink,u-1,v+1,3);
    if(stage===4 || k%4) continue;
    const dx=Math.cos(a),dy=Math.sin(a)*.45;
    const long=k%8===0;
    line(g,shade,x,y,x+dx*(r-10),y+dy*(r-10),4);
    line(g,long?lit:edge,x,y,x+dx*(r-8),y+dy*(r-8),2);
  }
  if(stage===4) {
    for(let i=-1;i<=1;i++){
      const u=x+i*14;
      line(g,'#dea05b',u,y-6,u-i*5,y+5,3);
      rect(g,'#ffd678',u-1,y-8,4,3);
      if(i) line(g,'#c58148',x,y-6,u-i*4,y+4,2);
    }
    rect(g,'#f5ba66',x-11,y+5,25,2);
    rect(g,'#ac6544',x-10,y+8,23);
  } else {
    ring(11,ink); ring(8,edge); ring(6,shade); ring(3,lit);
  }
}

function bog(g:Ctx,x:number,r:()=>number) {
  for(let i=-85;i<85;i++){
    const h=Math.round(Math.sqrt(1-(i/85)**2)*36 + Math.sin(i*.18)*4 + r()*3);
    const y=43-h;
    rect(g,'#173c34',x+i,y-3,1,h*2+5);
    rect(g,'#4e7344',x+i,y,1,h*2);
    rect(g,'#305641',x+i,y+4,1,h*2-8);
  }
  for(let i=0;i<42;i++){
    const u=x+(r()*105|0)-52,v=(r()*52|0)+16;
    oval(g,'#214033',u,v,6,2);
    rect(g,'#75a14e',u-2,v-1,4);
    if(i%4===0) rect(g,'#c58492',u,v-3,2,2);
  }
  for(let i=-3;i<=3;i++){
    const u=x+i*20, v=44+Math.round(9*Math.sin(i));
    oval(g,'#142d31',u,v+2,14,7);
    oval(g,'#647761',u,v,13,6);
    oval(g,'#82917b',u-1,v-1,11,5);
    line(g,'#b3bb8c',u-9,v-4,u,v-5);
    line(g,'#435f4a',u+4,v-4,u,v,2);
    if (i%2) {
      oval(g,'#31513c',u+5,v+2,5,3);
      rect(g,'#6b9443',u+5,v+1,6);
    }
  }
}

function ice(g:Ctx,x:number,r:()=>number) {
  for(let i=-85;i<85;i++){
    const h=Math.round(Math.sqrt(1-(i/85)**2)*26+Math.sin(i*.1)*3);
    const v=Math.floor(44+Math.sin(i*.03)*8);
    rect(g,'#5b85bb',x+i,v-h,1,2*h);
    rect(g,'#649ac6',x+i,v-h+2,1,2*h-3);
    rect(g,'#90d1ea',x+i,v-h+4,1,h);
    rect(g,'#e1faff',x+i,v+h,1,2);
  }
  for(let i=0;i<42;i++) {
    const u=x+Math.round(r()*110)-55,v=30+(r()*30|0);
    line(g,'#e2ffff65',u,v,u+18,v-6,2);
  }
  for(let i=0;i<7;i++){
    let u=x,v=44;
    for(let k=1;k<=6;k++){
      const a=i/7*2*Math.PI;
      const dx=x+Math.round(Math.cos(a)*11*k+r()*9-4);
      const dy=44+Math.round(Math.sin(a)*4*k+r()*6-3);
      line(g,'#4573ae',u,v,dx,dy,2);
      line(g,'#dcfcff',u,v+2,dx,dy+2);
      if(k===3) line(g,'#dbfafd',dx,dy,dx-8,dy-9);
      u=dx; v=dy;
    }
  }
}

function crossing(g:Ctx,x:number,stage:number) {
  const [ink,shade,edge,lit]=stage===2?steel:brass;
  for(let i=-4;i<=4;i++) {
    const u=x+14*i;
    rect(g,ink,u,2,14,83);
    rect(g,shade,u+1,3,12,81);
    rect(g,edge,u+1,3,1,81);
    for(const v of [10,72]){
      rect(g,ink,u+5,v,5,3);
      rect(g,lit,u+5,v,4);
    }
    for (let v=18;v<68;v+=5) rect(g,'#0c112455',u+3,v,9);
  }
  disk(g,x+7,43,41,stage);
}

// These landmarks are painted before the actual drops, props and pit mouths.
export function inlays(g:Ctx,stage:number) {
  const r=mulberry(9157+stage);
  const len=STAGES[stage].len;
  for(let x=55, i=0;x<len+100;x+=296,i++){
    if(stage===0){
      if(i%3===2) crossing(g,x,0);
      else {
        disk(g,x,43,i%2?34:43,0);
        grate(g,x+36,59,12,true);
      }
      grate(g,x+134,8,13,true);
      for(let j=0;j<52;j++) {
        const u=x+44+(r()*135|0),v=32+(r()*15|0);
        rect(g,'#2d1729ab',u,v,3,2);
        if(j%3===0) rect(g,'#cc5d30',u,v,1,1);
      }
    } else if (stage===1) {
      bog(g,x+12,r);
      for(let j=0;j<65;j++) {
        const u=x+88+(r()*140|0), v=j%2 ? 9 : 75;
        const h=2+(r()*8|0);
        line(g,'#132f2a',u,v,u+2,v-h,2);
        line(g,'#698c42',u,v,u+2,v-h);
        if(j%6===0) rect(g,'#e9b875',u+2,v-h-2,2,3);
      }
    } else if (stage===2){
      if(i%2===0) crossing(g,x,stage);
      else disk(g,x,43,38,stage);
      grate(g,x+100,47,19,false);
      for(let j=0;j<9;j++){
        const u=x+100+j*12;
        line(g,'#25314b',u,32,u+6,35,3);
        line(g,'#ad935e',u,32,u+6,35);
        line(g,'#ad935e',u+6,35,u+2,38);
      }
    } else if (stage===3) {
      ice(g,x+28,r);
      for(let j=0;j<90;j++){
        const u=x+120+(r()*82|0),v=j%2?65+(r()*18|0):6+(r()*12|0);
        oval(g,'#8eacce',u,v,7,3);
        oval(g,'#eefaff',u,v-2,7,3);
        rect(g,'#ffffff',u-2,v-4,6);
      }
    } else {
      disk(g,x,46,43,4);
      for(let j=0;j<6;j++){
        const u=x+77+j*29;
        rect(g,'#1b162b',u,1,24,21); rect(g,'#655070',u+1,2,22,19);
        rect(g,'#3b2b4a',u+2,2,21,17);
        line(g,'#b57854',u+12,3,u+21,10);
        line(g,'#b57854',u+12,3,u+3,10);
        line(g,'#b57854',u+3,10,u+12,17);
        line(g,'#b57854',u+21,10,u+12,17);
        rect(g,'#dd9b57',u+10,9,5,3);
      }
      for(let j=0;j<80;j++){
        const u=x+57+(r()*173|0),v=37+(r()*43|0);
        rect(g,j%4 ? '#b53548' : '#f07444',u,v,2,1);
      }
    }
  }
  if(stage!==1) {
    const lip=['#45222b','','#222442','#5a81ad','#221928','#422634','#17132d','#723c29','#181c35','#46253c'][stage];
    rect(g,lip,-MARGIN,87,len+2*MARGIN,11);
    for(let i=-MARGIN;i<len+MARGIN;i+=25) {
      rect(g,'#11122599',i,87,2,11);
      rect(g,'#ffd99b40',i+2,87,22,2);
      rect(g,'#110e2344',i+2,93,22,3);
    }
  }
}

export function shimmer(g:Ctx,stage:number,cam:number,tick:number) {
  const time=Math.floor(tick/4);
  const near=cam-MARGIN;
  for(let x=55,i=0;x<cam+VIEW_W+130;x+=296,i++){
    if(x+270<near) continue;
    if(STAGES[stage].pits.some(([a,b])=>x+252>a && x-70<b)) continue;
    if(stage===0){
      for (const [u,v] of [[x+134,8],...(i%3===2?[]:[[x+36,59]])]) {
        for(let j=0;j<12;j++){
          const t=(time+j*17+i*4)%19;
          if(t<6) rect(g,'#ffb04b',u+j*6-cam,GROUND_TOP+v+13-(t>>1),1,4/3);
        }
      }
    } else if(stage===1) {
      for(let j=0;j<7;j++){
        const t=(time+j*11)%24;
        const u=x+106+j*15-cam;
        const v=GROUND_TOP+((j%2)?80:5);
        if(t<12) {
          rect(g,'#81ffe68a',u-t,v,3+t,1/3);
          rect(g,'#71bdbd88',u+t,v+1,4,1/3);
        }
      }
    } else if(stage===2) {
      const t=(time+7*i)%50;
      if (t<18) rect(g,'#cbf3ff88',x+104+t*6-cam,GROUND_TOP+48,1,13);
    } else if(stage===3) {
      const t=(time+i*17)%64;
      if(t<38) line(g,'#f0ffff96',x-29-cam+t*3,GROUND_TOP+49,x-cam+t*3,GROUND_TOP+37,2);
    } else if(stage===4) {
      for(let j=0;j<5;j++){
        const u=x+110-cam+j*38;
        const t=(time+j*5)%41;
        if(t<15) rect(g,'#efb26988',u,GROUND_TOP+12,1,1);
      }
    }
  }
}
