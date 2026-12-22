# Laboratory research

Once a Laboratory finishes construction, the researcher counter sits left of the [builders](BUILDER-MENU.md). Tap it to see the running project, affordable suggestions and other unlocked upgrades. The counter tracks the web village's single research slot. A Laboratory that is upgrading still offers research for its current level.

Each row opens a single upgrade review. Compare the level, stats, currency, balance and duration before starting research. If storage can hold the price and the balance falls short, the game offers to buy the difference with gems. Back restores the queue. The Open Laboratory button leads to the full searchable catalog, including unlock requirements and derived troops. The catalog and the review use the same quote, stat changes and actions.

## Finish now

The catalog, research queue, review and troop or spell details show the estimated wait. The [forecast](../src/game/work-forecast.ts) includes the assigned Lab Assistant, Research Potion and Study Soup. For example, a level 4 assistant working throughout 30 minutes of research reduces the wait to six minutes. The gem quote uses the remaining research work. A job at its deadline costs zero.

Selecting Finish opens the gem review with the unit, upgrade, time, cost and wallet. Changing the active job invalidates the review, even if the new job has the same price. Cancel returns to the original panel. The APK supplies the question and artwork. The interaction sequence and boosted gem pricing still need live verification.

## Browsing the Laboratory

Select a portrait to compare levels without spending resources. Back returns to the same filter, position and portrait. Selecting a price starts research or opens the resource offer. The level badge shows the current level. A green project panel tracks the next level. The project timer and the building upgrade timer run independently.

The desktop catalog has two rows. Use the arrows, wheel or a swipe to browse. Short landscape screens move the current project to the side. On portrait phones the list scrolls vertically. Search covers 76 troop and spell entries, including Sky Wagon and 17 Super Troops that follow their original troop's research. Town Hall 8 adds the Squads category with 12 more entries. Each squad needs its own Squad Barracks unlock and Laboratory 17 for levels 2 and 3. The review lists housing and the effect of each ability. The [package comparison](TOWNHALL-TIERS.md#squad-training-and-deployment) covers all 24 upgrades.

The review reuses the Army's health, damage and healing icons. A bar shows
the current value and the next upgrade's gain relative to the highest
playable level. The web layout keeps descriptions and mixed effects in
text. The package defines the portrait, button, timer and bar area. The
responsive arrangement and choice of bar scale are local decisions.

## What the supplied package establishes

The [display manifest](../reference/builder-menu/queue-19.json) records content version 19.32.20, the slot coordinates, asset hashes and English labels. In `ui_top`, the centers of the researcher and worker are 143.9 units apart. The two 119-unit counters compress on small screens to preserve touch targets. The review uses the 786 × 593 frame from `new_research_screen_2`. Its `research_content_2` places a portrait on the left, benefits on the right and time and purchase controls below. The buy button matches the building upgrade button byte for byte.

The [catalog extraction](../reference/hud/README.md#laboratory-catalog) records the idle and busy panels and the separate slot states. The APK supplies the menu headings and named controls. The shared builder bubble, availability fraction, five affordable suggestions in roster order, portrait stacking on narrow phones and use of existing roster artwork are web choices. The Android client did not reach the village for a live comparison.

## Checking the runtime quotes

Run `python3 scripts/check-apk-upgrades.py "$APK"` with the native art dependencies and Node on the path. The [checker](../scripts/check-upgrade-quotes.mjs) compares runtime model values with the inherited APK rows. It checks 343 troop and siege upgrades, 123 spell upgrades and 24 squad upgrades, including the destination Laboratory level. It also compares 504 hero upgrades and 148 pet upgrades. The comparison covers the mapped Home Village roster. It cannot verify server discounts or live events.

## Research costs and deadlines

The [research changes](../reference/troops/research-19.json) overlay the pinned [roster](../reference/troops/README.md) for existing levels. Each source row sells the next level. The importer carries forward blank cells and checks the destination Laboratory requirement and the currency before recording changed prices or times.

The supplied tables revise 140 troop steps and 44 spell steps. The web roster uses all 184 changes, including two for Sky Wagon, called Air Troop Launcher in the source tables. Saved projects retain their existing end times.

### Laboratory 17 at Town Hall 19

The [research comparison](../reference/troops/research-gaps-19.json) checks the
playable roster against the supplied package. Laboratory 17 requires Town
Hall 19. It adds 30 troop and siege upgrades and six spell upgrades. Another
17 Super Troops gain a level when their original troop completes research.
The [destination rows](../reference/troops/laboratory-17.json) supply the
price, currency, duration and new combat statistics. For example, Barbarian
14 costs 30 million elixir and takes 13 days, 12 hours and 30 minutes.
The review and active countdown keep the partial hour visible.

The [art manifest](../reference/troops/laboratory-art-17.json) maps 34 new
animation sets to on-demand packs and 23 unchanged sets to existing pages.
The game requests only the levels a lineup and its summons need. A single
flight pack holds the six new projectiles. The importer verifies that the
six spell upgrades still reference their preceding visual effects. Bat
Spell 9 releases 29 level 2 bats over 16.8 seconds.

[Gameplay checks](../tests/laboratory-17.test.ts) cover the laboratory gate,
payment, save reload, completion and combat. [Browser checks](../tests/browser/research-queue.spec.ts)
follow a Barbarian through research and deployment.

For common levels the comparison stores the pinned value first and the APK
value second. It checks 13 numeric fields. Health, DPS or movement change at
33 levels across P.E.K.K.A, Miner, Thrower, Meteor Golem, Hog Rider, Super Miner
and Super Hog Rider. Ruin Witch also gains two summons at all four levels.
The same comparison covers Meteormites, Golemites, Ruin Knights, Defensive
Super Minions and Totems. Indices count source rows from one, even for Super
Troops with higher displayed levels. Firemite Spawn loses row five in the
package. All four playable Furnace levels still have their matching spawn.
Village previews and [new battles](history/REPLAY-VERSIONS.md#version-309-and-character-stats)
use these changes. The price table remains independent of battle versions.

The [Sky Wagon records](../reference/full-client/sky-wagon-19.json) link Workshop level 9 at Town Hall 17 to four character levels, their attack animations, projectiles and the AirTroopSummon spell. The importer checks all three research quotes against the character rows. Sky Wagon uses a siege reserve slot and is playable from replay version 307.

The spell simulation resolves the payload at each level. The APK declares a 1.5 second flight and zero initial group sizes. Minions have a 400 ms spawn duration, the Balloon has 200 ms and the Baby Dragon has 600 ms. The simulator spaces each group evenly over its own duration, with the last unit arriving at the end. This spacing is an inference pending live observation.

Run these checks against the supplied APK. Omit `--check` to regenerate the exports.

```sh
python3 scripts/import-apk-builder-queue.py "$APK" --check
python3 scripts/import-apk-laboratory.py "$APK" --check
python3 scripts/import-apk-research.py "$APK" --check
python3 scripts/import-apk-laboratory-art.py "$APK" --check
python3 scripts/import-apk-sky-wagon.py "$APK" --art --check
node_modules/.bin/vitest run --maxWorkers=1 tests/{research-economy,sky-wagon}.test.ts
node_modules/.bin/playwright test --workers=1 tests/browser/{laboratory-iteration,research-queue,research-layout,first-lab-raid}.spec.ts
```
