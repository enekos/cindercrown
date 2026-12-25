import { drawFigure, drawIdle, drawMount, HEROES, lookOf } from '@cindercrown/sprites';
import * as C from '../shared/constants.ts';
import { steedOf } from '../shared/riding.ts';
import { loaded, sceneImage, stageFloor, stageImages } from './gallery.ts';

// Indexed by district ID, like the boss rigs and Pip's radio calls.
const tactics = [
  'Hit the grates twice to seal them. Step out of the line of fire when Vesh raises her axe.',
  'Cut the thorn blooms or jump free. Save a wide swing for the wisps Ysh summons.',
  'Get behind Orrik’s shield or use a heavy strike. His lightning lands where you’re headed.',
  'Turn the sentries with Use. Move up or down to escape Hald’s line of ice.',
  'Break either pylon to cut the link. Get clear of the Ember when the fire circles appear.',
  'Kick a keg into the raiders. When Brine calls a broadside, change lanes before the first shot lands.',
  'Smash a crystal to freeze the hexers. Wait inside Astra’s ring, then roll out as the outer stars hit.',
  'Use the Skylance to reach past the shields. When Khepri lights two lanes, take the open side.',
  'Smash crystals to freeze the miners. Sidestep the cracks before they meet under your feet.',
  'Cut the thorn blooms and turn the sentries. Move between the petals when Briar casts.',
];

const ridingTips: Record<number,string> = {
  [C.K_TOAD]: 'Attack to lash enemies at range. Jump, then attack in the air to slam down on both sides.',
  [C.K_RAM]: 'Attack to charge. Steer up or down through the pack, or pull back to brake.',
  [C.K_HOUND]: 'Attack to breathe three bursts of fire. Move and turn between bursts to sweep both sides.',
};

export function practicePicker(dialog: HTMLDialogElement, hero: () => number,
  start: (stage: number, boss: boolean, mount: number) => void) {
  const list = dialog.querySelector('nav')!;
  const mounts=dialog.querySelector('.mounts')!;
  const canvas = dialog.querySelector<HTMLCanvasElement>('.arena > canvas')!;
  const g = canvas.getContext('2d')!;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let selected = 0;
  let mount=0;
  let demonstration=-Infinity;
  let frame = 0;
  let animation = 0;
  dialog.addEventListener('close',()=>cancelAnimationFrame(animation));

  function preview(tick: number) {
    const id = C.CAMPAIGN[selected];
    const sky = sceneImage('horizon-'+id);
    const {image:floor,row} = stageFloor(id);
    g.setTransform(3,0,0,3,0,-72);
    g.fillStyle='#37203c';
    g.fillRect(0,0,320,150);
    g.imageSmoothingEnabled=true;
    if (loaded(sky)) {
      const w=sky.naturalWidth;
      g.drawImage(sky,(w-1510)/2,0,1510,534,0,0,320,113);
    }
    if (loaded(floor)) g.drawImage(floor,0,row*294,2016,294,0,113,320,44);
    const shade=g.createLinearGradient(0,0,0,150);
    shade.addColorStop(0,'#1c0c2222');
    shade.addColorStop(.75,'#16082180');
    shade.addColorStop(1,'#10071af0');
    g.fillStyle=shade;
    g.fillRect(0,0,320,150);
    // Play the selected attack once, unless reduced motion is enabled.
    const spec=steedOf(mount);
    const age=tick-demonstration;
    const strike=spec && age>=0 && age<spec.ticks;
    const rush=strike && mount===C.K_RAM;
    const xHero=rush ? 70+36*Math.sin(Math.PI*age/spec.ticks)**2 : 70;
    for (const x of [xHero,246]) {
      g.fillStyle='#100719aa';
      g.beginPath(); g.ellipse(x,132,mount && x===xHero ? 40 : 22,4,0,0,Math.PI*2); g.fill();
    }
    g.imageSmoothingEnabled=false;
    g.save();
    g.translate(xHero,132);
    if (mount) {
      g.scale(1.26,1.26);
      const weight=rush ? Math.abs(Math.sin(2*Math.PI*age/spec.ticks)) : 0;
      const ride={kind:mount,time:tick,tick,weight,phase:(xHero-70)/spec.stride,landing:0};
      const rider={kind:C.K_HERO,sub:hero(),id:1,face:1,st:strike?C.ST_MOUNTATK:C.ST_FREE,t:strike?age:tick,
        vx:rush?4:0,vy:0,vz:0,z:0,run:0,combo:0,flash:0,buf:0,atkN:0,ride};
      const seat=drawMount(g,{kind:mount,st:C.ST_FREE,t:tick,id:3,face:1},rider);
      const look=lookOf(rider);
      drawFigure(g,rider,look,-seat,look.weapon,look.trim);
    } else {
      g.scale(1.38,1.38);
      drawIdle(g,hero(),tick,1);
    }
    g.restore();
    g.save();
    g.translate(246,132);
    const boss = { kind:C.K_BOSS, sub:id, id:2, face:-1, st:C.ST_FREE, t:tick,
      vx:0, vy:0, vz:0, z:0, run:0, combo:0, flash:0, buf:0, atkN:0 };
    const look = lookOf(boss);
    drawFigure(g,boss,look,0,look.weapon,look.trim);
    g.restore();
  }

  function animate(now: number) {
    if (!dialog.open) return;
    const tick=Math.floor(now/C.TICK_MS);
    if (tick-demonstration<32 || now-frame >= 1000/20) {
      preview(still.matches ? 0 : tick);
      frame=now;
    }
    if (!still.matches) animation=requestAnimationFrame(animate);
  }

  function select(index: number) {
    selected = index;
    const id = C.CAMPAIGN[index];
    const stage = C.STAGES[id];
    Array.from(list.children).forEach((el,i)=>el.setAttribute('aria-pressed',String(i===index)));
    dialog.querySelector('h3')!.textContent=stage.boss;
    dialog.querySelector('.tactics')!.textContent=ridingTips[mount] ?? tactics[id];
    for (const button of mounts.querySelectorAll('button')) {
      button.setAttribute('aria-pressed',String(Number(button.value)===mount));
    }
    dialog.querySelector('.versus')!.textContent=HEROES[hero()].name+'  vs';
    dialog.querySelector('.waveCount')!.textContent=stage.waves.length+' waves';
    preview(0);
    Promise.allSettled(stageImages(id).map(i=>i.decode())).then(()=>{
      if (dialog.open && selected===index) preview(0);
    });
  }

  for (const [i,id] of C.CAMPAIGN.entries()) {
    const b = document.createElement('button');
    const number = document.createElement('span');
    number.textContent=String(i+1).padStart(2,'0');
    const view=document.createElement('canvas');
    view.width=324;
    view.height=96;
    view.setAttribute('aria-hidden','true');
    b.append(view,number,C.STAGES[id].name);
    b.addEventListener('click',()=>select(i));
    list.append(b);
  }
  list.addEventListener('keydown',e=>{
    const dir = e.key==='ArrowDown' ? 1 : e.key==='ArrowUp' ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    select((selected+dir+C.CAMPAIGN.length)%C.CAMPAIGN.length);
    list.querySelector<HTMLButtonElement>('[aria-pressed=true]')?.focus();
  });
  for (const kind of [0,C.K_TOAD,C.K_RAM,C.K_HOUND]) {
    const button=document.createElement('button');
    button.value=String(kind);
    button.textContent=steedOf(kind)?.name ?? 'On foot';
    if (kind) {
      const icon=document.createElement('canvas');
      icon.width=180;
      icon.height=120;
      icon.setAttribute('aria-hidden','true');
      button.prepend(icon);
    }
    button.addEventListener('click',()=>{
      mount=kind;
      demonstration=still.matches || !kind ? -Infinity : Math.floor(performance.now()/C.TICK_MS);
      select(selected);
    });
    mounts.append(button);
  }
  for (const boss of [false,true]) {
    const button=dialog.querySelector<HTMLButtonElement>(boss?'#bossPractice':'#stagePractice')!;
    button.addEventListener('click',()=>{
      dialog.close();
      start(C.CAMPAIGN[selected],boss,mount);
    });
  }
  // The ten thumbnails are built once, on the first visit to Practice.
  let loadedThumbs=false;
  function thumbnails() {
    if (loadedThumbs) return;
    loadedThumbs=true;
    for (const icon of mounts.querySelectorAll('canvas')) {
      const ctx=icon.getContext('2d')!;
      ctx.setTransform(2.85,0,0,2.85,76,108);
      drawMount(ctx,{kind:Number(icon.closest('button')!.value),st:C.ST_FREE,t:0,id:1,face:1});
    }
    for (const [index,id] of C.CAMPAIGN.entries()) {
      const thumb=list.children[index].querySelector('canvas')!;
      const sky=sceneImage('horizon-'+id);
      sky.decode().then(()=>{
        const h=sky.naturalHeight;
        thumb.getContext('2d')!.drawImage(sky,sky.naturalWidth-h*2,h*.2,h*2,h*.59,0,0,thumb.width,thumb.height);
      }).catch(()=>{ /* The stage name and number remain available offline. */ });
    }
  }
  return () => {
    dialog.showModal();
    thumbnails();
    select(selected);
    list.querySelector<HTMLButtonElement>('[aria-pressed=true]')?.focus();
    if (!still.matches) animation=requestAnimationFrame(animate);
  };
}
