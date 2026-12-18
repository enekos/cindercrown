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
| `client/` | Canvas renderer (all art procedural), WebAudio synth, input, prediction and reconciliation. |
| `test/`, `scripts/e2e.ts` | Headless simulation tests; end-to-end multiplayer check. |

## Netcode

- The room simulates at 60 Hz and broadcasts one binary snapshot every 4 ticks (15 Hz, about 870 bytes for two players; breakable props are most of it).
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

Screenshot hooks: `/?demo=1500` fast-forwards the menu's attract fight; `/?autoplay=900&immortal` starts a bot-driven run
(`&stage=0..4`, `&wpn=N`, `&boss`, `&boon`, `&flasks&cast=30`, `&rev`).
