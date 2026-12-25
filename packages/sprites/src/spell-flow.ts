import * as C from '../../../shared/constants.ts';
import { CELL, W, H, Flow } from './flow.ts';
import { Tracers } from './flow-art.ts';
import { birdHeight, fissuresFor, kiteHeight, meteor, phaseOf, spinOf, turn } from './casting.ts';

const tau=Math.PI*2;
const {sin,cos}=Math;

export function spikeHeight(age:number,height:number,frost:boolean) {
  const phase=Math.min(1,Math.max(0,age/(frost ? 28 : 23)));
  return Math.round(height*sin(Math.PI*phase));
}

// Spell sources are expressed in projected playfield pixels. Each call adds
// momentum and dye to the same field, never drawing a finished plume.
export class SpellFlow {
  air=new Flow();
  motes=new Tracers();

  reset() {
    this.air.reset();
    this.motes.reset();
  }

  arc(x:number,y:number,u:number,v:number,mask:number,t:number) {
    const n=Math.max(1,Math.ceil(Math.hypot(u-x,v-y)/6));
    for(let i=0;i<=n;i++) {
      const w=sin(i*7.7+t*.85);
      this.air.inject(x+(u-x)*i/n,y+(v-y)*i/n,6+w,2*w,-1,mask,.32,5*w);
    }
    this.air.inject(u,v,24,0,-2,mask,.67,6*sin(t));
    this.motes.spray(u,v,mask,7,9,0,-1);
  }

  invitation(x:number,y:number,r:number,mask:number,t:number,seed=0) {
    const charge=t/C.RITUAL_TICKS;
    for(let n=0;n<4;n++) {
      const bit=1<<n;
      if(!(mask&bit)) continue;
      for(let j=0;j<3;j++) {
        const a=turn(seed,t,.054)+j*tau/3+n*1.57;
        const u=x+r*cos(a), v=y+r*.46*sin(a);
        this.air.inject(u,v,9+4*charge,-sin(a)*2,-1.3+cos(a),bit,.18+charge*.19,2.1);
        if((t+j)%3===0) this.motes.spray(u,v,bit,1,1.3,-sin(a)*2,-2.8);
        if(charge>.66) {
          const h=(charge-.66)*160;
          this.air.inject(x+(r-h*.47)*cos(a+1),y-h-8,11,-sin(a+1)*3,-3.1,bit,.39,3);
        }
      }
    }
  }

  // Only react where a material is actually touching the air. Flecks
  // shear off moving surfaces and hot/cold mixtures flash to vapour.
  contact(x:number,y:number,r:number,vx:number,vy:number,tick:number) {
    const a=tick*2.4;
    const nx=cos(a),ny=sin(a);
    const u=x+nx*(r+3),v=y+ny*(r+3);
    const i=Math.round(u/CELL),j=Math.round(v/CELL);
    if(i<1 || j<1 || i>=W-1 || j>=H-1) return;
    const k=j*W+i;
    let mask=0;
    for(let n=0;n<4;n++) if(this.air.dye[n][k]>.14) mask|=1<<n;
    if(!mask) return;
    const speed=Math.min(5,Math.abs(vx)+Math.abs(vy)+1);
    this.air.inject(u,v,8,nx*speed,ny*speed,0,0,(nx<0?-1:1)*4);
    this.motes.spray(u,v,mask,2,2.4,vx*.5+nx*1.8,vy*.5+ny*1.8);
  }

  // An expanding rim kicks loose stones and sprays luminous fragments.
  pulse(x:number,y:number,mask:number,r:number,age:number,force:number) {
    if(age<0 || age>13) return;
    const radius=7+r*Math.sqrt((age+1)/14);
    for(let i=0;i<24;i++) {
      const a=i*tau/24;
      const u=x+cos(a)*radius,v=y+sin(a)*radius*.44;
      this.air.inject(u,v,13,cos(a)*force,sin(a)*force*.48-1,mask,.24*(1-age/16),sin(i*7)*4);
      if(age%4===0) this.motes.spray(u,v,mask,2,4,cos(a)*force*.7,-2+sin(a),v+5);
    }
  }

  ritual(mask:number,t:number,left:number,x:number,y:number,sx:number,horizon:number,power:number,seed=0) {
    const phase=phaseOf(seed);
    const core=mask&7;
    const age=t-C.RITUAL_IMPACT[core];
    const energy=Math.min(1,left/14)*(.82+.04*power);
    const sy=horizon-48;
    const {air,motes}=this;
    // The summon sheds two counter-rotating streams from its shoulders.
    for(const dir of [-1,1]) {
      const a=.082*t+dir*.6+phase;
      const u=sx+dir*(35+8*cos(a)), v=sy+20*sin(a);
      air.inject(u,v,16,dir*sin(a)*2,-2.3,mask,.21*energy,dir*5);
      motes.spray(u,v,mask,1,3,dir*1.6,-1.8);
    }

    if(core===5 || core===7) {
      // Draw in debris at road level, spiral it up to the eye, then expel it.
      if(age<0) {
        const center=y-20;
        for(let i=0;i<22;i++) {
          const a=t*.063+i*tau/22+phase;
          const radius=81+15*sin(i*4.2+t*.11)+Math.max(-45,-45-age);
          const u=cos(a),v=sin(a);
          air.inject(x+u*radius,center+v*radius*.48,22,-u*2-v*4,-v+u*2,mask,i%3===0 ? .21 : .045,1.3);
          if(i%3===0) motes.spray(x+u*radius,center+v*radius*.48,mask,1,2,-u*2-v*4,-v+u*2);
        }
        air.inject(x,center,70,0,-1,0,0,11);
        for(let i=0;i<3;i++) {
          const f=((t+i*16)%48)/48;
          air.inject(x+(sx-x)*f+sin(t*.19+i*2)*22,center+(sy-center)*f,14,0,-3,mask,.36,5);
        }
      } else {
        this.pulse(x,y,mask,core===7 ? 202 : 72,age,8);
      }
      return;
    }
    if(core===4 || core===6) {
      const beat=(t-10+(core===4?15:20))%(core===4?15:20);
      for(let n=0;n<3;n++) {
        const a=t*.18+n*tau/3+phase;
        const r=beat<6 ? 14 : 38;
        air.inject(sx+r*cos(a),sy+12+r*sin(a),12,-4*sin(a),4*cos(a),mask,.34*energy,5);
      }
      if(beat<4) this.pulse(x,y,mask,43,beat,4);
      return;
    }

    this.pulse(x,y,mask,95+power*7,age,5);
    if(core===2) {
      // Paired rolling fronts run away from the phoenix. Each flame has a
      // different feed rate and lean. Most of its shape comes from advection.
      for(let i=0;i<32;i++) {
        const u=i*15+6+4*sin(phase+i*2);
        const v=horizon+18+(i*41+seed)%73;
        const k=t-Math.floor(Math.abs(u-sx)/(22+4*cos(phase)));
        if(k<0 || k>33) continue;
        const dir=u>sx ? 1 : -1;
        const feed=Math.sin((k+1)*Math.PI/35);
        const flicker=sin(k*.37+i*13.4+phase);
        const lean=sin(i*2.7-t*.21+phase);
        const lift=2.4+1.6*flicker+2.5*feed;
        const fuel=feed*energy*(.54+.34*flicker);
        air.inject(u+6*flicker,v,12,dir*1.6+lean,-lift,mask,fuel,dir*6);
        air.inject(u+dir*6,v-13,11,dir+flicker,-lift*.8,mask,feed*.14,10*cos(i*3+t*.22));
        air.inject(u+lean*9,v-25,10,lean*1.3,-1,0,0,10*sin(t*.4+i*8));
        if((t+i)%2===0) motes.spray(u,v-5,mask,2,6,dir,-lift);
      }
      return;
    }

    const cold=!!(mask&C.EL_FROST);
    for(const {tip:u,depth,delay,height,dir} of fissuresFor(seed)) {
      const v=horizon+depth, k=t-delay;
      if(k<0 || k>22) continue;
      const h=spikeHeight(k,height,cold);
      air.inject(u,v,16,dir*2,-2,mask,k<13 ? .29 : .06,dir*6);
      air.inject(u+h*dir*.24,v-h,11,dir*1.3,k<10?-3:1,mask,.27,dir*4);
      if(k===3 || k===11) motes.spray(u,v-4,mask,9,5,dir*1.8,cold?-4:-5,v);
      if(cold) air.inject(u+dir*12,v-68,14,-3,3,8,.13,3);
    }
  }

  quick(id:number,t:number,x:number,y:number,scale:number,dir:number,seed=0) {
    const {air,motes}=this;
    const left=C.SPELL_TICKS[id]-t;
    const mask=1<<((id-C.OAK_WARD)%4);
    const k=Math.max(0,t-6);
    const strength=Math.min(1,left/12,(t+1)/6);
    if(id===C.SUNBIRD || id===C.WINTER_STAR) {
      if(id===C.WINTER_STAR && t>=36) {
        this.pulse(x,y,8,108*scale,t-36,7);
        return;
      }
      const fire=id===C.SUNBIRD;
      const v=y+scale*(fire ? birdHeight(seed,k) : -22);
      air.inject(x,v,21,-dir*3,-.6,mask,1.12*strength,4*sin(k*.15));
      for(const sign of [-1,1]) {
        const d=sign*(11+7*sin(k*.2));
        air.inject(x-12*dir,v+d,12,-dir*3,sign*1.6,mask,.54*strength,sign*7*dir);
        motes.spray(x,v+d,mask,3,3,-dir*3,-.4);
      }
    } else if(id===C.CYCLONE) {
      for(let i=0;i<14;i++) {
        const h=(t*2+i*7)%91;
        const a=turn(seed,k,.28)+i*2, r=13+h*.46;
        const u=x+scale*r*cos(a),v=y+scale*(r*.23*sin(a)-h);
        air.inject(u,v,16,-4*sin(a)*spinOf(seed),-3+cos(a),mask,.34*strength,5*spinOf(seed));
        if(i%3===0) motes.spray(u,v,mask,2,3,-4*sin(a)*spinOf(seed),-3);
      }
      air.inject(x,y-38,50,0,-4,0,0,6*spinOf(seed));
      this.pulse(x,y,4,72*scale,14-left,6);
    } else if(id===C.THUNDER_GATE) {
      const beat=t%20;
      if(beat>=6 && beat<=14) this.arc(x,y-24,x+dir*265*scale,y-24,4,t);
      for(const u of [x,x+dir*265*scale]) air.inject(u,y-54,18,0,2,4,.53,6);
    } else if(id===C.STORM_KITE) {
      const v=y+scale*kiteHeight(seed,k);
      air.inject(x,v,18,0,-1,4,.4,6);
      motes.spray(x,v,4,3,4,0,1.7);
    } else if(id===C.WILDFIRE || id===C.STARFALL) {
      const fall=id===C.STARFALL;
      const age=fall ? t%30-18 : (t+8)%16;
      if(fall && age<0) {
        const m=meteor(seed,t,dir);
        const u=x+m.x*scale,v=y-m.h*scale;
        air.inject(u,v,25,5*m.tilt,-5,2,1.45,7*Math.sign(m.tilt));
        motes.spray(u,v,2,8,6,5*m.tilt,-3);
      } else if(t>=8) {
        this.pulse(x,y,2,48*scale,age,5);
        for(let i=-3;i<=3;i++) {
          const u=x+i*11*scale;
          air.inject(u,y-8,19,i,-5,2,(1-age/17)*1.17,6*sin(i*5+k*.25+phaseOf(seed)));
          motes.spray(u,y-4,2,1,4,i,-5);
        }
      }
    } else {
      const moon=id===C.MOON_SNARE, ice=id===C.RIME_ORBIT, halo=id===C.IRON_HALO;
      const spring=id===C.SPRINGWELL;
      const radius=scale*(moon ? 91 : ice ? 44 : halo ? 48 : 59);
      const n=ice ? 5 : halo ? 6 : 8;
      const speed=ice ? .084 : halo ? .105 : moon ? .012 : .028;
      for(let i=0;i<n;i++) {
        const a=i*tau/n+turn(seed,k,speed);
        const u=x+radius*cos(a),v=y+radius*.48*sin(a);
        const h=ice ? 24+7*sin(2*a+k*.06) : halo ? 25-5*cos(k*.17) : moon ? 12 : 4;
        const lift=moon ? -3 : ice || halo ? 0 : -1.6;
        const wind=ice || halo ? -3*sin(a)*spinOf(seed) : -1.5*cos(a);
        air.inject(u,v-h*scale,13,wind,lift+cos(a),mask,strength*(spring ? .19 : .33),3);
        if((i+t)%3===0) motes.spray(u,v-h,mask,1,2,wind,lift-1);
      }
      if(moon) this.pulse(x,y,8,radius,t-64,5);
      if(ice) this.pulse(x,y,8,radius,t%45-10,4);
      if(halo) this.pulse(x,y,1,radius,t%30-8,3);
      if(spring) this.pulse(x,y,1,radius,t%30-5,2);
    }
  }
}
