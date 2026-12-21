// A stage has its own shuffled deck. Its order is independent of play speed,
// loot rolls, party size and how many random numbers the enemy AI consumed.
export const MAIL=16, RAID=17, PAYROLL=18, MORTAR=19, STAMPEDE=20;
export const FLY_TICKS=195;
export const AIR_TIME=65;
export const SHELL_TIME=31;
export const GUN_TICKS=[104,187];

export function routeRoll(seed:number, stage:number, card:number) {
  let n=(seed ^ Math.imul(stage+1,0x9e3779b9) ^ Math.imul(card+1,0x85ebca6b)) >>> 0;
  n=Math.imul(n^(n>>>16),0x7feb352d);
  n=Math.imul(n^(n>>>15),0x846ca68b);
  return (n^(n>>>16))>>>0;
}

export function sortie(seed:number, stage:number, wave:number) {
  const events=[MAIL,RAID,PAYROLL,MORTAR,STAMPEDE];
  for(let i=events.length-1;i>0;i--) {
    const j=routeRoll(seed,stage,i)%(i+1);
    [events[i],events[j]]=[events[j],events[i]];
  }
  return events[wave];
}

export function flightX(t:number,dir:number) {
  return 240+dir*(t-98)*3.5;
}
export function flightHeight(t:number) {
  return 102+Math.round(9*Math.cos(t*.063));
}
