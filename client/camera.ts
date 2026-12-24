import { VIEW_H, VIEW_W, DEPTH, GROUND_TOP } from '../shared/constants.ts';
import { DETAIL } from '@cindercrown/sprites/pixels';
import { laneScale } from '@cindercrown/sprites/motion';

// The back of the road exposes a little of the scenery outside the play area.
export const MARGIN = 112;
const FRONT = VIEW_H - 12;
const slopes = [.235,.208,.245,.224,.252,.214,.239,.21,.23,.22];
const horizons = [157,162,150,155,152,163,158,159,157,160];

export class RoadCamera {
  horizon = GROUND_TOP;
  private focus = VIEW_W/2;
  private slope = .2;
  private tracking = .5;
  private stage = -1;
  private tick = 0;

  reset(): void { this.stage=-1; }

  follow(stage:number, cam:number, y:number, tick:number, still=false):void {
    const target=still ? .5 : Math.min(1,Math.max(0,y/DEPTH));
    // Ease across quick rolls. No real-time drift on a paused or replayed tick.
    const delta=Math.min(8,Math.max(0,tick-this.tick));
    this.tracking=stage===this.stage ? target+(this.tracking-target)*Math.pow(.935,delta) : target;
    this.tick=tick;
    this.stage=stage;
    const curve=still ? 0 : Math.sin(cam/235+stage*1.7);
    this.focus=VIEW_W/2+38*curve;
    this.horizon=horizons[stage]+Math.round((4*curve+(this.tracking-.5)*10)*DETAIL)/DETAIL;
    this.slope=slopes[stage]+curve*.016;
  }

  width(y:number):number {
    return 1.024*(1-this.slope)/(1-this.slope*Math.min(1,y/DEPTH));
  }

  // x is camera-relative. The same perspective divide places every foot,
  // rail, projectile, pickup and pixel of the road beneath them.
  x(x:number,y:number):number { return this.focus+(x-this.focus)*this.width(y); }

  y(y:number):number {
    const d=y/DEPTH;
    return this.horizon+(FRONT-this.horizon)*d*(1-this.slope)/(1-this.slope*d);
  }

  height(y:number):number {
    return laneScale(y)*(.94+.115*Math.min(1,Math.max(0,y/DEPTH)));
  }

  // Match a boot's counter-motion to the local slope of the road. At
  // either edge even a purely vertical step includes lateral perspective.
  stepVector(x:number,y:number,face:number,across:number,depth:number): readonly [number,number] {
    const dy=.6*depth, scale=this.height(y);
    return [
      (this.x(x+across*face,y+dy)-this.x(x,y))*face/scale,
      (this.y(y+dy)-this.y(y))/scale,
    ];
  }

  lane(row:number):number {
    const t=(row-this.horizon)/(FRONT-this.horizon);
    return DEPTH*t/(1-this.slope+this.slope*t);
  }

  // Sample the centres of adjacent texture rows continuously. Rounding the
  // source row or either edge independently makes the paving ripple on turns.
  floor(g:CanvasRenderingContext2D, road:HTMLCanvasElement, density=DETAIL):void {
    g.save();
    g.scale(1/density,1/density);
    g.imageSmoothingEnabled=true;
    for(let row=Math.round(this.horizon*density);row<VIEW_H*density;row++) {
      const y=this.lane((row+.5)/density);
      const left=this.x(-MARGIN,y)*density;
      const right=this.x(VIEW_W+MARGIN,y)*density;
      const sample=Math.min(road.height-1,Math.max(0,y*DETAIL-.5));
      g.drawImage(road,0,sample,road.width,1,left,row,right-left,1);
    }
    g.restore();
  }
}
