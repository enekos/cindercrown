import { VIEW_H, VIEW_W } from '../../../shared/constants.ts';

// One velocity sample per 3x3 block of game pixels. Keep four dyes in the
// same moving fluid so a second cast can push and mix with the first.
export const CELL = 3;
export const W = VIEW_W / CELL, H = VIEW_H / CELL;
const N = W*H;
const grid = () => new Float32Array(N);
const dyes = () => [grid(), grid(), grid(), grid()];
const limit = (v:number) => Math.max(-2.6,Math.min(2.6,v));

export class Flow {
  u = grid();
  v = grid();
  dye = dyes();
  solid = new Uint8Array(N);
  private nextU = grid();
  private nextV = grid();
  private nextDye = dyes();
  private curl = grid();
  private pressure = grid();
  private div = grid();

  reset() {
    this.u.fill(0);
    this.v.fill(0);
    for (const layer of this.dye) layer.fill(0);
    this.solid.fill(0);
    this.pressure.fill(0);
  }

  // Positions, radii and impulses are all supplied in game pixels.
  inject(x:number,y:number,r:number,dx:number,dy:number,mask:number,amount:number,spin=0) {
    x/=CELL; y/=CELL; r/=CELL;
    const left=Math.max(1,Math.floor(x-r)), right=Math.min(W-2,Math.ceil(x+r));
    const top=Math.max(1,Math.floor(y-r)), bottom=Math.min(H-2,Math.ceil(y+r));
    for(let j=top;j<=bottom;j++) for(let i=left;i<=right;i++) {
      const k=j*W+i;
      const a=(i-x)/r,b=(j-y)/r;
      const w=1-a*a-b*b;
      if(w<=0 || this.solid[k]) continue;
      const f=w*w;
      this.u[k]+=f*((dx-b*spin)/CELL-this.u[k]*.32);
      this.v[k]+=f*((dy+a*spin)/CELL-this.v[k]*.32);
      if(!mask) continue;
      for(let n=0;n<4;n++) if(mask & (1<<n)) {
        const d=this.dye[n];
        d[k]=Math.min(1.7,d[k]+f*amount*.76);
      }
    }
  }

  // Moving boundaries displace the surrounding air. Their interiors are
  // excluded from both the pressure solve and transport of colour.
  obstacle(x:number,y:number,rx:number,ry:number,vx:number,vy:number) {
    x/=CELL; y/=CELL; rx/=CELL; ry/=CELL;
    const left=Math.max(1,Math.floor(x-rx-2)), right=Math.min(W-2,Math.ceil(x+rx+2));
    const top=Math.max(1,Math.floor(y-ry-2)), bottom=Math.min(H-2,Math.ceil(y+ry+2));
    for(let j=top;j<=bottom;j++) for(let i=left;i<=right;i++) {
      const k=j*W+i;
      const a=(i-x)/rx, b=(j-y)/ry, d=a*a+b*b;
      if(d<=1) {
        this.solid[k]=1;
        this.u[k]=limit(vx/CELL);
        this.v[k]=limit(vy/CELL);
        for(const channel of this.dye) channel[k]=0;
      } else if(d<2 && !this.solid[k]) {
        const w=(2-d)*.27;
        this.u[k]+=w*(vx/CELL-this.u[k]);
        this.v[k]+=w*(vy/CELL-this.v[k]);
      }
    }
  }

  private project() {
    const {u,v,solid,div,pressure:p,curl}=this;
    // Curl confinement restores small eddies lost to bilinear advection.
    for(let y=1;y<H-1;y++) for(let k=y*W+1,end=k+W-2;k<end;k++) {
      curl[k]=.5*(v[k+1]-v[k-1]-u[k+W]+u[k-W]);
    }
    for(let y=1;y<H-1;y++) for(let k=y*W+1,end=k+W-2;k<end;k++) {
      if(solid[k]) { p[k]=0; continue; }
      const dx=Math.abs(curl[k+1])-Math.abs(curl[k-1]);
      const dy=Math.abs(curl[k+W])-Math.abs(curl[k-W]);
      const force=.51*curl[k]/Math.sqrt(.0001+dx*dx+dy*dy);
      u[k]+=dy*force;
      v[k]-=dx*force;
      // Hot gas rises. Ice mist and dust settle onto the road.
      const ice=this.dye[3][k], heat=this.dye[1][k];
      const steam=Math.min(ice,heat);
      v[k]+=.039*ice+.021*this.dye[0][k]-.126*heat-.024*this.dye[2][k]-.16*steam;
    }
    for(let y=1;y<H-1;y++) for(let k=y*W+1,end=k+W-2;k<end;k++) {
      div[k]=.5*(u[k+1]-u[k-1]+v[k+W]-v[k-W]);
    }
    // Warm-start Gauss-Seidel with pressure from the preceding tick.
    for(let pass=0;pass<4;pass++) {
      for(let y=1;y<H-1;y++) for(let k=y*W+1,end=k+W-2;k<end;k++) {
        if(solid[k]) continue;
        const count=4-solid[k-1]-solid[k+1]-solid[k-W]-solid[k+W];
        p[k]=count ? (p[k-1]+p[k+1]+p[k-W]+p[k+W]-div[k])/count : 0;
      }
    }
    for(let y=1;y<H-1;y++) for(let k=y*W+1,end=k+W-2;k<end;k++) {
      if(solid[k]) continue;
      const right=solid[k+1],left=solid[k-1],up=solid[k-W],down=solid[k+W];
      const dx=(right ? p[k] : p[k+1])-(left?p[k]:p[k-1]);
      const dy=(down ? p[k] : p[k+W])-(up?p[k]:p[k-W]);
      u[k]=limit(u[k]-.5*dx);
      v[k]=limit(v[k]-.5*dy);
      if(right && u[k]>u[k+1]) u[k]=u[k+1];
      if(left && u[k]<u[k-1]) u[k]=u[k-1];
      if(down && v[k]>v[k+W]) v[k]=v[k+W];
      if(up && v[k]<v[k-W]) v[k]=v[k-W];
    }
  }

  step(scrollX=0,scrollY=0) {
    this.project();
    const {solid,u,v,nextU,nextV,dye,nextDye}=this;
    for(let y=1;y<H-1;y++) for(let x=1,k=y*W+1;x<W-1;x++,k++) {
      if(solid[k]) {
        nextU[k]=u[k]; nextV[k]=v[k];
        for(let n=0;n<4;n++) nextDye[n][k]=0;
        continue;
      }
      // Trace a pixel backwards in the projected velocity field. Check
      // the midpoint too so fast-moving jets cannot tunnel through a post.
      let a=Math.max(0,Math.min(W-1.01,x-u[k]-scrollX/CELL));
      let b=Math.max(0,Math.min(H-1.01,y-v[k]-scrollY/CELL));
      if(solid[Math.round((b+y)*.5)*W+Math.round((a+x)*.5)] || solid[Math.round(b)*W+Math.round(a)]) {
        a=x; b=y;
      }
      const i=Math.floor(a), j=Math.floor(b), q=i+j*W;
      const f=a-i,g=b-j;
      const nw=(1-f)*(1-g),ne=f*(1-g),sw=(1-f)*g,se=f*g;
      nextU[k]=.963*(u[q]*nw+u[q+1]*ne+u[q+W]*sw+u[q+W+1]*se);
      nextV[k]=.963*(v[q]*nw+v[q+1]*ne+v[q+W]*sw+v[q+W+1]*se);
      for(let n=0;n<4;n++) {
        const d=dye[n];
        const value=d[q]*nw+d[q+1]*ne+d[q+W]*sw+d[q+W+1]*se;
        nextDye[n][k]=Math.max(0,value*.938-.004);
      }
    }
    this.u=nextU; this.v=nextV; this.nextU=u; this.nextV=v;
    this.dye=nextDye; this.nextDye=dye;
  }
}
