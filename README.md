# Cindercrown: Cursed Bloodlines

An original co-op belt-scrolling brawler for the browser, running entirely on the Cloudflare Workers Free plan.
Up to four players share a room over WebSockets; one Durable Object per room runs the authoritative simulation.

Live: https://cindercrown.begiarenhezurra.workers.dev

## What is in it

- Four heroes (hammer / twin sabres / spear / crescent glaive), each with its own element: stone, flame, storm, frost.
  Combos, run tackles, leaping cleaves, a spin attack, throws, a dodge roll (**I** or double-tap up/down), hit chains, pits,
  three rideable beasts, and a hoard crab that drops flasks.
- Evade on foot with **I** (Roll on touch, RB on a controller). Hold a direction for an eight-way roll or release
  movement to retreat. The colored trail marks the protected part of the roll. Pits still cause falls.
- Ten stages take the party from Kilnroad Outskirts through Mirefen Hollow, Saltwind Quay,
  Amberglass Dunes, The Sundered Span, Lumendeep Mines, Frostspine Pass, Starfall Observatory
  and Rosebell Abbey to the Hall of the Cinder Crown. Fight through 52 waves and ten bosses.
  Dodge Khepri’s beams in the open lane, step away from Orun’s converging cracks and slip
  through the gaps between Lady Briar’s petals.
- From Mirefen onward, enemies recover between attacks 5–10% faster. Boss specials follow the
  same progression. Your dodge timing stays the same, and revenants keep their own rhythms.
- In Solo and Practice, press **Esc** or **P** to pause. **Save & leave** suspends one solo run
  in this browser. **Continue** opens it paused and clears the slot. Save again before leaving
  if you want to return later. Practice and co-op leave the slot alone.
- Hover over a hero portrait or focus it with the keyboard to preview the fighter. Open **Practice**,
  pick any stage, then choose **Full stage** or **Boss only**. You can try your Hearth loadout
  without changing your save. Leave the fight to return to the stage picker.
- Watch the edges of the screen during fights. Twenty-three waves call in reinforcements. The name, arrow and
  countdown tell you who is coming and from which side.
- Ten limited-use weapons drop from breakable objects. The Sun Fan spreads three burning feathers,
  the Briar Hook pulls enemies close, the Arc Rod chains lightning between targets and the Hail Drill
  freezes a whole line. You can also find Emberbrand, Skylance, Titan Maul, Hunter's Bow, Rime Chakram
  and Bomb Satchel. The rack near each stage entrance grants a weapon and a flask once per party.
- Walk near loot to collect it. Food heals, flasks refill magic and runes add missing elements.
  Weapons and racks equip automatically if you have your starting weapon or refill a matching
  weapon. Press **J** at a swap prompt to take different gear. The closest eligible teammate gets each pickup.
  Cursed shards still require close contact.
- Regular strikes reach 50 pixels for the Warden, 44 for the Ashdancer, 60 for the Stormspear
  and 54 for the Rimeweaver. Longarm adds six pixels per level.
- Break cage locks to free a smith for 300 points and a weapon. Smash frost crystals to freeze nearby enemies.
  Fences stop arrows and slow pursuers. Vault or break them. Jump the spikes when they flash, or strike to disarm.
- Press **J** (Use on touch, Y on a controller) to kick a powder keg, fire a cannon down its lane or ring a bell
  to heal the party by 25 HP. Each cannon and bell works once per party. You can also hit kegs to light the fuse.
  Explosions from kegs can ignite more kegs and hurt foes without hurting allies.
- Pip pilots the stolen Magpie. Follow her radio calls through ten stages to find her sister Kit.
  There are twenty smiths, two in each stage. The first rescue unlocks air support against every remaining
  boss and a bonus rune on supply flights. Each of the first three rescues adds a bomb to the plane.
  The crew stays aboard between stages and changes the ending. A new run starts with an empty plane.
- Each stage shuffles five events across its regular waves. Collect parachute drops, lead enemies
  into friendly blue bomb circles or ride a stampeding mount. A gold payroll wagon takes three hits
  to open. Destroy a siege crawler in four hits before it fires its two volleys, or dodge the red marks.
- Boons: after each stage every player picks one of three upgrades (ten boons, three levels each).
- **Ritual fusion magic.** Magic opens a 2.5 s circle without pausing the fight. Allies who step in and press
  Magic add their flasks and element. Four elements combine into fifteen spells. Watch the seals
  around the circle light up as allies join, then look for the summoned spirit above the caster.
- **Quick spells.** On foot, hold down and tap Magic to spend one flask and keep your rune for a ritual.
  The Warden's Oak Ward halves damage and blocks arrows and ice bolts. The Ashdancer's Sunbird burns
  through a lane. The Stormspear's Cyclone gathers and launches foes. The Rimeweaver's Rime Orbit
  follows you and freezes nearby enemies. Let a quick spell end before casting it again.
- **Revenants.** When a party wipes, its top scorer is written to D1 and Workers AI names the corrupted version
  (one call per wipe, with a deterministic fallback). The next party on that stage is ambushed by it.
- **The crown's whisper.** Slain revenants drop cursed shards (faster attacks). If two or more shard-bearers
  reach the end, they get 20 seconds to duel for the crown, or kneel together to break the curse.

## Solo Hearth

Open **Solo Hearth** under the hero cards. Start with one spark. Pick **Vigor** for more health or
**Might** for more damage, then press **Solo run**. All four heroes share this browser's save.
The fire in the middle of the map shows your starting stats, best score, stages cleared and wins.

- **Levels.** Solo starts with 15 extra HP, two flasks and 15% damage reduction. Score points, clear
  stages and finish runs to earn XP. Level 2 costs 100 XP. Each following level costs 15 XP more
  than the previous one. A scoreless defeat earns 67 XP. Each level up to 40 grants 3 HP, 1% more
  damage and a spark. Health and damage increases apply during the run. Existing saves keep their
  level and progress toward the next one.
- **Paths.** Spend a spark on a star connected to the fire or another lit star. Follow the four
  routes and their shortcuts to stack permanent boons and unlock the four spells at the corners.
  The boons you pick between stages last for the current run.
- **Veil.** Light the first star on any Paths branch to open its matching route in the eclipse.
  Each step costs one spark. Learn two permanent techniques and a quick spell on each route.
  Stone grants Earthshaker, Last Stand and Iron Halo. Flame grants Cinderstep, Kindling and Starfall.
  Storm grants Skybound, Echo Edge and Thunder Gate. Frost grants Winter Feast, Cold Snap and Winter Star.
  Choose a learned spell in **Spells**. The techniques take effect automatically.
- **Armory.** Anything you pick up joins your collection of ten weapons. Equip one to receive
  it with full charges every life. Find gear in the field or forge it for six ore. Temper it up
  to rank four for one extra damage and 20% more charges per upgrade.
- **Spells.** Earn a garden day with a hero to teach their quick spell to everyone. Light stars
  to unlock Springwell (healing and cleansing), Wildfire (four bursts), Storm Kite (a lightning
  companion) and Moon Snare (freeze and shatter). Choose a quick spell before the run.
  Hold Down and tap Magic on foot to cast it for one flask. Rituals still use your hero's element.
- **Garden.** Earn one day and one ore when you reach 300 points or finish a run, once per run.
  Score and stage clears also earn ore. Harvest Honeyroot after one day for XP, Ironberry after two
  for ore or Starbloom after three for sparks. Replant for free. More plots open at levels 3 and 6.

The game saves rewards as you earn them in local storage under `cc.hearth.v1`. Leaving keeps banked
progress and ends the current fight. Clearing site data removes the save. Online rooms, the demo and
autoplay run independently of the Hearth.

## Stage traps

| Stage | What to watch for | How to counter it |
| --- | --- | --- |
| Kilnroad Outskirts | Furnace vents flash before they erupt. | Lure enemies into the fire or hit the grate twice to seal it. |
| Mirefen Hollow | Thorn blooms pull you toward their jaws. | Jump out as the ring shrinks or cut the roots. |
| Saltwind Quay | Admiral Brine fires a broadside that sweeps a lane. | Move up or down before the first shell hits. Use the cannons against the raiders. |
| The Sundered Span | Saw blades travel out and back along rails. | Jump both passes or smash the drive at the end of the rail. |
| Frostspine Pass | Dragon sentries fire two freezing bolts in succession. | Press **Use** at a sentry to turn it against your enemies. |
| Starfall Observatory | Astra drops stars in a ring, then strikes the center. | Stay inside the ring until the outer stars hit, then roll out. |
| Hall of the Cinder Crown | Paired pylons electrify the lane between them. | Break either pylon to cut the link and drop a flask. |

## Controls

| Action | Keyboard | Gamepad | Touch |
| --- | --- | --- | --- |
| Move | Arrows or WASD | Left stick or D-pad | Slide the left stick |
| Attack | J (Z always strikes) | A | Attack |
| Charged attack | Hold J or Z, release on the chime | Hold A, release | Hold Attack, release |
| Jump | K, X or Space | B | Jump |
| Ritual | L or C | X | Magic |
| Quick spell | Hold ↓ or S and tap L or C | Down + X | Stick down + Magic |
| Use | J at a prompt, or U, V or Shift | Y | Use |
| Evade | I | Right bumper | Roll |

Press J to attack or use the object shown in the prompt. Down + J dismounts.
In **Practice → Magic**, preview all 27 spells and choose **Try spell** to use one
in the last stage you selected. Flasks refill after the spell ends. Hold Down
and tap Magic for the Quick and Veil books. Tap Magic alone for Rituals and
Frost. Practice leaves your unlocks and saved run alone.

In **Practice → Rivals**, try the four new encounters on foot or mounted.
Strike a Kegkicker’s rolling barrel to return it. Break a Rimecaller’s crystal
or jump over the frost ring. Beat the Beastbinder to the loose hound, or
lure Ironback into a fence to interrupt the charge.

You can also pick a mount before launching a full stage or boss fight.
The toad lashes with J and slams down with K followed by J in midair.
Steer a ram charge with W or S and pull back to brake. Move or turn between
the hound’s three bursts of flame. Tap K after contact to jump out of an
attack, or tap J near the end to chain another one.

Hold Down + J in a duel to kneel. Press J alone to strike while mounted or in a duel.

On foot, keep Attack held after a normal swing. Steer to aim or evade to cancel. Release once
the meter fills for a class attack. Only the opening swing spends a weapon charge.
Brakka's Faultline knocks down nearby enemies. Sirel's Ember Cross sets enemies on fire.
Oona's Sky Splitter pierces a long lane. Ysolde's Whiteout freezes foes on both sides.

Hold a direction while pressing Evade to roll that way. Leave movement neutral to retreat.
On a phone, keep your left thumb on the stick while tapping actions with your right thumb.
Play in landscape on a touchscreen. The stick and buttons sit over the game and fade when your
hero passes behind them. Turning upright pauses solo play. Online rooms keep running.
On touch devices, starting a run requests fullscreen. Use the four-corner
button to switch modes. Exiting switches off automatic entry until you turn
it back on. If the browser blocks fullscreen, use the button to see Home
Screen instructions. Launch the installed game from its icon.

## Layout

| Path | Role |
| --- | --- |
| `shared/` | Deterministic simulation, binary protocol, constants. Runs in the browser and in the Durable Object. |
| `worker/` | Router, `MatchRoomDO` (SQLite-backed, hibernating WebSockets), Workers AI revenant generator. |
| `packages/sprites/` | Fighter art, animation, sheet loader and offline workshop. |
| `client/` | Canvas renderer, WebAudio synth, input, prediction and reconciliation. |
| `test/`, `scripts/e2e.ts` | Headless simulation tests; end-to-end multiplayer check. |

## Art and animation

Run `npm run sprites` and open **dist/sprites.html** in a browser. The workshop works offline.
Choose a fighter and a move, scrub the timeline, or use **Contact** to jump to the hit.
**Onion skin** shows the poses two ticks either side. **Mirror** flips the preview only.
Select **Walk up** to see a character recede or **Walk down** to see them approach.
The **up-right** and **down-right** moves show three-quarter views. Mirror them to inspect
the opposite direction. The workshop keeps the foot pivot and scale fixed for editing.

The original cast is the default. To compare two complete sets of CC0 character art, select
**Raider · CC0** or **Shield-bearer · CC0** in the workshop. Use `/?autoplay=1350&immortal&sprites=cc0`
in the game to swap in both on foot. The default game uses CC0 spin and impact effects.
See [sheet credits and other packs](packages/sprites/assets/CREDITS.md).

### Draw and pack the original roster

The `@cindercrown/sprites` workspace owns the drawings, player and workshop. Its
`art/` directory is the editable source for the baked sheets.

The four playable heroes and their revenants use the pieces in
`assets/wardrobe.png`. Change a piece in place, or update its source rectangle
and registration mark in `src/wardrobe.ts`. In `src/dress.ts`, each arm and leg
has three joint positions measured on the original drawing. One drawing unit
equals one texture pixel, and six equal one game unit. Leave two transparent
pixels around each part for sampling during rotation. Keep the sole at y = 569.
The same rig draws selection cards, combat and workshop previews. Custom
workshop clips take priority. The game waits for the costume textures
to decode before the first frame and keeps baked art for load failures.

The seven enemy types and the original five bosses use `assets/company.png`. Each entry
in `src/company.ts` registers the body, back, two legs and two arms. Each
limb has an upper and lower cut and three pivots. The first pivot attaches
to the torso, the middle bends, and the last anchors a foot or grip.
`src/adversary.ts` solves the joints as the actor moves. Weapon placement and
trail lengths live in `src/armory.ts`. Admiral Brine and Astra have front and
back views in `assets/regents.png`. They share Orrik’s and the hexer’s limb
rigs respectively. The front and rear views of Khepri, Orun and Lady Briar
are in `assets/overlords.png`.

`assets/menagerie.png` holds the hero cloaks, mounts, wisps, crab, weapons,
summons and stage props. Look up their rectangles in `src/menagerie.ts`.
`company.png` and `menagerie.png` use a 260-unit drawing grid sampled at 390 pixels per
cell. Each tuple contains the atlas x, y, width, height and two offsets from
the source cell origin in texture pixels. Keep three transparent pixels
around every cut. Use `part` to move a joint or `decoration` for a fixed
destination rectangle. `src/mount-motion.ts` tracks distance traveled, landing and
attack timing for the rider and saddle. `src/companions.ts` positions the feet,
head and body using that shared pose.

Run `npm test` to check registration and padding. With Chrome installed, run
`node scripts/stability.mjs` to check for abrupt pixel changes, missing parts
during strides and changes when replaying a frozen pose.

#### Baked sheets and attack timing

- Draw boots and weight shifts in `stances.ts`, gait poses in `stride.ts`, and leaning
  coats, hair and cloth in `silks.ts`. The layers reuse heads and weapons from `src/`.
- Set the collar, both grips and cloth pose for each attack in `combos.ts` or `rivals.ts`.
  The fifth drawing lands on the hit tick. Edit `src/trails.ts` for the live arc or `effects.ts` for the baked arc and ground burst.
- Edit casts and hit reactions in `channel.ts`. Quick spell effects and projectiles are drawn
  at runtime in `src/sorcery.ts`. The stage machines and their warning marks live in `client/machines.ts`.
- Edit the fallback mounts, crab and three wisp palettes in `beasts.ts`. `atlas.ts` defines
  the order and holds of the drawings and packs them around a common ground mark.

After editing the drawings, run `npm run paint` with Google Chrome installed. Commit the
generated PNG and JSON files in `packages/sprites/assets/painted/` along with the source.
The packer checks for empty frames, clipping, blended edges and palette overflow.
Normal builds read the checked-in sheets. Run `npm run sprites` to preview changes.
The game preloads the four heroes and loads other characters on first appearance.

### Replace a move

1. Select the character and move. For external art, click **Try PNG strip** and choose one horizontal
   row of equal-sized, right-facing frames with transparency. Check the estimated frame count and foot
   pivot. For a strike, set **Hit frame** to the first drawing that should land, counting from 1.
2. Click **Save PNG** and **Save frame data** before switching moves. Imported strips keep their source
   pixels. For original art, the workshop exports an eight-column grid with one cell per game tick.
   Standard cells are 256×160 with feet at (128, 132). Boss cells are 256×200 with feet at (128, 172).
   Edit the PNG in a pixel editor. The game adds the exterior outline.
3. Create `packages/sprites/assets/clips/` and put both files there with the same base name, such as
   `sirel-attack-1.png` and `sirel-attack-1.json`. Run `npm run sprites` to check the result, then
   `npm run build` for the game. Restart the watcher after changing sheet files.
   A file in `clips/` overrides just the selected move. Remove the pair and rebuild to restore it.

The JSON selects the actor by `kind` and `sub`, then the `action` and zero-based `combo`. Each
`frames` entry is a pair of zero-based cell index (row order) and hold time in 60 Hz ticks.
`sheet.width` and `sheet.height` measure one cell. `pivotX` and `pivotY` are relative to its top left.
All four values are texture pixels. `sheet.density` gives the number of texture pixels per
game unit. It defaults to 1 for existing sheets. Workshop exports use 3 across
the built-in roster. Imported strips retain their own pixels and use 1.
For ground attacks and charged releases, `hit` is the zero-based **tick** of impact, including enemy windup. The renderer
retimes startup and recovery separately to preserve contact when attack speed changes. Movement
and idle loops repeat. Other clips hold the last frame until the actor changes state. Mounted riders
and heroes holding pickup weapons use the articulated poses so the equipment stays visible.

### Spell animation

Each cast uses the run seed and item ID for its direction, rhythm, paths
and fracture pattern. The painted sprites and fluid effects share the same
motion helpers in `packages/sprites/src/casting.ts`. Hit ticks and damage
stay in the simulation. The Practice preview uses the same sprite functions
with a separate particle field so you can switch spells freely.

### Renderer

The game uses a 480×270 playfield with a 1440×810 drawing buffer.
After sustained late frames, the world switches to 960×540 with fewer silhouette passes.
The HUD stays sharp and the simulation still targets 60 ticks per second. Use `?quality=fast`
or `?quality=full` to lock one setting. Run `node scripts/performance.mjs http://127.0.0.1:8787`
to sample six fights in Chrome. Append `--software` to check performance without GPU acceleration.
The renderer draws each character at its projected size and snaps the foot pivot to the
active pixel grid. The finished sprite and outline land at 1:1 in the world buffer.
On load, `src/texels.ts` boosts local contrast in the costume textures. Moving joints
keep subpixel sampling so small facial details stay steady as the character turns.
The HUD caches portraits at the device's pixel size. The source PNGs stay unchanged.
Run `node scripts/stability.mjs` to check pose playback and movement across the roster in Chrome.

`src/treasure.ts` and `src/fixtures.ts` in the sprites package draw pickups,
weapons and breakables at three pixels per world unit. For older sheets,
`src/detail.ts` traces contours one cell at a time and caches up to 16 MiB of
decoded frames. Native dense sheets and custom clips bypass this pass.
Each stage has a 2016×294 road texture. `client/terrain.ts` lights it and adds
fixtures before projection. `client/districts.ts` supplies 47 buildings, plants,
machines and props to the parallax layers and interactive scenery.
The ten WebP skies run at one source pixel per drawing-buffer pixel with
extra space for camera shake. `client/roadside.ts` applies fine details to
the nearer scenery before play. `client/gallery.ts` shares a 48-icon sheet
between the Hearth, title, touch buttons, pickups and HUD. The procedural
backgrounds and tiny symbols remain available if a texture fails to load.
Run `node scripts/gallery.mjs http://127.0.0.1:8787` against the local game
to check the artwork and both wide and compact layouts.

`packages/sprites/src/pixels.ts` turns palette-keyed rows into cached canvases at startup.
Each character in a row is one pixel and a dot is transparent. Edit the art in `heroes.ts`, `foes.ts`,
`weapons.ts` and `details.ts`. The HUD uses the rig's head and collar. Lobby icons use the small portraits.
`expressions.ts` places animated eyes, mouths, ornaments and revenant masks on those drawings.
The workshop previews Charge and Release with their effects. Exports keep the fighter separate
from the elemental effects in `charges.ts` so they can scale with reach in the game.

`spirits.ts` draws articulated summons. `rituals.ts` handles the invitation, seal, terrain and release.
The renderer samples remaining spell ticks and uses `RITUAL_IMPACT` for the first strike of each ritual.
`enchantments.ts` draws the silhouettes behind combatants and `sorcery.ts` splits the quick spells
into two passes around them. Keep these layers tied to simulation time during hitstop.

The four elements share a 160×90 velocity grid in `packages/sprites/src/flow.ts`. Pressure,
curl and buoyancy carry the colours around moving obstacles. Tune jets, pulses and vortices in
`spell-flow.ts` and the pixel ramps, sparks and reflected light in `flow-art.ts`. The output is
480×270. `client/magic.ts` projects fighters, loot, projectiles, pits and scenery through the road
camera. It limits catch-up to two steps per frame, clears the grid between stages and suspends the
solver once the last wake dissipates. Reduced motion dims the fluid and omits the moving highlights,
reflections and loose particles. All interaction with the flow is visual and local to the client.
Use `/?autoplay=316&seed=3&flasks&immortal` to watch a four-hero cast.

`costumes.ts` defines proportions, colors and weapons. `strikes.ts` holds the
weapon and combo keyframes. `sheets.ts` plays painted clips and replacements.
`dress.ts` and `adversary.ts` assemble the articulated heroes and enemies.
`creatures.ts` handles mounts, wisps and the crab.

In live play the renderer saves a visual stride for each actor. In `motion.ts`,
`advanceStride` uses distance traveled to advance the cycle, blends between
walking and running, and holds the pose on frozen ticks. `footfall` moves the
supporting boot back at road speed while the other boot lifts and rolls forward.
The same phase drives knee bend, shoulder movement and the weapon swing.
The workshop can sample poses directly from the animation tick.

`camera.ts` projects the surface and the direction of each step through the
same lens. The horizon follows the local hero's depth and the vanishing point
shifts along the road. Reduced motion fixes the camera angle. Combat ranges
and pit edges stay in world coordinates.

`backdrop.ts`, `roadside.ts` and `landmarks.ts` build the parallax layers.
Once a stage's painted horizon and districts load, the older procedural
silhouettes behind them are skipped, so the two densities never mix.

`client/kit.ts` holds the shared interface parts: colours, lettering, panels, gauges,
hit pips, key caps, ground rings and light pillars. Use it for new HUD or warning
art. Keep its colours in step with `:root` in `client/index.html`, and draw
props in thirds of a world unit to match the painted sheets.

`terrain.ts` and `inlays.ts` paint the road and its stage-specific details.
`rifts.ts` and `sites.ts` use the pit and prop positions in
`shared/constants.ts` to anchor broken edges, platforms and debris. `scenery.ts` draws the interactive
objects, from fuses and spike warnings to the smith's escape.
Display lettering uses a local copy of
Jersey 10 under the [SIL Open Font License](client/fonts/OFL.txt).

## Netcode

- The room simulates at 60 Hz and broadcasts one binary snapshot every 4 ticks (15 Hz).
  The camera moves forward only, so the simulation loads props 80 pixels before they enter view and removes
  them 80 pixels behind the screen. Snapshot size scales with nearby actors and items.
- Clients send a 12-byte packet with their last 4 inputs, and send nothing while input is unchanged
  (the room repeats the last input); a heartbeat goes out every 1.5 s.
- Each input packet carries four evade flags in a former padding byte. The snapshot stores current and previous
  inputs as 16-bit masks. Snapshots also carry a 32-bit route seed and an 8-bit rescue count.
  A 16-bit mask tracks the revenants slain across the ten districts.
  Deploy the browser bundle and Worker together when this layout changes.
- Clients predict with the same simulation: on each snapshot they take the server's world and replay their
  unacknowledged inputs, then smooth the correction.

## Free-plan budget

- Incoming WebSocket messages bill at 20:1, so four busy players cost about 3 requests/s against 100,000/day.
- An empty or lobby-only room has no timer and hibernates; pings are answered by the runtime without waking it.
- SQLite is written once per stage (a checkpoint), D1 once per wipe or finished run, Workers AI once per wipe.

## Commands

```sh
npm install
npm run dev        # build client, apply local D1 migration, wrangler dev
npm run paint      # repack edited drawings with local Chrome
npm run sprites    # build the offline sprite workshop
npm test           # simulation, protocol and animation tests
npm run typecheck
node --experimental-strip-types scripts/e2e.ts http://localhost:8787   # needs `npm run dev` running
node scripts/touch.mjs http://localhost:8787   # check rotation and multitouch in Chrome
node scripts/hearth.mjs http://localhost:8787  # check a full solo save and harvest across reloads
npm run deploy     # build, apply remote migration, wrangler deploy
```

To deploy to another account: `npx wrangler d1 create cindercrown_db`, then put the printed id in `wrangler.jsonc`.

Screenshot hooks: `/?demo=1500` runs a fast-forwarded fight behind character selection; `/?autoplay=900&immortal` starts a bot-driven run
(`&stage=0..9`, `&wpn=N`, `&boss`, `&boon`, `&flasks&cast=30`, `&rev`). Add `&seed=N` to repeat a route in autoplay.
The saved stage IDs in campaign order are 0, 1, 5, 7, 2, 8, 3, 6, 9, 4. The Hall remains 4
so earlier revenants keep their territory. Use `chapter(stage)` for pacing and display order.
Try `/?autoplay=250&seed=3&immortal` for a bombing run or change the seed to 1 for the siege crawler.
