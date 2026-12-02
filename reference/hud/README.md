# Original HUD artwork

[Classic Home phone measurements](classic-home-frame.json) records two uncropped
landscape images, their SHA-256 digests, and the bounds of controls visible in
each. Work at the original image size and divide coordinates by three for the
reported viewport. The measurements use the local texture rectangle, including
transparent padding. To locate artwork, minimize the mean squared luminance
difference on its opaque pixels (alpha above 220) while varying translation
and uniform scale. Use the outer rim for a labeled plate and use the unobscured
art for controls carrying player-specific text or badges. The text-footprint
comparison records the light ink separately from the black outline and shadow.
The [browser regression](../../tests/browser/native-hud.spec.ts) compares the
rendered positions, sizes and button label pixels with those measurements.

`native.json` records the original client bundle, source hash, selected child and
frame, captured geometry, bounds and encoded/decoded pixel hashes. The PNGs use
the embedded ASTC textures from `sc/hud.sc` and `sc/ui.sc`, rendered through the existing native
scene compositor with two transparent pixels around its source bounds.

The two Home resource layouts are `ui_top_right` and `ui_top_right2`. The
second has a Dark Elixir slot above Gems. The [village UI exporter](../../scripts/import-native-village-ui.py)
retains all 200 Gold, Elixir and Dark Elixir meter frames in 10-column sheets.
It also records all 25 gain frames per currency at 60 fps in the generated
[wallet motion stylesheet](../../src/ui/wallet-motion.css). The measured four-row
icons, gem shortcut and printed amounts are in both published phone frames.

The Attack button uses `hud_button_fight`'s `icon` child (clip 201), frame zero
(`no_stars`). This is the campaign map, without star-bonus counters. Other named
children in the parent are alternative modes, not layers to flatten together.
The DOM keeps the accessible label and the existing responsive touch target.
The button also uses the parent's unnamed first child (shape 55) for its original
gold and brown background. Its 125×123 capture is displayed with a local 12-pixel
CSS border-image slice to preserve corners across responsive button sizes. The
surrounding layout, label positioning and slice width are local styling.

`ui_bottom_right` supplies the normal Shop graphic (shape 21791, coins and a
hammer) and Settings body (clip 22637, its original plate and gears). Each record
stores the verified parent/child slot path. The Shop label and green button
styling remain local; its source `Normal` frame's text and notification badges
are excluded. Settings excludes its parent's `number_of_entrys` badge.
Only sheets used by these graphics are decoded during reconstruction. All four
static images retain the original source geometry and colors; they add no
per-frame animation work.

Reproduce with the dependencies in `scripts/native_art/requirements.txt`:

```sh
python scripts/import-native-hud.py
python scripts/import-native-hud.py --check
```

## Opening, village controls, campaign map and results

The [village UI importer](../../scripts/import-native-village-ui.py) reads the pinned
18.400.21 scenes, opening mission and English text table. Run it with the same Python
environment as the HUD importer. Its `--check` mode regenerates the outputs in memory
and compares their bytes.

- New villages use the five original buildings and 51 obstacles. The three greeting lines
  lead into the interactive Cannon, defense, Payback, construction and training prompts. Speaker
  art, English text, voice cues, music and the two explicit button captions come from the
  mission rows. The web defense runs six Goblins against the placed Cannon and grants
  three Wizards for Payback. The pinned Tutorial Goblin row supplies 1 HP and a speed of 7.5 tiles per second, and the defense mission supplies the one-second hold before the adviser returns. The Goblins’ paths and wave timing use the local battle simulator. The [construction frame measurements](opening-construction.json) cover the adviser and building actions.
  Earlier saves resume at their existing coach step. [Gameplay prompts](opening-gameplay.json)
- The village uses the normal Shop plate, resource icons, edit and battle log graphics
  from `sc/ui.sc` and the training button from `sc/hud.sc`. The compact roster expands
  from its housing count.
- The default campaign map uses the terrain layers and 838 placed trail dots of
  `sc/map.sc`'s `map` export. Each of its 90 named NPC instances is joined to a
  [campaign catalog](../campaign/catalog.json) row by `MapInstanceName`. Tiles load
  progressively. The map also places 26 localized [landmark labels](../campaign/map-landmarks.json).
  The [published pane measurements](single-player-pane.json) document the selected Goblin Forest screenshot.
  The source supplies the open, selected, locked and selected-locked
  marker faces, star faces, selected Attack button, mode tab artwork and loot slots.
  The web layout uses responsive hit areas and retains an adjacent filterable list.
  Practice opens the lesson catalog and Multiplayer opens the local ladder.
- The result screen uses the background, grass silhouette, ribbon and empty and earned
  star faces of `end_of_battle_screen`. Score, rewards, troop counts and return controls
  come from the completed battle. Native animation timing, a full opening-village simulation
  and equivalent physical device captures still require verification.
  The [ordinary result measurements](ordinary-raid-result.json) identify the published
  victory and defeat frames and their SHA-256 hashes. The village UI importer also
  exports the authored divider, four receipt icons and the victory glow. The
  [silhouette importer](../../scripts/import-classic-result-figures.py) takes the two
  JPEGs extracted with `pdfimages -j` from the cited pages and writes the character
  alpha mask. The source scene provides empty runtime character bounds at these positions.

## Screen layout and opening references

[Starting Home Village](starting-home.json) retains the five home buildings, all 51 obstacles,
the empty decoration and trap lists and the active layout index from the bundle’s
[`level/starting_home.json`](https://game-assets.clashofclans.com/7f04bdfdc4124b1f49308423bb8f4aa8b137aae3/level/starting_home.json).
Coordinates and levels remain in source units. The Town Hall's `lvl: 0` is player-facing
level one. The file's separate second-village entities do not belong to Home.

[Opening missions](opening-missions.json) follows all 17 dependency records from
`step0 enter age` through `step13 show builder menu`. Each mission retains its own
ordered rows, including empty-dialogue steps, action parameters and English dialogue and
button strings where present. The capture of account-related rows preserves the source
ordering. The core gameplay plan uses the building, defense, training and attack steps.

[Screen layouts](screen-layouts.jsonl) contains 75 named exports from the pinned
`hud.sc`, `map.sc`, `shop.sc` and `ui.sc`, with 635 named child instances present in
their first frames. Each instance includes its parent-local 2×3 transform and child ID.
Direct text fields retain their font, size, alignment, colors, bounds and style bits.
The file also records the clip frame rate, frame count and named frame labels.
Runtime selects the active skin, parent transform, visibility, dynamic text and input
regions. Overlapping alternative slots in a frame commonly indicate mutually exclusive states.

Regenerate from the pinned sources with the existing native-art Python environment.
The [importer](../../scripts/import-native-screen-layouts.py) checks source digests
and its check mode compares all three generated files byte for byte.

```sh
python scripts/import-native-screen-layouts.py --check
```
