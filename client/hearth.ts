import * as C from '../shared/constants.ts';
import { CLASS_COLORS, HEROES } from '@cindercrown/sprites';
import { heroBadge, icon as badge, menuArt, sceneImage, symbols } from './gallery.ts';
import { BOON_ICONS } from './details.ts';
import type { Audio, Sfx } from './audio.ts';
import {
  CROPS, DAY_SCORE, FORGE_COST, LAST_LEVEL, MAX_RANK, PLOT_LEVELS, SAVE_KEY, STARS, canCast, forge,
  harvest, levelOf, light, linked, loadout, newHome, plant, readHome, ready, xpAt, type Home, type Journey,
  VEIL, awaken, eligible, gate,
} from './progression.ts';
import { garden, hearthFire, sigil, weaponIcon } from './hearth-art.ts';
import { eye, locationOf, observatory, rune, seal } from './observatory.ts';

const tabs = ['Paths', 'Armory', 'Spells', 'Garden', 'Veil'];
const permanent: Record<number,string> = {
  [C.BOON_VIGOR]: '+20 maximum HP on every life.',
  [C.BOON_ALCHEMY]: '+1 starting flask and one more each stage. Stronger rituals.',
  [C.BOON_LIFE]: '+1 life at the start of every run.',
  [C.BOON_LEECH]: 'Heal 1 HP on each melee hit.',
  [C.BOON_EMBER]: 'Melee hits burn foes for one extra second per rank.',
};
const spells = [
  'Raise a grove that stops arrows and halves incoming damage.',
  'Launch a burning bird through an entire lane.',
  'Pull enemies into a whirlwind and fling them away.',
  'Ring yourself with ice crystals that freeze nearby foes.',
  'Stand in the flowers to heal up to 42 HP and clear burns and frost.',
  'Send four bursts of fire across the ground, burning foes in their path.',
  'Call a familiar that tracks you and chains lightning between enemies.',
  'Freeze enemies in a wide circle, then shatter the ice for heavy damage.',
];
const weapons = [
  'Start with your hero’s own weapon. Nearby loot equips automatically.',
  'Set enemies ablaze with a flaming sword.', 'Pierce a lane with a long thrust.',
  'Break guards and knock enemies down.', 'Fire a spread of arrows on the third shot.',
  'Throw a freezing disc that returns to your hand.', 'Lob explosives over the front line.',
  'Scatter three burning feathers across lanes.', 'Pull foes into your next strike.',
  'Chain lightning through a group of foes.', 'Drill through a lane and freeze every target.',
];

const el = (id: string) => document.getElementById(id)!;
const span = (text: string, style = '') => {
  const node = document.createElement('span');
  node.className = style;
  node.textContent = text;
  return node;
};
function button(label: string, click: () => void, style = '') {
  const b = document.createElement('button');
  b.textContent = label;
  b.className = style;
  b.onclick = click;
  return b;
}
const eyeIcon=()=>badge(symbols.eye,eye());

function resource(label:string,ore=false) {
  const item=span(label,ore?'iron':'gold');
  item.prepend(badge(ore?symbols.ore:symbols.spark,rune(ore?5:3,ore?'#ceebfc':'#ffd97e')));
  return item;
}

function meter(h: Home) {
  const lv = levelOf(h);
  const portion = lv === LAST_LEVEL ? 1 : (h.xp-xpAt(lv))/(xpAt(lv+1)-xpAt(lv));
  const box = span('', 'xpBar');
  const fill = span('');
  fill.style.width = portion*100+'%';
  box.append(fill);
  return box;
}

export function hearth(audio: Audio, hero: () => number) {
  let home = newHome();
  let saved: string | null = null;
  let warning = '';
  try {
    saved = localStorage.getItem(SAVE_KEY);
    home = readHome(saved);
  } catch {
    warning = 'Session only. Browser save unavailable.';
  }
  const dialog = el('hearth') as HTMLDialogElement;
  const entry = el('hearthBtn');
  const art = el('homeArt');
  const info = el('homeInfo');
  const status = el('homeStatus');
  let tab = 0, star = 1, weapon = 0, spell = 0, plot = 0, artId = 0;
  let result = '';

  function save() {
    if (warning) return false;
    try {
      if (localStorage.getItem(SAVE_KEY) !== saved) {
        warning = 'Save changed in another tab. Reload to use that save.';
        return;
      }
      const raw = JSON.stringify(home);
      localStorage.setItem(SAVE_KEY, raw);
      saved = raw;
      return true;
    } catch { warning = 'Session only. Browser save unavailable.'; }
  }

  function refresh() {
    const lv = levelOf(home);
    const crops = home.plots.filter((_,i) => ready(home,i)).length;
    entry.replaceChildren(eyeIcon(), span('Solo Hearth'), span('Lv '+lv), meter(home),
      resource(home.sparks+' '+(home.sparks===1 ? 'spark' : 'sparks')),
      span(warning || (crops ? crops+' ready to harvest' : 'Upgrades & gear')+' ›','goHome'));
    entry.classList.toggle('unsaved', !!warning);
    const xp = lv === LAST_LEVEL ? 'MAX' : (home.xp-xpAt(lv))+' / '+(xpAt(lv+1)-xpAt(lv))+' XP';
    el('homeStats').replaceChildren(eyeIcon(), span('Solo Hearth','homeTitle'),span('Lv '+lv),meter(home),
      span(xp,'homeXP'),span('Day '+home.day),resource(home.sparks+(home.sparks===1?' Spark':' Sparks')),resource(home.ore+' Ore',true));
  }

  function change(sound: Sfx, message: string) {
    save();
    audio.play(sound);
    result = message;
    paint();
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const target = art.querySelector('button[aria-pressed=true]');
      target?.animate([{filter:'brightness(3) drop-shadow(0 0 14px #ffe0aa)'},{filter:'brightness(1)'}],{duration:700});
    }
  }

  function detail(tag: string, title: string, text: string, help = '') {
    info.replaceChildren(span(tag,'homeTag'),span(title,'homeName'),span(text,'homeText'));
    if (help) info.append(span(help,'homeHelp'));
  }

  function choice(label: string, fn: () => void, enabled = true, primary = false) {
    const b = button(label,fn,primary ? 'primary' : '');
    b.disabled = !enabled;
    info.append(b);
  }

  function paths() {
    art.append(observatory(home,false));
    const hub = button('',()=>{ star=0; paint(); },'chartHub');
    hub.append(badge(symbols.fire,hearthFire));
    hub.title = 'Solo stats';
    hub.setAttribute('aria-label',hub.title);
    hub.setAttribute('aria-pressed',String(star===0));
    art.append(hub);
    for (const n of STARS) {
      const owned = home.stars.includes(n.id);
      const b = button('', () => { star = n.id; paint(); },'star '+(owned ? 'lit' : linked(home,n.id) ? 'next' : 'far'));
      b.style.left = n.x+'%';
      b.style.top = n.y+'%';
      b.style.setProperty('--route',CLASS_COLORS[n.branch]);
      b.dataset.star = String(n.id);
      b.title = n.name;
      b.setAttribute('aria-label',C.CLASS_ELEMENT[n.branch]+' '+n.name+(owned ? ' lit' : ''));
      b.setAttribute('aria-pressed',String(star===n.id));
      b.append(n.effect >= C.SPRINGWELL ? sigil(n.effect) : badge(n.effect,BOON_ICONS[n.effect]));
      if (n.effect >= C.SPRINGWELL) b.classList.add('rare');
      art.append(b);
    }
    if (star===0) {
      const kit = loadout(home,hero());
      const boon = (id: number) => (kit.boons >> (id*2)) & 3;
      const hp = C.HERO[hero()].hp + kit.hp + 20*boon(C.BOON_VIGOR);
      detail('Level '+levelOf(home)+'  •  '+(home.stars.length-1)+' / '+STARS.length+' lit',
        HEROES[hero()].name, hp+' HP  ·  '+(C.START_LIVES+boon(C.BOON_LIFE))+' lives  ·  '+(2+boon(C.BOON_ALCHEMY))+' flasks',
        'Each level grants 3 HP, 1% damage and 1 spark. Score points or finish runs to earn XP.');
      info.append(span('Best '+home.best+'  ·  Cleared '+home.stages+'/'+C.CAMPAIGN.length+'  ·  Wins '+home.wins,'homeText'));
      return;
    }
    const n = STARS[star-1], owned = home.stars.includes(star);
    const magic = n.effect >= C.SPRINGWELL;
    const desc = magic ? spells[n.effect-C.OAK_WARD] : permanent[n.effect] ?? C.BOONS[n.effect].text+'.';
    detail(C.CLASS_ELEMENT[n.branch]+' path  •  '+(magic ? 'Spell' : 'Passive'),n.name,desc,
      owned ? 'Lit for all four heroes.' : !linked(home,star) ? 'Light a neighboring star to reach this one.'
      : 'Light a connected star for 1 spark. Earn a spark each level.');
    choice('View solo stats',()=>{ star=0; paint(); });
    if (owned && magic) choice('View spell',()=>{ spell=n.effect; tab=2; paint(); });
    else choice(owned ? 'Already lit' : 'Light for 1 spark', () => {
      if (light(home,star)) change('boon', n.name+(magic ? ' unlocked. Equip it in Spells.' : ' active for every hero.'));
    }, !owned && linked(home,star) && home.sparks>0, true);
  }

  function veil() {
    art.append(observatory(home,true));
    VEIL.forEach(([name],i)=>{
      const {x,y,branch} = locationOf(i);
      const lit = !!(home.veil & (1<<i));
      const b = button('',()=>{ artId=i; paint(); },'star '+(lit?'lit':eligible(home,i)?'next':'far'));
      b.style.left = x+'%';
      b.style.top = y+'%';
      b.style.setProperty('--route',CLASS_COLORS[branch]);
      b.dataset.art = String(i);
      b.setAttribute('aria-label',name);
      b.setAttribute('aria-pressed',String(i===artId));
      b.title=name;
      if (i%3===2) b.classList.add('rare');
      const id=i%3===2 ? symbols.spell+8+branch : symbols.technique+2*branch+i%3;
      b.append(badge(id,rune(i,CLASS_COLORS[branch])));
      art.append(b);
    });
    const [name,desc] = VEIL[artId];
    const lit = !!(home.veil & (1<<artId));
    const {branch} = locationOf(artId);
    const isSpell = artId%3===2;
    const need = artId%3 ? VEIL[artId-1][0] : STARS[gate(artId)-1].name;
    detail(C.CLASS_ELEMENT[branch]+'  •  '+(isSpell?'Quick spell':'Technique'),name,desc,
      lit ? (isSpell ? 'Learned by all heroes.' : 'Active on every solo run.') :
      eligible(home,artId) ? 'Spend a spark to awaken this ability.' : 'Requires '+need+(artId%3?' in the Veil.':' on the Paths map.'));
    if (lit && isSpell) choice('View spell',()=>{ spell=C.IRON_HALO+branch; tab=2; paint(); },true,true);
    else if (!lit && !eligible(home,artId)) choice('Find '+need,()=>{
      if (artId%3) artId--;
      else { star=gate(artId); tab=0; }
      paint();
    });
    else choice(lit?'Awakened':'Awaken · 1 spark',()=>{
      if (awaken(home,artId)) change('rune',name+' awakened.');
    },!lit && home.sparks>0,true);
  }

  function tile(label: string, icon: HTMLCanvasElement, sub: string, current: boolean, locked: boolean, select: () => void) {
    const b = button('',select,'homeTile'+(locked ? ' far' : ''));
    b.setAttribute('aria-pressed',String(current));
    b.append(icon,span(label),span(sub,'tileSub'));
    art.append(b);
  }

  function armory() {
    for (let id=0; id<C.WEAPONS.length; id++) {
      const rank = home.ranks[id];
      tile(id ? C.WEAPONS[id].name : 'Class gear',id ? weaponIcon(id) : heroBadge(hero()),
        id===home.weapon ? 'Equipped' : rank ? 'Rank '+rank : 'Find or forge',
        id===weapon, !!id && !rank, () => { weapon=id; paint(); });
    }
    const rank = home.ranks[weapon];
    const cost = FORGE_COST[rank];
    const gear = C.WEAPONS[weapon];
    const found = !weapon || rank>0;
    detail(!weapon ? HEROES[hero()].name : rank ? 'Rank '+rank+' / '+MAX_RANK : 'Undiscovered',
      weapon ? gear.name : C.CLASS_WEAPON[hero()], weapons[weapon],
      !found ? 'Keep any weapon you pick up, or forge it with ore.'
        : !weapon ? 'Discover weapons in racks, crates and enemy drops.'
        : 'Starts each life with '+Math.round(gear.uses*(1+.2*(rank-1)))+' uses.'+
          (rank < MAX_RANK ? ' Each rank adds 1 damage and 20% more uses.' : ' Fully tempered.'));
    if (found) choice(home.weapon===weapon ? 'Equipped' : 'Equip',()=>{
      home.weapon=weapon;
      change('equip','Starting weapon saved.');
    },home.weapon!==weapon,true);
    if (weapon && rank < MAX_RANK) choice((rank ? 'Temper' : 'Forge')+' · '+cost+' ore',()=>{
      if (forge(home,weapon)) change('clang',gear.name+' reached rank '+home.ranks[weapon]+'.');
    },home.ore>=cost,!found);
    const trade = button('Trade 1 spark',()=>{
      if (!home.sparks) return;
      home.sparks--; home.ore+=3; change('pickup','Traded 1 spark for 3 ore.');
    },'homeTile');
    trade.prepend(badge(symbols.ore,rune(5,'#ceebfc')));
    trade.append(span('+3 ore','tileSub'));
    trade.disabled = !home.sparks;
    art.append(trade);
  }

  function magic() {
    const active = loadout(home,hero()).spell;
    for (let id=C.OAK_WARD;id<=C.WINTER_STAR;id++) {
      const available = canCast(home,id,hero());
      tile(C.SPELL_NAMES[id],sigil(id), id===active ? 'Equipped' : available ? 'Learned' :
        id<C.SPRINGWELL ? HEROES[id-C.OAK_WARD].name : id>=C.IRON_HALO ? 'Veil' : 'Paths', spell===id,!available,()=>{ spell=id; paint(); });
    }
    const available = canCast(home,spell,hero());
    const starId = STARS.find(n=>n.effect===spell)?.id;
    const hidden = (spell-C.IRON_HALO)*3+2;
    detail('Quick spell  •  1 flask', C.SPELL_NAMES[spell], spells[spell-C.OAK_WARD] ?? VEIL[hidden][1],
      available ? 'Hold Down and tap Magic on foot. Tap Magic alone for your usual ritual.'
      : hidden>=0 ? 'Trace this spell’s branch through the Veil.' : starId ? 'Light the matching star to learn this spell.'
      : 'Earn a garden day as '+HEROES[spell-C.OAK_WARD].name+' to teach every hero.');
    if (available) choice(spell===active ? 'Equipped' : 'Equip spell',()=>{
      home.spell=spell;
      change('rune',C.SPELL_NAMES[spell]+' equipped.');
    },spell!==active,true);
    else if (starId) choice('Find on map',()=>{ star=starId; tab=0; paint(); });
    else if (hidden>=0) choice('Enter the Veil',()=>{ artId=hidden; tab=4; paint(); });
    if (home.spell) choice('Use class spell',()=>{ home.spell=0; change('rune','Each hero will use their own spell.'); });
  }

  function plots() {
    art.append(garden(home));
    home.plots.forEach((p,i)=>{
      const locked = levelOf(home)<PLOT_LEVELS[i];
      const b = button(locked ? 'Lv '+PLOT_LEVELS[i] : p.crop<0 ? 'Plant' : ready(home,i) ? 'Harvest' : CROPS[p.crop].name,
        ()=>{ plot=i; paint(); },'bed');
      b.style.left=(1.8+i*32.2)+'%';
      b.setAttribute('aria-pressed',String(plot===i));
      art.append(b);
    });
    const p = home.plots[plot];
    const crop = CROPS[p.crop];
    const hint = 'Earn a day and 1 ore at '+DAY_SCORE+' points or when a run ends in victory or defeat.';
    const tag = 'Plot '+(plot+1)+'  •  Day '+home.day;
    if (levelOf(home)<PLOT_LEVELS[plot]) {
      detail(tag,'New soil','Reach level '+PLOT_LEVELS[plot]+' to open this plot.',hint);
    } else if (crop) {
      const ripe = ready(home,plot);
      const left = p.planted+crop.days-home.day;
      detail(tag,crop.name,ripe ? 'Ready to harvest for '+crop.reward+'.' :
        'Grows in '+left+' more '+(left===1 ? 'day' : 'days')+'. Yields '+crop.reward+'.',hint);
      if (ripe) choice('Harvest',()=>{
        if (harvest(home,plot)) change('pickup',crop.name+' yielded '+crop.reward+'.');
      },true,true);
    } else {
      detail(tag,'Choose seeds','Plant for free. Each crop gives a different reward.');
      CROPS.forEach((c,i)=>choice(c.name+' · '+c.days+'d · '+c.reward,()=>{
        if (plant(home,plot,i)) change('rune',c.name+' planted.');
      }));
    }
  }

  function paint() {
    const focus = document.activeElement;
    const prev = focus instanceof HTMLButtonElement && dialog.contains(focus) ? focus : null;
    const focusIndex = prev && prev.parentElement===art ? [...art.children].indexOf(prev) : -1;
    refresh();
    el('homeTabs').replaceChildren(...[0,4,1,2,3].map(i=>{
      const label=tabs[i];
      const b = button(label,()=>{ tab=i; paint(); });
      const marks=[symbols.paths,symbols.armory,symbols.spark,symbols.crop+2];
      b.prepend(i===4 ? eyeIcon() : badge(marks[i],rune([12,16,13,9][i],['#ffce87','#dda1fb','#90f5ff','#abe590'][i])));
      b.setAttribute('aria-label',label);
      b.setAttribute('aria-pressed', String(i===tab));
      if (i===3 && home.plots.some((_,k)=>ready(home,k))) b.className='harvestable';
      return b;
    }));
    art.replaceChildren();
    art.className = tab===4 ? 'veilMap' : tabs[tab].toLowerCase();
    [paths,armory,magic,plots,veil][tab]();
    const icon = tab===3 ? badge(symbols.crop+Math.max(0,home.plots[plot].crop),rune(9,CLASS_COLORS[0]))
      : art.querySelector<HTMLCanvasElement>('[aria-pressed=true] canvas');
    const path = tab===4 ? locationOf(artId).branch : tab===0 ? STARS[star-1]?.branch ?? hero() :
      tab===2 ? (spell-C.OAK_WARD)%4 : tab===3 ? 0 : hero();
    info.style.setProperty('--accent',CLASS_COLORS[path]);
    info.querySelector('.homeName')?.prepend(seal(icon ?? rune(9,CLASS_COLORS[0]),path));
    info.scrollTop = 0;
    const kit = loadout(home,hero());
    status.textContent = warning || result || (HEROES[hero()].name+'  ·  '+
      (home.weapon ? C.WEAPONS[home.weapon].name : C.CLASS_WEAPON[hero()])+'  ·  '+C.SPELL_NAMES[kit.spell]+'  ·  Saved on device');
    if (prev && !prev.isConnected) {
      const target = art.children[focusIndex] ?? el('homeTabs').querySelector('[aria-pressed=true]');
      if (target instanceof HTMLButtonElement) target.focus({preventScroll:true});
    }
  }

  function open() {
    audio.unlock();
    weapon = home.weapon;
    spell = loadout(home,hero()).spell;
    plot = Math.max(0,home.plots.findIndex((_,i)=>ready(home,i)));
    if (home.stars.includes(star)) star = STARS.find(n=>!home.stars.includes(n.id) && linked(home,n.id))?.id ?? 1;
    paint();
    dialog.showModal();
  }
  // A slow connection can finish loading the backdrop after the player
  // has entered the Hearth. Repaint in place, preserving the focused tile.
  const redraw=()=>{ if (dialog.open) paint(); };
  menuArt.then(redraw);
  for (const name of ['observatory','veil','garden']) sceneImage(name).addEventListener('load',redraw,{once:true});
  entry.onclick = open;
  el('homeBack').onclick = () => dialog.close();
  el('homeStart').onclick = () => { dialog.close(); el('solo').click(); };
  dialog.addEventListener('close',()=>{ result=''; });
  refresh();
  return {
    home, save, open,
    report(run: Journey) {
      const names = run.finds.map(id => C.WEAPONS[id].name).join(', ');
      result = '+'+run.xp+' XP  ·  +'+run.ore+' ore'+(names ? '  ·  Found '+names : run.dayEarned ? '  ·  Day '+home.day : '');
      refresh();
      return warning || result;
    },
  };
}
