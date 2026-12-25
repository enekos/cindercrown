import * as C from '../shared/constants.ts';
import * as Ops from '../shared/sorties.ts';
import type { State, Item } from '../shared/types.ts';
import { decoration, detail } from '@cindercrown/sprites';
import { INK, rect, pixels, type Ctx } from '@cindercrown/sprites/pixels';
import { magpie } from './convoy.ts';
import { plate, ui } from './kit.ts';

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
    next:'A tarred rope leads out to Saltwind Quay.' },
  { call:'Orrik wired the bells together. Crack his gate.',
    boss:'One tug here and the dead march in step.',
    find:'The bridge falls silent. Then a child starts humming.',
    next:'The humming echoes up from Lumendeep.' },
  { call:'Kit is up here. I can hear her tapping our old code.',
    boss:'I froze their names to keep them from the fire.',
    find:'Kit steps out of the ice with a hammer and a grin.',
    next:'“We need the star chart from the observatory.”' },
  { call:'Kit’s at the guns. Get us close to the throne!',
    boss:'Every name you give back costs you one of your own.',
    find:'The crown hits the stones. All the bells ring at once.',
    next:'Somebody has to decide who gets to wear it.' },
  { call:'Brine has the cable on his ship. Watch for broadsides!',
    boss:'A bell for each sailor I lost to the deep.',
    find:'The last cannon cracks the winch. The rope runs free.',
    next:'The rope leads inland, over the dunes.' },
  { call:'Kit says the stars mark a way into the hall.',
    boss:'I saw you coming before you were born.',
    find:'Kit fits the star chart over the list of missing smiths.',
    next:'One bell still rings. Follow it to the abbey.' },
  { call:'Khepri lights the sand. Leave a side lane open!',
    boss:'Even the sun kneels at my gate.',
    find:'Under the sun disk, Kit left a bridge toll in gold.',
    next:'Someone has scratched a name on it. Orrik.' },
  { call:'Orun cracked the mine floor. Watch your footing!',
    boss:'I hear your pulse through the stone.',
    find:'The cage is empty. A warm hammer lies in the snow.',
    next:'A set of small footprints climbs Frostspine Pass.' },
  { call:'The last bell binds the crown. Bring it down!',
    boss:'A garden grows over every forgotten name.',
    find:'Kit strikes the bell. Every petal turns to ash.',
    next:'The gate to the Hall of the Cinder Crown opens.' },
];

export function epilogue(s:State):string {
  if (s.ending===C.END_USURPER) return 'Kit hides the last bell. Pip keeps the engine warm.';
  if (s.rescued===C.SMITHS) return 'Every smith signs their name on the Magpie.';
  if (s.rescued>=C.SMITHS/2) return 'The smiths melt the throne down for new bells.';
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
      'Catch the parachutes. I packed '+(/^[AEIOU]/.test(C.WEAPONS[it.b].name)?'an ':'a ')+C.WEAPONS[it.b].name+'.',color:'#82f7cd'};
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
  'Five smiths! They’ve patched the port wing.',
  'They’re singing down in the hold. Hear them?',
  'Seven aboard! Kit would be proud.',
  'Kit owes me a bigger ship.',
  'The crew rigged a hammock under the wing.',
  'Ten aboard! Half the crew is safe.',
  'The new smith found a crack in the rudder.',
  'The smiths fixed the rudder with a silver spoon.',
  'Thirteen! Time to throw out the spare anchor.',
  'Fourteen aboard. The kettle’s on!',
  'The crew turned a broken bell into a stove.',
  'Sixteen! Somebody give that smith a blanket.',
  'Three more names. Keep an eye out for cages!',
  'Two more names on my list!',
  'One more smith. We’re almost there!',
  'That’s everyone! I’m bringing them home.',
];

export function receiver(h:Ctx,t:number,x:number,y:number,width:number,color:string) {
  h.save();
  h.translate(x,y);
  plate(h,0,0,width,32);
  rect(h,'#274053',3,3,28,26);
  for(let i=3;i<30;i+=3) rect(h,'#32616a',3,i,28);
  if (!decoration(h,'pip',3,3,28,26)) {
    detail(h,goggles,6,5);
    if ((t%18)<9) rect(h,'#552337',17,22,6,2);
  }
  rect(h,color,32,2,1,28);
  for(let i=0;i<9;i++){
    const n=1+Math.round(Math.abs(Math.cos(i*1.8+t*.18))*5);
    rect(h,color,width-36+i*3,11-n,2,n);
  }
  h.restore();
}

export function debrief(h:Ctx,t:number,crew:number) {
  h.save();
  h.translate(42,95);
  plate(h,0,0,396,80,ui.gold);
  const sky=h.createLinearGradient(0,5,0,74);
  sky.addColorStop(0,'#2a244e');sky.addColorStop(.7,'#994255');sky.addColorStop(1,'#ff9344');
  h.fillStyle=sky;h.fillRect(6,6,106,68);
  for(let i=0;i<55;i++) rect(h,'#ffd397',7+(i*59+210-Math.floor(t*.6))%104,8+(i*19)%45,i%4?1:3);
  for(let i=0;i<21;i++) rect(h,'#382037',6+5*i,63+i*13%9,6,11-i*13%9);
  h.save();h.beginPath();h.rect(6,6,106,68);h.clip();
  h.translate(63,36+Math.round(Math.cos(t*.06)*3));h.scale(5/3,5/3);magpie(h,t);h.restore();
  for(let i=0;i<C.SMITHS;i++) rect(h,i<crew ? '#ffcc67':'#5f4558',122+i*5,66,4,3);
  h.restore();
}
