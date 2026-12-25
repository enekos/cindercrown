import * as C from '../shared/constants.ts';
import { frostRadius, IRON_SPEED, IRON_TICKS, rivalOf, rollingKeg } from '../shared/rivals.ts';
import { byId } from '../shared/simulation.ts';
import type { State } from '../shared/types.ts';
import type { Ctx } from '@cindercrown/sprites/pixels';
import type { RoadCamera } from './camera.ts';

// Draw on the unprojected street so the markings bend with the road and
// stay on the same scanlines as the attack, including at the edges.
export function rivalFloors(g:Ctx,s:State,cam:number) {
  for (const a of s.actors) {
    const wind=a.st===C.ST_WINDUP;
    const rolling=rollingKeg(a);
    if (!rolling && !wind && a.st!==C.ST_TACKLE && a.st!==C.ST_ATTACK) continue;
    const obj=a.sp ? byId(s,a.sp) : undefined;
    const iron=a.kind===C.K_IRONBACK;
    const keg=a.kind===C.K_KEGKICKER;
    if (rolling || (iron || keg && obj) && wind) {
      const start=keg ? obj! : a;
      const dir=rolling ? Math.sign(a.vx) : a.face;
      const length=iron ? IRON_SPEED*IRON_TICKS : rolling ? Math.min(115,Math.abs(a.vx)*a.t) : 310;
      const width=iron?11:13;
      g.save();
      g.translate(start.x-cam,C.GROUND_TOP+start.y);
      g.scale(dir,1);
      g.fillStyle=iron?'#ff8b294d':'#ed372e44';
      g.fillRect(0,-width,length,2*width);
      g.fillStyle=iron?'#ffcb71':'#ff8461';
      for(const y of [-width,width]) g.fillRect(0,y,length,1);
      g.lineWidth=1.65;
      g.strokeStyle=iron?'#ffdc84':'#ffae78';
      for (let x=10+s.tick%24;x<length-6;x+=24) {
        g.beginPath();
        g.moveTo(x,-5);g.lineTo(x+5,0);g.lineTo(x,5);
        g.stroke();
      }
      g.restore();
    } else if (obj && a.kind===C.K_RIMECALLER) {
      const radius=wind ? 22+a.t*.45 : frostRadius(a.t);
      g.save();
      g.translate(obj.x-cam,C.GROUND_TOP+obj.y);
      g.scale(1,.5);
      g.beginPath();g.arc(0,0,radius,0,Math.PI*2);
      g.lineWidth=wind?4:10;g.strokeStyle='#349cff80';g.stroke();
      g.lineWidth=1.6;g.strokeStyle='#ceffff';g.stroke();
      for (let i=0;i<24;i++) {
        g.rotate(Math.PI/12);
        g.fillStyle=i%2?'#7cedff':'#ebffff';
        g.fillRect(radius-3,-.9,i%2?5:9,1.8);
      }
      g.restore();
    }
  }
}

export function rivalLinks(g:Ctx,s:State,cam:number,lens:RoadCamera) {
  for(const a of s.actors) {
    if (a.kind===C.K_IRONBACK && a.st===C.ST_HURT && a.ai) {
      const x=lens.x(a.x-cam,a.y),y=lens.y(a.y)-63*lens.height(a.y);
      for(let i=0;i<3;i++) {
        const angle=s.tick*.09+i*Math.PI*2/3;
        const u=x+Math.cos(angle)*13,v=y+Math.sin(angle)*3;
        g.fillStyle='#ffce55';g.fillRect(u-3,v-1,6,2);g.fillRect(u-1,v-3,2,6);
        g.fillStyle='#fff7c0';g.fillRect(u-1,v-1,2,2);
      }
    }
    if (!a.sp || (a.kind!==C.K_RIMECALLER && a.kind!==C.K_BINDER)) continue;
    if (a.st!==C.ST_WINDUP && a.st!==C.ST_ATTACK) continue;
    const obj=byId(s,a.sp);
    if (!obj) continue;
    const frost=a.kind===C.K_RIMECALLER;
    const x=lens.x(a.x-cam,a.y),y=lens.y(a.y);
    const ox=lens.x(obj.x-cam,obj.y),oy=lens.y(obj.y)-26*lens.height(obj.y);
    const color=rivalOf(a.kind)!.color;
    g.save();
    if (frost) {
      const sx=x+24*a.face,sy=y-49*lens.height(a.y);
      g.beginPath();
      g.moveTo(sx,sy);
      for(let i=1;i<=16;i++) {
        const u=i/16;
        g.lineTo(sx+(ox-sx)*u,sy+(oy-sy)*u-Math.sin(u*Math.PI)*(22+3*Math.sin(s.tick*.31+i)));
      }
      g.lineWidth=4;g.strokeStyle='#3558dda0';g.stroke();
      g.lineWidth=1.25;g.strokeStyle=color;g.stroke();
      g.fillStyle='#ffffff';g.fillRect(sx-2,sy-2,4,4);
    } else {
      g.strokeStyle=color;
      g.lineWidth=1.4;
      for(let i=0;i<3;i++){
        const r=6+(a.t+i*6)%18;
        g.beginPath();g.arc(x,y-42,r,a.face>0?-.6:Math.PI-.6,a.face>0?.6:Math.PI+.6);g.stroke();
      }
    }
    g.translate(ox,oy-(frost?11:16));
    g.rotate(Math.PI/4);
    g.strokeStyle='#1b102d';g.lineWidth=3;g.strokeRect(-3,-3,6,6);
    g.strokeStyle=color;g.lineWidth=1.4;g.strokeRect(-3,-3,6,6);
    g.restore();
  }
}
