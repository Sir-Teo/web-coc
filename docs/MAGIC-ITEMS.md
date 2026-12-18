# Magic items

## Speeding up active work

The [builder menu](BUILDER-MENU.md), [research queue and Laboratory](RESEARCH-QUEUE.md), and Pet House offer the matching potion when work is running. The bottle shows the held count. Open it to compare the finish time before and after using one. For several builders, the preview totals the time saved across jobs. The queue also shows when the next job will finish. The potion timer stays visible in idle queues after a short job finishes. A new job benefits from the remaining boost immediately.

Close returns to the issuing panel without using an item. Confirming uses one potion. Using another extends the current boost at the same rate. Changes to the job list, held count or potion end time invalidate an open prompt. The preview runs the simulation's timing functions on a private deadline and a copy of the assigned helper. Forecasts assume no later purchases, helper changes or manual finishes.

The [v19 manifest](../reference/hud/work-potions-19.json) records the 446 × 271 confirmation frame, the shared Laboratory button, three prompts and the duration and speed values checked against the inventory. The source does not specify when to offer these controls. The web game shows them for active work and adds the finish estimates. Direct potion use in the inventory is unchanged.

```sh
python3 scripts/import-apk-work-potions.py "$APK" --check
node_modules/.bin/vitest run --maxWorkers=1 tests/work-potions.test.ts
node_modules/.bin/playwright test --workers=1 tests/browser/work-potions.spec.ts
```

## Army and hero levels

The Army catalog and troop/spell information panels preview Power Potion combat
levels while it is active. Troop HP, damage and summoned-unit facts, as well as
spell effects, use the same boosted tier that a new battle records. A note keeps
the permanent research level visible, including the original troop's name and actual saved level for Super
Troops. Locked Super Troop previews do not turn their minimum display tier into
research or remove the normal boost requirement. Expiry restores the research-level previews; research levels and unlock
requirements remain permanent. An open battle or replay keeps its recorded tiers.

Power Potion notes in troop/spell Info and the Army preparation footer, and the
Hero Potion roster note, update their remaining time in place through the existing
live timer registry. Timer-only updates keep the panel mounted; expiry automatically
restores research previews and removes the note.

`tests/browser/army-power-potion.spec.ts` checks phone and desktop previews for Yeti,
Super Giant, Super Hog Rider, Clone, Freeze and Healing, source-tier facts, potion expiry and unchanged
research, advancing note/footer countdowns, mounted dialogs and automatic expiry.
Existing model checks verify that battles record the boosted levels.

## Inventory

Open **Items** from the Town Hall. The [inventory grid](../reference/hud/inventory-19.json)
puts held items first. Choose a tile to see the item's limits, effects and actions.
The [Star Bonus packs](TREASURY.md#snack-packs) add ten types of consumables,
including the [Mighty Morsel](HEROES-JOURNEY.md#mighty-morsel). Their tiles show
the automatic activation deadline, remaining uses or time left. Snacks cannot be
sold. The web inventory uses a limit of 99 per type and one for the unique Star
Bonus Snack. See the [package data](../reference/hud/snacks-19.json) for
the two reward tables, Town Hall requirements and effect durations.

Selling an item, filling storage, using or extending a potion and finishing
a job with a Book each open a confirmation. The game checks stock, Rune
capacity and gain, existing potion expiry or the selected job and Book priority
again before spending. Cancel, Close and Escape return to the selected item.
The browser shows the package’s near-full Rune warning when at most 10% of
capacity remains free. This threshold is a web choice.

## Using Magic Items from a building

The [building controls](../reference/hud/building-items-19.json) record the
standard and phone clips for Fill, Upgrade, Finish Now, Boost All and Boost
Builders. The APK uses identical background pixels across those five actions
within each size. Each control has its own icon, amount and caption slots.
The [inventory record](../reference/hud/inventory-19.json) also records the
Use and Sell frames, local button bounds, sale artwork and text slots.
Run `python3 scripts/import-apk-inventory.py "$APK" --check` to verify both
records against the supplied package.

The web inventory keeps the tray mounted when only the selection changes.
Rune and Potion details scroll above the Use and Sell buttons. Short landscape
screens show the fill amount or boost note immediately below the name.
These responsive arrangements are web adaptations. The confirmation screens
use the frame and control positions measured in the supplied package.

In this web version, select a storage to fill the village's available capacity
with its Rune. A working producer offers the Resource Potion for all producers.
The selected producer uses the package's `TID_POPUP_BOOST_ALL_COLLECTORS_BOOSTER`
question. The web count includes completed mines, pumps and drills, including
full ones, and excludes construction and upgrades. A changed group invalidates
the open review. The potion still applies village-wide and shares the double
production limit with Gem and Town Hall boosts. The Magic Items screen keeps
its general Resource Potion description.

The blue item action shows the number held. The separate Gem offer applies to
one producer or the indicated group. A job in progress offers the Builder
Potion and the applicable Book. The inventory and building shortcuts share
the same payout and spending checks.

The package proves the layouts and labels. The choice of when to show each
action, their order, the count format, the 10% free space warning threshold
and the return path after confirmation still need a live device comparison.
On short portrait screens the side tools temporarily give way to a crowded
building menu. Closing the selection restores them.

A Book on the selected building still finishes the current job immediately.
The inventory route opens a confirmation with the job details.

## Source

`python3 scripts/import-native-magic-items.py` (with `scripts/native_art/requirements.txt`) reads the pinned client's `logic/boosters.csv`, the potions' durations and rates in `logic/globals.csv`, the Wall row of `logic/buildings.csv` and `localization/texts.csv`. It writes `reference/magic-items/catalog.json` and the items' icons from `sc/ui.sc` to `public/assets/magic-items-native/`; `--check` verifies both reproduce. Every source is pinned by SHA-256 in `reference/full-client/manifest.json`.

It imports the 21 Home Village items. Limits (`MaxItems`) and sell prices (`DiamondValue`) match the wiki's [Magic Items](https://clashofclans.fandom.com/wiki/Magic_Items) table (revision 619750) and [list](https://clashofclans.fandom.com/wiki/Magic_Items/List) (revision 625211), both read through the MediaWiki API on October 6, 2026:

| Items                                                           | Limit  | Sells for |
| --------------------------------------------------------------- | ------ | --------- |
| Books of Fighting, Building, Spells, Heroes and Everything      | 1 each | 50 gems   |
| Hammers of Fighting, Building, Spells and Heroes                | 1 each | 100 gems  |
| Runes of Gold, Elixir and Dark Elixir                           | 1 each | 50 gems   |
| Builder, Research, Pet, Resource, Power, Hero and Super Potions | 5 each | 10 gems   |
| Wall Ring                                                       | 25     | 5 gems    |
| Shovel of Obstacles                                             | 5      | 50 gems   |

Left out: the Builder Base items (Clock Tower Potion, Builder Star Jar, Runes of Builder Gold and Builder Elixir), as that village is not modelled, and the Training Potion, which the live game removed in March 2025 when training became instant, as it is here.

## Rules

- **Limits.** A reward that does not fit is sold for its gems, as the client sells rewards that cannot fit. Hero's Journey says so in its notice. Villages saved before the limits may keep a larger count (up to 99), as the client let older surplus stay.
- **Books** finish a running upgrade at once: the Book of Building any building upgrade or construction (gear-ups and modules included), the Book of Fighting troop research, the Book of Spells spell research, the Book of Heroes a hero's or pet's upgrade. The Book of Everything finishes any of them, but only when no other held book can. Buttons appear on the building's card, in the Laboratory, the Hero Hall and the Pet House, and in the item list for every upgrade a book can finish.
- **Hammers** perform the next upgrade at once and free. Every other rule still holds: a free builder for buildings and heroes, the Town Hall, Laboratory and Pet House levels, and no upgrade of that target already running. The Hammer of Fighting and Hammer of Spells work while the Laboratory researches something else. Walls take Wall Rings, never Hammers. Buttons appear on the building's card, on each Laboratory card, and in the Hero Hall and Pet House.
- **Wall Ring.** A wall's next level takes one ring per million of its cost, rounded up: the client's `StartUpgradeBoosterCostDivisor` of 1,000,000. That is one ring up to level 12, two for levels 13 and 14, then 3, 4, 5, 7 and 10 for levels 15 to 19. The wiki gives 8 rings for level 18; the pinned client's 7,000,000 cost gives 7. Rings do not need a free builder, following Supercell’s [August 30, 2026 update](https://supercell.com/en/games/clashofclans/blog/release-notes/august-update-3/) (checked October 22, 2026). Gold and elixir upgrades still require one. A single wall or batch of selected walls shows a Ring button.
- **Runes** fill their resource's storages to capacity; they cannot be used on full storages or without one.
- **Potions** run for the client's durations at the client's rates: Builder Potion 10× for 1 hour (building upgrades, construction and hero upgrades), Research Potion 24× for 1 hour, Pet Potion 24× for 1 hour, Resource Potion 2× collector and drill production for 1 day. Another potion of a running kind extends it instead of stacking, as the wiki describes. The extra speed adds to the Helpers' (the Builder's Apprentice and Lab Assistant), as the client's rates stack additively, and it applies offline as well: a timer finishes no sooner than its remaining work at the boosted rate allows.
- **Collector upgrades.** Starting a collector upgrade cancels its current Resource Potion boost. After completion it produces at its regular rate while the other collectors keep their boost. [Supercell’s Magic Items help](https://support.supercell.com/clash-of-clans/en/articles/magic-items-and-the-trader.html)
- **Super Potion** boosts a troop into its Super Troop for the same three days as Dark Elixir does, with the same rules. Super Troop tiles in the army show it.

- **Power Potion** and **Hero Potion** last one hour. While one runs, every battle starts with troops, spells and siege machines (Power) or heroes and pets (Hero) at the highest level the Town Hall allows: the level its fully upgraded Laboratory researches, or its fully upgraded Hero Hall and Pet House allow. A Super Troop follows its original. Home levels, research and upgrade costs do not change. The battle records its levels, so replays match. As in the client, a potion that would raise nothing cannot be drunk, nor a Hero Potion without a hero. Army cards show the boosted level in purple and the army drawer and Hero Hall show the time left.
- **Shovel of Obstacles** makes one obstacle movable for good: its card offers Shovel, then Move, and it can be put anywhere clear on the map, the outer edge included, like a decoration. It can still be cleared as before.

Hammers and Super Potions cover their costs without changing the village's stored resource balances. Change notifications describe the completed action after its item is consumed; observers do not see an intermediate paid upgrade, a still-held item or temporary resource balances. Ordinary paid upgrades and boosts retain their resource charges.

Items come from Hero's Journey and the [Trader](TRADER.md)'s weekly Gem deals; there are no Clan Games or Season Challenges.

Shared potion/helper jobs use a [single chronological integrator](HELPERS.md#concurrent-potions-and-helpers-november-17-2026)
so offline completion cannot combine separately capped savings into an earlier finish.
Other timers retain their ordinary potion rates and each interval is applied once.

## Tests

`tests/building-items.test.ts` covers all three storage kinds and rejects
outdated confirmations. `tests/browser/building-items.spec.ts` measures each
button against the package and checks the effects of spending an item.
`tests/browser/magic-inventory-iteration.spec.ts` checks the positions of
the Use and Sell controls, the sale icon, the Gem amount and the message.

`tests/magic-items.test.ts` checks the 21 rows against the wiki's limits and sell prices, the potions' rates, the client's descriptions and the icon sizes; overflow sales and selling; Runes on room, full and missing storages; which Book finishes which upgrade and when the Book of Everything stands in; Hammers keeping the builder rule, refusing walls and running research, and spending nothing; Hammer and Super Potion observers seeing completed actions and real balances, normal payments and callbacks after Hammer success or refusal; ring counts, upgrades with every builder busy, capped and unfinished walls, and change callbacks observing the spent ring with unchanged resources; Builder Potion timers finishing at the boosted rate offline; potions extending; doubled production; battles fielding Town Hall maximum troop, spell and King levels under the Power and Hero Potions, and a Hero Potion kept without heroes; a shoveled obstacle moving onto the edge but not onto other things; and save validation of items and boosts. `tests/browser/magic-items.spec.ts` uses a Rune, sells a Wall Ring and drinks a Builder Potion from the Town Hall's item list at phone size (44-pixel buttons), finishes and then raises a Gold Mine with a Book and a Hammer from its card, and shovels an obstacle from its card and moves it with a tap. The Super Potion phone case boosts with zero dark elixir, trains the boosted troop and reloads with its boost, army and consumed potion intact. The wall-upgrade browser suite also uses a Ring with every builder busy, keeps gold and elixir upgrades disabled, and checks the result after reloading.

Related browser suites cover army and factory unlocks; complete hero lineups, pets and
equipment; wall upgrades and movement; replay seeking and phone playback; and research
at 568 × 320. Run the relevant checks in Chromium and WebKit when changing these flows,
as described in the [testing guide](QA.md).
