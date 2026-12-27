# Architecture

Crown & Clan is a static web application. Vite bundles TypeScript and Phaser;
browser storage holds the player's village. There is no server-side authority,
account system or cross-device synchronization.

## Application flow

`src/main.ts` acquires ownership of the village, loads the save, then creates the
model, Phaser scene, DOM HUD and audio manager. It also coordinates persistence,
visibility changes and offline support.

The HUD's 250 ms live refresh and the economy's one-second poll use
`src/ui/visible-interval.ts`. Hidden documents clear these intervals; becoming visible
restarts one timer for each caller. The main visibility handler immediately catches the
economy up to wall time, so production and upgrade deadlines retain their offline behavior.
Hiding still forces a save and stops audio. Page exit clears the economy listener; HUD
destruction clears its own timer and listener.

The economy poll tracks the newest raid record as well as the battle phase.
A player can start a raid and return home between two polls. The new record
triggers a save at the next poll even during the ordinary five-second cooldown.
Autosave intervals use elapsed time from `performance.now()` so moving the device
clock backward cannot postpone a structural or passive save.

Home catch-up uses the persisted `lastTick` as a logical-time watermark. A backward
wall-clock correction or reload at an earlier timestamp keeps that watermark and the
model clock, so previously credited production cannot be earned again. Production and
timers resume when wall time passes it. Fresh villages initialize at the supplied clock.
This is a local offline-clock policy: a saved future timestamp remains authoritative
until the wall clock catches up, not evidence of the native client's server-time rules.

| Area              | Entry points                                                | Responsibility                                                     |
| ----------------- | ----------------------------------------------------------- | ------------------------------------------------------------------ |
| Simulation        | `src/game/model.ts`, `data.ts`                              | Village state, economy, commands and deterministic combat          |
| Rules and content | `src/game/*-stats.ts`, `*-progression.ts`, `native-data.ts` | Costs, unlocks, combat values and source table adapters            |
| Presentation      | `src/game/scene.ts`, `*-scene.ts`, `*-poses.ts`             | Phaser objects, input, projection, animation and effects           |
| Interface         | `src/ui/hud.ts`, `army-roster.ts`, CSS                      | DOM panels, controls and model actions                             |
| Persistence       | `src/game/save.ts`, `session.ts`                            | Validation, migrations, IndexedDB/backup storage and tab ownership |
| Replays           | `src/game/replay.ts`, `replay-file.ts`                      | Recorded inputs, playback, seeking and portable files              |
| Development       | `src/dev/`                                                  | Optional testing panel, loaded on demand                           |
| Offline           | `src/offline.ts`, `scripts/build-sw.mjs`                    | Service worker registration, versioned cache and update handling   |

Short filenames in a row are siblings of its first file.

## Simulation and rendering

Entering a raid or replay holds the village camera's world center and CSS zoom
in the scene. Returning restores that view within the current viewport bounds,
including after rotation. Raids still frame their own map on entry. Reloading
starts with the usual village framing.

Combat advances at a fixed 20 Hz. Presentation can interpolate positions and animate
between steps, but must not change simulation results. Replay seeking reconstructs
state from recorded inputs, so a mechanic's timing and random choices must be
reproducible. See [replays](REPLAYS.md) and [effect timing](EFFECT-TIMING.md).

Native group followers share a position/housing snapshot captured by the first follower
each tick. Its buffers, maps and empty cell lists are reused per battle, with capacity
growing for new waves. Refresh clears cell contents, unit indices, weights and anchor
references before rebuilding in unit order; new arrivals still wait until the next snapshot.
The group witness in `tests/fixtures/native-group-snapshot.ts` checks exact movement across
snapshot capture, arrivals, deaths and moved cells in Node and both browser engines.
Each cell also retains its housing total and captured position bounds. A cell wholly inside
an anchor's radius contributes its total at once; a cell wholly outside is skipped. Cells
crossing the boundary keep the original per-unit distance calculation. Housing sums are
integers, so this preserves weights and first-in-unit-order ties. The full-scan witness
also checks clustered, sparse and radius-boundary layouts as cells are reused.

Native attackers construct defender traits and route callbacks directly for their active
mechanics, preserving callback override order without temporary spread objects. The legacy
phase likewise projects only range, rate, healing, damage and speed instead of copying full
stat rows. Its native windup traits copy only defender-fight fields, and it prepares those
traits and routing callbacks only for a live defender candidate or a stale defender target.
Candidate checks stay inside the unit loop so births and deaths remain visible immediately;
stale targets keep the shared route cleanup. `tests/legacy-defender-transition.test.ts`
checks these transitions across historical and current replay rules. A native
attack windup with no committed target advances its clocks and clears the same cast state
before returning; it skips defender-interruption setup until it has a target.

Trap trigger searches likewise keep their cell map, bucket arrays and nearby-query storage
in the per-battle trap index. Active counts preserve array capacity while rebuilds clear old
unit references; nearby-query references clear at phase end. Pushback/native trap events
still invalidate the position grid before a later trigger search. More than 512 cached cells
forces a fresh map on its next rebuild. `tests/trap-grid-reuse.test.ts` covers old bucket slots,
ties, in-phase invalidation, alternating battles, replacement layouts and wide snapshots.

The classic troop phase reuses its all-building ID map per battle. Each tick verifies array
identity, object order and IDs before reuse; replacing or editing the layout creates a fresh
map. Building state such as HP remains live through its object references, and duplicate IDs
retain last-entry precedence. Native phases build their separate filtered maps directly,
without temporary entry-pair arrays.
`tests/building-id-cache.test.ts` checks deaths, object/ID edits, reordering and replacement.

Keep gameplay values separate from art graphs. A model import should not load
Phaser, a scene class or multi-megabyte render data. `*-graph.ts` and `*-poses.ts`
modules own render data; stats and rule modules expose the values simulation needs.
See [test performance](TEST-PERFORMANCE.md) for the reason behind this boundary.

The large model, scene and HUD modules still coordinate many features. Extract a
cohesive subsystem when changing it, with its existing tests intact; avoid moving
large blocks solely to reduce a file's line count.

### Mobile rendering budgets

`runtime-budget.ts` selects the phone/tablet budget from primary coarse-pointer input,
independently of browser names and viewport orientation. Canvas density starts at no more
than 2× and play is capped at 60 FPS on high-refresh screens; DOM text stays at screen density.
Adaptive quality can reduce density further. Battery
saver retains this ceiling when switched off on a phone and restores native density on desktop.

| Retained rendering resource | Phone/tablet | Desktop |
| --------------------------- | ------------ | ------- |
| Decoded village pages       | 16 MiB       | 64 MiB  |
| Free blend-group buffers    | 12 MiB       | 48 MiB  |
| Baked tint textures         | 8 MiB        | 32 MiB  |
| Source pixel copies         | 8 MiB        | 32 MiB  |

These are eviction budgets, not total process-memory limits. Live textures retain their
owners and referenced tint textures remain protected. A 3× phone's initial canvas has 56%
fewer pixels at 2×, with the same CSS geometry and world zoom.

`frame-pacing.ts` owns idle, dialog and battery frame-rate policy. The scene applies changes
outside Phaser's step, coalesces pending changes and cancels an obsolete idle cap on input.
`capped-clock.ts` installs a per-loop correction before Phaser starts: Phaser 4.2.1
retains a limiter remainder after delivering it, so subsequent callbacks must subtract
that already-consumed time. Switching to uncapped rendering preserves pending time;
clock resets clear the accounting. Scheduling, smoothing and callback timestamps stay
with Phaser. Browser regression cases compare elapsed time against an uncapped Phaser
clock at 60/90/144 Hz and irregular refresh, across 15/30/60 FPS caps and cap changes.
Simulation still advances at 20 Hz. Unit cases cover activity, reduced motion, live raids,
replays and dialogs; phone browser cases cover density resets, taps and rotation.

## Content and assets

`reference/` contains pinned source tables, compact runtime JSON and provenance.
Some files are imported directly into the bundle. `art/source/` holds authoring
inputs; `public/assets/` holds shipping textures, sound and dynamically fetched
packs. Asset names are often constructed at runtime. See [assets](ASSETS.md).

Vite splits the engine, shared libraries, UI, startup tables and scene graphs.
Dynamic imports keep developer tools and late campaign presentation out of the
initial import graph. Check `vite.config.ts` before changing module boundaries.
Render graphs that only some villages draw can leave the startup bundle the same way:
a family wraps its JSON in a `LazyGraph` (`src/game/lazy-graph.ts`) and names it as the
family's `prepare` step, which `loadFamilies` awaits before queueing textures (and
`prepareHomeArt` before boot, for families the home village owns). The X-Bow and Dark
Elixir Drill graphs, about 1.7 MB of the old 7.6 MB `scene-graphs` chunk, load this way;
their presentations draw nothing until the graph is in, leaving the fallback sprite. The
production build fails when the precached startup shell outgrows its budget
(`STARTUP_BUDGET` in `scripts/build-sw.mjs`).
The Cannon graph loads this way too, before boot only when the home village has a Cannon.

Production bundles only the engine modules the game uses. `scripts/vite-phaser-engine.mjs`
resolves `phaser` to `scripts/phaser-engine.cjs`, which lists them; the dev server keeps the
whole engine. Code that starts using another Phaser class, factory or loader type must add it
there: `tests/phaser-engine.test.ts` compares the list with every use in `src/`.

After Vite and the WebP pass, `scripts/startup-html.mjs` prepares the page itself. It inlines
the rules the loading screen uses and moves the full stylesheet behind the screen's markup,
where it still holds back the game script. On a first visit, recognized by the missing save,
the page also preloads the opening village's packs, level-1 pages and portraits. Markup added
to the loading screen needs its ids and classes to match the pattern in that script
(`tests/startup-html.test.ts` checks `index.html`).

The boot preload only carries what the home village draws. The rarely seen Cannon
pages load in one batch once the village appears. Each defense family the village
does not own (`ART_FAMILIES` in `scene.ts`, the X-Bow and Santa among them) loads the first time
the home village, a battle or a placement draws it; a battle that needs one holds
its clock and input until it lands, as it does for late campaign art. The dev
server loads every family right after boot on desktop instead (visual browser specs rely
on it). A coarse-pointer phone preview uses production's demand loading by default;
`?eagerart` explicitly preloads the gallery on a phone, while `?lazyart` forces demand
loading on any device and takes precedence if both are present. Families the home village
does not draw, and the late campaign art, are released again after the player has
been home for a while. A family can also be needed by something other than a
building (`needed`): the Clan Castle garrison defenders load when a battle or replay with
a garrison opens, and the procedural King sheets only for recordings made before the hero
roster. Native village packs are fetched outside the
Phaser loader: the home village's packs download alongside the preload, and the
loading screen waits for them briefly; a battle's packs download when it starts.
Images are decoded off the main thread before upload: `decode()` alone is not enough, because
Chrome decodes an `<img>` again inside `texImage2D`, so `staged-upload.ts` hands the first
upload an `ImageBitmap` of the same file. New texture loaders should await `decodeForUpload`
instead of `image.decode()`. Samples for the home village's defenses wait for the heavy-art
batch, since browsers play nothing before the first tap. A
texture that has not arrived yet draws nothing rather than Phaser's black
placeholder.

Art batches remove their temporary scene-shutdown listeners when they settle, so
releasing and reloading a family does not accumulate callbacks across attacks.
Queued families recheck current building, placement and extra `needed` demand before graph
preparation, after it completes and when the Phaser loader becomes available. A family no
longer needed drops its pending request without starting images or creating a retry failure;
a later village or battle can request it normally. Still-needed families and the eager
development gallery keep loading. `tests/browser/obsolete-family.spec.ts` covers cancellation,
retained home/new-battle demand and both graph and image-loader queue boundaries.
The Cannon and Tesla batches leave fallback sprites already being fetched by
`LazyTextures` to that request, avoiding duplicate texture registration.
The Mortar batch loads portraits for the current village's levels plus Level 1 for placement;
the eager development gallery still loads all eighteen. Once the family is resident, a later
level loads its own fallback portrait through `LazyTextures`. The family owns those possible
portrait keys too and skips idle release while any of its portraits is still decoding, so a
late upload cannot outlive its release. `tests/browser/mortar-portrait-loading.spec.ts` covers
owned boot levels, scouting, a moving preview and delayed-decode cleanup/reload.
X-Bow and Wizard Tower batches likewise limit their per-level portraits to current levels
and placement Level 1; X-Bow retains both modes at those levels. Later portraits join the
same family ownership and decode-aware release policy. X-Bow lazy URLs follow the requested
portrait's mode. Their existing base-sprite loading remains separate, and eager galleries
still preload every level. `tests/browser/defense-portrait-loading.spec.ts` covers both
families' owned boot, later move previews and pending-decode release/reload.

Imported replay rosters also determine which garrison art is needed. Character body graphs
load independently through the small catalog in `character-graphs.ts`; shared death and
projectile graphs load through `character-shared-graphs.ts`. `loadCharacterArt(animations)`
fetches only those bodies and their later projectile groups. An empty set fetches common
death and original projectile data alone; an omitted set retains the explicit full preload.
Bowler, Witch and Lava Hound projectile graphs import independently when catalog rows for a
requested animation use them. Aliases keep their original graph, texture prefix and shadow set.
The registry preserves catalog order and reuses concurrent requests and successful entries.

`characterArtLoaded(name)` checks that body, common data and its later projectile groups;
without a name it checks common data alone. Poses, bar heights and workers guard their own
body readiness while other graphs are already resident. The battle still waits for its
complete roster, including future
summons, Ghost Traps and workers. Body and shared module failures use the existing retry
wrapper and scene backoff. Existing release rules own GPU pages; backward seeks reuse them,
and JavaScript modules stay warm. `tests/browser/character-graph-loading.spec.ts` checks held
bodies, held projectile groups, recorded shots and reconnect recovery. Pending projectile
groups leave recorded shots guarded until the complete roster is ready.
`tests/browser/garrison-late-replay-art.spec.ts` checks actual uploaded textures and native
bodies on desktop and phone.

Boot files also record their owning art family. Successful boot families join the same
release-and-reload cycle, so importing a different village can free the original village's
unused pages; undoing the import loads them again. If a boot file fails, its family joins
the deferred retry policy and retains ownership of the images that did load. Temporary file
references are cleared when the scene starts or shuts down. Skeleton Traps keep their
mode-specific static portrait until their animation atlas arrives and apply frame changes
only to the real atlas. `tests/browser/boot-family-recovery.spec.ts` covers both Skeleton
Trap modes and a home X-Bow, including reconnects and successful boot-image ownership.
`tests/browser/boot-family-release.spec.ts` covers replacement and undo of a village whose
X-Bow art loaded successfully at boot.

The base wall and level-one fallback use the same `wall` texture key. The per-level wall
preload always owns that image, so the generic building-base preload skips walls instead of
uploading the identical 192×256 image twice. Wall levels 2–8 keep their distinct keys; normal
wall drawing and new-wall previews share the canonical level-one source.
`tests/browser/wall-art.spec.ts` covers materials, placement and context restoration, and
`tests/browser/deferred-sprites.spec.ts` checks level-one fallback during higher-level loading.

Native pose samples are read-only and share a bounded 512-entry cache per graph. Its frame
keys can repeat only after the complete nested animation repeats: `native-loop-period.ts`
includes continuously present children's independent FPS and loop lengths, and preserves the
first loop's placement-age clamp. Analysis starts after that first source loop; clamped
non-looping clips need none. Unsupported clocks and metadata beyond its budget keep raw
frame keys. Period metadata uses weak graph ownership, while actual sampling always receives
the caller's original clock. `tests/browser/native-loop-cache.spec.ts` checks a real Archer
loop against independent pixels and WebGL restoration.

Failed native troop graphs and hero/pet atlases wait five seconds before retrying,
per asset key, as troop texture pages already do. Rendering keeps requesting missing
art after the cooldown, so a temporary outage recovers within the same battle without
repeating failed metadata requests every frame. Successful loads clear their cooldown.

[Camp artwork](CAMP-PRESENTATION.md) follows the researched level and keeps the
previous tier visible until its replacement decodes. The offline worker warms the occupied tiers.
All 58 trainable troop kinds reuse their level-specific camp sheet until the native
battle mesh draws. The sheet includes the shadow and flight offset. Measured opaque
bounds locate health bars and projectile impacts independently of transparent padding.
Heroes use portraits during loading. A ground marker covers units without ready artwork.
Invisibility uses the battle clock across the transition. Changes in status tint force
a repaint even when distant units skip animation frames.
[The troop loading regression](../tests/browser/troop-art-loading.spec.ts) delays native
graphs and texture pages on desktop and phone and compares upgraded troops across scenes.

When a sheet or hero portrait replaces the two-pixel stand-in, sprites restore their
display dimensions immediately. Battle sizes include Shrink's current half-scale.
[The sprite handoff regression](../tests/browser/sprite-art-handoff.spec.ts) holds actual sheet,
portrait and native atlas requests and checks the first camp and battle frame on desktop and phone.

Existing camp and battle sprites keep requesting a missing walk sheet or hero portrait through
`LazyTextures.has`. Its pending-request map and five-second failure cooldown bound the requests;
checking only the texture cache stranded existing sprites after a failed initial download.
[The sprite retry regression](../tests/browser/sprite-art-retry.spec.ts) returns one 503 for the
actual asset, holds the native replacement, and checks recovery without recreating the sprite,
including correct sizes and Shrink on desktop and phone.

Releasing native character art also invalidates its pending requests. Metadata or image
decodes that finish after a mode change cannot upload an unused texture again, and an old
completion cannot clear a newer request's pending marker. Hero atlases track textures
uploaded before their last image is ready, so release or failure also frees a partial
atlas from GPU memory.

Native character prefetch includes the current battle's carried army, hero and pet
setups, and defending heroes and Guardians alongside the home roster. Practice levels
therefore warm the army they provide while scouting, using that army's levels. A replay
rewind keeps the atlases its reconstructed battle still needs instead of dropping and
fetching heroes the viewer does not own. Home pet prefetch follows the selected hero
lineup, leaving pets assigned to benched heroes cold. `tests/browser/battle-art-prefetch.spec.ts`
checks first-deployment rendering and texture reuse across a Practice replay rewind.

The same home/carried troop roster now warms each level's indexed native projectile flight pack.
Shared card artwork is requested once even when several source rows use it. Importing a replay
warms its provided troop levels before deployment; mode changes reuse completed packs. These
requests use the existing pack loader, failure cooldown and fallback behavior and leave the combat
clock unchanged. `tests/browser/battle-projectile-prefetch.spec.ts` holds the actual card graph
request before any troop is deployed, then verifies native art on the first shot on desktop and phone.
Reduced motion skips flight-pack prefetch; disabling it warms the same roster without requiring
an army change.

Hero flight packs follow both the ready home lineup and the current recording's hero setups.
The prefetch key includes hero levels, equipped item levels and assigned pets, so changing equipment
warms new flight art even when the character atlas stays the same. Source ability `Projectile` and
`ReflectProjectile` rows include Frozen Arrow, every Monolith Arrow stage and Revenge Deck; assigned
pets contribute their own native shot. `heroSetups()` supplies the same ready-home snapshot used by
battle creation. `tests/browser/hero-projectile-prefetch.spec.ts` holds actual equipment graphs,
changes a home loadout, and checks the first native shot in a local attack and an imported phone replay.

Native battle pack loaders track ownership of the texture objects they upload or reuse. Destroying a loader
releases its pages once the last live loader stops using them, while externally registered or
replaced textures remain intact. A failed multi-page upload releases its partial pages and cancels
late decode completions; obsolete requests cannot restart after destruction. A pack becomes ready
only when every texture registration succeeds. The existing failure cooldown and reconnect retry
still apply. `tests/native-art-pack-lifecycle.test.ts` covers ownership, cancellation and recovery;
`tests/browser/native-pack-lifecycle.spec.ts` checks real shared GPU textures and a held second page.

Village building graphs also recover from failed downloads: the pending marker clears
after failure and retries back off from five seconds to five minutes. The fallback stays
visible while the native graph or level pages are unavailable. Going online makes failed
graphs and pages due immediately; success clears the failure state. Art completion and
due retries for visible buildings invalidate the cached world frame, so scouting and
paused replays recover without camera movement or simulation steps. A failure
notice is shown once per outage instead of asking the player to refresh.
`tests/browser/village-art-recovery.spec.ts` verifies fallback visibility, recovery in
place, and reconnect retries for metadata and level pages at home and while scouting.

Changing villages releases native building GPU pages that neither home nor the current
village uses. Shared pages stay uploaded while any retained level needs them, and mode
variants stay warm while their building family is present. Recent decoded images share a
16 MiB mobile / 64 MiB desktop warm cache, estimated as width × height × four bytes per image. Requests refresh
recency; pending decodes stay shared, and completed pages leave the cache in request order
when it exceeds the budget. Eviction drops only the cache reference: active Phaser textures
retain their images for rendering, tint generation and graphics-context restoration. Recent
visits reuse decoded images; older evicted pages decode again through the browser/SW cache.
The budget bounds warm image references, not total process or GPU memory. Pending
uploads own request tokens: leaving a village cancels obsolete uploads, and a late decode
cannot recreate released textures or clear a newer visit's request.
`tests/browser/village-art-release.spec.ts` checks release and reuse across village visits.

Cannon and Archer Tower level pages retry through the scene's once-per-second art check,
independently of world rendering. Only levels in the current village or placement retry;
going online makes their failures due immediately. Successful uploads clear the cooldown
and bump the art revision, replacing the fallback even during scouting or a paused replay.
`tests/browser/native-page-recovery.spec.ts` covers Cannon pages and both Archer Tower
body and resident pages with temporary failures and reconnects.

Automatic late-art requests prepare only the building presentation families on the map and
the character bodies a battle can use. Ordinary garrisons skip building presentation code;
explicit full preloads remain available. Late campaign art retries failed files and family
module downloads with bounded backoff, or immediately on reconnect. Its families check their body textures before replacing
fallback sprites, so a failed Eagle Artillery does not hide the loaded Scattershot beside it.
Retries rebuild presentation views against the completed textures and retain ownership of
pages from every attempt; returning home can still release the whole unused bundle. An
in-flight retry cannot race that idle release. `tests/browser/late-art-recovery.spec.ts`
checks fallback visibility, independent families, recovery and GPU-page release after retry.

Dragon 7 and Golden Dragon retain separate animation graphs, presenter prefixes and shadow
sets, while `nativeMeshTexture` resolves their identical atlas page to one Phaser texture key.
The Dragon foundation family stays needed for either character and claims the resident page
from both late-batch ownership lists if the late loader uploaded it first. This keeps late-art
cleanup from deleting the shared page; an unused late-only preload still releases normally.
The importer and atlas tests verify identical page dimensions, UVs and pixels before sharing.
`tests/browser/shared-dragon-atlas.spec.ts` checks a single GPU allocation, separate shadows,
both load orders, home release/reload, retained home buildings, reconnect and context restoration.

The five siege packs for Battle Drill, Flame Flinger, Log Launcher, Troop Launcher and Wall
Wrecker also resolve their identical `characters` page 8 to one GPU texture key. Their body
atlases keep separate keys. Before releasing troop packs, `releaseExcept` gathers the texture
keys referenced by retained packs, preserving shared pages while another kind needs them.
The existing request identities still prevent cancelled decodes from recreating released pages.
`tests/native-siege-atlas.test.ts` pins the shared page's metadata and RGBA bytes;
`tests/browser/shared-siege-atlas.spec.ts` covers allocation, retained-kind transitions,
context restoration, release/reload and cancellation.

Troop `characters` texture 2 also has one canonical key: all 59 declaring packs reference
the identical 128×43 skull/ghost page. The same retained-key scan protects it while another
pack needs it, including pending loads. Other scene namespaces and the garrison death family
retain their own keys. `tests/native-troop-death-page.test.ts` pins every pack's metadata and
the shared pixels; `tests/browser/shared-troop-death-page.spec.ts` covers ownership,
context restoration and cancellation.

Changing the home army also releases obsolete troop packs before prefetching the new kinds.
Previously this cleanup ran only when the mode or battle changed, so repeated recipe edits
could retain every army's GPU pages while the player stayed at home. The home-only path
clears troop views and uses the same release/request-identity rules; late decodes cannot
repopulate dropped packs. Battle updates retain their existing presentation lifecycle.
`tests/browser/home-army-art-release.spec.ts` covers recipe changes, empty armies,
cancelled metadata/textures and preserving an active battle's native view.

Troop requests also cancel their pending work when released or shut down. Metadata uses an
`AbortController`; each level request owns only its not-yet-uploaded image elements, whose
sources switch to a local transparent pixel on cancellation. Registered textures keep their
decoded source for rendering and graphics-context recovery. Cancelled requests cannot retire
a newer request or start a retry backoff. WebKit can continue the previous image's network
transfer for its cache, while its decode promise rejects immediately; metadata cancellation
stops the transfer in both engines. Shared siege pages remain available to retained pending packs.

Home hero-lineup and pet-assignment changes follow the same policy for baked atlases.
They clear obsolete hero sprites and release packs outside the new required hero/pet set,
including partially uploaded requests, before prefetching replacements. Battle updates keep
their existing views and all required battle actors. `tests/browser/home-hero-art-release.spec.ts`
checks lineup rotation, pet replacement/removal, cancelled metadata and partial King pages,
and preservation of an active hero sprite and its battle pet.

Each baked hero/pet request also owns its abort controller, pending image decodes and newly
uploaded texture keys. Release and shutdown cancel its fetch/decodes and remove only those
partial uploads. Genuine failures keep the existing retry backoff and cancel the remaining
pending pages in their batch. Completed textures retain their source images. Troops and
baked actors share `cancel-image-decodes.ts`, including the browser-specific promise behavior
described above; WebKit may still finish a cancelled image transfer for its cache.

Ghost Trap coffins belong to the shared Skeleton Trap art family, including a cold visit to
Go to Bat, which has Ghost Traps and no ordinary Skeleton Traps. The presenter waits for both
the armed and triggered atlases before hiding its fallback. The family retains any coffin
textures the home village needs after the late bundle is released.
`tests/browser/ghost-trap-art-recovery.spec.ts` checks cold loading, reconnect recovery and reuse.

Browsers cache failed module imports, so late presentation families, character graphs and optional
art JSON modules use a shared retry cache: a failed attempt gets a fresh URL, and successful
modules stay cached across visits. `vite-import-retry.mjs` preserves the original lazy chunk boundaries
and emits the underlying native import after Vite's preload instrumentation. Temporary
failures reach the art loader; a status probe keeps missing release chunks and HTML fallbacks
on the existing reload path. `tests/browser/late-art-build.spec.ts` checks the built URLs and
startup-cache boundary through the shipped UI in Chromium and WebKit.
Shared character-entry helpers stay in the already-cached startup UI chunk. A retryable art
entry must not statically import another retryable entry: that edge would retain the failed ordinary URL
after a cache-busted retry. The build rejects those edges. The production character retry
case scouts an armed Builder's Hut and waits for its worker texture after recovery; home
building art alone no longer requests character graphs.
Development JSON retries keep their cache buster in the browser URL while the server uses
the ordinary JSON source ID for transformation. Editing an art module still reloads the
page so `LazyGraph` and registry caches pick up the new source.
`tests/browser/art-graph-recovery.spec.ts` covers an X-Bow and the Wizard Tower's multiple graphs.
The worker verifies successful retry bytes against its release manifest before caching them
under the ordinary chunk URL, so recovery remains available on a later offline visit.

The native-page build hook runs only for builds. Closing or restarting a development/SSR
server must not repage production output while another process is building it.

## Storage and offline behavior

A Web Lock coordinates tabs so only one owns the village. Once a page releases
the lock it cannot save again, including when restoring a history entry triggers
another page exit. The restored page reloads and reacquires the lock before
reading the latest village. Use a separate browser profile for destructive testing.

IndexedDB stores each recording under its raid record's ID and time, separately
from the village. The village and any recording changes commit together. Even
a synchronous exception while queuing a recording aborts the entire transaction,
so a partial copy cannot win a revision tie against the local backup.

The local backup includes pending recordings until IndexedDB commits them. If
space is tight, the game retries the smaller village alone. Startup migrates and validates
each copy separately, so a damaged copy cannot hide a usable one. If neither opens,
the recovery screen offers the original data for download. Loading reattaches available
recordings and drops any that fail validation.

Village backups share one contract (`saveFileText` / `parseSaveFile` in `save.ts`): compact
JSON no larger than `MAX_SAVE_FILE_BYTES` (16 MiB). Five of the longest recordings the replay
validator allows come to about 6.3 MB, so an export fits; anything larger drops recordings,
oldest first, and says so. Settings also offers a backup without recordings. An import is
shown for review beside the current village before it replaces anything. Settings can undo
the import after a reload if either browser store kept the previous village under its own key.
Both stores try the rollback with recordings first. If neither can fit it, the game retries
with village progress and raid summaries alone and tells the player when it omitted recordings.

Saving over a filled layout or Quick army slot can be undone from the same card
for the rest of the session. Quick army name drafts belong to the slot contents they
were entered for: saving a Cookbook recipe or undoing an overwrite shows that army's saved
name, while drafts in other slots survive the refresh.

The production build writes a lossless WebP beside every PNG under `dist/assets` and
points the built code, packs, atlases and styles at it (`scripts/webp-dist.mjs`): about a
quarter fewer bytes, byte-identical WebGL textures. It then audits every built text file for
PNG names still in use; when none remains it removes the PNG copies from `dist` (about 556 MB
of a 993 MB build), and otherwise keeps them all and lists the names it could not resolve.
A root path naming a PNG outside `assets/`, such as the home-screen icons, does not count:
those files are never converted and always ship.
The repository, the dev server and the specs keep reading the PNGs. The production build also generates `sw.js`
and a content-hashed manifest. The service
worker precaches the application shell (the page, the bundles its entry imports
statically, read from Vite's build manifest, and the panel chunk every menu needs; lazy chunks such as the late campaign scene and
the developer panel are cached when first used). It also installs two atlas pages for
Payback's Goblin landmarks under a separate 128 KiB budget. During installation the
worker also makes a best-effort pass over assets observed at boot, Battle mode cards,
Army and deployment controls, Payback scenery, results, log entries and replay controls.
It fetches at most four of these files concurrently and reuses verified cache entries.
If this pass misses a file, the game can fetch it on demand. The Goblin map strips,
reward tips and later village scenes stay on demand. Players may need a connection
before they can deploy on a later board.

After `npm run build`, run `npm run test:campaign:offline` to check a cold offline
visit in Chromium. Each fixture warms only the home village before its first test.
The starter and developed saves must complete a Payback deployment, settlement, reload
and replay with no unavailable requests. Run `npm run test:campaign:offline -- starter developed`
to repeat just those cases. The full check also exercises a missing and a cached Ladder
opponent, reconnection on Bowling Alley, and recovery of an uncached recording.

Each worker serves one release: navigations get the `index.html` its own cache holds, and a
runtime fetch is cached only when its bytes match that release's manifest hash (a host
fallback page or a newer deploy's file is served but never stored). A newer deploy installs
beside it and waits; the page then shows "Update ready · Reload", which activates the new
worker and reloads onto its release. Unhashed asset URLs are therefore never paired with
another release's page.
If another tab has already started activating the offered worker, accepting the prompt
reloads directly. It must not wait for a controller-change event that may have already
arrived. `tests/offline-update.test.ts` covers that race, completed activation, normal
activation and failed messaging; the production browser suite checks both update paths.

If a deployment removes an uncached lazy chunk, automatic recovery checks for an update
and allows up to ten seconds total for discovery and installation, then activates any
waiting release and reloads when it takes control. Reloading under the old worker would
repeat its cached page and the same missing chunk. The production two-release fixture
changes one lazy graph URL and the matching content hashes in memory, then verifies a
single reload with the imported village preserved when the update is undiscovered,
installing or waiting.

Settings reports what offline play covers from the worker's own answer: "Preparing" until it
has stored this page's boot art, "Ready offline" once it has (the village and art already
seen; unvisited campaign villages still need a connection), or a partial state with a Retry
link when some of that art could not be stored.

### Home-screen install

`public/manifest.webmanifest` lets Android browsers install the game. It launches full
screen and falls back to standalone, with splash colors matching the page. `index.html`
gives iOS an Apple touch icon, the home-screen app tags and a translucent status bar. The
HUD's safe-area insets keep controls clear of that bar. `scripts/app-icons.mjs`
(`npm run app-icons`) renders all four icons from `public/favicon.svg`.
`tests/app-manifest.test.ts` checks the manifest, the page tags, the icon sizes, the opaque
Apple icon and the maskable safe zone, and that the committed icons match a fresh render.
The manifest and icons sit at the root, so the service worker precaches them with the shell.

On Android an installed game shares the browser's storage, so the same village opens and the
tab lock still lets only one copy own it. iOS gives a home-screen app storage separate from
Safari's. A village started in Safari therefore does not appear in the installed app; use
the save export and import in Settings to move it.

### Browser full screen

Settings offers a **Full screen** switch when the browser permits full-screen pages.
`src/ui/fullscreen.ts` requests the document root directly from the tap, hides navigation
UI where supported and follows standard or Safari-prefixed change events, including exits
through the browser's own controls. Refused requests leave the switch off and show a toast.
Rapid taps share the pending browser operation; once it settles, another gesture can
toggle again, including after a refusal.
Full-screen state is not saved; installed apps already launched full screen hide the switch.
Safari tabs without page full screen instead show Add to Home Screen instructions and the
save-transfer reminder above. Unsupported browsers outside Safari show neither control.
`tests/fullscreen.test.ts` and `tests/browser/fullscreen.spec.ts` cover the adapter and the
phone Settings flow, browser exits, refusal and the Safari fallback.
