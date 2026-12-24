# Cindercrown sheet credits

`painted/` contains Cindercrown's original roster. Its pixel drawings, poses and
costume layers live in `../art/` and `../src/`. Run `npm run paint` from the
repository root to rebuild the baked sheets.

`wardrobe.png` contains articulated parts for the four heroes and their
revenants. The front views come from the Gemini design sheet made from the
original Cindercrown sprites. The original back views remain as fallbacks.
`../src/wardrobe.ts` registers the pieces for `../src/dress.ts`.

`company.png` and `menagerie.png` contain original Cindercrown artwork
generated with Gemini and cut into transparent parts for this game.
The first contains the seven enemy rigs and five bosses. The second contains
their equipment, new rear views for the heroes, creatures, apparitions, props,
the smith and Pip. Registration, joint positions, animation and effects are
authored in `../src/`. These textures are separate from the baked sheets and
are never overwritten by `npm run paint`.

The original WebP artwork was created with Gemini for Cindercrown. The first
five panoramas (`horizon-0.webp` through `horizon-4.webp`) supply the distant scenery. `cards.webp` uses crops
of those scenes behind the heroes. `title.webp`, `observatory.webp`,
`veil.webp` and `garden.webp` are the menu illustrations. `insignia.webp`
holds 48 transparent symbols, arranged in eight rows of six 160×160 cells.
See `client/gallery.ts` for their registration and `scripts/gallery.mjs` for
a browser check. The workshop uses its own offline character sheets.

Two more sheets contain original scenery created with Gemini for Cindercrown.
`districts.webp` holds 24 transparent buildings, plants, machines and props.
`client/districts.ts` registers their source rectangles. The five 2016×294
strips in `surfaces.webp` follow the original stage IDs. `client/terrain.ts` adds lighting
and fixtures to each road before the camera projects it.

The following original artwork was generated for Cindercrown with OpenAI Imagegen.

- `wordmark.webp` and `portraits.webp` supply the title and hero portraits.
- `regents.png` contains front and back views of Admiral Brine and Astra the
  Unblinking. The live rigs combine these with limbs and weapons from the existing cast.
- `horizon-5.webp`, `horizon-6.webp`, `paving.webp` and `landmarks.webp` supply
  the skyline, road and foreground for Saltwind Quay and Starfall Observatory.
- `overlords.png` supplies the front and back views for Khepri, Orun and Lady Briar.
- `horizon-7.webp` through `horizon-9.webp`, `stoneways.webp` and `shrines.webp`
  supply the skies, roads and scenery for Amberglass Dunes, Lumendeep Mines and Rosebell Abbey.
- `details.webp` holds the grates, bridge post, snowman, lantern, ferns,
  parachute drop and burning shell used across the campaign.

The following three packs carry the [CC0 1.0 dedication](CC0.txt).
Their PNG files are unmodified. The folder and file names below are local.

- `arcs.png` is the no-halo sheet from [Sword Slash v1](https://skulitom.itch.io/sword-slash-pixel-fx) by Skulitom Rivskiy, made with Pixelbolt.
- `duelist/` uses [Fantasy Warrior](https://luizmelo.itch.io/fantasy-warrior) by LuizMelo. Hurt was named Take hit.
- `sentinel/` uses the Skeleton from [Monsters Creatures Fantasy](https://luizmelo.itch.io/monsters-creatures-fantasy) by LuizMelo. Hurt was named Take Hit.

The two character sheets are opt-in studies for the Raider and shield-bearer.
Of these three packs, only the effects sheet loads in the default game.

## Additional CC0 strips for the workshop

- [Martial Hero](https://luizmelo.itch.io/martial-hero) by LuizMelo. Try Attack1.png with six 200×200 frames, pivot (100, 122) and hit frame 5. The wide sword trail suits a long-reaching move.
- [Warrior with Axe](https://karsiori.itch.io/pixel-art-warrior-with-axe) by karsiori. The free first part includes an eight-frame swing. Try the Attack 1 strip with 95×87 cells, pivot (47, 87) and hit frame 4. Recheck the pivot for walking and idle because the cell sizes change.
