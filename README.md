# Cindercrown: Cursed Bloodlines

An original co-op belt-scrolling brawler for the browser, running entirely on the Cloudflare Workers Free plan.
Up to four players share a room over WebSockets; one Durable Object per room runs the authoritative simulation.

Live: https://cindercrown.begiarenhezurra.workers.dev

## What is in it

- Four heroes (hammer / twin sabres / spear / crescent glaive), each with its own element: stone, flame, storm, frost.
  Combos, run tackles, leaping cleaves, a spin attack, throws, a dodge roll (double-tap up/down), hit chains, pits,
  three rideable beasts, and a hoard crab that drops flasks.
- Five stages, each with its own enemies, hazard and boss: Kilnroad Outskirts, Mirefen Hollow, The Sundered Span,
  Frostspine Pass, Hall of the Cinder Crown. Foes include archers, shield-bearers (block from the front), hexers,
  wisps and bombers.
- Six pick-up weapons with limited uses (Emberbrand, Skylance, Titan Maul, Hunter's Bow, Rime Chakram, Bomb Satchel),
  found by smashing barrels, crates, urns and chests. Runes add a second element to your next spell.
- Break cage locks to free a smith for 300 points and a weapon. Smash frost crystals to freeze nearby enemies.
  Fences stop arrows and slow pursuers. Vault or break them. Jump the spikes when they flash, or strike to disarm.
- Press **E** (Use on touch, Y on a controller) to kick a powder keg, fire a cannon down its lane or ring a bell
  to heal the party by 25 HP. Each cannon and bell works once per party. You can also hit kegs to light the fuse.
  Explosions from kegs can ignite more kegs and hurt foes without hurting allies.
- Boons: after each stage every player picks one of three upgrades (ten boons, three levels each).
- **Ritual fusion magic.** Magic opens a 2.5 s circle without pausing the fight. Allies who step in and press
  magic add their flasks and their element: fifteen spells from four elements.
- **Revenants.** When a party wipes, its top scorer is written to D1 and Workers AI names the corrupted version
  (one call per wipe, with a deterministic fallback). The next party on that stage is ambushed by it.
- **The crown's whisper.** Slain revenants drop cursed shards (faster attacks). If two or more shard-bearers
  reach the end, they get 20 seconds to duel for the crown, or kneel together to break the curse.

## Layout

| Path | Role |
| --- | --- |
| `shared/` | Deterministic simulation, binary protocol, constants. Runs in the browser and in the Durable Object. |
| `worker/` | Router, `MatchRoomDO` (SQLite-backed, hibernating WebSockets), Workers AI revenant generator. |
| `client/` | Canvas renderer, pixel art, WebAudio synth, input, prediction and reconciliation. |
| `test/`, `scripts/e2e.ts` | Headless simulation tests; end-to-end multiplayer check. |

## Art and animation

The game uses a 480×270 playfield. `client/pixels.ts` turns palette-keyed rows into cached canvases at startup.
Each character in a row is one pixel and a dot is transparent. Edit the artwork in `heroes.ts`, `foes.ts`,
`weapons.ts` and `details.ts`. Hero heads double as lobby and HUD portraits.

`figures.ts` poses the pieces relative to the feet and collar. The selection cards in `selection.ts` use the
same poses as the fight. `backdrop.ts` and `roadside.ts` build the parallax layers. `scenery.ts` draws interactive
objects, from fuses and spike warnings to the smith's escape. Edit their positions in `shared/constants.ts`.
Display lettering uses a local copy of
Jersey 10 under the [SIL Open Font License](client/fonts/OFL.txt).

## Netcode

- The room simulates at 60 Hz and broadcasts one binary snapshot every 4 ticks (15 Hz).
  The camera moves forward only, so the simulation loads props 80 pixels before they enter view and removes
  them 80 pixels behind the screen. Snapshot size scales with nearby actors and items.
- Clients send a 12-byte packet with their last 4 inputs, and send nothing while input is unchanged
  (the room repeats the last input); a heartbeat goes out every 1.5 s.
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
npm test           # simulation and protocol tests
npm run typecheck
node --experimental-strip-types scripts/e2e.ts http://localhost:8787   # needs `npm run dev` running
npm run deploy     # build, apply remote migration, wrangler deploy
```

To deploy to another account: `npx wrangler d1 create cindercrown_db`, then put the printed id in `wrangler.jsonc`.

Screenshot hooks: `/?demo=1500` runs a fast-forwarded fight behind character selection; `/?autoplay=900&immortal` starts a bot-driven run
(`&stage=0..4`, `&wpn=N`, `&boss`, `&boon`, `&flasks&cast=30`, `&rev`).
