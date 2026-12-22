import * as C from '../shared/constants.ts';
import * as Ops from '../shared/sorties.ts';
import type { State, Item } from '../shared/types.ts';
import { decoration, detail } from '@cindercrown/sprites';
import { INK, rect, pixels, type Ctx } from '@cindercrown/sprites/pixels';
import { magpie } from './convoy.ts';

// Pip stole the Magpie from the foundry. Her sister left her a list of the
// smiths taken by the Crown. Each bell on the road still has a voice inside.
export const chapters=[
  { call:'Free the smiths! The Crown casts their names into bells.',
    boss:'I cast the first bell. Shall I cast you a little one?',
    find:'Inside the mould, a fingerprint. Pip knows it by heart.',
    next:'Her sister signed the last shipment to Mirefen.' },
  { call:'Hear that bell under the bog? That’s my sister Kit.',
    boss:'I traded my voice for a hundred drowned ones.',
    find:'A voice bubbles up through the reeds. “Pip! Cut the cable!”',
    next:'The bell ropes run beneath the broken bridge.' },
  { call:'Orrik wired the bells together. Crack his gate.',
    boss:'One tug here and the dead march in step.',
    find:'The bridge falls silent. Then a child starts humming.',
    next:'A single wire still climbs into the snow.' },
  { call:'Kit is up here. I can hear her tapping our old code.',
    boss:'I froze their names to keep them from the fire.',
    find:'Kit steps out of the ice with a hammer and a grin.',
    next:'“One last job, Pip. Let’s ring that crown to pieces.”' },
  { call:'Kit’s at the guns. Get us close to the throne!',
    boss:'Every name you give back costs you one of your own.',
    find:'The crown hits the stones. All the bells ring at once.',
    next:'Somebody has to decide who gets to wear it.' },
];

export function epilogue(s:State):string {
  if (s.ending===C.END_USURPER) return 'Kit hides the last bell. Pip keeps the engine warm.';
  if (s.rescued===10) return 'All ten smiths sign their names on the Magpie.';
  if (s.rescued>=5) return 'The rescued smiths turn the throne into ten new bells.';
  if (s.rescued) return 'Pip flies the crew home. Kit keeps the list of missing names.';
  return 'The sisters turn back for the smiths still in chains.';
}

const goggles=pixels({ k:INK, d:'#402038', b:'#854244', p:'#ed8251', f:'#ffb76a', F:'#ffe0a2',
  r:'#a3213e', R:'#f34627', h:'#ff9345', g:'#d78c37', G:'#ffe474', w:'#ffffdf',
  v:'#22506b', t:'#2dacbc', a:'#a6fff4', m:'#66566a', s:'#c1a6a4' },`
  .........hRRhhRR
  ......RRhRhhRRrRRr
  ....RRRRRrrRRRRRrrr
  ...rRrrrGggggrrggggr
  ..rRrgGGGkkkGGgGkkkGg
  .rRrgGkwaavvkGGkwaavkg
  .rRkgGkawtvvkggkatvvkg
  .rrkggkttvvvkggktvvvkg
  kmmkkgGkkkkGgkkgGkkGg
  ksmskddgGGggppppggggk
  kmsskdbbbpfFFFfffffbk
  kmsmkdbpkkkkfFffkkkkk
  .kkkdbpfFwwkkfFkwkkfk
  ..pgdbpfFwktkfFkwkkf
  .pGgbbpffpbbffFFfbpf
  ..gGkdbpfpbfFFffFfpf
  ...gkdbpffFffkkkffk
  ...kdRbpffkkkwwwkk
  ..drRRrbpfFffppfk
  .krrhRRrbbpffffk
  rRRRhhRRrrbbbbrrRr
  rrrRRRRRhhhrrrrRRrr
  kkmgggggrrRRRRrrgmmk
  ksmkssmgGrrrrgGgkssk`);

type Call = { title:string; line:string; color:string };
export function report(it:Item,s:State):Call {
  const color='#ffce55';
  switch(it.a) {
    case Ops.MAIL: return {title:'AIR MAIL',line:it.c ? 'The smiths packed an extra rune. Watch the silk!' :
      'Catch the parachutes. I packed a '+C.WEAPONS[it.b].name+'.',color:'#82f7cd'};
    case Ops.RAID: return {title:'MAGPIE INBOUND',line:it.c ? 'Smiths on the bomb racks! Blue circles are friendly.' :
      'Blue marks are mine. Lure them under the bombs!',color:'#84ebff'};
    case Ops.PAYROLL: return {title:'ROYAL PAYROLL',line:'Hit that gold wagon three times before it gets away!',color};
    case Ops.MORTAR: return {title:'SIEGE CRAWLER',line:'Dodge the red marks. Smash the gun to blow it up!',color:'#ff8565'};
    default: return {title:'STAMPEDE',line:s.stage===0 ? 'I cut the reins! Press Use to grab a ride.' : 'Loose mounts! Use one to charge through the ranks.',color};
  }
}
export const rescueCalls=[
  'First smith aboard! We can bomb the boss now.',
  'Two smiths! We just fitted a fourth bomb rack.',
  'Five racks loaded. That’s all this bird can lift!',
  'A smith just fixed the radio. Can you hear me now?',
  'Half the crew aboard. Kit would be proud.',
  'They’re singing down in the hold. Hear them?',
  'Seven! We’re running out of seats up here.',
  'Kit owes me a bigger ship.',
  'One more smith. We’re almost there!',
  'That’s everyone! I’m bringing them home.',
];

export function receiver(h:Ctx,t:number,x:number,y:number,width:number,color:string) {
  h.save();
  h.translate(x,y);
  rect(h,INK,0,0,width,32);
  rect(h,'#483343',1,1,width-2,30);
  rect(h,'#151326',2,2,width-4,28);
  rect(h,'#274053',3,3,28,26);
  for(let i=3;i<30;i+=3) rect(h,'#32616a',3,i,28);
  if (!decoration(h,'pip',3,3,28,26)) {
    detail(h,goggles,6,5);
    if ((t%18)<9) rect(h,'#552337',17,22,6,2);
  }
  rect(h,color,32,2,1,28);
  rect(h,color,2,0,18);
  for(let i=0;i<9;i++){
    const n=1+Math.round(Math.abs(Math.cos(i*1.8+t*.18))*5);
    rect(h,color,width-36+i*3,11-n,2,n);
  }
  h.restore();
}

export function debrief(h:Ctx,t:number,crew:number) {
  h.save();
  h.translate(42,95);
  rect(h,INK,0,0,396,80);
  rect(h,'#efae52',2,2,392,76);
  rect(h,'#19152b',3,3,390,74);
  const sky=h.createLinearGradient(0,5,0,74);
  sky.addColorStop(0,'#2a244e');sky.addColorStop(.7,'#994255');sky.addColorStop(1,'#ff9344');
  h.fillStyle=sky;h.fillRect(6,6,106,68);
  for(let i=0;i<55;i++) rect(h,'#ffd397',7+(i*59+210-Math.floor(t*.6))%104,8+(i*19)%45,i%4?1:3);
  for(let i=0;i<21;i++) rect(h,'#382037',6+5*i,63+i*13%9,6,11-i*13%9);
  h.save();h.translate(56,34+Math.round(Math.cos(t*.06)*3));h.scale(2,2);magpie(h,t);h.restore();
  for(let i=0;i<10;i++) rect(h,i<crew ? '#ffcc67':'#5f4558',122+i*10,66,8,3);
  h.restore();
}
