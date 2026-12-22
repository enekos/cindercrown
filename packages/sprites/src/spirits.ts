import { decoration } from './parts.ts';
import { RITUAL_IMPACT } from '../../../shared/constants.ts';
import { INK, pixels, rect, line, oval, type Ctx } from './pixels.ts';

// Faces are drawn at half the size of the apparition. Separate fists,
// feathers, antlers and jaw pieces move around the centre of the mask.
const ink={k:INK,d:'#28213d',v:'#264751',m:'#52746e',s:'#99c386',a:'#bdfc72',
  g:'#e78d35',G:'#ffcb4f',h:'#fff69a',w:'#fffdec'};
const fire={...ink,d:'#740e47',v:'#ae153d',m:'#ec3225',s:'#ff6d13',a:'#ffb822'};
const ice={...ink,d:'#222058',v:'#3848a1',m:'#537cef',s:'#63c8fa',a:'#9cffff',
  g:'#8ba1ff',G:'#cffbfd',h:'#edffff'};
const storm={...ice,v:'#592093',m:'#835ee6',s:'#be99ff',g:'#eb79ff',G:'#fff490'};

const granite=`
  ..gg.......G.......gg
  .gGg...v..GhG..v...gGg
  .ghgg.vmv.GwG.vmv.ggGg
  .kgGGgmsvGhwhGvsmgGGgk
  ..kgGGGmvGhhGvmGGGGgk
  ...kmmsmggGGggmsmmkk
  ..kvsvvmmGGGGmmvvvsvk
  .ksmmvvsGGhhGGsvvmmsk
  .kvmvvvvgGwwGgvvvvmvk
  .kgGGGmmmgGGgmmmGGGgk
  ..kgddGGmvggvmGGddgk
  ..kvkaahGvmmvGhaakvk
  ..kmvkkwkdssdkwkkvmk
  ..kssmvvvmsamvvvmssk
  ..kvsmssmmvvmmssmsvk
  ...kvsvkdGGGGdkvsvk
  ...kvvkgskddksgkvvk
  ....kkgGmmssmmGgkk
  ......kGmvaavmGk
  .......kvvssvvk
  ........kkkkkk`;
const fist=`
  ...kkk.kkk
  .kkmmskmssk
  kmmvssvmsmvkk
  kmvvmvvmvvvmk
  kvvvvddvdvvmk
  kgGGGggggGGgk
  kgggGhhGGgggk
  kvmmggGggmmvk
  kssmmvvmmsvvk
  kvmkkmmkkvmvk
  .kk.kvvk.kkk`;
const bird=`
  ....h.......G
  ....Gh....GG....h
  .G...Ghh.GhG..Gh
  .gGg.mwhhhGGmGhG
  ..GhhmmhwhhmhGg
  .ssGhhmGwhGmhGss
  ..mmGGGghgGGGmm
  ...vmGhhGhhGmv
  .gGgmkGhhhGkmgGg
  ..vmvkawGwakvmv
  ...vmkkGhGkkmv
  ....vmmGhGmmv
  ...msssgGgsssm
  ..msgGhggghGgsm
  .mmGhhGGgGGhhGmm
  .mgGGghhhhgGGgm
  ..mgGggwwggGgm
  ...vmsghhgsmv
  .....vmGGmv
  ......vggv`;
const wyrm=`
  G.................G
  gG.....s...s.....Gg
  .gG....as.sa....Gg
  .vgG...sawas...Ggv
  ..mgG.mmgGgmm.Ggm
  h.mmgGmmGhGmmGgmm.h
  .hmvsGsmGhGmsGsvmh
  ..asvmssgGgssmvsa
  .mssGggmmammggGssm
  ..mvkaGGmwmGGakvm
  ..asmkwkssskwkmsa
  .msvvmvmsasmvmvvsm
  .mvk.vmgGgGgmv.kvm
  ..vk.kavkkvva.kv
  ......kvvvvk
  .....kwhhhhwk
  ......kddddk`;
const jaw=pixels(storm,`
  .w.......w
  .h.mssss.h
  .amsmvvmsa
  ..vmaaaamv
  ...vmssmv
  ....mssm`);
const stag=`
  ..s.....h.....s
  ..as...hwh...sa
  ..ass.mhwhm.ssa
  ...asmgGhGgmsa
  a..mmshGwGhsmm..a
  aammsmmGhGmmsmmaa
  .vsammmawammmasv
  ..vvskaGwGaksvv
  ...vskkwawkksv
  ....vaaswsaav
  .....vmswsmv
  .....vmswsmv
  ......vawav
  ......kmmmk
  ......vkkkv
  .......vmv`;
const giant=[ink,fire,ice].map(p=>({head:pixels(p,granite),hand:pixels(p,fist)}));
const phoenix=[fire,ice].map(p=>pixels(p,bird));
const dragon=pixels(storm,wyrm);
const hart=pixels(ice,stag);

function stamp(g:Ctx,part:HTMLCanvasElement,x:number,y:number) {
  g.drawImage(part,Math.round(x)-part.width,Math.round(y)-part.height,part.width*2,part.height*2);
}

// Each primary flaps a little later than the feather above it.
export function wings(g:Ctx,t:number,span:number,blue:boolean) {
  const p=blue ? ice : fire;
  const beat=Math.sin(t*.23);
  for(const sign of [-1,1]) {
    const elbow=Math.round(span*.48)*sign;
    const arch=Math.round(beat*span*.23)-9;
    for(let i=8;i>=0;i--) {
      const x=Math.round(span*(1-i*.079))*sign;
      const y=Math.round(span*(Math.sin(t*.23-i*.08)*.43-.34+i*.113));
      const u=Math.round(elbow*(1-i*.085)),v=Math.round(arch*(1-i*.09)+i*.9);
      line(g,p.v,u-2,v,x,y,5);
      line(g,i%2 ? p.m : p.s,u-1,v-1,x,y-2,4);
      line(g,p.G,u,v,x,y-2,2);
      line(g,p.h,u,v,(x+u)/2,(y+v)/2);
      if ((t+i*3)%8<3) rect(g,p.w,x+sign*3,y-2,2,2);
    }
    line(g,p.s,0,1,elbow,arch,7);
    line(g,p.G,0,1,elbow,arch,4);
    line(g,p.w,0,1,elbow,arch,2);
  }
}

function antlers(g:Ctx,t:number,reach:number) {
  for(const side of [-1,1]) {
    let x=side*6,y=-8;
    for(let i=1;i<=5;i++) {
      const u=side*(6+i*7),v=-9-Math.round(i*i*.95*reach);
      line(g,ice.m,x-1,y,u-1,v,4);
      line(g,ice.a,x,y,u,v,2);
      const h=Math.round((10+(i%3)*6)*reach);
      line(g,ice.s,u,v,u+side*4,v-h,3);
      line(g,ice.w,u,v,u+side*4,v-h);
      if ((t+3*i)%9<4) rect(g,ice.w,u+side*4-1,v-h-1,4,3);
      x=u;y=v;
    }
  }
}

function eye(g:Ctx,t:number,open:number,frost:boolean) {
  const p=frost ? ice : fire;
  const r=Math.round(23+4*Math.sin(t*.12));
  for (let i=0;i<20;i++) {
    const a=t*.017+Math.PI*i/10;
    const h=r+(i%2 ? 10 : 24)+Math.sin(i+t*.1)*4;
    line(g,p.m,r*Math.cos(a)-1,r*Math.sin(a)-1,h*Math.cos(a),h*Math.sin(a),3);
    line(g,p.h,r*Math.cos(a),r*Math.sin(a),h*Math.cos(a),h*Math.sin(a));
  }
  const h=r*(.33+.67*open);
  if (decoration(g,frost?'iceEye':'eye',-r,-h,2*r,2*h)) return;
  oval(g,p.h,0,0,r+2,r+2);
  oval(g,INK,0,0,r,r);
  for(let i=-21;i<=21;i++) {
    const h=Math.round(open*(1-i*i/441)*10);
    rect(g,p.G,i,-h,1,h*2+1);
    if(h>2) rect(g,p.w,i,1-h,1,2*h-2);
  }
  const u=Math.round(6*Math.sin(t*.05));
  oval(g,p.m,u,0,7,Math.round(9*open));
  oval(g,INK,u,0,3,Math.round(10*open));
  if(open>.4) rect(g,p.w,u-4,-4,4,3);
}

// Render behind the actors, above the horizon. Fusions retain both
// silhouettes and borrow the frost palette when the fourth seal is present.
export function spirit(g:Ctx,mask:number,t:number,left:number) {
  const core=mask&7, frost=!!(mask&8);
  const rise=Math.min(1,(t+2)/8,left/10);
  const impact=RITUAL_IMPACT[core];
  const pulse=Math.max(0,1-Math.abs(t-impact)/9);
  const sway=3*Math.sin(t*.15);
  const fist=frost?'iceFist':core===3?'fireFist':'fist';
  g.save();
  g.globalAlpha*=rise;
  g.translate(0,(1-rise)*24+sway);
  if (core===7 || core===5) {
    for(let i=0;i<3;i++) {
      const a=i*2.094-t*.055;
      const x=Math.round(Math.cos(a)*53),y=Math.round(Math.sin(a)*24);
      line(g,'#9055c6',0,0,x,y,2);
      if (!decoration(g,fist,x-10,y-12,20,24)) stamp(g,giant[frost?2:0].hand,x,y);
    }
    if(core===7) wings(g,t,88,frost);
    eye(g,t,Math.min(1,rise*2,left/24),frost || core===5);
  } else if (core&1) {
    const art=giant[frost?2:core===3?1:0];
    const punch=Math.round(36*pulse*pulse);
    if(frost) antlers(g,t,rise);
    for(const sign of [-1,1]) {
      const x=sign*(34+Math.round(10*pulse));
      line(g,'#353444',sign*10,8,x,6+punch,9);
      const y=3+punch-sign*sway;
      const size=12+4*pulse;
      g.save();
      g.translate(x,y);
      g.scale(-sign,1);
      if (!decoration(g,fist,-size,-1.2*size,2*size,2.4*size)) stamp(g,art.hand,0,0);
      g.restore();
    }
    if (!decoration(g,frost?'frost':core===3?'magma':'giant',-25,-32+pulse*8,50,64)) stamp(g,art.head,0,pulse*8);
  } else if(core&4) {
    for(let i=32;i>=0;i--) {
      const x=Math.round(i*2.2*Math.sin(t*.056+i*.12));
      const y=Math.round(18*Math.cos(t*.1+i*.19)+i*.9)-10;
      const r=10-(i>>2);
      oval(g,storm.v,x,y,r+1,r+1);
      oval(g,i%3 ? storm.m : storm.G,x,y-1,r,r);
      rect(g,storm.a,x-1,y-r,4,2);
    }
    if(core&2) wings(g,t,76,frost);
    if(frost) antlers(g,t,rise);
    const roar=Math.abs(Math.sin(t*.21));
    if (!decoration(g,'dragon',-32,-36,64,55+7*roar)) {
      stamp(g,dragon,0,-6);
      stamp(g,jaw,0,11+8*roar);
    }
  } else if (core&2) {
    wings(g,t,78,frost);
    if (!decoration(g,frost?'frostbird':'phoenix',-24,-24,48,57)) stamp(g,phoenix[Number(frost)],0,5);
  } else {
    if (!decoration(g,'stag',-32,-39,64,70)) {
      antlers(g,t,rise);
      stamp(g,hart,0,0);
    }
  }
  g.restore();
}
