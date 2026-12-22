# Battle performance

How the game keeps battles smooth, how to measure them, and the rules that keep them fast.
[Startup and texture upload performance](STARTUP-PERFORMANCE.md) covers opening the game,
[level texture pages](TEXTURE-PAGES.md) covers texture memory, and the
[battle performance log](history/BATTLE-PERFORMANCE-LOG.md) records every round with its
measurements.

## Where it stands

The heaviest test battle puts 589 units of 35 kinds on stage 61, which has 820 buildings.

| Measurement                                | Machine                          | Result                                  |
| ------------------------------------------ | -------------------------------- | --------------------------------------- |
| 589 units, 1440×960 at 2× density          | Headless Chromium on a Mac's GPU | 7.7 ms median CPU per step, 29.6 ms p99 |
| 288 units, emulated phone                  | Apple M1, no CPU slowdown        | 60 FPS                                  |
| 288 units, emulated phone, 4× slower CPU   | Apple M1                         | 13 FPS, limited by the CPU              |
| Full roster, emulated phone, 4× slower CPU | Cloud host with a software GPU   | About 3 FPS                             |

A late-game battle on a low-end phone is therefore still an open problem. None of these numbers
comes from a physical phone.

## How a frame stays cheap

### Drawing

- **One batch.** Sprites and meshes share a renderer (`quad-renderer.ts`), so the depth-sorted
  list rarely breaks a draw call. Additive parts draw with premultiplied color and zero alpha,
  which needs no blend-mode change (`native-tint-modes.ts`).
- **Few offscreen buffers.** A blend group whose parts never overlap is drawn as plain parts
  (`native-scene-flatten.ts`). Group colors are GPU tints instead of filter passes
  (`gpuGroupColor`).
- **Few objects.** Neighboring parts with the same texture, tint and blend become one mesh
  (`mergeLeaves`). Views that end park their meshes for reuse (`retire()`), because destroying
  one searches the whole display list.
- **Shared poses.** Units in the same pose share one sample. Drawing it again only writes
  position, depth and alpha.
- **Culling.** Buildings and effects outside the camera skip their pose and mesh work, using
  bounds taken from every source frame.
- **Bounded color bakes.** Recoloring a texture on the CPU stops after 1.5 ms per frame. The rest
  use a GPU clamp until a later frame.

### Adapting to the device

Three controls react to load. None of them changes the simulation.

| Control                               | What it changes                                                                                                                                                              |
| ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `RenderDetail` (`render-detail.ts`)   | How often troops and buildings resample their animation, and how many trails and Inferno sparks are drawn. It steps up at 260 and 440 units, or under sustained slow frames. |
| `RenderQuality` (`render-quality.ts`) | Canvas density, down to 0.5 pixels per CSS pixel, where that shortens frames. Text stays sharp. See [display density](DISPLAY-DENSITY.md).                                                               |
| `FramePacing` (`frame-pacing.ts`)     | The frame cap: 30 FPS for an idle village or battery saver, 15 behind a dialog.                                                                                              |

The first two judge a frame against the current cap, so a capped frame never counts as slow.

`runtime-budget.ts` holds the fixed limits. A device whose main input is touch gets a canvas of at
most 2× density, a 60 FPS cap and smaller caches. Phones also draw the largest troops from
[smaller pages](TEXTURE-PAGES.md).

### Simulation

Battles advance in fixed 50 ms steps, at most five per frame, so the frame rate never changes a
result. The savings here do the same work with less searching and less garbage:

- Target choice is one pass with the original tie-breaks. A defense checks its current target
  before it searches for another.
- Route lists, building lists and group anchors are built once per step or per battle.
- Maps, buckets and typed arrays are reused within a battle.
- Sub-tile path search is the largest cost left. It already runs on typed arrays with a search
  budget per step, so doing less of it would change results.

### Artwork in memory

Artwork loads for the levels in use. Troops, heroes, pets, defenders and building families that
the village or battle no longer needs release their textures and cancel pending downloads.
Textures shared between families upload once.

## Measuring

Start the development server for the browser benchmarks and run nothing else at the same time.
The two battle benchmarks also save a report in `output/playtest/`.

| Command                                        | Measures                                                         |
| ---------------------------------------------- | ---------------------------------------------------------------- |
| `npm run test:battle:load`                     | The 589-unit battle in a browser, with WebGL counters            |
| `npm run test:battle:mobile`                   | A Town Hall 18 army on an emulated phone with a 4× slower CPU    |
| `npm run test:battle:sim`                      | The simulation alone in Node; `-- --profile` saves a CPU profile |
| `node scripts/defense-targeting-benchmark.mjs` | Defense targeting                                                |
| `node scripts/crowd-separation-benchmark.mjs`  | Crowd separation                                                 |
| `node scripts/native-loop-benchmark.mjs`       | Animation loop setup                                             |
| `node scripts/rapid-deployment-benchmark.mjs`  | Rapid troop deployment                                           |
| `node scripts/army-prepare-benchmark.mjs`      | The Army drawer                                                  |

- Compare a change with its parent on the same machine, alternating the two. Heat alone has moved
  a pair by 7 ms.
- For drawing changes, add `--checkpoint=4 --detail=2 --step-frames=240`. It draws the same battle
  in every run and times only the game's own work. Host speed still moves a run by about 10%, so
  alternate the two builds over several pairs and compare only runs whose final state hashes match.
- A simulation change must leave the final battle hash the same. The
  [CPU comparison protocol](BENCHMARK-PROTOCOL.md) and
  [trajectory validation](BATTLE-TRAJECTORY-VALIDATION.md) check this between two commits.

## Rules that keep it fast

- A troop art change that adds overlapping additive leaves to a group costs an offscreen
  buffer per unit per frame; keep glow leaves disjoint where the art allows.
- Anything that bumps the model revision every sim tick during a battle restyles every
  building; prefer `changed(true)` for battle events the frame draws already cover.
- Depth writes queue a full display-list sort: guard them with `!==` comparisons.
- Don't ask WebGL questions while drawing (`isProgram`, `getParameter`, `getError`,
  `checkFramebufferStatus`). Each one waits for the GPU process to catch up.
- Never add per-frame `destroy()` of display objects in the battle layer; park and reuse
  (`NativeSceneView.retire()` for a whole view).
- Cache by object identity (`WeakMap`) only for shared, long-lived samples; fresh per-frame
  poses as weak keys cost more in the collector than the lookup saves.
- `nativeSceneStats` (`globalThis.__nativeSceneStats` in dev builds) counts renders, group
  paints, lifted groups and texel bakes per frame for quick checks in the browser console.
- A new `NativeSceneView` flag must also be copied into group content views (see
  `renderGroup`), or nested groups silently fall back to the slow path.
- A view whose leaves a spec counts (`meshes.size` lower bounds) should not enable
  `mergeLeaves` without rechecking that spec.

## Tried and left out

The log has the measurements for each:

- Caches keyed by pose objects that are rebuilt every frame. They doubled the frame time.
- A four-way heap, 16-bit index arrays and ranks kept beside the heap in the path search. Results
  were the same, with no steady gain.
- Other ways to upload vertex data. Phaser's stock upload was as fast or faster.
- Painting blend groups at half density on phones. Timings were inconsistent.
- Repacking hero pages, which saves 15 MiB but changes scaled edges by up to 46 levels in Chromium.
