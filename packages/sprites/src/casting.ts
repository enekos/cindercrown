// Pick a performance from the run and the stable item id. The invitation
// keeps its identity as players join it, and through its change into a spell.
// Sampling by index keeps both render passes independent of draw order.
export function castSeed(route:number,id:number) {
  let n=route ^ Math.imul(id,0x9e3779b1);
  n=Math.imul(n^(n>>>16),0x7feb352d);
  n=Math.imul(n^(n>>>15),0x846ca68b);
  return (n^(n>>>16))>>>0;
}
export const sample=(seed:number,i:number)=>castSeed(seed,i+1)/4294967296;
export const phaseOf=(seed:number)=>(seed&255)*Math.PI/128;
export const spinOf=(seed:number)=>seed&256 ? -1 : 1;

// A small ease through the turn changes the rhythm without shifting a hit.
export function turn(seed:number,t:number,speed:number) {
  const phase=phaseOf(seed);
  return phase+spinOf(seed)*(t*speed+.34*Math.sin(phase+t*speed*1.6));
}

export function birdHeight(seed:number,t:number) {
  return -29+5*Math.sin(t*.28+phaseOf(seed))+3*Math.sin(t*.11);
}

export function kiteHeight(seed:number,t:number) {
  return -62+Math.round(5*Math.sin(t*.14+phaseOf(seed))+3*Math.sin(t*.052));
}

// A separate trajectory for each stone of a shower. Both the painted
// core and the hot plume must land at the very same mark on tick 18.
export function meteor(seed:number,age:number,facing:number) {
  const beat=Math.floor(age/30);
  const tilt=(sample(seed,beat*2)<.5 ? -1 : 1)*facing*(.18+sample(seed,beat*2+1)*.52);
  const remaining=Math.max(0,18-age%30);
  const h=Math.round(remaining*(12-remaining/6));
  return {x:h ? Math.round(h*tilt) : 0,h,tilt};
}

// Draw from a bounded bank so the painter and the wind field share one
// fracture pattern without allocating 19 points every frame.
const cracks=Array.from({length:64},(_,k)=>{
  const seed=castSeed(27,k);
  return Array.from({length:19},(_,i)=>{
    const x=i*27-4;
    const spread=[i,18-i,Math.abs(9-i)*2,18-Math.abs(9-i)*2][k%4];
    return {x,tip:x+Math.round(30*sample(seed,4*i)-15),depth:18+Math.floor(73*sample(seed,4*i+1)),
      delay:Math.floor(spread*.29+sample(seed,4*i+2)*2),height:25+Math.round(35*sample(seed,4*i+3)),
      dir:Math.sign(i-9 || 1)*(k%4===3 ? -1 : 1)};
  });
});
export const fissuresFor=(seed:number)=>cracks[seed%cracks.length];
