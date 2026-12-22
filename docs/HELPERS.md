# Helper Hut

One 3×3 building per village from Town Hall 9. It costs 1,000,000 Elixir and is finished on placement, without a builder; it has one level, 500 hitpoints and no upgrades. The art is the client's own (`villager_house_lvl1_active` on `fireplace_lvl1_base`), drawn at source scale and anchored where its four tent poles meet the ground.

Three permanent helpers can be hired in the hut. The Builder's Apprentice and the Lab Assistant speed up jobs. The Alchemist converts resources. The fourth card previews the seasonal Prospector.

## Prospector

The supplied package's `TID_PROSPECTOR_LEVEL_DESC` and `TID_VILLAGER_PROSPECTOR_INFO_ITEM3` describe a Gold Pass perk that expires with the season. The web game has no live Gold Pass service. Ordinary villages can inspect all six ore exchanges. They cannot buy access with gems. The hired count covers the three permanent helpers.

The [ore exchange](../src/game/prospector.ts) requires a completed hut, Town Hall 10 and an unexpired season record. A local record represents gameplay state only. It cannot authenticate a purchase. The [browser test](../tests/browser/helper-hut-iteration.spec.ts) supplies one to check the preview, cancellation, confirmation, cooldown and expiry. The [unit tests](../tests/helpers.test.ts) cover all seven levels and all ore pairs.

The APK gives maximums of 2,000 Shiny, 120 Glowy and 2 Starry Ore at every level. The web game uses the largest exact exchange that fits both balances. For example, with room for five Glowy Ore, 50 Shiny buys three Glowy. A changed balance or expired claim invalidates the confirmation. As with the Alchemist, the local model settles immediately and adds the four seconds of work to the 82,800-second rest. Exchange sizing, rounding and settlement timing still need a live comparison. The portrait comes from `icon_select_prospector` in the supplied package.

## Source

`python3 scripts/import-native-helpers.py` builds `reference/helpers/catalog.json` from the pinned client's `villager_apprentices.csv`, `globals.csv` and `texts.csv` (see [reference/helpers/README.md](../reference/helpers/README.md)). The building is `Helper Hut` in `buildings.csv`; `townhall_levels.csv` counts one from Town Hall 9. Labels in the panel ("Ready to work!", "Time left", "Available in", "Ongoing upgrades:", "Keep assigned until upgrade is complete", "Stop recurrence", "Total saved time") are the client's `TID_VILLAGER_*` strings.

| Helper | Levels | Town Hall per level | Working speed | Gems per level |
| --- | --- | --- | --- | --- |
| Builder's Apprentice | 8 | 10, 10, 11, 11, 12, 12, 13, 14 | ×1 to ×8 | 500, 500, 750, 750, 1,000, 1,000, 1,000, 1,000 |
| Lab Assistant | 12 | 9, 10, 10, 11, 12, 12, 13, 13, 14, 14, 15, 16 | ×1 to ×12 | free, 500, 500, 500, 750 ×4, 1,000 ×4 |
| Alchemist | 7 | 11, 12, 13, 14, 15, 16, 17 | — | 100, 250, 500, 1,000, 1,000, 1,500, 1,500 |

| Alchemist level | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Most Gold or Elixir per conversion | 1.5M | 2.25M | 3M | 4.5M | 6M | 7.5M | 10.5M |
| Most Dark Elixir per conversion | 10,000 | 15,000 | 20,000 | 30,000 | 40,000 | 50,000 | 70,000 |
| Conversion bonus | +1% | +2% | +4% | +5% | +7% | +9% | +10% |

## Rules

- **Work.** A rested helper takes one running job: the Builder's Apprentice any timed building construction or upgrade (Crafting Station modules included) or hero upgrade, the Lab Assistant the Laboratory's current research (not the Pet House). For its level's `BoostTimeSeconds` (3,600 at every level) the job's timer runs `BoostMultiplier` extra seconds each second, so a Level 4 Apprentice takes four hours off an upgrade in one hour. A job that finishes inside the hour ends the work.
- **Rest.** `VILLAGERS_COOLDOWN_TIME` is 82,800 seconds after the work hour, so a helper can be assigned once every 24 hours, as the client's help text says ("once a day, when he is fully rested").
- **Recurring jobs.** With "Keep assigned until upgrade is complete" the helper returns to the same job each time it has rested, until the job completes or the player stops the recurrence.
- **Offline.** Work and recurring days during an absence are applied exactly as live ticks would apply them (`advanceHelper` in `src/game/helpers.ts`): a job completes at the moment it would have, not at the next tick.
- **Levels.** Each level is bought with gems at its Town Hall; the first Lab Assistant level is free. A helper cannot be upgraded while it works (`TID_LAB_ASSISTANT_CANT_UPGRADE_WORKING`); resting is fine. A purchase is instant.
- **Experience.** A helped upgrade moves both ends of its timer, so its completion XP still counts its scheduled length.
- **Alchemist.** Once rested, she converts any amount up to her level's cap (`MaxSourceResource` × `MaxSourceResourceMultiplier`) of Gold, Elixir or Dark Elixir into one of the other two, at once ("Resources will be converted instantly"), then rests the same 23 hours after her 4-second `BoostTimeSeconds`. Resources trade at the ratio of their base caps, 1:1 between Gold and Elixir and 150:1 against Dark Elixir, and the output is `ResourceConvertionMultiplier` percent of that: 1,000,000 Gold becomes 1,010,000 Elixir at Level 1, and 1,500,000 Gold becomes 10,100 Dark Elixir. Output the target storage cannot hold is lost; the panel warns first, with the client's "Your storage is almost full and some of the resources will be lost."

The pinned client gives the caps and percentages but not the formula that combines them; trading at the ratio of the base caps is this game's reading of those columns.

The rest timing and the work stopping when a job completes follow the client's text and tables; the pinned client does not state what the live game does when a job finishes mid-hour, so that case is this game's reading.

## Concurrent potions and helpers (November 17, 2026)

Shared upgrade/research jobs now advance on one clock, including offline intervals.
The total work rate is the ordinary rate plus the potion's extra rate plus the helper's
extra rate. A 10× Builder Potion and level-4 Apprentice therefore give 14×, so seven
hours of remaining work finish in 30 minutes. The previous sequential calculation
could report 8.4 minutes in one offline tick while frequent ticks approached 30 minutes.

The simulation and potion review split time at potion, snack and helper boundaries.
Builder Bite adds one second of building or hero work per second. Study Soup adds
three seconds of Laboratory and Pet House work. Automatic snack uses count from
their scheduled time even if the village is offline. The web game adds these
rates to the extra potion and helper work and stops them all when the job finishes.
The package specifies the individual rates. Their combination still needs a live
client comparison. Other builders/heroes still receive their potion once. Completing a
collector upgrade credits only income after that corrected instant. JSON restoration
continues from both stored progress cursors without awarding the same interval twice.

Supercell's [June 2024 patch notes](https://supercell.com/en/games/clashofclans/blog/release-notes/june-update-full-patch-notes/)
state that Builder Potions do not affect the Apprentice. The pinned Research Potion
text likewise excludes the Lab Assistant; the [helper catalog](../reference/helpers/README.md)
supplies the helpers' extra rates and work windows. The catalog was freshly reproduced
from its hash-checked client tables. These support additive progress; they do not prove
native scheduling or the live game's millisecond rounding. Local completion rounds up
to a millisecond, and the final capped extra progress is attributed in proportion to
each active extra rate for the helper's saved-time counter.

`tests/helper-potion-timing.test.ts` compares 2,268 staggered schedules with an independent
remaining-work oracle and checks recurring jobs across potion expiry and multiple days.
`tests/helper-potion-overlap.test.ts` covers building, hero and research integration,
post-upgrade production, unaffected timers, XP and repeated JSON restoration. Combat,
replay rules, save schema and pinned data are unchanged.

## Interface

Selecting a completed hut gives each helper a [building action](../reference/hud/README.md#selected-building-actions).
Tapping a portrait opens the corresponding card. Closing the panel returns to
the selected hut. A check means the helper is ready, even if no job is queued.
A clock marks a resting helper, and the pass badge marks an unclaimed or
expired season at Town Hall 10 or higher. The web game uses two rows of
actions on narrow portrait screens.

The Helper Hut and potion window share a [job forecast](../src/game/work-forecast.ts).
Before assignment, the list shows when the job would finish with existing boosts
and how much work the proposed helper could contribute. After assignment, the
job clock includes recurring shifts. The session clock stops at the earlier of
job completion and the current shift’s end. Future shifts do not count toward
today’s progress. The [mobile tests](../tests/browser/helper-hut-iteration.spec.ts)
check the two clocks, live progress and the Alchemist cooldown without replacing
the timer element.

The hut's building card has a **Helpers** button, with a badge when a rested helper has a job it could take. The panel shows each helper's status, its working time, cooldown, speed and total saved time, the jobs it can take with the time each would save, the recurrence toggle and the gem button for its next level. A disabled button says why. The Alchemist's card shows her caps and bonus, and once she is rested, the source and target resources, an amount slider that starts at the most she can take, the output and the storage warning. The stats adapt to the viewport and controls are at least 44 px tall. Each job includes its unique target and projected helper progress; conversion displays what actually fits in storage. The [Helper Hut UI iteration](history/UI-PAGE-ITERATIONS.md#25--helper-hut) records the five-size audit, all level purchases, assignment and conversion action sweeps. `tests/browser/helper-hut.spec.ts` unlocks and assigns the Apprentice at 390 px and 1440 px.

## Confirming a helper action

The [three prompts](../reference/hud/helper-prompts-19.json) use separate frames from the supplied APK. Assignment shows the job, estimated time and saved work. Changing the repeat checkbox inside the prompt affects only that approval. Closing it returns to the original control without starting work. Stopping a recurring assignment cancels future shifts and lets today's work finish.

The Alchemist shows the amount spent, the amount that fits and any storage loss. Selecting the maximum locks the quoted input even if the player collects more while reading. A changed payout or a replacement job disables confirmation. The [review checks](../tests/helper-hut-ui.test.ts) also exercise repeated approvals. The estimates, warning copy and responsive layout are web choices pending a running-client comparison.

## Replays

A Helper Hut can stand in villages recorded from replay version 55; it adds no combat rule (see [REPLAYS.md](history/REPLAY-VERSIONS.md#version-55-helper-hut)).
