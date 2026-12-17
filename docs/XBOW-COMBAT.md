# Native X-Bow integration

The [Town Hall 19 update](TOWNHALL-TIERS.md#defense-upgrades) adds level 14
with 5,450 HP and 270 DPS. Its [source scene](../reference/xbow/expansion-19.json)
contains separate ground and ground-and-air bodies and upgrade clips. The renderer
uses the existing 128 ms interval and seventh projectile with both modes.

## Earlier levels

The home-village X-Bow uses the pinned client 18.400.21 values and artwork documented in [the source reconstruction](../reference/xbow/README.md). All 13 levels have their own health, DPS, destination upgrade cost/time and projectile tier. The model imports only `reference/xbow/combat.json`; the large polygon graph belongs to the scene renderer.

## Combat and persistence

- Ground mode targets ground troops within 14 tiles. Ground-and-air mode targets either layer within 11.5 tiles. Distance is measured from the 3×3 footprint's center, including the exact boundary. An eligible target remains locked when a closer troop appears.
- Each battle starts with 1,500 bolts. Every launched shot consumes one. Empty, destroyed, constructing or upgrading X-Bows cannot fire. Stuns suspend reload progress. There is no idle backlog against a newly acquired target.
- Sustained shots retain their 128 ms deadlines across the fixed simulation samples. Per-shot damage is `DPS × 0.128`, retaining the fractional value (level 1 is 7.68, level 3 is 10.24). Actual eligibility and damage resolution are sampled by the local simulation, normally every 50 ms.
- The seven native bolt tiers travel at 23, 24 or 25 tiles/s. A bolt tracks its original target by advancing its position a bounded distance each sample; movement changes its expected arrival time. It keeps flying after its launcher dies and cannot transfer damage to a replacement for a dead target.
- Ammunition, shot clocks, aim and recent sound cues belong to the battle. They are rebuilt when replaying or seeking and never become persistent home ammunition. The targeting mode survives village saves, edit undo/redo, layout restoration and canonical replay export/import. Invalid modes are rejected. Replay version 31 separates these rules from earlier recordings; their saved results remain readable.

The X-Bow unlocks at Town Hall 9, where the shop sells **two** and the source gates levels 1–3; the ladder reaches four X-Bows at level 13 by Town Hall 18. See [TOWNHALL-TIERS.md](TOWNHALL-TIERS.md). A newly built X-Bow stores no mode and defends the ground layer until it is switched. The renderer and combat support later levels for imported/replayed battles and native campaign adaptation. Dark Elixir rewards and active-mode adaptation are separate work.

Building Details lets players compare and select both targeting modes before a practice raid. The mode selector and exact range labels are web controls. The pinned rows establish the two ranges and eligible layers. The original control layout, mode-change restrictions, and initial default remain unverified.

## Presentation

The live scene retains original polygon strips, complete affine transforms, multiply/add colors, texture coordinates and additive layers through `NativeMeshView`. Independent `turret` and `ammo` controls select the source's held directional frames. The empty presentation hides the named ammunition instance while retaining the armed base and turret. Upgrade exports provide the construction/upgrade presentation. A transparent preview image keeps selection bounds and becomes the existing stone ruin when destroyed.

Every level uses the same art scale (1.2) and registration anchor `(0, 80)`. The 400×340 DOM preview renders at 240×204 with origin `(0.5, 110/170)`. Level scaling and generic late-level tints are disabled for this artwork. Bolts retain the source animated layers; their source shadows render on the ground below buildings. Reduced motion holds decorative frames and suppresses flights while preserving combat.

Attack, hit and empty-ammo Ogg samples use source volume and pitch ranges. Pitch variation is deterministic across replay seeks. The scene merges these cues with Santa's into one `SampleAudio.sync` call, preserving simultaneous playback, pause, mute, replay speed and cleanup. Home pickup, placement and mode switches now use `Bow Pickup`, `Bow Placing` and `Bow Target`, retaining the effect rows' original volumes, zero delays and 110–120% pitch ranges. Each accepted action has one stable cue identity; blocked drops emit no placing cue. Native X-Bow placement suppresses the generic build sound. Cancelling a move removes its home cues, and entering battle clears them. Mute uses the shared sample player, and home events stay out of saves and recordings. The original `Bow Load` sample remains preserved for future loading-behavior work. Native placing particles remain separate reconstruction work.

The X-Bow importer retains effect records in the lazy runtime pack, keeping them out of the simulation data and startup art graph. It checks the shared Archer Tower atlas crop at its existing shipping path, alongside every owned X-Bow texture, preview and sound.

The renderer's pixel comparisons are recorded separately in [Native mesh rendering](NATIVE-MESH-RENDERING.md). They verify source geometry and GPU composition, not the native game's engine behavior. World direction mapping, the 0.85-tile muzzle offset, `StartHeight × 0.8` vertical projection, character hit anchor and shadow scale are visual calibrations. Exact native targeting microtiming, damage quantization, recoil, loading/empty transitions, random hit positions and particle emitters remain unverified. No claim of complete native-engine equivalence follows from these tests.

## Verification

`tests/xbow.test.ts` covers all 13 levels, both range boundaries and troop layers, 20/30/60 Hz cadence, target retention, retargeting, idle time, stuns, 1,500-shot exhaustion, bounded tracking speed, post-destruction flight, dead targets, mode validation, layouts and canonical replay fields. `tests/native-mesh.test.ts` verifies named ammo removal without replacing the armed scene.

`tests/xbow-handling.test.ts` checks move, blocked drop, cancellation, edit drag and accepted mode events, plus the source effect names, samples, volume and deterministic pitch range. `tests/browser/xbow-handling.spec.ts` checks decoded native voices on desktop and phone, mode/position persistence after reload, mute, cancellation and battle cleanup under lazy art loading.

`tests/townhall-9.test.ts` checks the home unlock, count gate, both paid upgrades and the stored mode. `tests/browser/xbow.spec.ts` checks the TH9 shop gate, all 26 preview keys, desktop/phone info and save reload, live aiming, physical bolt meshes, empty-state cleanup, replay rewind, home-state isolation, reduced motion and simultaneous native audio. The existing Santa replay/GPU and generic projectile timing checks remain part of integrated verification. `scripts/production-check.mjs` requires all 36 X-Bow asset requests to succeed in the built app.

Verified locally on 2026-09-12: all **921 model tests across 75 files**, followed by 50 focused model checks after the TH9 label fix. The integrated Chromium and WebKit DPR 2 suites each pass **13 cases**; the final shadow-layer adjustment also passes both X-Bow battle/replay cases again in Chromium. The production build and both-engine release smoke checks pass with no reported errors. Chromium reloads offline with **250 files** in cache `crown-clan-8c92c2bf0708`. The source importer reproduces all 36 assets and reference metadata. Local logs and the runtime digest are recorded in `output/playtest/xbow-integration-verification.json`.
