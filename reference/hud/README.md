# Village controls from the supplied Android package

The [v19 manifest](v19.json) identifies the seven village button faces, the shared utility frame and the source and pixel hashes for content version 19.32.20. The HUD artwork comes from `sc/hud.sc` and its one texture sheet. The importer also checks the English captions and XP table. Each control uses the first frame, keeping the frame, lighting and pictogram together. Text, badges and counters stay live in the web interface. Battle and Build are square and share the same geometry. Shop opens the resource store.

The seven faces, utility frame, profile layers, Army control, arrows and Battle counter total about 92 KiB. The app loads the resulting images without decoding an APK or running a timeline. The two square frame symbols each reference one untransformed mesh. Their original proportions are preserved. The importer rejects a different grid structure.

Run this check with the Python dependencies in `scripts/native_art/requirements.txt`. Omit `--check` to regenerate the files.

```sh
python3 scripts/import-apk-hud.py "/path/to/Clash of Clans 19.32.21.apk" --check
```

The `overlays` record stores the English Battle, Build and Shop captions,
their text bounds and the notification positions for each face that has a
badge slot. The HUD accounts for the transparent margin around a cropped face
when centering it inside the square button. Small screens keep an 11 CSS pixel
minimum headline size and a 16 pixel minimum badge diameter. The web model
decides when a badge is visible.

The [production build](../../scripts/vite-hud-assets.mjs) checks the SHA-256
of each imported HUD image against the original PNG or WebP before omitting
its extraction hashes from the JavaScript bundle. The source manifests retain
these fields for audits. The service worker hashes the final assets separately
after image conversion.

## Main village positions

The HUD importer checks the first frame of two groups in `sc/ui.sc`
alongside the button artwork in `sc/hud.sc`. In `ui_top_left`, the profile,
leaderboard and battle log centers are (46.3, 41), (48, 114) and (46, 181).
In `ui_bottom_right`, Edit and Settings share x = −47 at y = −246.45 and
−173, above the large corner action at (−73, −72).

The web layout follows the ordering of those groups in landscape. The large
corner action uses the newer Build face. The resource Shop, camera controls,
portrait rows and spacing around safe areas are responsive web choices.
On portrait screens at least 650 pixels tall, Shop and Collect complete
the left column. Shorter screens keep the resource shortcuts in the wallet.
The [HUD tests](../../tests/browser/hud-layout.spec.ts) measure the outside
edges, row spacing, square dimensions and tap targets after rotation.

## Shared buttons

`python3 scripts/import-apk-buttons.py "$APK" --check` verifies eight [button grids and the animation timeline](buttons-19.json). Each image is sampled at twice the source dimensions to preserve half-pixel cuts. The shared green action uses the 140 × 50 `button_generic` layout with a 14 px headline. CSS keeps the side caps fixed and adapts vertical slices to the available height. The fallback navigation uses the Settings back arrow and the Treasury close control. The latter is byte-identical to the upgrade close image. Windows with dedicated controls retain their own artwork.

The shared player reads the 60 fps `Down` and `Clicked` segments from
`button_animation`. Pressing takes three frames (50 ms) and holds the last
pose until release. The click plays seven frames (about 117 ms). The repeated
endpoint holds the last sample for one frame without adding another frame.
Pointer cancellation, loss of focus, hiding the page and resizing clear held
poses. The [button checks](../../tests/browser/button-faces.spec.ts) sample
the scale at the center of each frame. The player uses the source scale
and additive color values, omits subpixel translation and skips playback
with reduced motion. In that mode enabled menu buttons use the held frame’s
+40 RGB offset as stationary press feedback. Deployment slots have their own player.
Menu styles leave the press transform to the shared player so that a second
scale or vertical shift cannot move a confirmation away from the pointer.
The Settings switch extends its pressed hit area across both 12px border caps.
The browser checks press the edges of the switch, upgrade and Cancel controls
after the window has finished opening.

Color assignments and use of this timeline across the web controls are presentation choices. The package does not establish which controls the native executable binds to this animation.

## Window frames

[The frame manifest](window-frames-19.json) records the named slots in
`sc/ui.sc` and the layers used to render each image. Check the files with
`python3 scripts/import-apk-window-frames.py "$APK" --check`.

| Source export | Clip | Web use |
| --- | ---: | --- |
| `popup_template_buildingblocks` | 22802 | Shared popup frame, Back and Close faces |
| `window_achievements` | 18490 | Profile frame |
| `window_faq` | 19230 | Help frame |

The [panel catalog](../../src/ui/panel-catalog.ts) assigns a frame to each
window. The 900 × 450 template begins at (−450, −293). Its container
starts at (−437.3, −215.35), about 13 px inside and 78 px below the top.
The outer frame uses the complete image with a clear center for the web
content. The title, Back and Close sit on the same gloss. At full size,
Back is 94 × 50 centered at (60, 35.5) and Close is 51 × 51 centered at
(861.05, 37.3) relative to the upper left. Equal side columns keep the
title centered while navigating. Static instructions remain accessible
through the dialog description. The market and reward windows retain
additional status text.

The [title fields](../fonts/hud-19.json) specify 20 px for the template
and Help, and 22 px for Profile. Profile shares its 50 × 50 Close face
with upgrades. Help uses its own 50 × 52 image and keeps the bottom
96 px of its source frame aligned with the footer divider. Narrow windows
adapt the side insets and font sizes, with at least 44 px per tap target.
These browser choices are covered by the [frame measurements](../../tests/browser/window-frames.spec.ts)
and [responsive checks](../../tests/browser/game-theme.spec.ts). The dedicated
frames for the Laboratory, Army, attack tabs and other facilities retain
their own layout rules.

These are frame-zero exports. Which web windows share a template, how the
controls resize and when to move the Laboratory filter to the left are web
layout decisions. The package alone does not establish runtime breakpoints.

## Free pass

The [Starter Pass display records](../starter-challenges/ui-19.json) include
the silver button, notification position and reward slots. See the
[import and progression notes](../../docs/STARTER-CHALLENGES.md#supplied-android-package)
for the package checks and the limits of the available data.

## Village profile

The [profile record](v19.json) preserves the slots of `hud_button_profile`
(561). The 90 × 90 button frame holds a 70 × 70 image slot. The blue level
badge (560) extends above its upper left corner. The backing for the name and
Town Hall level comes from layer 555 with the source opacity. The text slots
put the player name first. `TID_TOWNHALL_LEVEL` supplies the English caption.
The notification image is the 24 × 24 face of clip 404.

The browser uses the current Town Hall portrait in the dynamic image slot.
Tapping the picture or text opens the same profile. The small cog in the
source overlaps the level badge. Its runtime visibility is unknown, so the
web view keeps the badge and the separate Settings button. The number of
experience points toward the next level appears in the accessible name and
in the profile window. The HUD importer checks every level against
[the game's XP table](../experience/README.md).

The `home_village` frame of `hud_button_leaderboard` (557) has a trophy and
notification, with no numeric trophy field. The web game uses the trophy
to open My Profile, where the league and total appear. Both are also
available from its tooltip and accessible description. The red badge counts
claimable achievement and Starter Pass rewards. The web game has no separate
online leaderboard.

### Change Name

The [name change record](chief-name-19.json) contains the player account
button, window, five dialog layouts, English prompts and the 21 prices in
`NAME_CHANGE_GEM_COST`. The game reads a Town Hall 4 unlock and a 168-hour
cooldown from `globals.csv`. The first change is free. Later prices increase
by 500 Gems up to the last entry of 10,000 Gems. Check the package using
`python3 scripts/import-apk-chief-name.py "$APK" --check`.

In Settings, choose **Change Name**, enter the new name twice, then type
**CONFIRM** and press **Okay**. Only the last step spends Gems. Closing the
window discards the draft. The name, change count and time of the last
change travel with the village in both kinds of backup. Older saves keep
Oakheart until their first change.

The web version places the button in Settings, fits the window to small
screens, and keeps the first frame of the animated warning art. It uses
the local army preset limit of 32 UTF-16 code units, trims both entries,
rejects invisible names, control characters and unchanged names, and stops
at the end of the price table. The package does not establish the server's
validation rules or how it treats later changes. No online account is updated.
The paid prompt explains when this local game spends Gems.

### My Profile

The [profile manifest](player-profile-19.json) records the named slots from
`player_profile` (5154), `iphone_player_profile_troop_item_2021` (4856)
and `troop_bgr_profile` (6331) in the supplied 19.32.20 display file.
The roster uses the variant that includes Guardians. It places the Town Hall,
heroes, pets and Guardians on the left and troops, spells and siege machines
on the right. The level clip has separate normal and maximum frames for
heroes and other units. Portraits reuse the roster catalog where available.
The importer samples the trophy at double size for the dialog header.

The package gives 23 league names and ten distinct shield images. The
importer verifies both ends of each trophy band against the simulation
and records where to overlay the Roman numeral. For example, `Diamond3`
displays as Crystal League III. The all-time best uses the same high score
as Sweet Victory, including after a Ladder loss.

The compact layout, section shortcuts and links into unit details are web
adaptations. On narrow screens the columns stack. The profile uses local
village statistics in place of online clan and social fields. Opening
the roster leaves the selected defender in place. Temporary Super Troop boosts are excluded.

```sh
python3 scripts/import-apk-player-profile.py "/path/to/Clash of Clans 19.32.21.apk" --check
```

### Guardian details

The [Guardian records](guardian-sources-19.json) trace the portraits to
each `BannerExportName` in the supplied package. The importer skips the
bounds layer and checks combat data against the existing tables. The
[menu data](guardians-19.json) includes descriptions, selection labels,
Logger's new pushback and upgrade costs through Town Hall 19. The five
additional Smasher upgrades require the Guardian Shrine. They use the
`GuardianSmasher` prices and the matching character, ability and spell rows.
Longshot and Logger retain five levels each.

Each Guardian has its own level. Existing saves retain their earned level
for all three until the first separate upgrade finishes. The profile offers
a preview at level one before unlock. Select changes the defender, including
while a different Guardian trains. Training starts at Town Hall 18 or at
the Shrine after the move.
The three-column selection menu and shared detail panel are web adaptations.
The Town Hall can start training a named Guardian without changing defenders.
An upgrade is confirmed on that Guardian's detail panel.

Help uses `guardians_info` at frame 59, the named `anim_stop`. Its title,
card background, glow, three pictures and Continue button are separate artwork.
The three cards appear at frames 13, 23 and 33 on a 60 fps timeline. A fourth
instruction string exists in the language file but has no card in this export.
The browser approximates the fades, stacks the cards on narrow screens and
keeps the glow still to avoid continuous repaints.

The importer follows inherited `PreviewScenario` references into
`assets/csv/preview_scenarios.csv`. The [five scenes](guardian-previews-19.json)
retain the camera values as reference data. Web playback frames the actual
projected buildings and spawn points to allow for the replay controls.
[Simulation tests](../../tests/guardian-preview.test.ts) compare all 20
level combinations to the source waves. A preview is created on demand
in an isolated village. Its replay has no persistent raid log entry.

```sh
python3 scripts/import-apk-guardians.py "/path/to/Clash of Clans 19.32.21.apk" --check
```

### Super Troop purchase and cancellation

The [purchase importer](../../scripts/import-apk-super-boost.py) compares the
background layers of the Dark Elixir (18190), Super Potion (18187) and
combined (18189) windows. The [manifest](super-boost-19.json) records
their slots, localized prompts and purchase terms from `super_licences.csv`.
The 501 × 401 background includes the arrow and portrait wells. The two
176 × 83 buttons use clips 18188 and 17695. The latter matches the existing
potion button byte for byte.

The web game scales the window to fit short screens. It chooses the variant
from the player's balance, storage and inventory. Cancellation uses the
shared small decision frame with the source warning and a live army count
captured for review. The payment rules for choosing a window and the
cancellation frame are web decisions. The package alone does not establish
the live client's transitions. See [boost requirements](../../docs/SUPER-TROOP-BOOSTS.md).

### Super Troop comparison and Playground

The [trial importer](../../scripts/import-apk-super-trials.py) follows
`TrialNPC` from `logic/super_licences.csv` to the corresponding
`logic/npcs.csv` rows. The [manifest](super-trials-19.json) also records
the slots for `super_troop_info_block` (18869) and the Try button (18873).
Try and Barracks share layer 18872. On Super Troop details Try occupies
that slot. The comparison keeps the base and boosted icons separate
from the frame, so research updates the two badges independently.
The badge from clip 17862 matches the Army badge byte for byte.
The web game uses the emblem's opening frame and omits the later shine.

The browser uses the original comparison proportions and adapts the size
above the footer on short screens. The free trial line explains the
supplied army, whose level can differ from permanent research.
See [Playground](../../docs/PRACTICE-MODE.md#super-troop-playground)
for the board substitution and game rules.

```sh
python3 scripts/import-apk-super-trials.py "/path/to/Clash of Clans 19.32.21.apk" --check
```

### Unit demonstrations

The [importer](../../scripts/import-apk-unit-previews.py) follows the
`PreviewScenario` column in the supplied character, spell, hero, pet
and squad tables. The [manifest](unit-previews-19.json) lists the level at which
each reference first appears. A blank cell inherits the preceding value.
The 107 entries share 104 scenes. Guardians have their own four scenes above.
All 36 squad levels share nineteen scenes. The Miner and Hog Rider
squads attack the same layout. The details screen supplies the player's
member levels to the preview. The preview issues the same timed squad
command used in raids and leaves the player's prepared army intact.

```sh
python3 scripts/import-apk-unit-previews.py "/path/to/Clash of Clans 19.32.21.apk" --check
```

[Playback](../../src/game/unit-preview.ts) uses the authored buildings,
alternate modes, placements, supporting units, passengers and timings.
Only the requested demonstration is assembled. A local simulation can
deploy inside the village and wait for another wave. Installed villages
and imported replay files keep their ordinary deployment rules. The
demonstrations have no file export because those extra instructions
are local to the viewer.

The web game makes the following choices where the table leaves room
for interpretation.

- The inspected unit uses its displayed tier. Other actors and defenses
  scale within their supported ranges, with the supplied building offsets.
  Heroes use no equipment. Revive limits the supporting Queen to level 50
  so she falls before the spell resolves. Poison uses the supported
  defensive Balloon tiers 5 and 8.
- Recall uses the second spell location to redeploy the Electro Dragon.
  The [tests](../../tests/unit-preview.test.ts) check that its health
  carries over and that Revive restores the Queen at every spell level.
- The starting scale limits zoom. The browser centers projected roofs and
  spawn points above the controls. It does not reproduce the client camera
  offsets or scripted camera changes. Playback ends when the fight settles
  or 15 seconds after the last event. The viewer trims unused time when
  the simulation finishes early.
- The [touch test](../../tests/browser/unit-preview.spec.ts) covers both
  orientations, visible defending Balloons and navigation back through
  the original detail panel. These checks measure the web simulation.
  The supplied Android client has not reached the village in the emulator.

### Hero and pet details

The [portrait records](roster-sources-19.json) trace the six default hero
skins through `heroes.csv` and `skins.csv`. The Dragon Duke's `BigPicture`
points to the Battle Copter in this package. His default skin instead has
his own portrait, `dd_original.sctx`. All twelve pets have dedicated large
pictures. The [runtime data](roster-info-19.json) pairs each image with the
description selected by its `InfoTID`.

The web profile opens one portrait in the shared unit detail frame. The
navigation and layout are browser choices. Locked heroes preview level one
at the current Town Hall or the minimum required tier, whichever is higher.
Owned heroes use their current equipment and permanent levels. Pets show
their assigned hero and availability. The management button opens the
matching Hero Hall or Pet House entry when the facility exists. Back returns
to the same detail view, then to the original profile tile.

```sh
python3 scripts/import-apk-roster-info.py "/path/to/Clash of Clans 19.32.21.apk" --check
```

### Siege machine controls

The [Workshop manifest](siege-controls-19.json) records two additional
portraits per machine. The Army catalog uses the `_train` variant.
The active battle slot follows the self-destruct ability's `IconExportName`
and its `deploy` emblem. The Log Launcher uses different capitalization in
these two tables. Battle Drill lists two abilities, so the importer selects
the one with `SelfDestruct` and `ActiveAfterPlayerInput`.

Clip 9151 contains 194 health frames. The browser loads its empty track
and full fill and scales the fill to the current hitpoint ratio, leaving
the progress value accessible. The action label and level badge use the
web tray's existing placement.

```sh
python3 scripts/import-apk-siege-controls.py "$APK" --check
```

### Troop and spell details

The [unit information manifest](unit-info-19.json) records `troop_info`
(18875) and `troop_info_field` (17981). The left panel measures 343 × 462.
The right column contains a 384 × 161 bar region, an information region
and a text block. The green Back arrow, blue Barracks and green upgrade
controls come from the named button slots. The Back shape has three
adjoining strips. Its half-pixel placement is snapped to the local sprite
grid to keep the joins closed. Barracks and upgrade open the Army catalog or the
Laboratory review for the chosen unit. A Super Troop uses its base troop's
research project.

For every playable troop, the importer resolves `BigPictureSWF` and
`BigPicture` from the package's character table. It reads just the needed
atlas blocks from each embedded texture. The Archer and Wizard reuse
pixel-identical battle result images. The remaining 56 portraits are
individual WebP files. All 19 spells use their catalog icon export.
The manifest is used for auditing and tests. The browser requests only the
current portrait when the player opens a detail window.

The [StatBars lists](unit-stat-bars-19.json) give a preferred field order
for eight troops and nine spells. The web view fits up to two pairs of
short stats in the bar region. It uses available values in that order,
then fills open slots with other combat stats. The Troop Launcher shows
the four payload counts in spell order with their matching roster icons,
then the shared troop level. Sky Wagon uses the three counts and separate
levels declared by AirTroopSummon. Longer fields wrap below. The
shortcuts, training status, research quote, hints and portrait-phone
arrangement are web adaptations. The meter lengths compare the current
value with the maximum playable level using the simulation's own rules.
The clip defines the bar graphics but does not establish their runtime
normalization. The importer follows the local playable roster. Calendar
troops and the unused prototype are outside that roster.

```sh
python3 scripts/import-apk-unit-info.py "/path/to/Clash of Clans 19.32.21.apk" --check
```

## Army controls

The [village HUD](v19.json) places `train_craft` (656) above and left of
`button_fight` (646) in `ui_bottom_left_02` (683). Layer 654 contains the
troop and spell. The separate `train_notice` (629) has a number field but
the display list does not say when to show it. `TID_BUTTON_TRAIN` supplies
the English label “Edit Army”.

The browser places this action above Battle in landscape and above the
cards in portrait. The adjacent housing count includes queued units on old
saves. Selecting a troop or spell opens its catalog entry and preserves a
matching search. The landscape roster reuses the two event tray arrows. This mapping,
the caption backing and the spacing around the Star Bonus are browser choices.
The package also contains other Battle controls, so this export alone
cannot identify which layout the live client selects.

The [Army panel](army-19.json) records the shared troop, spell and trash
controls in the default and wide layouts of `content_army_2025`. The
`army_training_troop_2025` stack uses a 64 × 66 frame, the level in the
upper right and the count along the bottom. The web drawer uses the blue
troop frame, the purple frame from `previous_army_spell` and the static
troop and hero poses of badge 8084. It also uses `minus_button_troops`
and the information button from `train_item_new`. Search, the single
scrolling lineup, the housing bars and tap-to-remove behavior are web
adaptations. The extraction skips animated level effects.

**Overview** opens the grouped army from the training lineup. The default
and wide clips (22256 and 22264) each measure 1231 × 521. The hero area
shrinks from 514 to 337 units in the wide clip. The troop, spell and
Clan Castle lanes take the extra space while the Siege Machine lane
keeps its right edge. The importer pairs each watermark with its own
nine-slice background. Portrait phones move heroes below the three rows.

The editable frames from `overview_item_troop_2024` and
`overview_item_spell_2024` measure 84 × 112. Their count sits above the
portrait, with minus at top right and level at lower left. Heroes use
`overview_item_hero_no_sleep`, including the upgrade badge. We chose
these variants, the silver siege frame, breakpoints and hero equipment
spacing for the browser. When the hero area has room for columns, the
browser uses the backplates and shading from `hero_item_small` (22570)
and `hero_item_medium` (22571), with equipment beneath the portraits.
The compact layout keeps horizontal rows. Both use static portraits and
show equipped items during upgrades. This layout choice and the portrait
placements are browser adaptations.

Both Army layouts use 13-unit Supercell-Magic for “Tap to edit” and
16-unit CCBackBeat Light for the spell and siege unlock hints. The
importer checks these fields and reads the English labels. The Spell
Factory prompt switches at the first construction gate in the shop data.

A group heading opens its training controls. Its trash button clears
only that group. **Edit Army** restores the catalog search and scroll
position. **Scout** returns to the selected target with the new army.
A completed Clan Castle and prepared Siege Machine let the player
load troops for local practice. Online reinforcement requests and
donations are unavailable.

The catalog uses the separate [training card importer](../../scripts/import-apk-training-cards.py).
Its [slot and layer inventory](training-cards-19.json) covers `train_item_2025`
(22499), `train_item_new_spell` (22491) and `train_item_siege_2025` (22537).
The 112 × 116 troop button positions the level at lower left, information at
upper right, and the housing strip over the portrait. The Siege Machine export
uses a taller 180 × 204 frame. The web game adapts button sizes, chooses
blue for troops, purple for spells, red for eligible Super Troops and silver
for locked cards. The package supplies the layers. It does not specify every
runtime color choice. The web game also adds prepared counts, statistics,
bulk controls and a second row when space permits. Those extra controls
reuse the [generic button faces](buttons-19.json). Green adds units, red
removes them and grey marks unavailable actions. Holding a portrait updates
Fill and ×5 as space changes without replacing the pressed portrait.

The [Army panel](army-19.json) also records `training_screen_2025` (22592). Its 1261 × 690
window contains three tabs in order, Army (22584), Saved Recipes (22586)
and Cookbook (22587). The Army title field is dynamic. We use the English
`TID_TRAINING_TAB_TITLE_ARMY` string alongside the two recipe titles.
The active Army face measures 392 × 77 and carries the save control
(22582). Each active recipe face measures 348 × 77. Both recipe tabs share
the same pixels in each state. The wood strip ends at the content boundary,
and the close button (8167) shares the upgrade window asset.

The left grip on `army_preset_item_2025` (22472) uses clip 22470 and
layer 21083. The English `TID_INFO_ARMY_PRESET_DRAG` hint specifies a
long press to reorder. The browser uses a 360 ms hold and offers a tap or
keyboard alternative. Reordering moves drafts and undo history with each
recipe. The browser keeps its three slots and opens the first empty slot
(or slot one when full) for review before saving. Timing, slot count and
the save shortcut behavior are web choices. The exported frames alone
cannot establish live client behavior.

The saved recipe (22472) and empty recipe (22467) use different tints and
heights of grid 5965. The saved card places the editable title and three
housing values across the top, followed by a fourth Clan Castle value.
Three instances of grid 22222 separate the roster, heroes and Clan Castle.
Use, Edit and Share use button 22303 at x = 531.6, with the trash control
above them. Its background grid 4073 has a combined 46 units of vertical
corners in a roughly 44-unit target. The importer stretches the middle
horizontally and scales the full height to fit. This is an approximation
of the authored transform. The save and create controls use their static
first frames. The package includes alternate controls in the same location,
so their runtime visibility cannot be inferred from these coordinates.

The browser shows both Create New and Save Army for an empty slot and
keeps Save Army available on saved cards. It stacks the action column
horizontally below 520 pixels. The browser save format stores troops,
spells, siege machines and optional hero equipment, pets and modes.
Cookbook and shared recipes keep their Castle requests separately.
The fourth counter uses the `cc` pose of clip 22292 (layer 15376).
The lower row uses the Castle icon from layer 20946. The capacity display
compares troop housing with the village's completed Clan Castle. Spell
housing and Siege Machine slots appear separately in the row. This mapping
is a browser choice. The APK has a single amount field next to the icon.

The Cookbook uses `army_preset_item_community` (22320). All 37 source rows
have ArmyType Event. We use the creator header (22311) for named authors
and the event header (22314) otherwise. Both have a timer field. We leave
it out because the local catalog has no live event schedule. The Guide
face (4414) uses the same vertical fitting as the saved recipe buttons.
The roster scrolls as one strip above heroes and Castle requests. On
phones the actions sit below the header. Filters, overwrite choices and
substitution details are browser additions.

The confirmation uses `TID_POPUP_CONFIRM_USE_RECIPE_TITLE` and the same
recipe header and hero artwork. The scrollable comparison is a browser
addition. It lists substitutions first, followed by the current and
resulting hero setups, troop changes and optional Castle requests. A
recipe with no substitutions still applies directly from the Cookbook.

The importer checks every Castle troop and spell ID in all 37 Cookbook
codes against the supplied APK. It also checks all 14 supported Castle
levels against the three housing fields in `buildings.csv`. The source
includes a fifteenth level with capacities 60, 4 and 2. The web building
catalog currently ends at level 14.

The hero tiles use `hero_item_army_preset` (22348, 98 × 66) and
`hero_item_army_preset_pet` (22347, 131 × 66). A pet moves the second
piece of gear to the right of the first and sits below both. Clip 22333
supplies the portrait frame and layer 5284 supplies the pet backing.
The web maps common and epic equipment to the first two colored poses of
22341 and leaves its animated effects out.

Saved Recipes, the Cookbook and the editor share the frames used for
army links. The importer reads the portrait, count and level positions
from `army_preset_troop` and `army_preset_spell` relative to their
individual crops. The displayed level comes from the current village.
The editor's responsive grid, tap and hold controls, and compact landscape
header are web adaptations. The minus control uses the Army overview icon.

The web editor changes names and unit counts in a working
copy. It preserves existing hero selections. New recipes take the current
hero selection. Only Use changes the prepared army. The delete prompt uses
the two `TID_POPUP_CONFIRM_DELETE_RECIPE` strings. Undo is local to the
current session and slot.

The [shared army data](army-19.json) records the phone message exports
`iphone_stream_shared_army_singlerow` (20465, 376 × 153) and
`iphone_stream_shared_army_multirow` (20463, 376 × 215). The roster insets
are about 366 × 63 and 367 × 135. Clip 20462 groups four counters beside
the Copy button (20456). The troop and spell cards use 18480 and 18481.

Saved Recipes reuses those message graphics for the web link preview.
Seven cards per row, horizontal scrolling beyond two rows and the placement
of the village checks beside or below the panel are web layout choices.
The message exports do not establish how the live client opens pasted links.
`tests/browser/native-army-code.spec.ts` exercises both sizes and the Copy
action with the receiving village's unlocks and research levels.

```sh
python3 scripts/import-apk-army.py "/path/to/Clash of Clans 19.32.21.apk" --check
```

## Laboratory catalog

The [catalog manifest](laboratory-19.json) follows `new_research_screen_2`
through `upgrade_entry` to `upgrade_troops` (18848). Its `troop_area` is
748 × 257. Both scroll controls use 6252, with a mirrored left control.
The web layout fits two rows of six at full size. The item order, number
of columns, portrait scrolling and short-screen layout are inferred.

The single-project idle and busy panels are 18842 and 18841. The idle
illustration is separate from the backing so it keeps its proportions
on phones. The web Laboratory has one project. The second researcher
placements are recorded for reference. The regular upgrade slot (17980)
has a 112 × 116 blue frame, a 106 × 24 price strip and two currency
exports. Locked (17975) and max (17974) use separate caption layers.
The level badge and arrow match existing Army and deployment images
byte for byte.

The web catalog keeps the portrait and price as separate touch targets.
The portrait opens the same review as the research queue. Both use the
same stat comparison and resource quote. The browser checks cover 59
researchable entries, 17 derived entries, paging, focus return and
[completion during a raid](../../tests/browser/first-lab-raid.spec.ts).

```sh
python3 scripts/import-apk-laboratory.py "$APK" --check
```

## Battle Star Bonus

The [Battle counter](../../public/assets/hud-native/v19/battle-stars.png)
comes from `hud_button_battle_star_bonus` (563). The counter sits 73 source
pixels above the center of the Battle button and behind its face. Clip 447
contains six states of clip 446 with distinct sockets for the second and fifth
stars. The importer uses the settled frame of each filled star. It skips the
temporary burst and reward tooltips and reads only the needed texture blocks.

The web HUD uses this variant when the Clan Castle unlocks the Star Bonus.
These milestones correspond to the small pack at two stars and the Treasury
payout and large pack at five. The display caps at five. Collecting spends
five stars and updates the counter with any remainder. The regular Battle
button also has a variant with uniform sockets (398). When each variant
appears in the Android client remains unconfirmed.

## Village resource meters

The [wallet manifest](wallet-19.json) records the two home layouts of
`hud_resource_bars_bm` (623) in `sc/hud.sc`. The Gold and Elixir tracks are
229 × 32 and the Dark Elixir and Gem tracks are 169 × 32. The 200-frame
storage fills retreat toward the icon on the right. The web HUD scales the
fill from that edge and keeps the track, shine and icon stationary.

`hud_resource_bubble_item` (376) provides three layouts, one per stored
resource. Its clock, Treasury symbol, separate Treasury fills and English
labels identify capacity, hourly production and Treasury balance. The APK
does not specify which producers count toward the displayed hourly rate.
The web value uses the current simulation rate, including Supercharges and
active Resource Potions. Full, upgrading and unfinished producers contribute
zero. Only an open detail panel computes this sum, on the existing HUD update.

Tap a balance to see its details. The browser places the panel above a
bottom Shop wallet and below the village wallet. Screen scaling, opening
behavior and these shortcuts are web choices. The APK gives Gems an add
button. The web game keeps the achievement shortcut for Gems and uses the
add button for each resource’s Treasure offers.

Check the exported layers, labels and source hashes with

```sh
python3 scripts/import-apk-wallet.py "/path/to/Clash of Clans 19.32.21.apk" --check
```

### Star Bonus deposits

The wallet importer also reads `treasury_hud_small` (580) and
`treasury_hud_large` (578). Both enter from the right with 47 poses at
60 fps. The first ten poses fade in, and the last three settle after a
short overshoot. The [manifest](wallet-19.json) stores each translation
and opacity. The two static stone panels use the source rectangular
stencil, frame, shadow and highlight. The web export compresses the top
highlight as one strip because its original end caps overlap at the
authored width. The chest and text positions come from the counter
transforms. The asymmetric Dark Elixir track starts farther right.

The web game plays the entrance after returning from a Ladder payout
or closing the manual receipt. These triggers, the 2.8-second hold and
tap or Escape dismissal are browser choices. Reduced motion skips the
entrance. The display shows the resulting Treasury balances and leaves
Gems available. An ore-only payout, replay, restored village or transfer
before the popup closes cannot start a new deposit notification. The
result and profile receipts distinguish losses from actual deposits.

The [browser checks](../../tests/browser/treasury-deposit.spec.ts) cover
the two variants, rotation, partial and full storage, transfer, dismissal
and replay. The importer check above verifies both art and timeline.

## Collection indicators

The [collection manifest](collection-19.json) records six static exports from `sc/ui.sc`. Each of the three producers has a normal frame and an orange full frame. The importer reads the required ASTC blocks from the three UI texture sheets and packs all six frames into a single sprite sheet. Verify the source and rendered pixels with

```sh
python3 scripts/import-apk-collection.py "/path/to/Clash of Clans 19.32.21.apk" --check
```

The same importer packs `icon_gold1_fly_to_hud` (24299),
`icon_elixir1_fly_to_hud` (24302) and `icon_dark_elixir1_fly_to_hud`
(24307) into three 52-pixel cells. The center of each cell corresponds
to the clip origin. The camera projects each producer into screen space
once, so the icons stay on course during a pan or zoom. They land on
the matching wallet symbol, which pulses once per collection.

The exports provide the images. The arc, timing and number of flying
icons are web choices. The first producer sends seven icons and others
of the same kind send two each. A group shares one destination measurement
per resource. Reduced motion skips both the flight and the pulse.

The [production table](../shop/construction-19.json) supplies each level’s `ResourceIconLimit`. The web game uses that amount to show the indicator and the producer’s capacity to switch to the full frame. Position, motion and timing are web interpretations. The touch test in `tests/browser/village-collection.spec.ts` checks the two frames, partial amounts, reuse of a single sprite and collection from one producer.

## Selected building actions

The [building menu manifest](building-menu-19.json) records the package fingerprint,
source hashes, named slots and frame-zero layers from `sc/ui.sc`. The standard
`building_menu` places `selected_name` above a centered 800 × 117 `button_area`.
Its Upgrade face has the price and currency above the hammer and the caption below.
The 500 × 900 [sprite sheet](../../public/assets/hud-native/v19/building-menu.png)
contains 36 static button faces, six adaptations and three helper badges. A plain frame supports web
shortcuts, Move combines the four placement arrows, and the three guardian
portraits use the switch control. The separate `buildingbutton_guardians`
launcher groups the three portraits in its empty icon slot.
Dynamic text, costs and eligibility come from
the selected building. Magic items reuse the inventory images.

The importer groups the 14 plain action captions by text bounds and font
size on each sheet. The generated CSS switches between the two groups at
the same breakpoint as the artwork. The Train and Pet House buttons use
“Edit Army” and “Hero Pets” from the English localization. Each army
shortcut still opens the relevant catalog and has a facility-specific
accessible name. Move uses the Info caption field. The Journey, Spell Tower
and Clan Castle controls use their named text fields with dynamic labels.

The four Helper Hut actions use `buildingbutton_villager` and its `_lab`,
`_alchemist` and `_prospector` variants. Both sheets include the first frame
of the ready check, cooldown clock and Gold Pass badge. The importer packs
each badge eight source pixels inward to preserve the complete symbol.
The generated CSS reverses that shift on both sheets, with space between
portraits for adjacent badges. Each name uses its own `text` field. The
floating world label hides while it overlaps the fixed action menu, which
already displays the same title.

The cooldown child has 40 frames from `clock_active` at 60 fps followed
by one `clock_inactive` pose. The importer renders just the active interval
at each sheet’s placement. Each parent clip places the clock in its `ready`
frame. The web menu shows the named portrait on press or keyboard focus.
It loops the clock on a resting helper’s named portrait, with the first
frame on the shared sheet for reduced motion.

The timer frames share a dark background and smaller portraits. The menu
uses `cooldown` (“Available in”) during rest and `inactive` (“Boost left”)
during a work session. Their text positions, sizes and countdown colors
come from the respective frames. A short assignment counts down to its
forecast finish even when time remains in the daily session. The runtime
choice of frame and how to reveal a name are web decisions pending live
observation. The [Helper Hut checks](../../tests/browser/helper-hut-iteration.spec.ts)
exercise the four destinations, clock timing, motion preference changes
and seasonal state changes.

Wall and editor actions use the standard and iPhone exports for
`buildingbutton_select_more`, `buildingbutton_rotaterow`,
`buildingbutton_upgrade_multi` and `buildingbutton_edit_remove`.
A multi-wall purchase shows the two hammers when more than one eligible wall
will upgrade. The amount field and currency follow the chosen single
or double hammer clip. The multi-wall clip has a single amount field
so the web client reduces its font for long totals. Both currency offers
share the same eligible walls and total for that render. Confirming an
upgrade computes a fresh quote. The row selector also serves as a return to a single wall. The
quantity stepper and the arrangement of these controls are web adaptations.

The Clan Castle control selects either `icon_patrol` or `icon_zzz` in
`button_cc_defend`. The building itself holds frame 35 of its 94-frame
body clip in Sleep to keep all three marks visible without a running
animation. The APK includes a Friendly Challenge prompt for setting
defenders. The web game uses the Castle Info window to choose local
practice defenders at supported research levels. Replay setup captures
the resolved levels and Guard or Sleep mode. New practice attacks use
the current village. Clan donations and online challenges remain outside
this local mode.

The centered caption uses `TID_ITEM_LEVEL` and the 22-unit pale yellow
`selected_name` field. The importer generates the
[upgrade field positions](../../src/ui/building-upgrade-layout.css) from
the standard and phone button cells. It keeps the currency fixed while
the amount changes and records [the type sizes and icon crops](action-prices-19.json).
The web client uses `amountbig` for eight-digit prices and enlarges small
text within the field on compact screens. The cutoff and legibility
adjustments are inferred. Duration and builder counts sit below the face.

The web layout keeps the portrait
and Close button and moves hitpoints into the portrait description and Info.
The bottom anchor is inferred from the negative local Y coordinates. The APK
does not establish the runtime order or spacing. The web layout wraps actions
when the safe width runs out.

The village uses the same row for obstacles and decorations. The importer
selects one of three resource layers in `buildingbutton_clear`. The price and
Remove caption use the [amount and TID_BUTTON_CLEAR fields](action-prices-19.json)
for each screen layout. The web menu keeps the duration and any shortage
below the square and enlarges small captions for readability.
The importer preserves the different tree positions in `buildingbutton_deco_vfx` and its toggle.
Stash uses `buildingbutton_store`. The Shovel uses the inventory image over
the magic item frame. The English prompts come from the package. Reusing
`pop_up_window_small` for these decisions and retaining Move are web choices.
See `tests/browser/object-context-iteration.spec.ts` for phone screenshots
and coverage of confirmation, keyboard focus, shortfalls and refunds.
The editor keeps its anchored controls. The [obstacle rules](../obstacles/shovel-19.json)
record the separate growth and Shovel limits. See [obstacle behavior](../../docs/OBSTACLES.md)
for the editor stash and save validation.

The `building_menu_mini_level` variant places a row of one, two or three
lightning bolts below the title at 80% scale and 31 source units apart.
The [two marker frames](../../public/assets/hud-native/v19/building-charges.png)
come from the `mini_level` and `no_mini_level` frames of the same clip.
The web game uses this variant at maximum level for buildings with a current
Supercharge offer, a running Supercharge or retained charges. Only completed
charges fill a bolt. The seven currently eligible building types each have
two stages. The Cancel and Finish Now actions still identify the running job.

```sh
python3 scripts/import-apk-building-menu.py "/path/to/Clash of Clans 19.32.21.apk" --check
npx playwright test tests/browser/{building-context-iteration,object-context-iteration}.spec.ts --workers=1
```

The browser test writes screenshots under `output/menu-evidence/building-menu-19`.
The importer samples the ASTC blocks touched by each face and shares the sampler
and nine-slice mesh code with other village importers.

## Building upgrade review

The [upgrade window manifest](upgrade-window-19.json) records the named
`upgrade_window` slots in the supplied `sc/ui.sc` and the hashes of the static
art. The source frame is 688 × 514. The icon slot is 220 × 160 to the left
of the 387 × 142 stat area. The price button is centered below both. The
importer renders only the normal frame, excluding alternative offer artwork,
text fields and animation. Small tiles bound the working memory needed to
render the frame.

Regular Building Info uses the `info_screen_new` portrait and stats
backgrounds from [the information window](building-info-19.json).
Info and upgrade review share one 4 × 5 icon sheet with 18 entries,
including the Castle's spell and Siege Machine storage. Narrow views
stack the portrait over the comparison table.

The regular `upgrade_button` in `info_screen_new` places the label and
amount over layer 7610 and puts the currency on the amount line. The
[importer](../../scripts/import-apk-building-info.py) also samples the
three currency states and the `upgrade_timer` background. The web view
uses the 176 × 80 button and 128 × 80 timer beside each other below the
stats. Builder counts and shortfall messages use the remaining space.
On narrow screens those messages move above the purchase controls.

The web game uses the next building level, the selected defense mode and
the same stat calculations as Building details. The review checks the
building identity, level, price, currency, duration and eligibility again
at confirmation. It preserves the existing gem offer as a separate decision.
Canceling that offer returns to the review. Closing the review returns to
the selected building. The existing Building details view already presents
both levels and the price, so its action remains a direct purchase.

The asset records describe controls and placement. Exact runtime timing,
row choice, stat bar ratios, unlock ordering and wrapping are web decisions.
The bars compare the current amount with its next value. Town Hall tiles use
changes in the village's building allowances. The cost stays reachable while
the stats scroll, including the permanent merge warning for Town Hall 17.

```sh
python3 scripts/import-apk-upgrade-window.py "/path/to/Clash of Clans 19.32.21.apk" --check
npx vitest run tests/upgrade-window.test.ts --maxWorkers=1
npx playwright test tests/browser/upgrade-window.spec.ts --workers=1
```

The browser checks write previews to `output/menu-evidence/upgrade-window-19`.

## Maximum building level

The `max_level` control in `info_screen_new` uses a 475 × 77 background.
Its two frames position a single title or a title plus a Supercharge note.
On wide screens the banner sits below the stats. The X-Bow and Multi-Gear
Tower have a pair of mode buttons under the portrait. This web layout lets
players change a mode while comparing the portrait, weapon and range. The
buttons use the simulation's current range. Selecting an active mode leaves
the tower unchanged. Narrow screens stack these panels in reading order.
The heading and mode controls are local choices. Air Defense 16 retains
earlier charges and can finish a pending charge.
The web game removes them when level 17 completes.

## Supercharge review

The [building information manifest](building-info-19.json) records the
`info_screen_new` controls from the supplied package. Its
`upgrade_mini_level_button` has title, amount, bolt and currency slots.
The painted frame measures 901 × 586. The building portrait sits beside
the stats, with a 176 × 80 purchase control and 128 × 80 timer below them.
The `info_stat_bar_half` export names the gray `not_changed` state and the
blue `changed_mini_level` state. The importer samples only the required
texture blocks and uses the final fill frames for the progress strips.

The game compares stats at the same building level, applying the next
Supercharge to a copy. Improved stats appear first. Progress strips show
the current share of the next value. The amount, duration, resource and
target charge come from the [seven active recipes](../shop/construction-19.json).
Opening the review leaves resources and builders untouched. The shared
upgrade dialog rechecks the selected building and offer on payment. A gem
shortfall opens a separate offer and dismissal restores the Supercharge review.

The title, help text and upgrade duration label come from the package.
The web layout uses a scrollable stats area, inline help, a stacked portrait
layout on narrow screens and static first frames. These choices and the
assignment of this screen to the village action remain unverified in the
original running app. The package describes expiry on a future building
level release. Existing saved Supercharges still follow the web game's
retention rules.

```sh
python3 scripts/import-apk-building-info.py "/path/to/Clash of Clans 19.32.21.apk" --check
npx playwright test tests/browser/supercharge-review.spec.ts --workers=1
```

The test writes five previews under `output/menu-evidence/building-info-19`.

## Stopping an upgrade

The [cancellation manifest](building-cancellation-19.json) records the package's
50% refund (`BUILD_CANCEL_MULTIPLIER`), disabled construction cancellation
(`ALLOW_CANCEL_BUILDING_CONSTRUCTION`) and separate English prompts for upgrades
and Supercharging. The building menu importer above also verifies these values,
the Cancel face and the two-button `pop_up_window_small` layout. Its 450 × 280
frame holds an orange 178 × 81 Cancel button and a green 174 × 80 Okay button.
The green pixels match the upgrade purchase button, so both use one image.

Using this frame for the prompt is inferred. The web review adds an exact
refund amount and currency icon. Cancel keeps the job running. Okay releases
the builder, ends any apprentice assignment and refunds half the paid resource,
rounded down, even if storage fills. Gems spent on a shortfall stay spent.
The web game also applies this rule to Gear Up, Town Hall weapon, Guardian
and crafting module jobs. It excludes the permanent Town Hall 17 merger
because the Eagle Artillery has already been consumed.

A paid job stores its resource and price in `upgradePayment`. A changed job,
currency mismatch or amount above the current catalog price prevents a refund.
For older saves without a receipt the web game uses the catalog only when the
original timer duration matches. Finish Now and cancellation both check that
the same job is still running before applying the decision.

```sh
npx vitest run tests/building-cancellation.test.ts --maxWorkers=1
npx playwright test tests/browser/building-cancellation.spec.ts --workers=1
```

The browser checks write previews to `output/menu-evidence/building-cancellation-19`.

## Construction timer and Finish Now

The [building timer manifest](building-timer-19.json) records the static layers,
named slots and time-field size of `building_progress_bar` in `sc/ui.sc`. Its
194 frames use the same plate and hammer. Only the green fill changes. The
importer verifies that its horizontal scale is linear within 0.006 and packs
the two layers into [one texture](../../public/assets/hud-native/v19/timer-sheet.png).
The scene reuses the same objects throughout a job. It changes the text on
second boundaries and scales the strip at most once per progress step.
Camera scaling, the anchor on each building and time formatting are web choices.

The supplied package sets `SPEED_UP_CONFIRMATION_ENABLED` to true in
`logic/globals.csv`. Its English text includes separate prompts for construction,
upgrades and Supercharging. The web game uses those prompts and the same
[gem purchase frame](../gem-costs/offer-19.json) as the other gem dialogs.
The frame assignment is inferred. The original app exited before its first
village screen in the emulator.

Building and obstacle actions share the `buildingbutton_speed_up` face
and its iPhone variant. The [field measurements](action-prices-19.json)
place the 20-unit gem price above the icon and the `TID_BUTTON_SPEEDUP`
caption beneath it. The [generated layout](../../src/ui/building-upgrade-layout.css)
uses the square face as the reference even when a countdown or shortfall
extends the button. Compact caption sizing and these extra lines are web
choices. A live update skips the price fields while the price and missing
gem count are unchanged.

Finish Now opens a review from a building, its details, or a running crafting
module. The web review checks the job, price and wallet again on confirmation.
A builder boost can move both timer endpoints earlier. A changed price needs
a new tap, and an elapsed job never costs gems. Cancel returns to the launcher.

```sh
python3 scripts/import-apk-building-timer.py "/path/to/Clash of Clans 19.32.21.apk" --check
npx vitest run tests/building-speedup.test.ts --maxWorkers=1
npx playwright test tests/browser/building-speedup.spec.ts --workers=1
```

Previews are written to `output/menu-evidence/building-timer-19`.

## Magic Items

The [inventory manifest](inventory-19.json) records the 614 × 305 scroll area
in `treasury_boosters_content`, the 119 × 119 `booster_item` bounds, the
Mighty Morsel storage states and both confirmation layouts. The importer
checks the 21 supported items against `boosters.csv` for display order, limits
and sale values. The 7 × 3 sheet contains each icon's static base mesh.
Additive sparkles and looping highlights are omitted. The snack uses its
[separate symbol](morsel-19.json). The web game retains instant army
preparation and excludes the Training Potion and Builder Base items.

The web layout uses five columns at full width and fewer on phones, with
one detail pane and a shortcut to Weekly Deals. The near-full Rune warning
uses a web threshold of 10% free capacity. The package supplies the two
prompts but does not specify the threshold. See [Magic Items](../../docs/MAGIC-ITEMS.md).

```sh
python3 scripts/import-apk-inventory.py "/path/to/Clash of Clans 19.32.21.apk" --check
```

## Hero Hall

The [Hero Hall manifest](hero-hall-19.json) records the positions, source layers
and hashes from `sc/hero_tavern.sc`. The `hero_tavern` and `content_heroes`
layouts share a wooden track and four shortcuts. The two tabs come from
`hero_hall_popup`. The importer follows the six labeled banner frames in the
card nested inside `hero_card_unlock`. The web view uses existing roster
portraits in the dynamic hero areas. It keeps payment and cancellation in
the detailed review. The sword on the right follows the `attacking_button`
position and frame in clip 419. The attack lineup can be changed from either
side of a swap. The chooser uses `hero_swap` (429) with its pointer separated
so it can stay on the button at screen edges. On a short screen the web game
can open the chooser below the button. The card and candidate share the
`hero`, `hero_max` and `hero_boost` frames of clip 256. Purple shows the
deployment level during a temporary boost. The upgrade still applies to the
permanent level. Defense opens a description of the Practice rules because
the web village has no editable hero banners. These are browser adaptations.
The Android app did not reach this screen during emulator startup.

[Hero upgrade changes](../full-client/hero-upgrades-19.json) applies the
`heroes.csv` changes after each archived row. The price and time on a row
pay for the next level. Of 474 steps through Town Hall 18, 40 have new
durations and 26 have new prices. The 30 additional levels require both
Town Hall 19 and Hero Hall 13. The importer checks existing activation
heals against `special_abilities.csv` and follows the final ability tiers,
including the Dragon Duke’s second slot, for the six new recovery values.

```sh
python3 scripts/import-apk-hero-hall.py "/path/to/Clash of Clans 19.32.21.apk" --check
```

## Hero’s Journey

The [Journey manifest](journey-19.json) records the 1311 × 490 scroll area,
reward slots and twelve labeled platform frames from `sc/hero_tavern.sc`.
Equipment shares its gold platform with skins. The importer measures the
lock and check bounds relative to the stone platform and reads both opacity
values for a claimed reward. One repeat of the gallery supplies the background.
The browser chooses the number of whole platforms per page. It adds the
level picker, quest controls and accessible claim buttons. Placement at
runtime has not been checked against a running Android session.

The importer also matches the internal name `Hero Honey` in `consumables.csv`
to the [Mighty Morsel](morsel-19.json) through its localization key and
exports its icon from `sc/ui.sc`. See [the activation rules](../../docs/HEROES-JOURNEY.md#mighty-morsel).

The package tables identify the Shiny, Glowy and Starry Ore Chests. The
localized text requires a Blacksmith for storage and warns about ore lost
above capacity. The web game asks before discarding ore, including the
Starry Ore fallback for owned equipment. It saves uncollected quest chests
with the original Town Hall and roll inputs when they cannot be deposited
in full. This preservation rule is a web decision. Milestone values, quest
targets, chest ranges and Epic order still use the existing
[Journey catalog](../heroes-journey/catalog.json).

```sh
python3 scripts/import-apk-journey.py "/path/to/Clash of Clans 19.32.21.apk" --check
```

## Pet House

[Pet House artwork and slots](pet-house-19.json) records the supplied 19.32.20
content of the 19.32.21 package. The `pet_shop_02` display list positions the
idle and active banners above a 743 × 242 scrolling area. The importer reads
the owned and locked blocks, the gem and potion controls, and the hero and pet
plates from `pet_hero_assign_window_03`. The browser uses static first frames
with live prices, levels, assignments and timers. Portraits come from the shared
roster. Responsive sizing, the quick assignment view and the jump from a gem
price to the final spending control are browser choices. The evidence here
comes from the package. Android startup stopped before a live Pet House screen.

[Pet progression](../full-client/pets-19.json) stores changes to inherited rows
in the existing combat tables. Apply each change after the corresponding base
row. New rows continue from the previous level. The importer checks existing
combat fields before exporting. It adds levels 11–15 for Diggy and Angry Jelly
and their fourth ability levels. The localized Pet House upgrade restriction
blocks new research, including a pending gem purchase. The web game also applies
that restriction to instant upgrades and allows existing work to finish.

```sh
python3 scripts/import-apk-pet-house.py "/path/to/Clash of Clans 19.32.21.apk" --check
```

## Earlier panel icons

`native.json` records the original client bundle, source hash, selected child and
frame, captured geometry, bounds and encoded/decoded pixel hashes. The PNGs use
the embedded ASTC textures from `sc/hud.sc` and `sc/ui.sc`, rendered through the existing native
scene compositor with two transparent pixels around its source bounds.

The older campaign panel art uses `hud_button_fight`'s `icon` child (clip 201), frame zero
(`no_stars`). This is the campaign map, without star-bonus counters. Other named
children in the parent are alternative modes, not layers to flatten together.
The DOM keeps the accessible label and the existing responsive touch target.
The parent's unnamed first child (shape 55) is retained as a 125×123 reference
capture of the original gold and brown background. The current village uses the newer Battle control. The original map icon remains available in the campaign panel.
See [shared interface](../../docs/UI-ALIGNMENT.md).

`ui_bottom_right` supplies the normal Shop graphic (shape 21791, coins and a
hammer) and Settings body (clip 22637, its original plate and gears). Each record
stores the verified parent/child slot path. The source `Normal` frame's text and notification badges are excluded. Settings excludes its parent's `number_of_entrys` badge.
Only sheets used by these graphics are decoded during reconstruction. All four
static images retain the original source geometry and colors; they add no
per-frame animation work.

Reproduce with the dependencies in `scripts/native_art/requirements.txt`:

```sh
python scripts/import-native-hud.py
python scripts/import-native-hud.py --check
```

## Treasury and Magic Items

The supplied APK reports content version 19.32.20. The two tab faces come from
`treasury_window` in `sc/ui.sc`. The Resources view places a chest beside a
400 × 122 area for bars on a 627px canvas. The description and Collect button
have their own slots. The web view uses the static chest mesh and omits the
rotating halo and sparkles. The bar fills, expandable transfer amounts,
information shortcut and portrait wrap are web adaptations. The tab routes
are inferred from the shared window and localized labels. No live Android
capture was available to confirm their runtime visibility.

The importer checks the Treasury capacities and boost hours for every playable
Town Hall, plus the Star Bonus count, cooldown and multiplier. The [browser test](../../tests/browser/treasury-iteration.spec.ts)
checks previews and partial collection receipts through Town Hall 19. Collection
uses the web model's whole-unit storage transfer. Clan Perks appear in the
package description but the web game uses the base capacities.

```sh
python scripts/import-apk-treasury.py "$APK" --check
python scripts/import-apk-inventory.py "$APK" --check
```

## Rebuild Clan Castle

Run `python scripts/import-apk-castle-repair.py "$APK" --check` to verify
[castle-repair-19.json](castle-repair-19.json) and its six static images.
The `repair_clan_castle` export contains two columns, a Clan Castle illustration,
a five-star callout and the cost button. The web interface explains the
available Treasury and Ladder features in the space used for online clan
benefits. The lower panel and stars render separately to preserve their
proportions. The price and unlock level come from the construction catalog.

## Battle results

Run `python scripts/import-apk-battle-result.py "$APK" --check` to verify
[battle-result-19.json](battle-result-19.json) and the 20 result images.
The extractor reads `end_of_battle_screen` and `end_of_battle_screen_training`
in `sc/ui.sc`. Both share the star, damage and banner positions. Training moves
the troop strip and home button higher and omits the raid rewards. The star
sheet uses the first 31 frames of clip 6288 at 60 fps. The last eight frames
hold the final pose. A second sheet carries the blend-8 highlights on
frames 12 through 37, including the five nested sparks from 6287.
The importer sums premultiplied light and exports straight alpha for
`plus-lighter` compositing. The browser plays the two sheets once per
earned star. The 115 ms spacing between stars is a web timing choice.
Both sheets load on demand and stay out of the first-raid warm-up.

The result screen uses the exported Victory and Defeat strings, nominal
type sizes and field colors. The browser applies its shared glyph scaling
and minimum sizes on small screens. The `amounts` entries record each
right-aligned payout field. Its right edge is nine units past the center
of the raid stage, which keeps icons still during counting. The 780 ms
count and the two-column arrangement for four Ladder rewards on short
landscape screens are web choices. The
[result checks](../../tests/browser/battle-result-iteration.spec.ts)
measure the text, counter edges and icon stability through settlement.

The background clip (5945) lasts 1,260 frames at 60 fps. The first layer
turns once every 21 seconds. The browser reuses its image for a fainter
counter-rotating layer, interpolating sampled transforms and opacity
from frames 16 through 1172. This approximates the second layer between
samples. Reduced motion uses one static layer and the final star poses.

The `actions` entries pair each cropped button with the bounds and
size of its text field. Replay reserves more space on the left for
its eye than Next does for its arrow. The browser scales each field
with its own button and keeps type at least 10 pixels high on small
phones. Campaign uses Next Level to scout the next accessible base.
The accessible name includes the destination. Trial keeps Back to
details because that action returns to the troop screen.

For supplied-army Practice, the training export places Play Again (6076),
Return Home (6028) and Watch Replay (6077) near y = 173. Next Level (6078)
sits below Home at y = 263.9. The training ground layer is 6025. The web
layout centers the remaining buttons if replay is unavailable and keeps
loot in Battle details. The threshold and destination for Next Level are
[web choices](../../docs/PRACTICE-MODE.md).

The web layout uses the standard raid export for its loot rows. The package
also contains `end_of_battle_screen_2026`. Live selection between them is
unverified. The Archer and Wizard slots provide placement guides. We use the
large portraits from the corresponding `info_*.sc` files and adjust their
positions on compact screens. Portrait binding and viewport scaling are
inferred. Battle details opens the local receipt, including any overflow,
campaign progress and replay availability, without settling the raid again.

## Settings and deployment

The roster importer keeps the package origin for asymmetrical troop and pet
portraits. When a crop reaches three sides of the common 170 or 304 pixel
square (including the render gutter), it restores the fourth margin with
transparent pixels. The manifest records the original crop in `cropBounds`.
This frame is inferred from sibling exports. Live Android card fit remains
unverified.

Run `python3 scripts/import-apk-settings.py "$APK" --check` to compare
[the Settings manifest](settings-19.json) and 22 small images with the supplied package.
`settings_window` provides the 874 × 641 frame and 828 × 548 content area.
The two audio tracks in `settings_content` use the same 99-frame slider.
The web controls use its separate track, fill and highlight layers, with
the 50-unit knobs from the Music and Sound Effects on/off states.
`adv_settings_item` provides the 740 × 64 row, info button and switch faces.

The English settings table names Show Fast Forward Battle Button, Screen
Shake and Hide Decorations and Obstacles during battle. Their defaults
are web choices that preserve existing saves. The button is shown, shake
is enabled unless Reduced motion overrides it, and scenery is hidden.
The package describes hiding scenery in Home Village battles. Only local
practice has the matching village state here. Turning hiding off snapshots
its cosmetic objects for rendering at practice entry. Hero Banners come
from the battle itself. Other villages and recordings never inherit the
player's current decorations.

The web version groups supported controls in one scroll area, keeps its
own mute switches, local backups and offline status, and stacks the audio
controls on narrow screens. It omits account and online service actions.
The package text for `TID_SETTINGS_2_ROW_DEPLOYMENT_BAR_INFO` specifies a
double-height deployment bar for Main Village attacks. The web game
uses two rows in live attacks, including practice, when enabled. Card
order within each column, scaled card heights on short screens and
the single-row default are web choices. Replays use separate controls.

The `attack_ui_size_popup` export places a card preview above a 60-frame
slider, Reset and Use Two Rows. Its one-row variant omits the switch.
The web version uses the adjustable variant and a sample roster.
The Settings importer checks four values in `assets/csv/client_globals.csv`.

| Device | Minimum key | Value | Maximum key | Value |
| --- | --- | --- | --- | --- |
| Phone | `ATTACK_BAR_MIN_PHONE` | 80 | `ATTACK_BAR_MAX_PHONE` | 150 |
| Tablet | `ATTACK_BAR_MIN_TABLET` | 60 | `ATTACK_BAR_MAX_TABLET` | 135 |

These numeric fields have no unit column. The timeline does not establish
how the client selects a device class or maps the 60 frames to those values.
The web slider treats those values as integer percentages. Both viewport
edges must reach 600 CSS pixels to use the tablet range. A saved size
outside the current range is clamped for display and restored when the
viewport permits it again. Reset restores 100% and leaves the row
preference unchanged. The preview and live tray share their sizing rules.
Buttons have extra horizontal padding at small sizes to preserve a 44px
touch target. Each row in a two-row tray stops growing at 20% of viewport
height to keep the battlefield accessible. These are browser decisions.

At full size the popup uses its original painted plates. The
[deployment checks](../../tests/browser/two-row-deployment.spec.ts)
compare the slider width and position, Reset button, two-row switch and
type sizes with the package. They also exercise both extremes across
resizing and check touch access to both ranks.

## Attack modes and Practice

Run `python scripts/import-apk-attack-menu.py "$APK" --check` to verify
[attack-menu-19.json](attack-menu-19.json) and its 22 PNGs against
`sc/map.sc`. The `attack_menu_2025_header` clip positions Multiplayer,
Single Player and Practice from left to right. Its six background pieces,
highlights and lower trim form a 952 × 84 plate. The importer reads the
horizontal scale grids, including mirrored instances. It keeps the affine
transform of the thin rotated edge when there is less room than the two
caps need. The wooden panel comes from `attack_menu_2025.background`.

Each selected tab has a 218 × 77 face. The inactive face measures 218 × 55.
The inactive Single Player and Practice frames place a progress field
beneath the icon. The Practice icon shrinks from 39 × 40 to 32 × 33. Both
local font sources match the package byte for byte. The web header scales
the span of the three tabs into the space beside its window controls.
Below 440 CSS pixels of available tab width, labels stack under the icons.
Short landscape layouts retain the map total on the selected tab when the
map heading is hidden. The [browser checks](../../tests/browser/attack-header.spec.ts)
compare both poses, tap targets and counters at five sizes.

Multiplayer offers local opponents and **Test defense** uses your own
army against your village. Single Player opens the map with the campaign
list available from its header. Practice opens the provided-army lessons.

`content_practice_2025` and `attack_menu_2025` reference the same
659 × 554 content field. The Practice title and cleared counter occupy
the top band. The 656 × 414 scrolling list sits above the description.
The counter frame and checkmark come from 1747. Each Town Hall uses
`am_training_level_divider_02`. On short screens the web layout narrows
the cards to keep the first Attack button visible.

The lesson panel follows `am_training_level_asset_02`, with its own star
poses (1435), two-resource row (1678) and three-resource row (1679).
Select the troop strip to inspect the full army and scout the village.
A plus count shows additional unit types beyond the compact preview.
The [Practice catalog](../practice/catalog.json) supplies the lesson order
and fixed army rows. The web game counts a lesson as cleared at one star.
Choosing these exports, scaling them and using NPC order for selectable
cards remain inferred until a live comparison is available.

## Single Player map

Run `python scripts/import-apk-goblin-map.py "$APK" --check` to compare
[goblin-map-19.json](goblin-map-19.json), the controls and the terrain strips
with the supplied package. The importer links `logic/npcs.csv` to `sc/map.sc`
by `MapInstanceName` and checks every translated village name against the
playable catalog. The first two villages have tutorial identifiers in the CSV.
Both `map` and `map_02` expose the same 90 locations. Sorting them by height
would change their order at several forks.

The terrain includes 838 path stones. Sixteen WebP strips cover the original
512 by 7750 area. The web map requests nearby strips as they approach the
scroll viewport. The region counters divide the route at gaps between groups
of pins. These headings, the next-village marker and the filters are web
navigation aids. The map omits the decorative place names from clip 1984.

Choose **Attack** and **Single Player**. Selecting an open pin shows
the `active_hotspot` art and the remaining loot in the two- or three-resource
layout from `am_singleplayer_content`. The stored village state determines
the amounts. Select **Scout** to inspect the village or use the orange button
to attack with an available army. Locked villages can still be inspected.
The source display establishes placement and art. The tap sequence and
44-pixel minimum targets are web choices.

Single Player counts stars and filters across the 90 Goblin villages.
Campaign retains the full 156-stage catalog. Jumping from the map to
a lesson or fan-made stage opens the corresponding tab. All three tabs
share progression, remaining loot and the scout and attack handlers.

## Attack tray

Run `python3 scripts/import-apk-deployment.py "$APK" --check` to verify
[the slot and motion data](deployment-19.json) and 40 images from
`sc/ui.sc`. The three strips share the same texture coordinates and
mirrored indicators. Each gradient covers x = −28 to 1 and y = 2 to 123
from the upper right corner. Frame 1 of `scroll_right` (highlight)
covers x = −32 to 5 and y = 42 to 93. Frame 0 is empty.

| Export | Strip | Item area | Next origin |
| --- | --- | --- | --- |
| `attack_menu` | 1024 × 123 | 1020 × 118 | (410, −136.55) |
| `iphone_attack_menu` | 960 × 123 | 956 × 118 | (376, −135) |
| `iphone5_attack_menu` | 1136 × 123 | 1120 × 117 | (466, −133.25) |

The strip spans the safe viewport with a 123-pixel height at normal
single-row desktop size. The web client puts the action buttons above
the cards and centers rosters that fit. On narrow phones the hint moves
to a second line. All three clips have a shared item area and left and
right indicators. None contains a separate Spells action. The package
references `Deploy_Spells_Icon` in `logic/pass_tasks.csv` (DeploySpellsRegular)
and `logic/starter_pass_tasks.csv` (TH5_Battle_DeploySpells). Both are
`DeploySpellHousingSpace` challenges. The web client
lets players tap the indicators to scroll by one viewport with a column
of overlap. This interaction is a web choice. Swiping and keyboard
navigation use the same strip and preserve the selected unit or spell.
[Browser checks](../../tests/browser/attack-strip.spec.ts) measure the
tray and hit test visible cards before and after the first deployment.

Only `iphone_attack_menu` includes divider 6254. Its four-pixel crop spans
the entire strip. The web client places that divider between carried troops
and spells in the single row. It caps the arrow width in two-row mode.

`unit_slot`, `hero_slot`, `siege_slot` and `spell_slot` share an 80 × 106
face with a level badge near the lower left and a shortcut at the lower
right. Hero cards can also carry the `hero_slot_with_pet` companion.
The [card layout](../../src/ui/deployment-layout.css) applies the slot matrices
to the atlas crops, including the 0.6699 badge scale and the relative
placement of `hero` and `pet_icon`. Both font files match the APK byte for
byte. The level uses CCBackBeat Light. Counts and keyboard shortcuts use
Supercell Magic. Full-size cards use the package's field sizes. The web
game hides shortcut text on phones and clips portraits to the rounded face.
The battle tray and Settings preview scale ordinary faces uniformly from
80 × 106, including both rows on short screens. At the minimum 85% setting
the button still measures at least 44 CSS pixels on each axis. Extra width
sits outside the artwork and its selection shadow. The web game identifies
flying troops in the selection hint and accessible name. The source
`unit_slot` has no separate AIR label over the portrait.

The importer generates [card motion](../../src/ui/deployment-motion.css)
from the 10 selection and 5 deselection poses in `unit_slot_anim` at
60 fps. The pivot sits 52 pixels down the 106-pixel face. The clickable
rectangle stays fixed. A rebuild preserves the selected pose without
restarting the bounce. Layer 5193 sits behind the moving face. Its opacity
and horizontal scale follow the same 15 frames. Reduced motion skips both
transitions. The package also has an `appear_start` sequence at frame 15.
Its runtime trigger remains unverified and the web game leaves it unused.
The general button press animation skips deployment cards so the slot
animation does not also scale the touch target. Spending the last troop
plays the five deselection poses once, even when deployment replaces
the scouting HUD. The depleted card can remain selected for the hint.
Selecting the next card leaves the spent one still. This trigger is a
web interpretation of the clip. Live tray updates skip unchanged counts,
levels, availability and selection, with a fresh pass after a rebuild or
replacement of the Recall face.

Maxed troop and hero badges and temporarily boosted troop badges place
clip 5294 beneath the rank. The three states share an 83-frame alpha
strip at 60 fps. Their additive tints come from frames 1, 3 and 4 of
clip 5299. The browser loops the effect while the card has stock, with
a static badge for reduced motion. Loop timing between cards and the
decision to stop on depletion remain web choices.

The web version keeps the action and health indicators for heroes and
active siege machines and the AIR marker. Spells occupy the shared deployment
strip. The preview uses the same card renderer with example stock.
The chosen highlight tint, compact sizes, portrait fit and overflow
thresholds are inferred. Swiping, scrolling with a mouse and moving
keyboard focus within the tray leave the current selection untouched.
The web pager accounts for the 32-unit arrow inset, its 24-pixel touch
target and six pixels of clearance. Each page starts with the first
partly hidden column, measuring both rows when equipment widens a card.
Keyboard navigation updates the edge controls immediately. Manual swipes
only update overflow flags and never measure the card list.

Each Main Village hero has a separate `AbilityIcon` in `logic/heroes.csv`.
The importer resolves those six exports, keeps the ordinary layers from
frame zero, and omits the additive flashes. Clip 9151 is the same live
health bar used on siege release. The web card displays its ability
portrait while the ability can be triggered. Revive, Recall, spent and
defeated states keep the regular portrait. A held deployment tap cannot
activate an ability that became available mid-press.

The Warden's normal and ability portraits share `alt_mode` (9272), with
a boot and a wing. The `hero_slot` swap button (5340) has three poses.
The package does not identify every runtime binding. We use the first
two for ground and air before the Warden's first deployment and keep
fixed lesson armies locked. This choice affects the current raid only.
Replays retain the final pre-deployment stance alongside the Warden's
equipment. Hero Hall still controls the village default.

The ability and release faces measure 80 × 130 and 80 × 117 respectively.
The importer reads `hero_health_bar` from all six ability exports and
`siege_health_bar` from all nine [Workshop controls](siege-controls-19.json).
It verifies the ordinary hero icons omit clip 9151. Each live meter retains
its own offset from the image crop and uses the fill bounds inside the
150 × 25 track. The web renderer fits their combined bounds into the
`icon_ability` field and bottom-aligns the taller cards in a single row.
Two-row mode keeps equal row heights. This fit, the activation hints,
and the local status captions are web choices.

The [Recall layers](../../src/ui/deployment-recall.css) come from
`spell_slot_recall` (5380) and `hero_slot.recall_anim` (5363). The former
has a 49-frame bounce around a spell backing offset by −0.2 vertically.
The badge holds a 30 × 30 portrait next to a 37 × 24 amount field. The
green arrow and glow have 150 and 47 frames respectively. The hero clip
has seven additive layers sharing three sprites over 89 frames. Each
timeline runs at 60 fps. The browser plays them once on a live transition
and skips them when motion is reduced or the tray is rebuilt.

The supplied `preview_scenarios.csv` row `SpellRecall` places an Electro
Dragon at (32, 24) at 100 ms. It schedules two `<selected>` spell markers
at 2000 and 4000 ms at (30, 26) and (21, 24). The preview uses the second
marker to redeploy the dragon. The package supplies `icon_spell_recall_used`
and the slot fields. It does not establish which live inputs activate them.
As a web control, the spent spell offers a shortcut to one unambiguous troop
type. Its count stops before the first Portal Pendant return in that queue.
Multiple types retain separate cards, heroes retain their own controls, and
unused spells remain selectable. Deployment still consumes the ordinary
queue and records a troop action. No extra spell or unit is created.

The service worker loads the 40 deployment textures and both health-bar
layers after boot. `npm run test:production` decodes those 41 WebPs
offline. `npm run test:heroes:production` checks the King's ability
portrait during a live practice raid and plays the recording back.

## Scouting and ending an attack

Run `python3 scripts/import-apk-battle-controls.py "$APK" --check` to verify
the [attack controls](battle-controls-19.json) against the supplied package.
The `attack_menu` timeline places `next_match` (6247) at (410, −136.55)
above the right edge of the tray. Its two fields hold Next and the cost.
The button crop extends from (−93, −92) to (94, −2). Its two text fields
use sizes 20 and 18. The `end_battle_item` timeline places `end_battle`
at (81.85, −162), with a 135 × 50 face and size 13 text. The 174 × 80
Return Home face has size 16 text. The damage plate spans (−193, −210)
to (−12, −137) in `overall_damage_progress`.

At full size the browser registers Next to the strip center, End Battle
to the lower left and the score to the lower right. It uses the 960,
1024 and 1136 layouts starting at their respective CSS widths, with a
minimum height of 561 pixels. These breakpoints, screen anchors and the
Home position are web layout choices. The exports establish local offsets
but do not establish runtime device selection. Compact phones scale the
art and preserve touch targets. Short guided lessons omit the redundant
deployment hint so the pointer and ring fit between the controls.

The importer records `AttackCost` by Town Hall level. The table alone
doesn't establish which matchmaking modes charge it. Local Ladder still
charges zero gold for a skip.

`SPELL_CAST_MAX_TILES_OUTSIDE_MAP` in `logic/globals.csv` supplies the
[eight-tile spell margin](../../docs/history/REPLAY-VERSIONS.md#spell-targets-beyond-the-field).
The live targeting ring and cast handler share that limit.

The `fast_forward_item` clip places `fast_forward_button` (6325) at
(−45.35, −272.95) in local coordinates. Its 73 × 79 face has one `Text`
field (5921) at font size 23. The package does not establish the screen
anchor, speed sequence or a cooldown duration. The browser uses the right
rail and its existing 1×, 2× and 4× choices. At full size it interprets
the clip relative to the lower right of the standard 123-pixel tray.
That leaves 9.35 pixels to the right and 110.95 pixels above the tray.
These gaps follow the tray when card size or row count changes. Compact
layouts keep speed inline and center the prompt between equal margins.
Hiding the button forces 1×
without clearing the previous speed. Scouting and replays keep independent
timing.

The full-size scouting and combat clocks use the 16 and 24 pixel
text sizes and 23 and 34 pixel line heights from the timer fields.
The live timer omits the duplicate speed readout. Untimed attacks
still report elapsed time and loading pauses still show their reason.

In `sc/ui.sc`, `tutorial_item` places purple `enable_tutorial` (6104)
and gold `disable_tutorial` (6107) in the same slot. Each face measures
135 × 50 pixels. The English labels are **Play Tutorial** and **Exit Tutorial**.
The separate `hud_hint` export has a centered 560 × 131 text area using
22-unit Supercell Magic. The web version uses that text treatment for the
Practice prompt and full-size deployment message. The latter sits
56.5 pixels above the tray, using the midpoint of the exported field.
Placing the button alongside it and stacking it below
the prompt on short phones are web adaptations.

The same export file contains `tutorial_arrow` (22744). The importer
keeps the arrow bitmap, its vertical motion, both highlight tracks and
the bounds of the stationary `Text` and `Count` fields. The [Practice guide](../../docs/PRACTICE-MODE.md#the-guide)
uses `Count` for remaining deployments. The numeric field has a minimum
size of 11 CSS pixels for legibility on small screens. The binding to a
map spot is inferred.

The English `TID_NPC_DEPLOY_STEPS_ON_*` and `TID_NPC_DEPLOY_STEPS_OFF_*`
entries both ask to restart the level. `USE_DEPLOY_STEP_3STARS_WARNING_POPUP`
is true in `logic/globals.csv`. The web game shows the associated
`TID_NPC_CHALLENGE_PROGRESS_WARNING_*` question on Play Again after three
stars. The precise trigger and dialog placement need live verification.

Timed Main Village attacks use `ATTACK_PREPARATION_LENGTH_SEC` (30)
and `ATTACK_LENGTH_SEC` (180) from `logic/globals.csv`. The importer
flags timing changes for replay review. The separate Village 2 values
are outside this mode.

The green `go_home_button` (6028) matches the existing result button
byte for byte. The red `end_button` (6340) has one dynamic text field.
The English labels and both confirmation prompts come from the package.
Using Surrender until the first star and End Battle afterwards follows
the local victory rule. The binding to `pop_up_window_small` is inferred.
Its frame and two actions reuse the construction decision artwork.
The [small popup measurements](building-cancellation-19.json) include
the crop bounds and the four text fields. At 450 × 280, the left action
starts at (36, 176) and the right action at (237, 175) relative to the
frame. Narrow portrait screens use a taller body and smaller buttons.
The web game retains descriptive action labels, a close control and expandable
settlement details. The confirm button tracks the same first-star
change as the title and prompt. When loading suspends the simulation,
the review shows the loading or reconnection message until play resumes.

## Available loot and storage during an attack

Run `python3 scripts/import-apk-battle-loot.py "$APK" --check` to verify
[the loot and meter records](battle-loot-19.json) and ten small images.
The default frame of `ui_top_left_visit` references `available_loot`
(24709) and `available_loot2` (24708). Both use a column of symbols
beside the amounts. The second includes Dark Elixir. The text fields
supply the three number colors. The trophy next to the defeat stake
comes from `if_lost` (24704).

The right-hand anchors in `ui_top_right_attack` and
`ui_top_right2_attack` use the same Gold and Elixir meters. Dark Elixir
has a shorter track. The moving edge advances from left to right as
the colored area shrinks. The web game clips the full face over the empty
one using those endpoints, omitting the intermediate blend highlight.

The data identifies the resource types and the meter artwork. The web game
shows current home balances while scouting and projects balances after
settlement during combat. The projection adds only the amount the player
would keep. The left column tracks how much is still on the map. For
example, with room for 137 Dark Elixir, taking 1,000 removes 1,000
from the target but only adds 137 to the preview. The village balance
changes when combat ends. Local Ladder stakes use the same trophy art.
Practice and replays keep their own reward rules.

`TID_PLACEMENT_HINT` and `TID_INVALID_PLACEMENT` come from the
[attack controls import](battle-controls-19.json). Inspect is a web
control using the Settings info symbol. Scouting shows range details in
the header and announces them through the status region. The live credit column, capacity
warning and compact portrait arrangement are web choices.

## Attack history

Run `python3 scripts/import-apk-battle-log.py "$APK" --check` to verify
[the history manifest](battle-log-19.json) and its 11 small images.
The package contains several log exports. The web view pairs
`battle_log_2025` with `attack_log_item_2025` because those clips
define an attack tab and rows with explicit placement for the army,
outcome, loot, stars, Replay, Stats and Share. The separate
`battle_log_2026` shell defines an area with paging controls.
Live selection among these variants remains unverified.

The importer records the crop origin for each face and the text fields for
the tab, name, percentage, time and replay button. At full width the
[Attack Log layout check](../../tests/browser/attack-log.spec.ts) measures
the second tab, close button, 871 × 201 record, Replay and Stats buttons and
three star centers against those coordinates. The browser uses the spare
header space for the record count and replay import, moving them below the
header on narrow screens. The localized date and elapsed time share the
time slot. These controls and compact layouts are web choices.

Local history includes attacks only. The web view combines the troop
and featured slots into a scrollable lineup, uses neutral colors for
practice, maps Share to downloading a replay and retains retry and
file import. Stats expands the deployed units, hero abilities and
practice cargo. The web game keeps unit levels for the last 20 attacks
even after their replay expires. Older entries can recover levels from
a recording. Unknown historical levels stay blank.

## Live battle and replay

Run `python scripts/import-apk-battle-score.py "$APK" --check` to compare
[battle-score-19.json](battle-score-19.json) and the eight score PNGs with the
supplied package. The reader uses selected atlas blocks from `sc/ui.sc`.
Scouting uses the plain plate next to the clock to keep buildings tappable.
The live panel uses the milestone frame of `overall_damage_progress`. Replay
uses `overall_damage_replay`. Their three star centers are 29 source units
apart. The replay group is 16 units higher than `overall_damage`. The browser
projects each title, percentage and star from its own plate coordinates.
The empty star crop begins at (−14, −14) and the earned star at (−13, −13)
relative to the same animation origin. The 166 × 10 track and 163 × 7 fill
use separate offsets from the progress bar in the live panel. Web placement
follows the height of the deployment or playback controls. Portrait phones
cap the live 181 × 73 plate at its source width and leave eight CSS pixels
clear of the field center so the panel cannot absorb a centered deployment.
The three condition labels under the live meter are local aids. The event,
treasure, additive flare and progress highlight layers are omitted.

The large star follows `attack_feedback_star_anim` for 120 frames at 60 fps.
One texture rotates about its pivot using the exported angles. The web game
supplies the entrance and travel to the earned star. The small flash uses frames
2 to 23 of clip 6052. Reduced motion shows a stationary award. Seeking silently
updates the earned star count, including seeks completed between two UI ticks.

`attack_time` and `attack_time_replay` use the same centered fields and a
24-unit gap between their text origins. Both sit at the top on the web to
keep the short side of the screen available for the timeline. The replay
countdown uses the recording length, including for untimed maps. Completion
shows battle elapsed time. The two replay flags in `csv/client_globals.csv`
enable selection and area display. The web implementation lets viewers inspect
visible defenses by tap or map cursor and clears selection on seek. The flags
alone cannot establish the original client's full selection rules.

### Playback controls and recorded loot

Run `python scripts/import-apk-replay-hud.py "$APK" --check` to verify
[replay-hud-19.json](replay-hud-19.json) and the four control images.
`replay_hud` places the play/pause and speed buttons on a common baseline.
The speed clip contains one text field. The web button cycles through the
existing 1×, 2× and 4× rates and accepts 1, 2 or 4 when focused. The display
file establishes the layout. The cycle order and keyboard shortcuts are web
choices. Restart keeps the replay speed independent of the live battle setting.
The green triangle comes from `replay_again`. Seeking, event jumps, export
and the destination labels on the return button are web controls.

`ui_top_left_replay` and `ui_top_right_replay` put the defender and attacker
headings above the names. The loot headings start at y = 79.1 and 79.2.
The web layout keeps the headings aligned when a name wraps, uses the map
and mode for identity, and reuses the resource symbols verified against both
clips. Remaining loot reflects what was taken from the map. Gains and storage
losses reflect the recorded attack, independent of the viewer's current
balances. Practice, Ladder and the opening defense omit campaign loot.

## Editor previews

Run `python scripts/import-apk-editor-views.py "$APK" --check` to validate
[editor-views-19.json](editor-views-19.json) and all 37 editor images.

Both frames of `building_placement_hud` (6680) show Cancel (6679) at
(−47, −53) and Accept (6678) at (47, −53). The painted faces measure
63 × 64 each with a 30-unit gap. The browser keeps the 156 × 64 crop
intact, shrinking it to 75% on smaller screens. These positions are local
to the clip. The browser picks a free space near the ghost using
[the projected footprint and HUD controls](../../src/ui/floating-placement.ts).

The four `move_arrow_*` exports (15195, 15199, 15201, 15197 clockwise)
have different origins. The importer preserves their individual bounds
in a single 128 × 28 sheet. Attaching them to the footprint midpoints,
setting a minimum screen size and dimming them on invalid tiles are web
presentation choices. The package does not establish those runtime rules.

The web editor uses nine controls from `ui_bottom_right_edit_mode` in source
order. Erase and Remove All lead the stack, 65.05 and 61 units above the
actions that follow them. Move All, View Walls, Check Gaps, Scout View and Photo Mode have
successive vertical offsets of 79.05, 60.85, 82.2 and 63.1 source units.
Save and Cancel follow at 89.9 and 63 units. Their button surfaces have a
different local origin, 3.9 units farther left than Move All.
The desktop layout uses the measured offsets on both axes. Smaller screens
scale and compress the stack to keep touch targets at least 44 pixels high.
The stack hides during selection and placement. The history toolbar and
camera controls retain their web placement.

The compact panel, divider and wrench come from `edit_mode_slider`.
This clip reuses the Save and Cancel buttons. It has no `check_gaps`
child, so the web panel keeps that control from the full stack. On short
screens the first four controls share two rows and the two exit actions share
one row. The icons scale independently from the button surfaces. The wrench
collapses and reopens the panel.

The Erase button has two frames and uses the bundled Erase On and Erase Off
labels. Remove All opens the package’s Collect All prompt. Single selections
use the icon from `buildingbutton_edit_remove`. The inventory uses the
`edit_building_store_area` background and scroll controls, plus the
`unplaced_building_button` card face. Counts, levels and grouping are web
choices. Swipe the strip horizontally, drag a card onto the map, or tap it
and place with the usual map controls. Selecting a card uses the building’s
existing ID and its live timer. Canceling a pickup leaves the card in place.

During editing, `editorStored` lists the IDs currently in inventory.
Those buildings still belong to the village. Only placed buildings occupy
tiles or participate in wall rows, Move All and scouting. The original
arrangement and the placed subset are validated separately on reload.
History records the held IDs along with positions, so Remove All is one
reversible step. A partial layout can recover after reload. Save, exporting
the active layout and entering a battle require an empty building tray.

The bundled strings include `TID_POPUP_EDIT_MODE_DISCARD` and
`TID_EDIT_MODE_NEED_TO_FINISH`. They establish a confirmation and a recovery
message. In the web save, `editorOrigin` holds the starting building slots
and defense settings while an editing session is open. Autosave preserves
the draft, including across reloads. Save or Escape outside a preview keeps
the draft. Cancel asks for confirmation and then restores the original
slots. Both exits persist immediately. Undo history is session-local.
Resource changes, decoration actions and construction progress survive
cancellation. Regrowth avoids the original building sites. If another object
occupies a required spot, cancellation leaves the whole draft in place.

View Walls and Scout View use their active and inactive frames. Photo Mode
hides the controls, placement grid and scouting boundary while the camera
can still pan and zoom. The close icon comes from `edit_mode_ui_top_right`.
Closing restores the previous view.

The package has a `check_gaps` slot and a `TID_EDIT_MODE_CHECK_GAPS` field.
Its English string is absent from the bundled table. “Check Gaps” and the
highlight behavior are web choices. The editor marks enclosed deployment
areas using the same half-tile exclusion grid as Practice. A flood fill from
the edge visits orthogonally adjacent free cells. Walls, traps and concealed
Teslas leave those cells open. The boundary and pockets are cached together
until a building footprint changes.

Move All uses the six `button_move_all_*` exports. The lower arrows are
assigned by their visible direction because the sw and se clips point
down-right and down-left respectively. The web preview moves buildings and
walls together, leaves scenery fixed and blocks confirmation on obstacles or
decorations. Confirmation writes one undo entry. Cancel and Escape leave
the saved layout untouched. The controls and offsets come from the package.
These interaction rules still need verification against a running client.

## Saved layouts

[The manifest](layouts-19.json) records the supplied package's 19.32.20
fingerprint, source hashes, named controls and English strings. Regenerate
with `python scripts/import-apk-layouts.py "$APK"` or append `--check` to
compare every generated file. The script reads one standalone scenery texture
and samples the atlas blocks used by the controls.

The `layout_selector` shell contains the tab, close button, preview area
and `layouts_content` actions. The `layout_item` frame measures 272 × 197.
The building and obstacle indicators have separate positions. The three
`layout_selected` frames tint the same outline white, green and blue for
selected, active and copy states. The Edit, Copy and Set as active buttons
are about 207 source pixels apart. The app scales these controls down for
short screens and stacks slots on narrow portrait screens.

The package provides the Home Village scenery icon. The browser uses it
for empty slots. Saved previews project the stored coordinates over the
village terrain using the same tile transform as the game. Each preview
batches its walls into one path. The home-only tab, preview crop, share
glyph, local overwrite history and recovery rules are web choices. The
package's strings describe blocked buildings going into inventory and an
active layout that cannot be replaced by copying. The timing and exact
client transitions still need a running-client comparison.

### Named edits and unfinished layouts

The [layout manifest](layouts-19.json) includes the Save Changes prompt,
Finish later label, active-layout warning and incomplete-layout messages
from the package. Both `ui_bottom_right_edit_mode` and `edit_mode_slider`
point to one save clip, 10537. The web editor changes that control's label
when an inactive slot has unplaced buildings. It uses the small two-button
dialog for confirmation. Those transitions and the destination after saving
are inferred from the controls and strings.

[Saved slot review](../../docs/LAYOUT-SHARING.md#saved-slot-review) explains
the player flow. Local saves record the slot being edited, the home grid
and the held building IDs. The simulation reserves home tiles against
regrowth until the player leaves the draft. This lets an inactive layout
keep an entirely empty field while the home village remains playable.

### Helper confirmations

Run `python3 scripts/import-apk-helper-prompts.py "$APK" --check` to compare
the [prompt inventory](helper-prompts-19.json) and eight images against the
supplied package. The importer reads the assign, cancel and convert popup
exports, their English labels, both checkbox states and the exchange graphic.
The assign and convert buttons share an image after a pixel comparison.
The [web dialogs](../../src/ui/helper-review.ts) use the source frames and
adapt the content to available space. A client capture is still needed to
verify placement, transition timing and the exact text shown for each job.
