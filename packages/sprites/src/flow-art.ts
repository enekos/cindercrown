import { VIEW_W, VIEW_H } from '../../../shared/constants.ts';
import { CELL, Flow, W, H } from './flow.ts';

// Explicit pixel ramps, including secondary colours for all eleven fusions.
// A cool transparent skirt, bands of saturated colour and a hot pale seam.
const ramps=[
  '',
  '38253f 694236 a66b35 cd9e49 c0d850 e8f781 fffacf',
  '561240 991739 e03023 ff641d ffad22 ffe569 ffffd9',
  '491230 831326 c23718 ff7612 ffbb25 ffe386 fffbe8',
  '261056 4520a3 7445ee b06aff bea4ff 84edff ffffff',
  '251240 411961 733491 bb65e0 e1a3ff ffd5ff fffdfa',
  '51115e 992580 dc35bd ff71c2 fda4ed c0d8ff ffffff',
  '3c1736 823752 d6506b ff8360 ffae4a ffe892 fffff2',
  '132957 2050a0 217ad2 3eb7ed 6be6ff baffff ffffff',
  '183258 365192 5b7caa 69c5df 9feff3 cfffff ffffff',
  '46304e 664878 8c87ba a5ccea cbe8f9 fceadd fffef9',
  '242252 403a92 806dc9 b29af1 ffc5cd ffe2cc ffffff',
  '242360 303dae 586aff 8697ff 92daff b8fffa ffffff',
  '182147 293366 534caa 7b84db 99d1ff c4f6fd ffffff',
  '0e365e 1b4586 207e99 25cdae 60f7cc baffec ffffff',
  '582060 8f506a d67d60 ffaf66 ffe690 fff9ce ffffff',
].map(s=>s.split(' ').map(rgb=>Number.parseInt(rgb,16)));
const colors=ramps.map(row=>row.map(c=>'#'+c.toString(16).padStart(6,'0')));
const alpha=[38,77,145,192,218,237,250];

export class FlowArt {
  readonly pixels = new Uint8ClampedArray(VIEW_W*VIEW_H*4);
  readonly kind = new Uint8Array(W*H);
  readonly density = new Float32Array(W*H);

  clear() {
    this.pixels.fill(0);
    this.kind.fill(0);
    this.density.fill(0);
  }

  // Reconstruct density at native resolution. Dither only near a colour
  // boundary, using the local change in density to catch thin bright edges.
  raster(flow:Flow) {
    const {density,kind,pixels}=this;
    const [earth,fire,storm,ice]=flow.dye;
    for(let i=0;i<density.length;i++) {
      const m=Math.max(earth[i],fire[i],storm[i],ice[i]);
      const cut=m*.34;
      density[i]=m;
      kind[i]=(earth[i]>cut?1:0)|(fire[i]>cut?2:0)|(storm[i]>cut?4:0)|(ice[i]>cut?8:0);
    }
    pixels.fill(0);
    for(let y=0;y<H-1;y++) for(let x=0,i=y*W;x<W-1;x++,i++) {
      const a=density[i], b=density[i+1], c=density[i+W], d=density[i+W+1];
      const peak=Math.max(a,b,c,d);
      if(peak<.023) continue;
      const mix=kind[peak===a ? i : peak===b ? i+1 : peak===c ? i+W : i+W+1];
      const ramp=ramps[mix];
      const edge=Math.min(.28,Math.abs(b-a)*.4+Math.abs(d-b)*.38);
      const curl=flow.v[i+1]-flow.v[i]-flow.u[i+W]+flow.u[i];
      const shear=Math.min(.22,Math.abs(curl)*.22);
      for(let j=0;j<CELL;j++) {
        const yy=y*CELL+j;
        const left=a+(c-a)*j/CELL;
        const inc=(b+(d-b)*j/CELL-left)/CELL;
        for(let l=0,q=(yy*VIEW_W+x*CELL)*4;l<CELL;l++,q+=4) {
          const value=left+l*inc;
          if(value<.023) continue;
          const hot=value+edge+shear+(((x+l+yy)&1) ? .017 : -.017);
          const level=hot<.13 ? 0 : hot<.28 ? 1 : hot<.51 ? 2 : hot<.81 ? 3 :
            hot<1.17 ? 4 : hot<1.57 ? 5 : 6;
          const rgb=ramp[level];
          pixels[q]=rgb>>16;
          pixels[q+1]=(rgb>>8)&255;
          pixels[q+2]=rgb&255;
          pixels[q+3]=alpha[level]*Math.min(1,value*6);
        }
      }
    }
  }

  // A thin, broken reflection on the road. Rows nearer the front of the
  // screen pick up colour from higher in the plume.
  reflect(g:CanvasRenderingContext2D,layer:HTMLCanvasElement,horizon:number,tick:number) {
    g.save();
    g.globalCompositeOperation='lighter';
    for(let i=0;i<42;i++) {
      const row=horizon+10+2*i;
      const wobble=Math.round(3*Math.sin(tick*.09+i*1.35));
      g.globalAlpha=.18*(1-i/55);
      g.drawImage(layer,0,horizon+42-i*2,VIEW_W,2,wobble,row,VIEW_W,1);
    }
    g.restore();
  }

  // Sample the brightest surrounding fringe, even when the centre of a
  // sprite is a solid cell containing no dye.
  light(x:number,y:number) {
    let bright=0,dx=0,dy=0,mask=0;
    for(let j=-2;j<=2;j++) for(let i=-2;i<=2;i++) {
      const u=Math.round((x+i*10)/CELL),v=Math.round((y+j*10)/CELL);
      if(u<0 || u>=W || v<0 || v>=H) continue;
      const k=v*W+u;
      const energy=this.density[k]/(1+.16*(i*i+j*j));
      if(energy>bright) {bright=energy;dx=i;dy=j;mask=this.kind[k];}
    }
    if(bright<.045) return;
    return {color:colors[mask][4],alpha:Math.min(.94,bright*1.6),x:Math.sign(dx),y:Math.sign(dy)};
  }
}

// Small tracers sample the larger velocity field with different inertia.
// Fixed storage bounds work even when several players cast simultaneously.
const CAP=960;
export class Tracers {
  private cursor=0;
  private x=new Float32Array(CAP);
  private y=new Float32Array(CAP);
  private vx=new Float32Array(CAP);
  private vy=new Float32Array(CAP);
  private floor=new Float32Array(CAP);
  private mask=new Uint8Array(CAP);
  private left=new Uint8Array(CAP);
  private seed=1;

  reset() {
    this.cursor=0;
    this.left.fill(0);
    this.seed=1;
  }
  random() {
    this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;
    return this.seed/4294967296;
  }

  spray(x:number,y:number,mask:number,count:number,spread:number,vx:number,vy:number,floor=VIEW_H) {
    for(let j=0;j<count;j++) {
      const i=this.cursor;
      this.cursor=(i+1)%CAP;
      this.x[i]=x;
      this.y[i]=y;
      this.vx[i]=vx+spread*(this.random()-.5);
      this.vy[i]=vy+spread*(this.random()-.5);
      this.mask[i]=mask;
      this.floor[i]=floor;
      this.left[i]=13+Math.floor(this.random()*29);
    }
  }

  step(flow:Flow,scrollX:number,scrollY:number) {
    for(let i=0;i<CAP;i++) {
      if(!this.left[i]) continue;
      const x=this.x[i]+scrollX, y=this.y[i]+scrollY;
      if(x<1 || x>VIEW_W-4 || y<1 || y>VIEW_H-4) {this.left[i]=0;continue;}
      this.left[i]--;
      const k=Math.round(x/CELL)+Math.round(y/CELL)*W;
      const mask=this.mask[i];
      const heavy=(mask&1) && i%3===0;
      const drag=heavy ? .037 : .18;
      let u=this.vx[i]*(1-drag)+flow.u[k]*CELL*drag;
      let v=this.vy[i]*(1-drag)+flow.v[k]*CELL*drag+(heavy ? .38 : mask&2 ? -.12 : mask&8 ? .14 : .015);
      const tx=Math.round((x+u)/CELL), ty=Math.round((y+v)/CELL);
      if(flow.solid[tx+ty*W] && !flow.solid[k]) {
        if(flow.solid[tx+Math.round(y/CELL)*W]) u*=-.65;
        else v*=-.55;
      }
      this.floor[i]+=scrollY;
      if(v>0 && y+v>this.floor[i]) {
        v*=-.43;
        u*=.75;
        this.left[i]=Math.min(this.left[i],10);
      }
      this.vx[i]=u; this.vy[i]=v;
      this.x[i]=x+u; this.y[i]=y+v;
    }
  }

  draw(g:CanvasRenderingContext2D) {
    for(let i=0;i<CAP;i++) {
      const t=this.left[i];
      if(!t) continue;
      const x=Math.round(this.x[i]), y=Math.round(this.y[i]);
      const mask=this.mask[i], ramp=colors[mask];
      const rock=(mask&1) && i%3===0;
      const size=rock && t>7 ? 2+i%2 : 1;
      const n=rock ? 1 : Math.min(7,Math.floor(Math.abs(this.vx[i])+Math.abs(this.vy[i])));
      g.fillStyle=ramp[t<6?2:rock?2:5];
      for(let j=1;j<=n;j++) {
        g.fillRect(x-Math.round(this.vx[i]*j/n),y-Math.round(this.vy[i]*j/n),size,size);
      }
      g.fillStyle=ramp[t<6?3:rock?4:6];
      g.fillRect(x,y,size,1);
      if(!rock && (t+i)%29===0) {
        g.fillRect(x-1,y,3,1);
        g.fillRect(x,y-1,1,3);
      }
    }
  }
}
