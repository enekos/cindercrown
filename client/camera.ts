import { VIEW_H, VIEW_W, DEPTH, GROUND_TOP } from '../shared/constants.ts';
import { DETAIL } from '@cindercrown/sprites/pixels';
import { laneScale } from '@cindercrown/sprites/motion';

// The back of the road exposes a little of the scenery outside the play area.
export const MARGIN = 112;
const FRONT = VIEW_H - 12;
const slopes = [.235,.208,.245,.224,.252];
const horizons = [157,162,150,155,152];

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

  // Inverse mapping selects a single source scanline for each display row.
  lane(row:number):number {
    const t=(row-this.horizon)/(FRONT-this.horizon);
    return DEPTH*t/(1-this.slope+this.slope*t);
  }

  floor(g:CanvasRenderingContext2D, road:HTMLCanvasElement):void {
    g.save();
    g.scale(1/DETAIL,1/DETAIL);
    g.imageSmoothingEnabled=true;
    for(let row=Math.round(this.horizon*DETAIL);row<VIEW_H*DETAIL;row++) {
      const y=this.lane((row+.5)/DETAIL);
      const left=Math.round(this.x(-MARGIN,y)*DETAIL);
      const right=Math.round(this.x(VIEW_W+MARGIN,y)*DETAIL);
      g.drawImage(road,0,Math.floor(y*DETAIL),road.width,1,left,row,right-left,1);
    }
    g.restore();
  }
}
