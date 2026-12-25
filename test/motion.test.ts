import assert from 'node:assert/strict';
import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import * as C from '../shared/constants.ts';
import { addPlayer, byId, createState, step, swingOf } from '../shared/simulation.ts';
import { encodeState, decodeState } from '../shared/protocol.ts';
import { lookOf, WEAPON_SPRITE } from '@cindercrown/sprites/costumes';
import { advanceStride, footfall, depthView, depthViews, gaitAction, laneScale, poseOf, strideTicks, travelAngle, turnStep } from '@cindercrown/sprites/motion';
import { attackTick, cellAt, spark, spin, studyFrame, type Clip } from '@cindercrown/sprites/sheets';
import { wardrobe } from '../packages/sprites/src/wardrobe.ts';
import { assets, spriteSheets } from '@cindercrown/sprites/build';

test('the hero wardrobe contains every registered part within its texture', () => {
  const png = readFileSync(join(assets, 'wardrobe.png'));
  const width = png.readUInt32BE(16), height = png.readUInt32BE(20);
  for (const [part, [x, y, w, h]] of Object.entries(wardrobe)) {
    assert.ok(x >= 0 && y >= 0 && w > 0 && h > 0 && x + w <= width && y + h <= height, part);
  }
  for (const id of ['b', 's', 'o', 'y']) {
    for (const part of ['Head', 'Back', 'Body', 'Weapon', 'ThighL', 'LegL', 'ThighR', 'LegR']) {
      assert.ok(id + part in wardrobe);
    }
  }
});

function actor(cls: number) {
  const s = createState(42);
  addPlayer(s, 0, cls);
  const p = s.players[0];
  const a = byId(s, p.actor)!;
  a.st = C.ST_FREE;
  a.z = a.inv = 0;
  return { s, a, p };
}

test('a live strike or projectile begins on the first contact cel, including boosted swings', () => {
  for (let cls = 0; cls < C.CLASS_COUNT; cls++) {
    for (let wpn = 0; wpn < C.WEAPONS.length; wpn++) {
      for (const boosted of [false, true]) {
        const { s, a, p } = actor(cls);
        p.wpn = wpn;
        p.uses = 3;
        p.shards = Number(boosted);
        if (boosted) p.boons = 3 << (C.BOON_FRENZY * 2);
        const dummy = { ...a, id: s.nextId++, slot: -1, kind: C.K_HUSK, x: a.x + 19, aiT: 60 };
        s.actors.push(dummy);
        const look = lookOf(a);
        const weapon = WEAPON_SPRITE[wpn] || look.weapon;
        const sw = swingOf(p);
        p.inp = C.IN_ATTACK;
        step(s);
        const hp = dummy.hp;
        const sample = () => poseOf(a, look, weapon, false, p);
        let hit = false;
        for (let i = 0; i < sw.ticks; i++) {
          const landed = dummy.hp < hp || s.items.some(item => item.kind === C.IT_PROJ);
          assert.equal(sample().contact, landed, JSON.stringify({ cls, wpn, boosted, i }));
          if (landed) {
            hit = true;
            if (weapon === 'bow') assert.equal(sample().drawn, false);
            if (weapon === 'bombhand' || weapon === 'chakram') assert.equal(sample().unarmed, true);
            const impact = sample();
            const copy = decodeState(encodeState(s))!;
            assert.deepEqual(poseOf(byId(copy, p.actor)!, look, weapon, false, copy.players[0]), impact);
            while (a.hitstop) {
              step(s);
              assert.deepEqual(sample(), impact);
            }
            break;
          }
          if (weapon === 'bow') assert.equal(sample().drawn, true);
          step(s);
        }
        assert.ok(hit);
      }
    }
  }
});

test('each weapon has distinct combo contacts and a planted idle stance or hover', () => {
  for (let cls = 0; cls < C.CLASS_COUNT; cls++) {
    const { a, p } = actor(cls);
    const look = lookOf(a);
    const sample = () => poseOf(a, look, look.weapon, false, p);
    const idle = sample();
    const stance = new Set();
    for (a.t = 0; a.t < 96; a.t++) {
      const pose = sample();
      assert.deepEqual(pose.front, idle.front);
      assert.deepEqual(pose.rear, idle.rear);
      stance.add(pose.key.join());
    }
    assert.ok(stance.size >= 4);
    a.st = C.ST_ATTACK;
    a.t = C.heroHitTick(swingOf(p).ticks);
    const contact = new Set();
    for (a.combo = 0; a.combo < 3; a.combo++) contact.add(sample().key.join());
    assert.equal(contact.size, 3);
    a.st = C.ST_ROLL;
    a.t = 4;
    a.vx = 3;
    const roll = sample();
    a.vx = -3;
    assert.equal(sample().turn, -roll.turn);
    assert.ok(roll.tuck && roll.unarmed);
  }
});

test('windups and strikes agree at the attack serial wrap, including the sheet alternatives', () => {
  for (const kind of [C.K_RAIDER, C.K_SHIELD, C.K_REVENANT, C.K_ARCHER, C.K_HEXER, C.K_BRUTE, C.K_HUSK, C.K_BOMBER, C.K_BOSS]) {
    const count = kind === C.K_BOSS ? C.STAGES.length : kind === C.K_REVENANT ? C.CLASS_COUNT : 1;
    for (let sub = 0; sub < count; sub++) {
      const { a } = actor(0);
      Object.assign(a, { kind, sub, st: C.ST_WINDUP, t: C.FOE[kind].windup - 1, atkN: 255 });
      const look = lookOf(a);
      const sample = () => poseOf(a, look, look.weapon, false);
      const ready = sample();
      const windup = studyFrame(a);
      a.st = C.ST_ATTACK;
      a.t = a.atkN = 0;
      assert.deepEqual(sample().key, ready.key);
      if (windup) assert.equal(studyFrame(a)![0].sheet.file, windup[0].sheet.file);
      for (a.t = 0; a.t < 4; a.t++) assert.equal(sample().contact, false);
      assert.ok(sample().contact);
      assert.notDeepEqual(sample().key, ready.key);
      if (windup) {
        const [clip, time] = studyFrame(a)!;
        assert.equal(time, 0);
        assert.equal(cellAt(clip, time), kind === C.K_SHIELD ? 6 : 4);
      }
    }
  }
});

test('sheets honor variable holds, loop only when requested, and stay inside their actual PNGs', () => {
  assert.deepEqual([0, 1, 2, 4, 9, 100].map(t => cellAt(spark, t)), [26, 26, 27, 28, 30, 31]);
  assert.equal(cellAt({ ...spark, loop: true }, 13), 26);
  const clips = new Set<Clip>([spark, spin]);
  for (const kind of [C.K_SHIELD, C.K_RAIDER]) {
    const { a } = actor(0);
    a.kind = kind;
    for (const st of [C.ST_FREE, C.ST_HURT, C.ST_FALL, C.ST_DOWN, C.ST_GETUP, C.ST_ATTACK, C.ST_WINDUP]) {
      for (const n of [0, 1, 2, 3, 4]) {
        for (const t of [0, 4, 15]) {
          Object.assign(a, { st, atkN: n, t, vx: n, buf: n === 4 ? 10 : 0 });
          const frame = studyFrame(a);
          if (frame) clips.add(frame[0]);
        }
      }
    }
  }
  for (const { sheet, frames } of clips) {
    const png = readFileSync(new URL('../packages/sprites/assets/' + sheet.file + '.png', import.meta.url));
    const cols = png.readUInt32BE(16) / sheet.width;
    const rows = png.readUInt32BE(20) / sheet.height;
    assert.ok(Number.isInteger(cols) && Number.isInteger(rows));
    for (const [cell, ticks] of frames) assert.ok(cell >= 0 && cell < cols * rows && ticks > 0, sheet.file);
  }
});

test('stance cancels travel and a run has a flight phase',()=>{
  for(const speed of [0,.5,1]){
    const distance=36+6*speed;
    const contact=.55-.19*speed;
    const start=footfall(0,speed).x;
    for(let i=0;i<20;i++) {
      const t=contact*i/20;
      const foot=footfall(t,speed);
      assert.equal(foot.lift,0);
      assert.equal(Math.abs(foot.roll),0);
      assert.ok(Math.abs(foot.x+t*distance-start)<1e-8);
      assert.ok(Math.abs(footfall(1+t,speed).x-foot.x)<1e-8);
    }
    const epsilon=1e-5;
    const velocity=(footfall(epsilon,speed).x-footfall(1-epsilon,speed).x)/(2*epsilon);
    assert.ok(Math.abs(velocity+distance)<.01,'continuous velocity through contact');
  }
  assert.ok([.43,.93].every(t=>footfall(t,1).lift>0));
  for(let i=0;i<100;i++) assert.equal(footfall(i/100,0).lift*footfall(i/100+.5,0).lift,0);
});

test('accelerating into a run preserves the planted foot and stride phase', () => {
  const { a } = actor(0);
  const last = { ...a, t: 90, vx: 1.1, stride: { phase: .23, weight: 1, sprint: 0, depth: 0, across: 1 } };
  const fast = { ...a, t: 91, x: a.x + 2.2, vx: 2.2, run: 1 };
  const next = advanceStride(fast, last)!;
  assert.ok(next.sprint > 0 && next.sprint < 1);
  assert.ok(next.phase > last.stride.phase && next.phase < .30);
  assert.equal(footfall(next.phase, next.sprint).lift, 0);
});

test('the visual stride respects actual travel, stops, lane turns, freeze and replay',()=>{
  for(const cls of [0,1,2,3]) {
    const {a}=actor(cls);
    const pace=C.HERO[cls].walk;
    const start={...a,t:320,vx:0,vy:0};
    let prev={...start,stride:advanceStride(start)};
    for(let i=1;i<=16;i++) {
      const moving={...start,t:start.t+i,x:start.x+i*pace,vx:pace};
      prev={...moving,stride:advanceStride(moving,prev)};
    }
    assert.ok(Math.abs(prev.stride!.phase-pace*16/36)<1e-6);
    assert.equal(prev.stride!.weight,1);
    assert.deepEqual(advanceStride(prev,prev),prev.stride);
    const turned={...prev,vx:0,vy:pace*.6,y:prev.y+pace*.6,t:prev.t+1};
    const next=advanceStride(turned,prev)!;
    assert.ok(next.phase>prev.stride!.phase && next.across>0 && next.depth>0);
    assert.deepEqual(advanceStride({...turned,frz:4},prev),prev.stride);
    const stopped=advanceStride({...prev,t:prev.t+6},prev)!;
    assert.equal(stopped.weight,0);
    assert.equal(stopped.phase,0);
    const fresh=advanceStride(start,prev)!;
    assert.equal(fresh.phase,0);
    assert.equal(advanceStride({...prev,st:C.ST_ATTACK},prev),undefined);
    assert.equal(advanceStride({...prev,mount:5},prev),undefined);
  }
});

test('all eight movement directions select the same pose across a network snapshot', () => {
  for (const [direction, view] of [[C.IN_UP,'up'], [C.IN_DOWN,'down']] as const) {
    for (const across of [0,C.IN_RIGHT,C.IN_LEFT]) {
      const {s,p,a} = actor(0);
      p.inp = direction | across;
      step(s);
      const copy = byId(decodeState(encodeState(s))!,a.id)!;
      for (const hero of [a,copy]) {
        assert.equal(gaitAction(hero),'walk-'+view+(across ? '-right' : ''));
        if (across) assert.equal(hero.face,across === C.IN_LEFT ? -1 : 1);
        assert.equal(depthView({...hero,st:C.ST_ATTACK}),undefined);
        assert.equal(depthView({...hero,st:C.ST_ROLL}),depthView(hero));
        assert.equal(depthView({...hero,st:C.ST_AIR}),depthView(hero));
      }
    }
  }
  for (const dir of [-1,1]) {
    const {s,p,a} = actor(0);
    p.inp = dir > 0 ? C.IN_RIGHT : C.IN_LEFT;
    step(s);
    assert.equal(gaitAction(a),'walk');
    assert.equal(a.face,dir);
    p.inp=0;
    step(s);
    assert.equal(gaitAction(a),'guard');
    p.inp = dir > 0 ? C.IN_RIGHT : C.IN_LEFT;
    step(s);
    assert.equal(gaitAction(a),'run');
    p.inp |= C.IN_UP;
    step(s);
    assert.equal(gaitAction(a),'run-up-right');
  }
});

test('perspective is bounded, increases toward the camera and filters subpixel drift', () => {
  assert.equal(laneScale(-4),laneScale(0));
  assert.equal(laneScale(C.DEPTH+8),laneScale(C.DEPTH));
  assert.ok(laneScale(0) >= .9 && laneScale(C.DEPTH) <= 1.2);
  assert.ok(laneScale(C.DEPTH)-laneScale(0)>.2);
  for (let i=0;i<C.DEPTH;i++) assert.ok(laneScale(i)<=laneScale(i+1));
  assert.equal(travelAngle({vx:1.5,vy:.14}),0);
  assert.equal(travelAngle({vx:.1,vy:-.6}),-2);
  assert.deepEqual([0,1,2,4,6,8,10].map(dt=>turnStep(-2,2,dt)),[-2,-2,-1,0,1,2,2]);
});

test('every painted fighter loops in step and exposes the fifth strike drawing on contact', () => {
  const clips = spriteSheets(assets + '/painted', 'painted');
  const ticks = (clip: Clip) => clip.frames.reduce((t, [, hold]) => t + hold, 0);
  for (const kind of [C.K_HERO, C.K_REVENANT, C.K_BOSS, C.K_ARCHER, C.K_BOMBER, C.K_BRUTE,
    C.K_HEXER, C.K_HUSK, C.K_RAIDER, C.K_SHIELD]) {
    const hero = kind === C.K_HERO;
    const combos = hero || kind === C.K_REVENANT;
    const count = combos ? C.CLASS_COUNT : kind === C.K_BOSS ? C.STAGES.length : 1;
    for (let sub = 0; sub < count; sub++) {
      const key = kind + '/' + sub + '/';
      assert.ok(clips[key + 'guard/0'].loop);
      assert.equal(ticks(clips[key + 'recoil/0']), 18);
      if (combos || kind === C.K_BOSS) {
        const cast = clips[key + 'cast/0'];
        assert.equal(ticks(cast), hero ? 20 : 30);
        assert.ok(!cast.loop);
      }
      const { width, height, pivotX, pivotY } = clips[key + 'guard/0'].sheet;
      assert.ok(Math.max(pivotX, width - pivotX) <= 128, key);
      assert.ok(pivotY <= (kind === C.K_BOSS ? 172 : 132) && height - pivotY <= 28, key);
      for (const gait of hero ? ['walk', 'run'] : ['walk']) {
        const clip = clips[key + gait + '/0'];
        assert.ok(clip.loop);
        assert.equal(ticks(clip), strideTicks({ kind, sub }, gait === 'run'));
        const cells = new Set(clip.frames.map(([i]) => i));
        for (const view of depthViews) {
          const angle = clips[key + gait + '-' + view + '/0'];
          assert.ok(angle.loop);
          assert.deepEqual(angle.frames.map(([,t]) => t),clip.frames.map(([,t]) => t));
          assert.deepEqual(angle.sheet,clip.sheet);
          for (const [cell] of angle.frames) {
            assert.ok(!cells.has(cell),key+gait+view);
            cells.add(cell);
          }
        }
      }
      const wind = hero ? 0 : C.FOE[kind].windup;
      const duration = hero ? C.HERO[sub].atkTicks : kind === C.K_BOMBER ? C.FOE_HIT_TICK + 1 : 22;
      const hit = hero ? C.heroHitTick(duration) : wind + C.FOE_HIT_TICK;
      for (let combo = 0; combo < (combos ? 3 : 1); combo++) {
        const clip = clips[key + 'attack/' + combo];
        assert.ok(!clip.loop);
        assert.equal(ticks(clip), wind + duration);
        assert.equal(clip.hit, hit);
        assert.equal(cellAt(clip, hit - 1), clip.frames[3][0]);
        assert.equal(cellAt(clip, hit), clip.frames[4][0]);
      }
    }
  }
});

test('the beasts have movement loops, mount impacts and each stage palette', () => {
  const clips = spriteSheets(assets + '/painted', 'painted');
  for (const [kind, hit] of [[C.K_RAM, 1], [C.K_HOUND, 6], [C.K_TOAD, 9]]) {
    assert.ok(clips[kind + '/0/guard/0'].loop && clips[kind + '/0/walk/0'].loop);
    for (const view of depthViews) {
      const gait = clips[kind+'/0/walk-'+view+'/0'];
      assert.ok(gait.loop);
      assert.equal(gait.frames.length,8);
      assert.equal(cellAt(gait,0),cellAt(gait,16));
    }
    const clip = clips[kind + '/0/mounted-strike/0'];
    assert.equal(clip.hit, hit);
    assert.ok(!clip.loop);
  }
  for (const suffix of ['', '-up', '-down']) {
    for (const action of ['scuttle', 'escape']) assert.ok(clips[C.K_CRAB + '/0/' + action + suffix + '/0'].loop);
    for (let sub = 0; sub < 3; sub++) assert.ok(clips[C.K_WISP + '/' + sub + '/hover' + suffix + '/0'].loop);
  }
  for (let sub = 0; sub < 3; sub++) {
    assert.ok(!clips[C.K_WISP + '/' + sub + '/recoil/0'].loop);
  }
});

test('retiming keeps a painted hit pinned and never shows it during anticipation', () => {
  const clip = { ...spark, hit: 5 };
  for (let duration = 6; duration <= 24; duration++) {
    const hit = C.heroHitTick(duration);
    assert.equal(attackTick(clip, hit, hit, duration), clip.hit);
    for (let t = 0; t < duration; t++) {
      const n = attackTick(clip, t, hit, duration);
      assert.equal(n < clip.hit, t < hit);
      assert.ok(n >= 0 && n < 13);
    }
  }
});

test('workshop clips use their own grids, loop only cycles and reject invalid replacements', t => {
  const dir = mkdtempSync(join(tmpdir(), 'cindercrown-clips-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const art = new URL('../packages/sprites/assets/duelist/Attack1.png', import.meta.url);
  const sword = {
    kind: C.K_RAIDER, sub: 0, action: 'attack', combo: 1, hit: 4,
    sheet: { width: 162, height: 162, pivotX: 81, pivotY: 101 },
    frames: [[0, 4], [4, 3], [6, 6]],
  };
  const save = (data: object, name = 'sword') => {
    copyFileSync(art, join(dir, name + '.png'));
    writeFileSync(join(dir, name + '.json'), JSON.stringify(data));
  };
  save(sword);
  save({ ...sword, action: 'guard', combo: 0, hit: undefined, sheet: { ...sword.sheet, density: 3 } }, 'idle');
  const clips = spriteSheets(dir);
  const prefix = C.K_RAIDER + '/0/';
  assert.equal(clips[prefix + 'attack/1'].sheet.file, 'clips/sword');
  assert.equal(cellAt(clips[prefix + 'attack/1'], 13), 6);
  assert.equal(cellAt(clips[prefix + 'guard/0'], 13), 0);
  assert.equal(clips[prefix + 'guard/0'].sheet.density, 3);
  assert.equal(clips[prefix + 'attack/1'].sheet.density, 1);
  for (const bad of [{ frames: [] }, { frames: [[7, 9]] }, { frames: [[1, 0]] }, { hit: 13 },
    { sheet: { ...sword.sheet, density: 0 } }, { sheet: { ...sword.sheet, density: 1.5 } },
    { hit: undefined }, { combo: 3 }, { sheet: { ...sword.sheet, width: 161 } }]) {
    save({ ...sword, ...bad });
    assert.throws(() => spriteSheets(dir), /sword.json/);
  }
  save(sword);
  save(sword, 'duplicate');
  assert.throws(() => spriteSheets(dir), /duplicate/);
});

test('all four charged strikes sync to contact in both directions and survive a room snapshot',()=>{
  for (const [cls,move] of C.CHARGED.entries()) for (const face of [-1,1]) {
    const {s,a,p}=actor(cls);
    Object.assign(a,{x:235,y:42,face});
    s.actors=[a];
    const look=lookOf(a);
    const pose=()=>poseOf(a,look,look.weapon,false,p);
    p.inp=C.IN_ATTACK|C.IN_USE;
    for (let i=0;i<1+swingOf(p).ticks+C.CHARGE_TICKS;i++) step(s);
    assert.equal(a.st,C.ST_CHARGE);
    assert.equal(pose().charge,1);
    assert.equal(p.attacks,1);
    const foe=(dx:number)=>{
      const v={...a,id:s.nextId++,kind:C.K_HUSK,slot:-1,st:C.ST_FREE,x:a.x+face*dx,aiT:200,hitstop:10};
      s.actors.push(v);
      return v;
    };
    const near=foe(move.reach-1);
    const far=foe(move.reach+1);
    const rear=foe(-40);
    const hp=near.hp;
    const remote=decodeState(encodeState(s))!;
    p.inp=remote.players[0].inp=0;
    for (let t=0;t<=C.RELEASE_HIT;t++){
      step(s);
      step(remote);
      assert.equal(a.st,C.ST_RELEASE);
      assert.equal(pose().contact,t===C.RELEASE_HIT);
      assert.equal(near.hp,t<C.RELEASE_HIT ? hp : hp-move.dmg);
      assert.equal(byId(remote,near.id)!.hp,near.hp);
      assert.equal(far.hp,hp);
    }
    assert.equal(p.attacks,2);
    assert.equal(rear.hp<hp,move.back>=40);
    assert.equal(near.burn>0,cls===C.CLS_DANCER);
    assert.equal(near.frz>0,cls===C.CLS_RIME);
    for(let i=0;i<C.RELEASE_TICKS+6;i++) step(s);
    assert.equal(a.st,C.ST_FREE);
    assert.equal(near.hp,hp-move.dmg);
  }
});

test('holding a pickup attack only spends one charge, early release and evade both cancel',()=>{
  for (const exit of ['early','evade','release','hurt']) {
    const {s,a,p}=actor(2);
    s.actors=[a];
    a.x=215;
    p.wpn=7;
    p.uses=3;
    p.inp=C.IN_ATTACK;
    for(let i=0;i<1+swingOf(p).ticks;i++) step(s);
    assert.equal(a.st,C.ST_CHARGE);
    assert.equal(p.uses,2);
    if(exit!=='early') for(let i=0;i<300;i++) step(s);
    assert.equal(a.st,C.ST_CHARGE);
    assert.equal(p.attacks,1);
    if(exit==='hurt') {
      s.items.push({id:s.nextId++,kind:C.IT_PROJ,a:C.PR_ARROW,b:10,c:1,own:-1,
        x:a.x+6,y:a.y,z:16,vx:-6,vz:0,t:0});
    } else p.inp=exit==='evade' ? C.IN_ATTACK|C.IN_EVADE : 0;
    step(s);
    assert.equal(a.st,exit==='early' ? C.ST_FREE : exit==='release' ? C.ST_RELEASE :
      exit==='hurt' ? C.ST_HURT : C.ST_ROLL);
    p.inp=0;
    for(let i=0;i<30;i++) step(s);
    assert.equal(p.attacks,exit==='release' ? 2 : 1);
    assert.equal(p.uses,2);
  }
});

test('landings compress, freeze in hitstop and settle without delaying travel',()=>{
  const {a}=actor(0);
  const air={...a,st:C.ST_AIR,t:22,vz:-4,z:3};
  const grounded={...a,st:C.ST_FREE,t:0,vz:0,z:0};
  const stride=advanceStride(grounded,air)!;
  assert.ok(stride.settle!>0);
  const previous={...grounded,stride};
  assert.equal(advanceStride(grounded,previous),stride);
  const walking=advanceStride({...grounded,x:a.x+1,vx:1,t:1},previous)!;
  assert.ok(walking.phase>0 && walking.settle!<stride.settle!);
  assert.equal(advanceStride({...grounded,t:12},previous)!.settle,0);
});

test('prolonged stuns never extrapolate the weapon past the recovery pose',()=>{
  const {a}=actor(0);
  const iron={...a,kind:C.K_IRONBACK,st:C.ST_HURT,ai:1};
  const look=lookOf(iron);
  for(let t=0;t<66;t++) {
    const [x,y,angle]=poseOf({...iron,t},look,look.weapon,false).key;
    assert.ok(Math.abs(x)<20 && Math.abs(y)<20 && Math.abs(angle)<100);
  }
});
