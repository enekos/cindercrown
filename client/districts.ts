import type { Ctx } from '@cindercrown/sprites/pixels';
import { loaded, sceneImage } from './gallery.ts';

// Tight source rectangles with transparent gutters between sprites.
// Only decorative art comes from this sheet. Placement stays in world units.
const cuts={
  crates: [4,4,168,151],
  barrels: [180,4,168,153],
  chest: [356,4,168,149],
  mill: [532,4,158,168],
  kiln: [698,4,412,387],
  crane: [1118,4,371,412],
  tower: [1497,4,262,412],
  statue: [1767,4,205,412],
  hut: [4,424,391,412],
  chalet: [403,424,412,353],
  fungus: [823,424,200,266],
  brazier: [1031,424,109,168],
  urn: [1148,424,120,168],
  mortar: [1276,424,168,142],
  rack: [1452,424,168,162],
  lava: [1628,424,168,159],
  cart: [1804,424,168,149],
  reeds: [4,844,259,266],
  fir: [271,844,200,266],
  drift: [479,844,266,172],
  crimson: [753,844,190,266],
  navy: [951,844,160,266],
  hoard: [1119,844,266,176],
  lumber: [1393,844,168,123],
} as const;
export type Piece=keyof typeof cuts;
const sheet=sceneImage('districts');
export const districtReady=()=>loaded(sheet);

export function district(g:Ctx, id:Piece, x:number, y:number, w:number, h:number) {
  if (!districtReady()) return false;
  const [u,v,width,height]=cuts[id];
  g.save();
  g.imageSmoothingEnabled=true;
  g.imageSmoothingQuality='medium';
  g.drawImage(sheet,u,v,width,height,x,y,w,h);
  g.restore();
  return true;
}
