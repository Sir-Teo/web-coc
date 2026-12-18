# Practice Mode

The original's Practice Mode is a set of single-player villages for Town Halls 4 to 13. Each one teaches an attack strategy and comes with its own army. The wiki's [Practice Mode](https://clashofclans.fandom.com/wiki/Practice_Mode) page (revision 616129, read through the MediaWiki API on October 6, 2026) describes it:

- "The player does not need to train any troops for each level; instead an army will be given for each level. Any heroes provided for the practice level do not affect your own heroes in any way."
- "No Trophies are won or lost, and there is also no time limit. Every level contains a set amount of loot that can be won once, just like in the Single Player Campaign."
- "Players can play Practice levels relevant to Town Halls up their Town Hall level."

All 19 lessons are playable. Stages 91–103 keep their original numbers. Angry Babies (151), Flying Circus (152), Whirl Power (153), Yeti Smash (154), Miner Mania (155) and Bane of the Ring (156) follow the 47 forged layouts. Existing saves keep their stars and remaining loot.

## Super Troop Playground

Open Army, choose a Super Troop and tap its information button. **Try**
starts a playable trial with supplied troops and spells, even if the
boost is locked. The Play icon on the portrait shows a demonstration.
The comparison panel above the statistics shows the base and Super
Troop levels. The free trial line gives the separate trial count and
level. Ice Hound also brings 25 Balloons.

The supplied Android package links each Super Troop to a `TROOP_INTRO`
record. The [trial manifest](../reference/hud/super-trials-19.json)
retains the NPC names, levels, counts and deployment order. For example,
Super Barbarian gets 56 level-nine troops, three Jump spells, two Healing
spells and one Freeze. The web game accounts for each Super Troop's
displayed starting level when it looks up combat statistics.

All 17 records request the same full-size Town Hall 13 board,
`level/challenge_super_troop_tryout.json`. Neither the supplied archive
nor the local campaign files contain it. The web version uses the
existing Bane of the Ring board and its defenses. The regular lesson,
its guide and its reward history stay separate. The trial has no timer,
loot, trophy changes, boost cost, saved replay or raid log entry.
**Play Again** resets the supplied army. **Back to details** restores
the selected troop. Close returns to the Army catalog with the same search.

The [simulation checks](../tests/super-trial.test.ts) exercise all 17
armies, including spell use and a forced three-star settlement.
The [touch checks](../tests/browser/super-trial.spec.ts) verify all 17
icon pairs across five screen sizes and play a Super Barbarian trial
through deployment, surrender, retry and return.

## Source

`python3 scripts/import-native-practice.py` reads the 19 `TUTORIAL` rows named `CHALLENGE_TH<level>_<army>` in `logic/npcs.csv` into `reference/practice/catalog.json`; `--check` verifies the catalog reproduces. For each level the catalog holds:

- its name, its Town Hall (`TutorialUnlockTHLevel`) and its loot;
- its campaign stage;
- its army, from the record's continuation rows. `FixedArmyUnitType`, `FixedArmyUnitLevel` and `FixedArmyUnitCountOrStage` give each troop, siege machine, spell or hero; `FixedArmyUnitAlliance` marks the Clan Castle's units.

It also holds four client strings: "Practice" (`TID_TRAINING_LEVELS`), its description (`TID_TRAINING_LEVELS_DESCRIPTION`), "Practice mode unlocks at Town Hall 4" (`TID_PRACTICE_MODE_UNLOCKS_LATER`) and the closing question (`TID_NPC_CHALLENGE_PROGRESS_WARNING_TEXT`).

For example, Giant Smash (Town Hall 4) brings 13 Giants, 2 Wall Breakers and 11 Goblins, all level 2, the army the wiki lists. Hot Stuff (Town Hall 7) brings 10 level 2 Dragons, 6 level 4 Lightning Spells and a level 5 Barbarian King.

`src/game/practice-mode.ts` maps the names to this game's troops, spells and heroes.
The compact preview and the live deployment tray follow the direct NPC rows
in order. The scout page keeps this order for units and spells, lists heroes
separately and identifies siege passengers and their levels. Keyboard
shortcuts keep their existing assignments. The exact Android ordering has
not been verified.

## Playing a level

Open **Attack → Practice** to see playable lessons in Town Hall order.
Tap the troop icons to scout, or tap **Attack** to start with the supplied
army. The check mark on the tab counts lessons with at least one earned
star. The Campaign tab retains the same lessons at their saved stage numbers.
**Test defense** in Campaign uses your home village for a separate drill.

- **Town Hall.** A level opens at its Town Hall. Below it, the campaign card reads "Opens at Town Hall N." and its Attack button is locked; attacking anyway is refused with the same message.
- **Army.** The battle carries the level's army, at the level's own troop and spell levels and with its heroes, instead of the camps'. Deploying spends the level's units, and a recalled troop returns to the level's tray. The player's army, spells and Last army are untouched, and no army needs to be trained to attack.
- **Heroes.** A hero comes at the level the row names, with its two default items at level 1 (the Barbarian King's Barbarian Puppet and Rage Vial, as the wiki shows). No row in this client sets a pet or other gear.
- **Results.** Loot, stars and the "no time limit, no trophies" rules are the campaign's own, so each level's loot is won once and its stars stay on the map.
- **Play Again** starts a fresh guided attempt with the full supplied army. After three stars it offers a choice between a guided attack and an attack without help. The home army, spells and Last army stay unchanged.
- **Next Level** opens the following accessible lesson in Practice menu order after a win. For example, Heavy Hitters leads to Whirl Power and then Lava & Loons. The button is hidden if the next lesson is locked, pending or absent. **Watch Replay** appears when a recording is available. **Battle details** shows the loot receipt.
- **Cards.** The campaign card is labelled "PRACTICE" and says what the level brings ("Fought with its own army: 26 troops. Yours stays home."). The scout page lists the army, troop by troop, under "Army provided". The section picker calls the part of the list "Practice".
- **Starter Challenges.** Their two Practice tasks ("Win 3x/9x total Stars from Practice Levels") now count the best stars on each level (see [STARTER-CHALLENGES.md](STARTER-CHALLENGES.md)).

- **Defending heroes.** Sixteen lessons contain 34 Hero Banners. In Scout, tap a defender's
  name and level to highlight the corresponding post and its [alert radius](NATIVE-HEROES.md#inspecting-a-hero-banner).
  Tap again to clear the circle. The same post appears in battle.
  Hog Rush places the King's banner at source tile (17, 24). After the two-tile board
  border, its footprint starts at (19, 26) and the King guards its center at (20, 27).
  Banners survive attacks and stay out of the destruction total. The web game applies its
  1.5-tile building deployment margin to these posts. The native margin remains unverified.

Version 330 restores the posts from recorded defender centers that match the lesson's
source positions. Older recordings keep their original deployment boundaries. Exported
files preserve `fixedArmy` so importing a lesson restores its full board, supplied
reinforcements and deployment rules. Files previously exported without that field cannot
reliably distinguish the original mode. The [round-trip test](../tests/practice-mode.test.ts)
deploys at tile (51, 1) in all 19 lessons and plays the imported recordings.

A battle fought this way is marked `fixedArmy` in its replay setup. Its army and levels are recorded as fought, so the replay plays back the level's army. A replay may carry `fixedArmy` only for a campaign village, not with `practice` (your own village) or a ladder match.

## The guide

The wiki says: "At the first attempt at each Practice Mode level, a player will be given a tutorial which is a step-by-step guide to performing the attack; players will be told when and where to deploy each unit, or when to perform a certain action such as activating a hero ability. This tutorial can be skipped and subsequently re-triggered again if the player so desires."

The client stores each level's guide as the record's `DeploySteps` column, in order. These are names of rows in `csv/deploy_steps.csv`, which the importer adds to the catalog with each step's words. All 19 levels have their source guides. Giant Smash has seven:

1. "Deploy a Giant to shield the Wall Breakers." (one Giant, on the marked spot)
2. Half a second's wait.
3. "Quickly destroy Walls before the Giant dies." (two Wall Breakers on their spot, the battle slowed to a tenth)
4. A five-second wait.
5. "Now deploy Giants to destroy all defenses." (twelve Giants)
6. A five-second wait.
7. "After Mortar is destroyed, deploy Goblins to help clean up." (shown for 25 seconds)

A first attempt starts with the guide. **Play Tutorial** and **Exit Tutorial**
ask to restart the level with or without help. Cancel keeps the current
attempt. Confirming restores the level's full army and clears the unfinished
recording. This web implementation discards unsettled loot and stars.
A completed battle keeps its settlement. Replays never offer these controls.

[The APK controls](../reference/hud/README.md#scouting-and-ending-an-attack)
supply the button faces, labels, restart questions and three-star warning.
The timing of the warning, the one-star threshold for advancing and the
handling of unfinished loot are local choices pending live verification.

- **Units.** A deploy step selects its unit and scrolls the card into view once. The player can scroll freely during the step. With `ForceType` it refuses any other unit, and while a waiting step runs it refuses every deploy ("Wait for the guide's next step."). With `ForceLocation` it refuses a tap outside its circle. With `ForceExactLocation` the unit lands on the spot itself.
- **Keyboard.** M toggles the map cursor. When enabled, arrows or WASD move it to the marked spot; Enter or Space deploys the guide's selected unit.
- **The battle's pace.** A step with `PauseGame` holds the battle until it is met: frozen, or at `SlowdownPercentage` of its speed (the Wall Breakers' 10%). A gold ring marks its spot, and the camera brings a new step's spot into view.
- **Deployment pointer.** The supplied UI exports `tutorial_arrow` with
  a `Count` field. The web guide positions its tip over the requested
  spot. For the 66 multi-unit steps it shows how many are left in that
  step (`DeployCount` minus accepted placements). The tray still shows
  total stock. The pointer disappears during waits and ability steps.
  These are web placement and countdown choices. The runtime binding
  of the Android clip has not been verified.
- **Retry camera.** A fresh guided attempt brings its first deployment spot into view again, even if the previous attempt ended on that same step. Panning during a step stays under the player's control.
  If the next target appears while a finger is down, the camera waits
  for release before moving it clear of the controls. A held touch
  cannot deploy the next unit. Guided attacks can pan farther east, west
  and south within the painted terrain, including for Yeti Smash's Healers.
  The web camera first tries to expose the full pulsing ring at the current
  zoom, then tries nearby zoom levels. If space runs out it prioritizes
  the tap point. The target and radius come from the package. The camera
  fit is a web adaptation. The browser sweep in
  `tests/browser/practice-framing.spec.ts` checks all 183 marked
  deployments against the rendered controls. Live touch and retry tests
  run separately in `tests/browser/practice-mode.spec.ts`.
- **Warnings.** A guide warning expires when the current step changes.
  The notification layout reserves space for the active deployment ring
  so a missed tap leaves the target visible.
- **Waits.** A wait runs its `Duration` in battle time, also during scouting, so opening words like Hot Stuff's Air Sweeper note play before the first deploy. A `WaitUntilDestroyed` step waits for the building with its `ObjectGID`; `ShowObject` rings the building it points out.
- **Abilities.** A `UseAbility` step waits for its named hero or siege action.
  When the row also sets `ForceType`, another manual ability is refused
  without spending it. Automatic abilities on defeat still run. Recordings
  replay their accepted actions without the live guide.
- **Moving on.** A step ends once its units are down, or when none of its unit is left to deploy. An ability step also ends when its hero cannot use the ability. When the last step ends, the player plays on freely.

Whirl Power’s pinned opener calls for four Earthquakes at source tile (22, 27),
with a forced 1.5-tile radius and exact placement, then a 2.5-second wait and a
Hog Rider. Web CoC now uses the same boundary for accepting taps as it does
for drawing the ring. The previous half-tile allowance consumed an
Earthquake for a tap 1.8 tiles away. Accepted casts still snap to the center,
local tile (24, 29). Native camera, touch feedback, and any client-specific
edge tolerance remain unverified.

An `ObjectGID` is not a row index: it is the instance id the level file gives the building (`500000200` in Hog Rush is a level 7 Cannon at 35, 20), resolved by the importer to the building's tile. A step's spot is the client's tile plus `BUILD_MIN`, as for the buildings, and its radius is `Radius` in hundredths of a tile.

The guide sits beside the battle, not in its replay setup. A frozen moment is simply not simulated, and a slowed one is recorded at its slowed length, so a recording holds exactly the time fought and replays without the guide.

## Choices

- **Full-map spots.** New Practice battles use a 52-cell board when the source specifies `UseFullMapSize`. This retains the source targets at converted tile 51. A troop or hero spot blocked by a building still moves to the nearest deployable tile; spells retain the source point within the board. Replays through version 232 preserve their original 48-cell bounds and clamping behavior.
- **Waits that cannot end.** The original's scripted attack always brings a step's building down, but a player's may not. A `WaitUntilDestroyed` step therefore also ends when no attacker is alive or after 60 battle seconds (`GUIDE_WAIT_LIMIT`). Without that, a step refusing deploys could hold the player until they skip.
- **Ability timing.** `KingHealthLow` asks for the King's ability straight away. Its pinned `deploy_steps.csv` row has no health threshold or condition; a different timing rule cannot be established from that table alone.

- **Clan Castle units.** Electro Surgery’s source assigns one level-8 Balloon and one level-3 Electro Dragon to the Clan Castle. Its guide explicitly calls for the Battle Blimp to carry and release them. From replay version 286, the direct tray starts with four level-7 Balloons and eight level-2 Electro Dragons, and the Blimp releases the two reinforcements once. The guide’s release prompt holds while the Blimp can still be ended. Older recordings retain the merged tray.
- **Bane of the Ring.** The source provides ten level-10 Hog Riders directly and marks nine more as Clan Castle reinforcements. The guide asks for ten. The web game loads the nine reinforcements into the level-4 Siege Barracks and releases them once when it falls or the player ends the siege. The defending level-9 Castle has two level-5 Ice Golems.
- **Wall Wreckers and Stone Slammers.** Starting with replay version 306 the other five lessons with `FixedArmyUnitAlliance` rows keep those troops aboard the supplied machine. The Castle flag, count and level come from the NPC table. Assigning those rows to the lesson's only carrier follows the Blimp example. Earlier recordings retain their original tray.

| Lesson | Supplied machine | Passengers |
| --- | --- | --- |
| Bowling with Bats | Wall Wrecker | 2 level-9 Giants and 1 level-8 P.E.K.K.A |
| Lava & More Loons | Stone Slammer | 7 level-7 Balloons |
| Bowling with Witches | Wall Wrecker | 8 level-9 Giants |
| Flying Circus | Stone Slammer | 8 level-8 Balloons |
| Yeti Smash | Stone Slammer | 8 level-8 Balloons |

- **Missing targets.** The source for Miner Mania lacks object `500000234` and Bane of the Ring lacks `500000108`. The importer records each `absentWaitId` and rejects any other missing wait. The web guide treats these targets as already gone and advances immediately. The Android client's timing for those waits remains unverified.

### Comparing the supplied Android package

`python3 scripts/import-native-practice.py --check --apk "$APK"` verifies the
19 lesson records, the deployment table and the English titles and prompts
against the package. It also checks the defender names and levels against the runtime
rosters and pairs each pinned `heroFlags` entry with its defender and package art. The 19.32.20 package agrees with the pinned catalog
on 171 army rows and 417 ordered steps after normalizing explicit false
Castle flags. The two added layouts downloaded from the package's asset
bundle have the same SHA-256 hashes as the pinned layouts. Level JSON files
are separate downloads from the CSV files in the APK.

`python3 scripts/import-apk-battle-controls.py "$APK" --check` verifies
the tutorial pointer in `sc/ui.sc` (export 22744, arrow 22742, count
22692). The base follows 49 transforms at 60 frames per second. Two
gold highlights use the same shape (10435), each with its own opacity
and scale during frames 1–19. The count stays fixed in its parent slot.
Reduced motion shows the resting arrow without the highlights. The
camera reserves the full motion range in both modes.

## Tests

`tests/practice-guide.test.ts` checks:

- Giant Smash's seven steps and their flags;
- the guide itself on Giant Smash: the unit in hand, refusals of the wrong unit, of a tap outside the circle and of a deploy during a wait, the exact spot, the slowed and frozen battle, and exiting and resuming the tutorial;
- every fielded level's guide played through to its end;
- that first attempts only are guided, unless asked;
- that a guided battle's recording holds only the time fought.

`tests/practice-mode.test.ts` checks:

- all 19 levels at stages 91–103 and 151–156, each with a known army;
- Giant Smash's, Hot Stuff's and Bowling with Bats' armies, levels, heroes and Clan Castle units;
- the Town Hall gate;
- a battle fought with the level's army while the camps' army and Last army stay put, with loot and stars recorded;
- the replay's setup and validation;
- the Starter Challenges' practice stars;
- that each defending hero stands on its level's hero flag.

`tests/browser/practice-mode.spec.ts`, at phone size with touch:

- opens the campaign with no army trained;
- finds Giant Smash labelled "PRACTICE" and opens its scout page with the army provided;
- attacks under the guide, checking its banner and Exit Tutorial (44 pixels), the Giant in hand and a tap in the ring landing on the spot;
- at 844×390 and 667×375, checks that the guide's banner, placed just below the battle's top panels on short screens, overlaps neither them nor the tray;
- checks Cancel, restarts without the guide and verifies the supplied tray and home camps;
- confirms the level is locked at Town Hall 3.
- retries without the guide and with it, with a trainable or unavailable Last army, confirming the level's army resets and the home army, spells and Last army stay unchanged;
- retries a guide that ended on its first step, confirming its deployment ring is framed again;
- checks the client's closing question after three stars, its absence after an early finish, and the retry controls at phone size.

## Full-map layout audit

The [readiness report](../reference/practice/readiness.json) audits the six originally withheld layouts
against the legacy 48-cell `MAP_SIZE` and current `BUILD_MIN`, using complete source building/trap footprints.
All six have `UseFullMapSize=TRUE` and extend to converted tile boundary 49, beyond this
legacy 48-tile board. New version-233 full-map Practice battles use 52 cells. The six layouts are playable at stages 151–156. The report pins
each original layout by SHA-256 and distinguishes
captured animation/defender rows from source special-ability coverage.

| Level | Footprints beyond the legacy board | Coverage and blockers |
| --- | ---: | --- |
| Whirl Power | 1 | Body and roster supported at stage 153 (`Balloon Goblin3` in the source) |
| Angry Babies | 5 | None identified by this coverage audit |
| Miner Mania | 1 | Stage 155 advances past absent object `500000234` |
| Flying Circus | 32 | None identified by this coverage audit |
| Yeti Smash | 12 | Lava Hound 5 and Baby Dragon 6 supported at stage 154 |
| Bane of the Ring | 4 | Stage 156 retains both Ice Golem defenders and advances past absent object `500000108` |

The report also checks guide targets across all 19 lessons. Source targets reach tile 49,
which becomes tile 51 after this adapter's offset and needs a local board of at least 52
cells to avoid clamping. Four currently fielded lessons (Lava & Loons, Witch Slap, Bowling
with Bats and Electro Surgery) previously used the guide-spot clamping fallback too.
New full-map battles retain their source targets. The audit retains their original targets
and exact-location flags; version-232 and earlier recordings retain that compatibility
behavior. A footprint-only expansion to 49 cells would therefore be insufficient.

This is a bounds and source-coverage audit, not a complete combat-parity certification.
The larger board supports all 19 lessons. Tests exercise the 154-stage save upgrade,
the new garrison and cargo handling, and the transition past each absent wait.

Reproduce the report with the existing native-art Python environment:

```sh
PYTHONPATH=scripts output/native-art-venv/bin/python scripts/audit-native-practice.py --check
```

Omit `--check` to regenerate it. Input checksums must match; a change to the six audited layouts
or nonliteral grid definition requires an explicit audit update. The raw files remain under
ignored `output/native-campaign-source/`. `tests/native-layout-bounds.test.ts` exercises the
real Whirl Power hut overrun, all four boundaries, malformed coordinates, missing source
stats, all 156 villages, original guide targets and the report's grid/coverage identity.

## Air Raid's opening marker

The [pinned lesson catalog](../reference/practice/catalog.json) assigns Air
Raid's opening `ShowObject` to the Air Sweeper at source tile (23, 25),
board tile (25, 27). This opening is a five-second, forced-type information
step. The roster is 30 level-4 Balloons, 25 level-2 Minions, a level-5
Barbarian King, and three level-4 Rage Spells. The following guide calls
for 15 Balloons, Rage, the King, 25 Minions, and another Rage, with waits
between those actions.

At 568×320, the target ring's center fell inside the deployment tray.
Web CoC now applies the existing one-time guide framing to the
`ShowObject` target, including after a resize. A passive
`WaitUntilDestroyed` highlight still leaves the camera under player
control. The retained UI exports establish art identity for the existing
[HUD controls](../reference/hud/README.md). They leave native lesson
composition and camera choreography unverified.

Packaged phone touch runs at 390×844 and 568×320 refused a deployment
during the opening and a Minion during the Balloon step without spending
stock. All 43 prescribed troop, hero, and spell actions completed the
guide. The recording retained all 43 actions and a replay seek to the
end matched the live result.

### Guide ring clearance on compact viewports

The [pinned Practice rows](../reference/practice/catalog.json) supply the
Air Raid building target and the Heavy Hitters and Meat Shield deployment
positions and radii. In packaged Chromium the centers remained tappable
while the ring edge was covered by the speed button, clock, or guide
banner. Guide framing now gives the whole projected ring clearance first,
with the existing reachable-center fallback when space is tight. This
is a Web CoC viewport adjustment. Guide targets, legal placement, and
replay recording rules are unchanged.
