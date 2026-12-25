import * as C from '../shared/constants.ts';
import { isFoe, isMount } from '../shared/simulation.ts';
import type { Actor, Item, State } from '../shared/types.ts';
import { castSeed, FlowArt, SpellFlow } from '@cindercrown/sprites';
import { makeCanvas } from '@cindercrown/sprites/pixels';
import type { RoadCamera } from './camera.ts';
import type { View } from './renderer.ts';

export function spiritX(it:Item,lens:RoadCamera,cam:number) {
  return Math.round(Math.max(86, Math.min(C.VIEW_W-86,lens.x(it.x-cam,it.y))));
}

// Both the bright bolt and the ionised trail have to touch the same targets.
export function lightning(s:State,it:Item,lens:RoadCamera,cam:number,
  emit:(x:number,y:number,u:number,v:number)=>void) {
  const age=C.SPELL_TICKS[it.a]-it.t;
  const core=it.a&7,chain=core===6;
  if(core!==4 && !chain) return;
  if(age<10 || (!chain && age>=46) || (age-10)%(chain?20:15)>=6) return;
  let x=spiritX(it,lens,cam),y=lens.horizon-32,hit=false;
  for(const a of s.actors) {
    if(!(it.c===0 ? isFoe(a.kind) : a.kind===C.K_HERO) || !a.flash) continue;
    const u=lens.x(a.x-cam,a.y),v=lens.y(a.y)-a.z-20;
    emit(x,y,u,v);
    hit=true;
    if(chain) { x=u;y=v; }
  }
  if(!hit) emit(x,y,lens.x(it.x-cam,it.y),lens.y(it.y));
}

function projectile(a:number) {
  return a===C.PR_FEATHER ? C.EL_FLAME : a===C.PR_SPARK ? C.EL_STORM : a===C.PR_ICICLE ? C.EL_FROST : 0;
}
function source(it:Item) {
  return it.kind===C.IT_RITUAL || it.kind===C.IT_SPELL || it.kind===C.IT_MAGMA || it.kind===C.IT_ARC ||
    (it.kind===C.IT_PROJ && projectile(it.a));
}
function aura(a:Actor) {
  return a.burn || a.frz || a.st===C.ST_CHARGE || a.st===C.ST_RELEASE;
}

export class Magic {
  private flow=new SpellFlow();
  private art=new FlowArt();
  private layer=makeCanvas(C.VIEW_W,C.VIEW_H)[1];
  private image=new ImageData(this.art.pixels,C.VIEW_W,C.VIEW_H);
  private lastTick=-1;
  private stage=-1;
  private cam=0;
  private horizon=0;
  private remaining=0;

  reset() {
    this.flow.reset();
    this.art.clear();
    this.remaining=0;
    this.lastTick=-1;
  }

  update(view:View,lens:RoadCamera,cam:number) {
    const s=view.state;
    if(this.stage!==s.stage) this.reset();
    this.stage=s.stage;
    const diff=s.tick-this.lastTick;
    if(s.phase===C.PH_WIPE || s.phase===C.PH_BOON || s.phase===C.PH_END) {
      this.lastTick=s.tick;
      return;
    }
    if(diff>15 || diff< -12) this.reset();
    if(this.lastTick>=0 && diff<=0) return;
    const elapsed=this.lastTick<0 ? 1 : diff;
    this.lastTick=s.tick;
    const emitting=s.items.some(source) || s.actors.some(aura);
    if(!emitting && !this.remaining) return;
    const steps=Math.min(2,elapsed);
    // Keep the wake attached to the street as the camera scrolls. Spread
    // motion across a bounded number of steps after dropped frames.
    const dx=this.remaining ? (this.cam-cam)*lens.width(C.DEPTH/2)/steps : 0;
    const dy=this.remaining ? (lens.horizon-this.horizon)/steps : 0;
    this.horizon=lens.horizon;
    this.cam=cam;
    this.remaining=emitting ? 72 : Math.max(0,this.remaining-elapsed);
    if(!this.remaining) { this.reset(); return; }
    for(let i=steps-1;i>=0;i--) {
      this.flow.air.solid.fill(0);
      for(const a of s.actors) this.body(a,view,lens,cam);
      for(const it of s.items) this.emit(it,s,lens,cam,i);
      // Cool air sinks into broken spans. The foundry vents lift it.
      for(const [l,r,top,bottom] of C.STAGES[s.stage].pits) {
        const lane=(top+bottom)/2;
        const x=lens.x((l+r)/2-cam,lane);
        if(x< -64 || x>C.VIEW_W+64) continue;
        this.flow.air.inject(x,lens.y(lane),48,0,s.stage===4 ? -3 : 2,0,0,2);
      }
      this.flow.air.step(dx,dy);
      this.flow.motes.step(this.flow.air,dx,dy);
    }
    this.art.raster(this.flow.air);
    this.layer.putImageData(this.image,0,0);
  }

  // Ellipses in projected sprite space let air pass above short props and
  // under airborne fighters. Include prediction offsets used for drawing.
  private body(a:Actor,view:View,lens:RoadCamera,cam:number) {
    if(a.rider || a.st===C.ST_FALL || (a.st===C.ST_DEAD && a.t>30)) return;
    const off=view.offsets.get(a.id);
    const lane=a.y+(off?.y??0);
    const x=lens.x(a.x+(off?.x??0)-cam,lane),y=lens.y(lane)-a.z-(off?.z??0);
    if(x< -80 || x>C.VIEW_W+80) return;
    const scale=lens.height(lane), {air,motes}=this.flow;
    const vx=a.vx*lens.width(lane),vy=a.vy-a.vz;
    const prop=a.kind===C.K_PROP;
    if(prop) {
      if(!a.hp || a.sub===C.PROP_SPIKES || a.sub===C.PROP_VENT || a.sub===C.PROP_BLOOM) return;
      const vehicle=a.sub===C.PROP_PAYROLL || a.sub===C.PROP_MORTAR;
      const large=a.sub===C.PROP_CAGE || a.sub===C.PROP_BARRIER || a.sub===C.PROP_CANNON;
      const r=scale*(vehicle ? 23 : large ? 17 : 10);
      const h=scale*(vehicle || a.sub===C.PROP_CAGE || a.sub===C.PROP_PYLON ? 16 : 10);
      air.obstacle(x,y-h,r,h,vx,vy);
      this.flow.contact(x,y-h,r,vx,vy,view.state.tick+a.id);
      return;
    }
    const beast=isMount(a.kind) || a.mount;
    const low=a.st===C.ST_ROLL || a.st===C.ST_DOWN || a.kind===C.K_CRAB || a.kind===C.K_WISP;
    const radius=beast ? 21 : a.kind===C.K_BOSS ? 16 : 10;
    const h=(low ? 9 : beast ? 14 : a.kind===C.K_BOSS ? 26 : 20)*scale;
    air.obstacle(x,y-h,radius*scale,h,vx,vy);
    this.flow.contact(x,y-h,radius*scale,vx,vy,view.state.tick+a.id);
    if(a.mount) air.obstacle(x,y-38*scale,10*scale,16*scale,vx,vy);
    if(a.burn || a.frz) {
      const mask=a.frz ? 8 : 2;
      for(const dir of [-1,1]) {
        const u=x+dir*radius*scale;
        air.inject(u,y-h,11,vx,a.frz ? 1 : -2.5,mask,.32,dir*2.7);
        if((view.state.tick+a.id)%4===0) motes.spray(u,y-h,mask,2,2,vx,a.frz ? 1 : -2,y);
      }
    }
    if(a.st===C.ST_CHARGE) {
      const u=x+a.face*19*scale;
      air.inject(u,y-h,19,-a.face,-1,1<<a.sub,.4*Math.min(1,a.t/C.CHARGE_TICKS),6*a.face);
    } else if(a.st===C.ST_RELEASE) {
      const move=C.CHARGED[a.sub];
      const reach=move.reach*lens.width(lane);
      for(let d=-move.back;d<reach;d+=12) {
        const age=a.t-Math.round(Math.abs(d)/28);
        if(age<0 || age>9) continue;
        air.inject(x+a.face*d,y-h*.72,15,a.face*3,-2,1<<a.sub,.65,5*Math.sin(d));
      }
    } else if(a.st===C.ST_ATTACK || a.st===C.ST_TACKLE) {
      air.inject(x+a.face*19,y-h,21,a.face*3,-1,0,0,a.face*4);
    }
  }

  private emit(it:Item,s:State,lens:RoadCamera,cam:number,lag:number) {
    const fx=this.flow;
    const x=lens.x(it.x-cam,it.y),y=lens.y(it.y),scale=lens.width(it.y);
    switch(it.kind) {
      case C.IT_RITUAL:
        fx.invitation(x,y,C.RITUAL_RADIUS*scale,it.a,C.RITUAL_TICKS-it.t-lag,castSeed(s.route,it.id));
        break;
      case C.IT_SPELL: {
        const age=Math.max(0,C.SPELL_TICKS[it.a]-it.t-lag);
        if(it.a>=C.OAK_WARD) fx.quick(it.a,age,x,y,scale,it.vx,castSeed(s.route,it.id));
        else {
          fx.ritual(it.a,age,it.t,x,y,spiritX(it,lens,cam),lens.horizon,it.b,castSeed(s.route,it.id));
          lightning(s,it,lens,cam,(a,b,c,d)=>fx.arc(a,b,c,d,it.a,age));
        }
        break;
      }
      case C.IT_ARC:
        fx.arc(x,y-it.z-19,lens.x(it.vx-cam,it.vz),lens.y(it.vz)-it.b-19,4,s.tick);
        break;
      case C.IT_MAGMA:
        fx.air.inject(x,y-5,22,Math.sin(s.tick*.12+it.id),-1.6,it.a?11:3,.37,4);
        break;
      case C.IT_PROJ:
        fx.air.inject(x,y-it.z,10,it.vx*.6,-it.vz,projectile(it.a),.64,4);
        break;
      case C.IT_FLASK: case C.IT_BREAD: case C.IT_RUNE: case C.IT_WEAPON: case C.IT_SHARD:
        fx.air.obstacle(x,y-it.z-5,5,5,it.vx,-it.vz);
        break;
    }
  }

  light(x:number,y:number) {
    return this.remaining ? this.art.light(x,y) : undefined;
  }

  draw(g:CanvasRenderingContext2D,still:boolean) {
    if(!this.remaining) return;
    g.save();
    if(still) g.globalAlpha=.48;
    else this.art.reflect(g,this.layer.canvas,this.horizon,this.lastTick);
    g.drawImage(this.layer.canvas,0,0);
    if(!still) this.flow.motes.draw(g);
    g.restore();
  }
}
