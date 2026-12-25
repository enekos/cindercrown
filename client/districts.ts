import type { Ctx } from '@cindercrown/sprites/pixels';
import { loaded, sceneImage } from './gallery.ts';

// Tight source rectangles with transparent gutters between sprites.
// Placement stays in world units regardless of the resolution of each sheet.
const landmarks={
  mast: [10,4,426,589],
  anchor: [462,187,438,403],
  lantern: [950,20,264,573],
  orrery: [40,605,346,621],
  column: [500,602,250,625],
  telescope: [815,635,435,591],
} as const;
const details={
  fireGrate: [12,139,420,214],
  steelGrate: [460,139,418,214],
  pier: [941,25,342,385],
  snowman: [1361,23,386,401],
  lamp: [110,446,229,430],
  fern: [450,493,415,370],
  parachute: [933,449,353,427],
  shell: [1434,441,232,427],
} as const;
const shrines={
  palm: [35,7,376,416],
  obelisk: [430,0,392,423],
  stall: [831,84,412,331],
  timber: [0,452,418,361],
  cartOre: [460,570,333,245],
  amethyst: [843,425,411,389],
  belfry: [39,815,340,439],
  cherry: [381,819,452,435],
  roses: [834,976,416,276],
} as const;
const cuts={
  ...shrines,
  ...landmarks,
  ...details,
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
const small=sceneImage('details');
export const districtReady=()=>loaded(sheet);

export function district(g:Ctx, id:Piece, x:number, y:number, w:number, h:number) {
  const image=id in details ? small : id in landmarks ? sceneImage('landmarks')
    : id in shrines ? sceneImage('shrines') : sheet;
  if (!loaded(image)) return false;
  const [u,v,width,height]=cuts[id];
  g.save();
  g.imageSmoothingEnabled=true;
  g.imageSmoothingQuality='medium';
  g.drawImage(image,u,v,width,height,x,y,w,h);
  g.restore();
  return true;
}
