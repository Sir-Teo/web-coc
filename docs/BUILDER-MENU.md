# Builder menu

The village counter opens a scrollable list directly under the builder. The pointer follows the counter as the screen rotates. The plus sign opens the next Builder's Hut in the Shop on wide screens.

- **Upgrades in progress** lists construction, upgrades, hero jobs and Supercharges in deadline order. Each row shows its job, time left and a progress bar when the start time is known. Selecting a job locates the building or opens the hero in the Hero Hall.
- **Suggested upgrades** lists up to five affordable projects. Builder availability and affordability are separate checks.
- **Other upgrades** lists the remaining eligible projects, cheapest first. Each row shows the name, level change or charge stage, duration and price. A shortage also appears in text. The accessible name includes the currency and readiness.
- **Browse all buildings** and **More builders** sit below the list. At the hut limit the second button shows the owned count. Closing the Shop returns focus to the counter.

Buildings of one kind, level and charge stage share a row. Repeated taps cycle through their eligible building IDs. Selecting an existing building opens its village actions. A new construction row opens its Shop tile. Neither selection spends resources. The normal upgrade review handles confirmation and [gem purchases](GEM-PURCHASES.md).

In **Build**, open **Filter buildings** to search the current category by name.
Search accepts words in any order and ignores punctuation, so “mine gold” finds
Gold Mine and “xbow” finds X-Bow. Select **All** in the category strip to search
across building types. The result count also reflects the payment and **Ready now**
choices. Enter applies the filters without starting construction. Escape discards
unapplied edits. Reset and then Show restores the full category.

After a guided Town Hall 2 upgrade, the [opening mission data](../reference/campaign/opening-raid-19.json) points to the Builder counter while no popup is open. The hint survives reload, hides at Town Hall 3 and retires at Town Hall 4. Opening Builders dismisses it locally. Existing villages and skipped tutorials do not enroll. The web game has no server HUD migration flag.

The map, queue, selection, building details and Finish review predict when work
will complete using the offline simulation. The estimate includes Builder
Potions, Builder Bites, scheduled snack uses and the Apprentice assigned to
that exact job, including repeat shifts. Jobs sort by predicted finish.
Progress bars measure completed work and gem quotes use outstanding work.
For example, a 10× potion takes a one-hour wait down to six minutes. At the
moment of activation, the job still has an hour of work left. Android timer
formatting and the live server's gem pricing under boosts remain unverified.

The open queue reuses its list during passive ticks. Changes to the village, balances, Builder Potion stock, boost or predicted finish times trigger a fresh evaluation. Selecting a suggestion always checks the current village again.

The neighboring [researcher counter](RESEARCH-QUEUE.md) shares the bubble frame and opens its own Laboratory queue.

## Package evidence

The [v19 manifest](../reference/builder-menu/queue-19.json) records the English headings and named slots in `sc/ui.sc`. The worker comes from `ui_top.worker`, the log from `ui_top_left.battle_log`. The `infobubble_builder` frame spans 400 units, with a 28-unit pointer centered at the top. The web layout stretches its upper edge separately to keep the pointer aligned on phones. The source job bar has 100 frames. The browser clips the filled state over the empty state using elapsed job time.

The ordinary, available and mini-level row exports put the name on the left and the timer or price on the right. Both mini-level variants share the bolt. The [construction data](../reference/shop/construction-19.json) supplies costs, prerequisites and duration. The package does not establish the live client's exact scaling, row ordering, or cutoff for suggestions. The 44-pixel touch targets, Close button, second line of details and footer links are web choices.

Regenerate by omitting `--check` from the first command. The importer reads the supplied package locally.

```sh
python3 scripts/import-apk-builder-queue.py "/path/to/Clash of Clans 19.32.21.apk" --check
npx playwright test tests/browser/builder-queue.spec.ts --workers=1
```

Current previews are written to `output/menu-evidence/builder-queue-19/`.

Building Details shows the active job and its remaining time. Its Finish
button uses the same gem quote and completion action as the village card.
After the job completes, Details shows the building's resulting level and
the available next action. This is Web CoC's Details behavior.

## Choices

The web game uses these eligibility and ranking rules.

- Suggested are affordable rows only, cheapest first, at most five; a gem price counts as dearer than any resource price.
- Rows include regular building upgrades that could become available with a free builder, sufficient resources, or storage upgrades. Regular upgrades at a level ceiling or blocked by a Town Hall merge or Hero Hall prerequisite stay out. A fully upgraded building can still offer an eligible Supercharge.
- Resource-funded wall upgrades need a free builder but finish immediately without reserving a timed job; walls are not listed. New traps, Builder's Huts, the Crafting Station, the Helper Hut, the Guardian Shrine and the Clan Castle are built without a builder and are not offered as new buildings (trap upgrades, which take one, are listed); nor are kinds made by merging (their upgrades are).

Every row and header action is at least 44 pixels tall. Narrow phones use two-column cards so full names and prices wrap instead of truncating. Timers update in place; changes in availability or deadline order retain the same action nodes and preserve keyboard focus and the scroll anchor.

## Tests

The [menu sweep](../tests/browser/builder-menu-iteration.spec.ts) covers
seven Town Hall tiers through 19, four village profiles and five screen
sizes. It opens 34 distinct construction shortcuts and 50 upgrade shortcuts.
Squad Barracks and Spiky Tower have both. Firecracker Tower starts with a
merge, so only its upgrade appears. The [forecast tests](../tests/builder-forecast.test.ts)
check exact completion boundaries and verify that assembling a queue with
100 Cannons reads builder capacity once.

`tests/builder-menu.test.ts` checks the client headings, the work list and its order, suggestions (affordable, cheapest first, at most five), grouping by kind and level, new buildings, and the exclusions. `tests/browser/builder-menu.spec.ts`, at phone size with touch, opens the menu with a Gold Storage upgrading, checks the three headings and row heights, taps the shared Cannon row twice and lands on each Cannon in turn, opens the upgrading storage from its row and the Shop from More builders.

The detailed iteration regression in `tests/browser/builder-menu-iteration.spec.ts` exercises 120 presentations over six representative Town Hall tiers, four village states, and five viewport sizes, alongside individual option destinations, live jobs and quote changes, all hero-job links, maximum/empty presentation and portrait/landscape cutouts. The model test also reviews all eighteen Town Hall tiers. See [UI page iterations](history/UI-PAGE-ITERATIONS.md).
