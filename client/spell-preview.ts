import * as C from '../shared/constants.ts';
import { apparition, castSeed, drawFigure, field, FlowArt, fork, lookOf, seal, sorcery, SpellFlow, wake } from '@cindercrown/sprites';
import { makeCanvas } from '@cindercrown/sprites/pixels';

export const spellBooks=[
  {name:'Quick',first:C.OAK_WARD,count:8},
  {name:'Veil',first:C.IRON_HALO,count:4},
  {name:'Rituals',first:1,count:7},
  {name:'Frost',first:8,count:8},
];

// Follow the same travel beats as the field spells. Keep the hero on the
// casting mark, with space to see the landing area of a ranged attack.
function position(id:number,age:number,origin:number) {
  if(id===C.SUNBIRD) return origin+Math.max(0,age-6)*5;
  if(id===C.CYCLONE) return origin+Math.max(0,Math.min(70,age)-6)*1.5;
  if(id===C.WINTER_STAR) return origin+Math.min(36,age)*3;
  if(id===C.WILDFIRE && age>=8) return origin+24+54*Math.floor((age-8)/16);
  if(id===C.STARFALL) return origin+[118,185,150][Math.min(2,Math.floor(age/30))];
  return origin;
}

// A cropped section of the real battlefield grid. Keep this independent
// of the attract fight so changing spells never leaves a plume behind.
export class SpellPreview {
  private flow=new SpellFlow();
  private art=new FlowArt();
  private layer=makeCanvas(C.VIEW_W,C.VIEW_H)[1];
  private image=new ImageData(this.art.pixels,C.VIEW_W,C.VIEW_H);
  private last=-1;
  private seed=-1;

  draw(g:CanvasRenderingContext2D,id:number,hero:number,elapsed:number,still:boolean,serial:number) {
    const quick=id>=C.OAK_WARD;
    const duration=C.SPELL_TICKS[id];
    const period=duration+18;
    const age=still ? quick ? id===C.STARFALL ? 12 : 29 : C.RITUAL_IMPACT[id&7]+3 : elapsed%period;
    const seed=castSeed(serial,Math.floor(elapsed/period));
    const origin=id===C.SUNBIRD ? 80 : id===C.THUNDER_GATE ? 107 :
      id===C.WILDFIRE || id===C.STARFALL ? 142 : id===C.WINTER_STAR || id===C.CYCLONE ? 184 : 240;
    const x=position(id,age,origin);
    const y=145,horizon=111;
    const left=duration-age;
    if(seed!==this.seed || age<this.last) {
      this.art.clear();
      this.flow.reset();
      this.last=-1;
      this.seed=seed;
    }
    const fx=this.flow;
    // The menu paints at 30 Hz. Limit work after a suspended browser tab.
    for(let t=Math.max(this.last+1,age-2);t<=age;t++) {
      if(t<duration) {
        if(quick) fx.quick(id,t,position(id,t,origin),y,1,1,seed);
        else fx.ritual(id,t,duration-t,x,y,x,horizon,3,seed);
      }
      fx.air.step();
      fx.motes.step(fx.air,0,0);
    }
    this.last=age;
    g.save();
    g.setTransform(2,0,0,2,0,0);
    this.art.raster(fx.air);
    this.layer.putImageData(this.image,0,0);
    g.drawImage(this.layer.canvas,0,0);
    if(!still) fx.motes.draw(g);
    if(left>0 && !quick) {
      apparition(g,id,age,left,x,horizon-48,false,seed,still);
      field(g,id,age,horizon,seed);
    }
    g.translate(x,y);
    if(left>0) {
      if(quick) sorcery(g,id,left,1,true,seed,still);
      else seal(g,id,age,57,.45,1,seed);
    }
    const a={kind:C.K_HERO,sub:hero,id:1,face:1,st:age<20 ? C.ST_CAST : C.ST_FREE,t:age,
      vx:0,vy:0,vz:0,z:0,run:0,combo:0,flash:0,buf:0,atkN:0};
    const look=lookOf(a);
    g.translate(origin-x,0);
    drawFigure(g,a,look,0,look.weapon,look.trim);
    g.translate(x-origin,0);
    if(quick && left>0) sorcery(g,id,left,1,false,seed,still);
    if(!quick && left>0) {
      g.translate(-x,-y);
      wake(g,id,age,3,x,y,seed,still);
      const core=id&7;
      if(age>=10 && (core===4 || core===6) && (age-10)%(core===4 ? 15 : 20)<6)
        fork(g,age,x,horizon-32,x+89,y,'#85efff',seed);
    }
    g.restore();
  }
}
