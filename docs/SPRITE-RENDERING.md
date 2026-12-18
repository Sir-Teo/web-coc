# Sprite rendering

The game configures Phaser 4.2.1's standard quad batch at scene creation. It keeps the engine's texture batching, shaders for tint and alpha, sprite sizes, artwork, depth order, camera transforms and full troop roster. No dependency files are patched.

## Independent triangles

The stock quad index buffer joins sprites into a triangle strip with repeated endpoints. Rendering each quad as two independent triangles removes the intervening degenerate triangles. The six indices per sprite, diagonal, vertex winding and buffer allocation stay the same. The index upload explicitly unbinds the vertex array and forces the element-buffer binding so it cannot overwrite another draw's vertex-array state. Phaser retains the updated buffer data through context restoration.

Controlled September 11 measurement: headless Chromium 153.0.8010.12 on macOS, 1440 × 960 at 1× resolution, using ANGLE's SwiftShader software renderer. With the same village and 660 visible moving Swordsmen, the original strip measured 50 FPS with a 33.4 ms 95th-percentile frame; independent triangles measured 60 FPS and 16.7 ms. The earlier investigation measured approximately 49 FPS before the renderer changes. The final normal village and battle samples also measured 60 FPS.

`node scripts/performance-check.mjs --compare-quads` reproduces the controlled topology comparison, restores the normal renderer afterward, and writes `output/playtest/performance.json`. The report records the actual browser and renderer. Each sample warms up for half a second and measures four seconds. The current runner uses native TH8 capacity (200 one-space troops) for the topology comparison; `--camps` also measures the preserved 660-actor legacy roster separately. The 660-actor figures above are historical measurements. Run it without competing browser test suites. These measurements are local evidence, not physical-device performance certification.

## Shared native triangle batches

Native mesh triangles now use the same batch as sprite images. The writer stores each
triangle as `b, a, c, c` in the sprite buffer: its indexed triangles become the original
`a, b, c` followed by a zero-area `a, c, c`. Positions, UVs, packed color words and blend
order remain intact. Each source vertex is transformed once; the last vertex's seven words
are copied in place. There is no mesh-to-quad search or per-frame allocation. The ordinary
triangle handler remains available as an independent rendering reference.

This adds one vertex per native triangle, but interleaved native meshes and sprite images
can stay in the same batch. In a fully loaded frozen 589-unit scene, Chromium draw calls
fell from 478 to 127 per frame and program switches from 338 to 54. WebKit measured
478 to 128 draws and 335 to 55 program switches. Callback timings improved in the later
pairs, but the software renderers' warmup and shared-host variability were substantial;
these draw counts do not establish a universal FPS gain.

The new [triangle batch comparison](../tests/browser/native-triangle-batching.spec.ts) requires identical pixels against
the ordinary triangle handler, with interleaved images, multiple texture pages, alpha,
native color modes, rotations, flips, pixel rounding, a full-buffer flush, and graphics
restoration. The benchmark accepts `--freeze --mesh-batch=quad|tri`; it waits for pending
native page uploads and removes the frame cap before measuring the frozen root meshes.

Village guards at 1440×960 and 1× density used six alternating frozen samples. After waiting
for image decodes and draining queued GPU work, the developed Chromium village averaged
12.1 FPS with the ordinary triangle handler and 12.5 FPS with shared batching; callback time
fell from 2.23 to 1.49 ms. The starter Chromium village measured 13.7 versus 14.2 FPS and
1.57 versus 1.41 ms. The developed WebKit village measured 41.7 versus 42.3 FPS and 4.07
versus 2.75 ms. These are callback wall times and shared-host observations, not GPU timings
or physical-device certification. Early samples that overlapped outstanding work stalled;
they are not evidence of steady-state performance.

Validation: the new visibility/pixel/buffer/restoration regression passed in both engines.
The broader rendering subset passed 17 Chromium cases and 15 WebKit cases (two expected
Chromium-only gesture skips), including the native Tesla source references. `npm run check`
passed all 2,962 tests across 326 files, type checks, documentation links and the production
build. The compiled Chromium online/offline smoke check and the legacy-batch benchmark
switch passed with no page errors.

## Stable texture selection

The stock multi-texture sampler tests an interpolated floating-point texture index for exact equality with integers. Small interpolation errors around indices such as 3 and 5 can miss every branch and return transparent black. Enlarged, rotated troop poses made the resulting missing pieces visible; single-texture rendering preserved the complete artwork.

The replacement sampler selects texture slots at half-integer boundaries. It uses a distinct shader-addition tag so Phaser's batch-size changes retain the stable sampler. The engine's `TexCount` addition still controls the active sampler count, and preprocessing removes branches for unused texture slots. The one-texture path remains a direct sample. This preserves multi-texture batching rather than accepting extra draw calls as a workaround.

## Battle troop size and registration

The retained troop graphs contain 3,302 level and animation state entries.
For each entry the scale matched the first corresponding state in the supplied
19.32.21 package's `assets/csv/animations.csv` animation block, with an empty
Scale field defaulting to 100 percent. This comparison covers the relative
animation multipliers. The package uses the same Archer and Wizard animations
for rooftop defenders and field troops. [Field checks](../tests/browser/field-scale.spec.ts)
compare both dimensions of their idle poses at the same heading. Troops, heroes,
pets and tower defenders use [1.2 world pixels per source unit](../src/game/world-scale.json),
calibrated against the web towers. Native camera magnification remains unverified.
Health strips and projectile altitude retain their independent 0.6 conversions.

The ground point anchors both the shadow and body of a flying character clip.
Adding another flight offset to both used to raise the shadow by 46 world
pixels. Baked hero atlases and generic airborne death effects use separate
anchors. The [temporary walk sheets](../src/game/camp-sheets.ts) share the camp's
tier-specific registration and world scale until the troop graph is ready.
Health bars use cached idle geometry so that a wingbeat or an extended
attack does not move the bar.

[Presentation tests](../tests/native-unit-presentation.test.ts) cover ground
registration, relative bar heights, interpolation, Shrink and Invisibility.
Between simulation steps, the sprite pass skips healthy troops already drawn
by a native view. The native view still updates their positions and depth.
A change to Shrink or Invisibility invalidates a held pose even at reduced detail.

### Health above troops

The [health importer](../scripts/import-apk-troop-bars.py) samples every frame
of `health_bar` and `health_bar_enemy` in `sc/ui.sc`. Run
`python3 scripts/import-apk-troop-bars.py "$APK" --check` to verify the
[registrations](../reference/hud/troop-bars-19.json) and
[image](../public/assets/hud-native/v19/troop-health.png). The two 100-frame
timelines share the same crop. The attacker's color transition is baked into
the frames. The enemy strip is purple. The web game maps health to the nearest
frame, scales it by the troop world factor and places its lower edge at the
existing idle-height anchor. These placement and frame choices remain unverified
against a running Android client.

Each troop bar uses one quad in the existing health batch. The shared canvas
reserves 510 × 216 RGBA pixels including the existing color palette. Entering a
fight requests the sheet once. Until it arrives, or on failure, ordinary bars
still show health. Hero, shield, Phoenix lifetime and structure meters retain
their own rendering. The [mixed army test](../tests/browser/troop-bars.spec.ts)
holds the sheet request, compares the positions before and after loading, and
checks rendered colors on both sides.

## Regression coverage

The browser fixture exercises all four frames of all seven troop types, fractional positioning, scale, flips, rotation, tint, translucency and a cluster of overlapping sprites. It compares raw framebuffer pixels against the original triangle-strip geometry and an independent single-texture reference, requiring zero differing pixels. A third case requires identical pixels after WebGL context loss and restoration. All comparisons run in Chromium and WebKit, with screenshots kept under `output/playtest/quad-renderer-*`.

The extension is specific to the pinned Phaser renderer's public buffer layout and shader-addition contracts. Keep these raster comparisons and context-restoration checks when upgrading Phaser. The changes do not address missing game content, asset fidelity, backend services or measurements on physical phones.

## Terrain and hardware follow-up

The earlier corner-stencil optimization removed two full-viewport draws without changing tested pixels. The current [diamond field geometry](TERRAIN-CAMERA.md) removes two more stencil draws; tested interpolation differences stay within one RGB level. Sprite batching and sampler limits remain unchanged after a comparison found no consistent gain from lowering the texture limit. On a Mac, `node scripts/performance-check.mjs --camps --compare-field-mask --metal` verifies ANGLE Metal and records the actual renderer. The September 11 Apple M5 Pro sample held 60 FPS at 1440×960 with the native 200-troop army and preserved 660-actor roster. Shared-host SwiftShader results remain variable. These hardware samples use a 1× pixel ratio and do not establish high-DPI or physical phone/tablet performance; see [QA.md](QA.md).


## Display density

The canvas now uses native display pixels within a bounded buffer allocation, with CSS-independent camera and pointer coordinates. [DISPLAY-DENSITY.md](DISPLAY-DENSITY.md) covers the Phaser scale configuration, fractional densities, display switching and graphics restoration. The benchmark accepts `--density=2` and `--viewport=390x844` and records the actual physical buffer alongside its CSS dimensions. Historical 1× measurements above describe earlier runs; current density-specific measurements are in [QA.md](QA.md).
