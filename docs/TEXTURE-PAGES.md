# Level texture pages

A native family pack (`graph.json` under `public/assets/village-native/` or `public/assets/troops-native/`) draws every level of a building or troop from shared atlases. The Town Hall's main atlas is 3002×3066 texels, about 37 MB of GPU memory, and a Level 2 Town Hall samples about 4% of it; a Level 1 Barbarian loaded the art of all thirteen Barbarian levels. Phones paid for every level they did not draw, in download, decode time and texture memory.

`scripts/native-pages.mjs` regroups each pack's shapes by the set of levels that draw them and packs each group into its own pages. Each page records those levels, and the village and troop loaders upload only the pages of the levels they draw. Nothing is stored twice: each shape lives on exactly one page.

## Where it runs

Nothing generated is committed. `scripts/vite-native-pages.mjs` is a Vite plugin:

- The dev server answers each pack request with the paged pack and serves its pages from `/assets/native-pages/<key>/`, cached in `node_modules/.cache/native-pages` by the pack's bytes, texture bytes and page-format version. The dev server and every browser spec draw what production draws.
- `vite build` rewrites each pack in `dist` and writes its pages under `dist/assets/native-pages/`, before `scripts/webp-dist.mjs` compresses them. `NATIVE_PAGES=0` skips it.
- Graphs bundled into the code are paged as they are imported. The Cannon graph (`reference/cannon/runtime.json`) and the Archer Tower body graph (`reference/archer-tower/buildings-runtime.json`) have no level rows; each export's level comes from its name (`basic_turret_lvl7`, `tower_turret_lvl10_down`), and exports without one (bases, construction, ammunition, debris, ruins, upgrade animations) land on pages every level shares. The rooftop Archer graph (`reference/archer-tower/defenders-runtime.json`) is paged by tower level too: `native.json` names each level's `DefenderCharacter`, `defenders-source.json` lists that character's animations, and each `<animation>_<facing>` export lands on the pages of every tower level that fields it (an export may carry several levels).

A page every level draws carries no level tag; every loader fetches untagged pages for any level.

Page keys ignore file timestamps, so copying identical inputs into a fresh build preserves
the page URLs and lets the service worker reuse unchanged art across releases. Changed image
bytes produce new URLs even when their size and timestamp stay the same. Increment
`PAGE_CACHE_VERSION` in the plugin when page layout or encoding changes. The
[cache-identity tests](../tests/native-pages-cache-keys.test.ts) cover both runtime packs
and bundled defense graphs.

A pack is paged only when its average level needs at most 60% of the family's texels and no level needs more than the family atlases held. Overlapping source regions drawn at different levels are copied once per group, so heavily shared families (Battle Drill, the super troops) would cost more than they save and stay as they are.

## What stays exact

Each shape's source rectangle is copied with a two-texel border of its original neighbors; overlapping rectangles of a group merge first. Where a rectangle meets the atlas edge, the border repeats the edge texel, as the atlas's clamp-to-edge sampling did. The atlases have no mipmaps, so bilinear filtering reads exactly the texels it read before. Texture coordinates move by whole texels; positions, clips, matrices, colors and blend modes are unchanged. Shapes no level row reaches join a page every level loads.

`tests/native-pages.test.ts` pages the Town Hall, Builder's Hut, Gold Mine and Scattershot packs and the Barbarian, Archer and Giant packs. For every level, export and three clocks, each pose keeps its key, matrix, color and blend; each vertex keeps its position and moves its texture coordinate by whole texels; every texel filtering can read, borders included, equals the source texel; and every page a level draws is tagged with that level. A low level must need less than half of the family's texels, and the Super Dragon pack must stay unpaged. The Cannon and Archer Tower graphs are paged the same way by export name; a Level 1 Cannon must need under 10% of its atlas and a Level 1 Archer Tower under 30% of its own (it needs about 20%). For the rooftop Archer, every pose of every variant must draw from pages tagged with each tower level that fields it, and Level 1 must need under 30% of its atlas.

## Loading

- Village buildings: the pack's JSON loads once per family, then each level's pages decode and upload when a building of that level first draws; the fallback sprite covers until then. Boot prefetches the home village's levels, and a new battle prefetches its buildings' levels while scouting. Every state of a level (idle, construction, upgrade, damaged, trap) draws from the same pages.
- Troops: the carried army and active hero Puppets prefetch every needed research/fixed tier. Source secondary troops and recurring summons also warm their own body pages and direct projectiles before the first child appears. A different, unforeseen level still loads on first draw.
- Cannons: untagged pages load with the deferred heavy art, together with the home village's Cannon levels. Opening a battle prefetches its Cannons' levels while scouting, and any other level loads when a Cannon of it first draws. Until its pages arrive, a Cannon keeps its fallback sprite and fallback shots. `CannonPresentation.prefetchLevels` lets a caller wait for levels it draws directly.
- Archer Towers: untagged pages, Level 1 (what the Shop sells) and the home village's levels load at boot. Opening a battle prefetches its towers' levels while scouting, and any other level loads when a tower of it first draws, behind its fallback sprite; a placement preview of a level not yet loaded shows the fallback ghost. The rooftop Archer's pages load the same way and with the same levels, and a tower draws natively only once both its body and its Archer pages are in. `VillageArcherTowers.prefetchLevels` lets a caller wait for both. The arrows are a separate small graph and are not paged.
- Both use `NativeLevelPages` (`src/game/native-level-pages.ts`), which queues untagged and named levels on the scene's loader and fetches any other level's pages on first use.
- A page that fails to load is asked for again after five seconds.

Readiness includes untagged shared pages. If a common page fails during boot, the fallback
stays visible until the retry timer or a reconnect recovers it.

### Source-derived troop children

`spawnedTroopArtLevels` expands selected army and Puppet tiers through the same
source fields that the existing battle uses. `SecondaryTroop`/`SecondaryTroopCount`
inherit the parent's level, then clamp to the child's available rows as
`spawnNativeUnit` does. Recurring `SummonTroop`/`SummonTroopCount` instead use
their explicit `SummonLevel`. The expansion deduplicates kind/level pairs and
keeps every tier needed by mixed parents without changing the input selection.

Examples from pinned client 18.400.21:

- Golem levels 1–15 warm the matching Golemite; Druid levels 1–6 warm the Bear
  needed by both defeat and timed evolution.
- Witch 1 warms Skeleton 1, while Witch 8 warms Skeleton 2. Super Witch uses
  the fixed Big Boy level 1.
- Lava and Ice Hound offspring clamp to the single Pup row retained by the
  existing native unit model. This preload change preserves that combat rule.
- A level 27 Lavaloon Puppet warms Lavaloon 11 and its subsequent Pup 11,
  even when the army contains neither kind.

The scene retains these descendants across mode changes and warms their
original attack samples from the carried army's recorded tiers. This expansion
covers source secondaries, recurring summons and bunker troops. Siege Barracks
warms P.E.K.K.A and Wizard at the attacker's recorded Laboratory tiers; old
recordings use their historical roster. Furnace children inherit the Furnace
tier. The separate [version-182 roster correction](../reference/deployment-lifecycle/README.md#version-182-fixed-siege-barracks-roster)
fixes the Siege Barracks array decoding; preloading itself adds no combat state
or save format.

`tests/spawned-troop-prefetch.test.ts` compares demand with actual Witch waves,
Monolith defeats, Druid evolution and both generations of Puppet spawns at the
first and last tiers. `tests/browser/spawned-troop-preload.spec.ts` checks seven
families on phone or desktop: required pages, shots and samples are ready
before deployment, original child meshes appear immediately, and no new child
graph/image request begins on appearance. Drawing remains read-only. Separate
source-pixel reads for saturating tints may still occur during rendering.
`tests/browser/native-shared-page-recovery.spec.ts` covers Archer Tower body and resident
pages failing during boot; `tests/native-level-pages.test.ts` also checks selective prefetching.

`tests/browser/native-pages.spec.ts` checks that a starter village draws its buildings and a deployed Barbarian from pages without fetching the Town Hall or Barbarian family atlases. `tests/browser/troop-texture-upload.spec.ts` compares the paged troop uploads with ordinary image uploads, in both facings and after a lost graphics context.

## Effect

The production build pages 40 of the 120 village and troop packs into 564 pages, and the Cannon graph into its own. Measured October 5, 2026 on a production build at Pixel 7 size in headless Chromium (software rendering, not a physical phone):

| Starter village boot       | Before                   | Village and troops paged | And the Cannon                    |
| -------------------------- | ------------------------ | ------------------------ | --------------------------------- |
| Downloaded                 | 36.5 MB                  | 21.5 MB                  | 14.1 MB                           |
| Barbarian art              | 3.3 MB atlas             | 239 KB page              | 239 KB page                       |
| Cannon files               | 7.8 MB atlas and sprites | unchanged                | 0.8 MB                            |
| Time to a playable village | 4.5 s                    | 3.1 s (three runs)       | 2.2 s (two warm runs; 3.2 s cold) |
| Same at a 4× CPU slowdown  | 9.8 s                    | 7.4 s                    | 5.9 s                             |

Paging the Archer Tower body graph was measured the same evening against the commit before it, both production builds served by `vite preview`, with a script that sums each response's encoded bytes until the network has been quiet for two seconds (so its totals differ from the table above):

| Starter village boot                    | Before                   | Archer Tower paged                                             |
| --------------------------------------- | ------------------------ | -------------------------------------------------------------- |
| Downloaded                              | 15.01 MB                 | 13.89 MB                                                       |
| Archer Tower body art                   | 1.2 MB atlas (1024×1511) | Level 1 and shared pages; all 21 levels' 23 pages total 1.3 MB |
| Time to a playable village (three runs) | 1.9 s                    | 1.8 s                                                          |
| Same at a 4× CPU slowdown (two runs)    | 5.9 s                    | 5.2 s                                                          |

A Level 1 tower now uploads about a fifth of the atlas's texels.

## Deferred fallback sprites

The shared renderer uses the APK's frame-zero body and base for each level. The [world index](../reference/full-client/world-portraits.json) stores the source crop origin. Both portraits and live meshes use the same scale and footprint offset. Wall posts and Army Camps use this registration too. Cannons and other specialized families keep their own renderers.

Boot loads the base sprite and owned levels of each shared family present in the village. Other levels load when first drawn (`LazyTextures` in `src/game/lazy-textures.ts`). The base sprite can stand in during a deferred load. Scouting prefetches the target levels through `VillageScene.prefetchDeferredArt`. A failed request can retry after five seconds.

The 16 campaign scenery sprites (about 0.5 MB) now load when a Goblin campaign battle first shows them; each stays hidden until its texture is in. The hero portraits that stand in until a hero's native atlas draws (about 0.55 MB) load at boot only for the village's own heroes; another hero's portrait loads while its battle is scouted, and a hero deployed before it arrives keeps an invisible stand-in.

Boot also loaded scene textures nothing draws: the ten classic troops' portraits, the 15 spell icons and the King's portrait (about 1.3 MB). Units draw from their walk sheets or native art and the HUD shows these pictures as images from their own URLs, so the scene no longer loads them.

The Pumpkin Bomb's 45-frame sheet (210 KB) belongs only to the seasonal event battle, so it is now a deferred art family like Santa's: it loads when a battle with a Pumpkin Bomb is scouted, and a bomb that draws before it arrives keeps an empty texture.

Boot also loaded the base sprite of every building kind and all three Crafted Defense pictures, though a starter village owns nine kinds. Now it loads base sprites only for the kinds the village owns, and only the Crafted Defenses its stations show. Another kind's sprite loads the first time something draws it: a Shop placement ghost, a building added by an import, or a battle's buildings, which are prefetched while scouting. Until it arrives the building draws a transparent stand-in its own size (still selectable), never Phaser's missing-texture box. Boot and deferred loads share the same registered portrait for each level. A deferred sprite and a loader batch no longer fetch the same image twice. A battle could ask for a Cannon level's sprite while the heavy-art batch was loading the same level, and whichever finished second logged "Texture key already in use". Now a deferred request waits for a batch already loading its key, and the Cannon batch leaves out sprites the scene is already fetching. `tests/lazy-textures.test.ts` covers the wait. The Monolithic case of `eagle-artillery-scattershot-live`, which failed this way two runs in three, passed three of three.

| Starter village boot, same method as the Archer Tower table | Before             | Fallback sprites deferred | And scenery and hero portraits | And unused textures dropped | And rooftop Archer paged, Pumpkin deferred         | And base sprites of unowned kinds | And character graphs on demand | And defense graphs on demand  | And troop walk sheets on demand |
| ----------------------------------------------------------- | ------------------ | ------------------------- | ------------------------------ | --------------------------- | -------------------------------------------------- | --------------------------------- | ------------------------------ | ----------------------------- | ------------------------------- |
| Downloaded                                                  | 13.89 MB           | 11.57 MB                  | 10.49 MB                       | 9.21 MB                     | 8.56 MB                                            | 7.26 MB                           | 6.86 MB                        | 6.58 MB                       | 6.31 MB                         |
| Time to a playable village                                  | 2.2 s (three runs) | 1.7 s (three runs)        | 1.8 s (six runs; within noise) | 1.7 s (four runs)           | 1.4 s (two warm runs; the first, cold, took 2.3 s) | 1.3–1.5 s (four warm runs)        | 1.3–1.6 s (three runs)         | 1.6–1.8 s (three runs; noisy) | 1.4–1.8 s (three runs)          |
| Same at a 4× CPU slowdown                                   | 5.0 s (two runs)   | 4.6 s (two runs)          | 4.6 s (four runs)              | 4.3 s (three runs)          | 3.5 s (two runs)                                   | 3.5–4.3 s (five runs; noisy)      | 3.7–4.4 s (three runs; noisy)  | 4.1–4.5 s (two runs; noisy)   | 4.4 s (two runs)                |

The startup bundle also carried the 36 captured character and projectile graphs (campaign Clan Castle defenders, their shots and the Defending Builder): about 2.7 MB of the 5.9 MB `scene-graphs` chunk. They now sit in their own chunk (`src/game/character-graphs.ts`, 1.8 MB minified) that `loadCharacterArt` fetches with the garrison art family (its `prepare` step, so a battle with a garrison waits for it, as for any family) and with the late campaign art (for the Defending Builder). Garrison defenders draw nothing and their health bars use a typical height until the graphs are in, which a battle with a garrison never shows, as it holds deployment until its art has loaded. The `scene-graphs` chunk drops to 4.1 MB, and the offline shell precaches 8.6 MB instead of 10.3 MB; like the late campaign chunk, the graphs are cached when first fetched. `tests/browser/deferred-families.spec.ts` checks under `?lazyart` that boot requests no character graphs and that the first battle with a garrison fetches them before it settles. The specs that draw garrisons and the late campaign pass on one worker except cases that fail identically on the commit before: `defending-troops-live:388` (the-arena), both `invaders:4` widths, `late-assets-deferred:10` and every `native-garrison-mesh` witness (its strips exceed the headless framebuffer).

The defense families that a starter village never draws carried their graphs in the same chunk: the Mortar, Hidden Tesla, Bomb Tower (body and bomber), Wizard Tower (body, wizard and effect art), Inferno Tower, Seeking Air Mine, Air Sweeper, campaign Shrink Trap and Clan Castle graphs. Each is now a `LazyGraph` (`src/game/lazy-graph.ts`) behind a dynamic import, so the bundler gives it a chunk of its own, and its art family's `prepare` step fetches it before any texture is queued or pose sampled (the Dark Elixir Storage family fetches the Clan Castle graph too, since it borrows the castle's scaffold and construction pile). Values the modules used to derive from a graph at import time (particle samplers, the Air Sweeper's loading labels, the Shrink Trap ring's duration and trigger rate) are built on first use. Until a graph is in, its presentation draws nothing and the building's pick box is its portrait's box (`artBoxBounds`; the Inferno maps its portrait bounds through the tower's registration); a battle that has the building holds until its family has loaded, as before. `tests/browser/deferred-families.spec.ts` checks under `?lazyart` that a starter village's boot requests none of these graphs and that a campaign battle with a Mortar and a Wizard Tower fetches theirs before it settles. The `scene-graphs` chunk drops from 4.1 MB to 2.7 MB (416 KB compressed), a starter village downloads 6.58 MB at boot instead of 6.86 MB, and the offline shell precaches 7.1 MB instead of 8.6 MB. The times above sit within the run-to-run noise of the measuring container. The specs for these families pass on one worker except cases that fail identically on the commit before: `air-control:12`, `air-sweeper-handling:148`, `bomb-tower:9`, `bomb-tower-effects` 71 (both widths) and 256, `bomb-tower-handling:132`, both `dark-storage:11` widths, `hidden-tesla` 365 and 564, `inferno-bounds-live:3`, `mortar-handling:148`, `native-bomb-tower-live:3`, `native-seeking-mine-mesh:6`, `native-shrink-trap-mesh:6`, `native-wizard-tower-live:4`, `native-wizard-tower-states:3`, `seeking-mine-native:110`, the three `shrink-trap:15` viewports and `shrink-trap:136`, `tesla-handling:205` and `wizard-tower-handling:151`, plus the source witnesses of `native-mortar-mesh`, `native-wizard-tower-mesh`, `native-inferno-art` and `native-inferno-multiply`, whose strips exceed the headless framebuffer.

Boot also loaded the walk sheets of all ten classic troops (387 KB), which draw the troops walking around the Army Camps and stand in for a troop's own art in battle. A starter army holds Barbarians and Archers. Now boot loads the sheets of the troops the village's army holds. Another troop's sheet loads when a camp or a battle first shows one, and a battle's army sheets load while it is scouted. Until a sheet arrives, a camp walker or a battle unit uses the transparent stand-in with its ground marker, then takes its sheet. `LazyTextures` now also loads sprite sheets. The dev server still loads every sheet, as it loads every art family; `?lazyart` gives the production behavior. A starter village boots on 6.31 MB instead of 6.58 MB. A case in `tests/browser/deferred-sprites.spec.ts` checks under `?lazyart` that:

- boot fetches only the Barbarian's and Archer's sheets (of ten);
- trained Giants walk the camps with their own sheet once it arrives;
- a battle fetches its Wizards' sheet while scouting.

The late-troop and specialist browser checks cover training and research at four viewport
sizes, native animation clocks, pause and reduced motion, healing, Dragon breath and
cleanup. They inspect native pose samples and visible views once those replace the
fallback sprites; the fallback atlas asset checks remain separate. See
[troop presentation](UNIT-PRESENTATION.md) for the rendering and capture contracts.

`tests/browser/deferred-sprites.spec.ts` checks that boot requests no wall, camp, Cannon or Gold Mine level the village does not own, and that a wall and Gold Mine raised past them draw as Level 1, never as a missing texture, until their sprites arrive. Another case checks that boot requests no Blacksmith, Laboratory, Air Defense or Crafting Station art for a starter village, and that a Blacksmith and a Crafting Station showing a Crafted Defense, once added, draw a transparent stand-in and then their own sprites. Its last case checks that boot requests no campaign scenery or hero portrait for a starter village, and that a Goblin campaign battle's scenery appears with its own textures. `camp-art.spec.ts` now prefetches the levels it builds. `army-unlocks:9`, `king-art:88`, the 568 px case of `spell-progression:32`, the three viewports of `campaign-rules:9`, the two lineup cases of `hero-roster:262`, `building-art:71`, `camp-art:74`, `wall-art:73`, the herohall case of `army-footprints`, `blacksmith:130`, `native-cannon-states:47` and `game.spec` 48, 162 and 268 fail with the same errors on the commit before. With the Pumpkin sheet deferred, `pumpkin-bomb.spec.ts` passes except its trap-state case at line 147, which fails identically on the commit before. With base sprites deferred, the specs that place or draw other kinds (`placement-preview`, `army-footprints`, `defense-progression`, `facility-progression`, `building-art`, `helper-hut`, `crafting-station`, `blacksmith`, `townhall-tiers`, `npc-buildings`, `expansion`, `audit-fixes`, `dark-storage`, `ui-input`, `native-pages`, `decorations`, `obstacles`, `xbow`) pass on one worker except cases that fail identically on the commit before: `army-footprints` herohall, `blacksmith:130`, `building-art:71`, both `dark-storage:11` widths, `defense-progression:217`, `expansion` 97 and 147, `facility-progression:214` and `townhall-tiers` 40 and 56.

The build removes a paged pack's original atlases from `dist` unless a built file still names them: about 139 MB that nothing requested.

## Smaller pages for phones

A phone opens at 0.6 to 0.7 CSS pixels per world pixel and draws at most two canvas pixels per CSS pixel, so it sampled large troop pages below their resolution while holding all of it in memory. `scripts/phone-pages.mjs` runs after the WebP step and writes a smaller copy of each troop page that takes 4 MiB or more of texture memory. Each copy keeps at least 1.25 texels per world pixel, about what the opening view draws, and is between 75% and 90% of the page's width and height. A page that would have to stay above 90% keeps its one size. The pack names the copy in the page's `phone` field. `runtimeBudget.phonePages` selects it on touch devices whose shorter screen side is under 600 CSS pixels; tablets and desktops keep the full pages. Texture coordinates are fractions of a page, so geometry is unchanged.

The first version shrank every page to 75% with a linear kernel. That left 88 of its 107 pages with fewer texels than the opening view draws, and the kernel softened them further. Rendered at that view, four sampled troops kept 77–86% of their edge contrast. At 85% of the size with the cubic kernel they keep 89–94% and are 3 to 5 dB closer to the full page.

A build now writes 104 copies (89.8 MB; the full pages are 208 MB). Together they hold 69% of the full pages' texels, where a flat 75% scale held 56%: a phone pays about a quarter more texture memory for these pages than it did with the first version, and still a third less than with the full ones.

GPU-compressed formats were not used. They would add hundreds of megabytes to a site limited to about 1 GB, and color bakes read the pages' pixels, which a compressed texture does not offer. The dev server has no phone copies; it draws the full pages.

Other defenses with their own renderers still draw from unpaged bundled graphs.

The Cannon browser specs that draw fixture villages or all 21 levels directly now wait with `prefetchLevels`. `cannon-effects.spec.ts` (aiming), the home-handling sound case in `cannon-handling.spec.ts` and every `native-cannon-mesh.spec.ts` case fail identically on `main` before this change; they are not regressions of paging. The Archer Tower specs that draw towers through the village presentation (`archer-tower-audio`, `-destruction`, `-facing`, `-preview`, `-windup`, `native-archer-tower-live`) now prefetch all 21 levels first. The placement-audio case of `archer-tower-audio.spec.ts`, `archer-tower-composition`, `archer-tower-preview`, `archer-tower-projectile-gallery`, the three `native-archer-tower-states` cases and every `native-archer-tower-art` pixel witness (its strips exceed the headless framebuffer) fail with the same assertions on the commit before Archer Tower paging.

This replaces the per-level idle packs committed briefly on October 5, 2026 (`public/assets/village-levels/`), which duplicated shared art in every level and covered buildings only.

## Battle-only art

Boot also loaded three sets of art and sound that only a battle uses:

- the Clan Castle garrison's effect atlas and its seven sounds (about 0.19 MB), though a home Castle holds no reinforcements;
- the Skeleton Trap's two skeleton sheets (0.11 MB);
- the ruins of fallen buildings (0.07 MB).

Each is now an art family, loaded when something needs it:

- the garrison's effects and sounds join the family of its defenders, loaded when a battle with a garrison is scouted;
- the skeletons load with a village that has the trap, at boot for a home village that owns one, otherwise with the battle that brings one;
- the ruins load with any battle.

A battle holds until its families are in, as for every family. The Archer Tower's nine sounds stay at boot, because moving a tower in the village plays its pickup and place sounds.

Measured on October 6, 2026 against production builds served by `vite preview`. Each run used a 412×915 phone at 2.625× in a fresh context with the cache off, throttled to 9 Mbps down with 85 ms of latency. Times run until the loading screen lifts.

| Starter village boot                | Before                    | Battle-only art deferred |
| ----------------------------------- | ------------------------- | ------------------------ |
| Downloaded over three idle minutes  | 6.29 MB                   | 5.92 MB                  |
| Downloaded when the village appears | 5.41–5.72 MB (three runs) | 5.20–5.31 MB (two runs)  |
| Time until the village appears      | 6.2–6.4 s                 | 6.0–6.1 s                |

A case in `tests/browser/deferred-families.spec.ts` (with `?lazyart`) checks that boot loads none of the three. It then scouts stage 57, which has a Skeleton Trap and a Clan Castle garrison, and checks that all of them arrive before the battle settles.
