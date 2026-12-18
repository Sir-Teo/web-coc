# Town Hall tiers

The playable Home Village covers Town Halls 1 through 19. The supplied 19.32.21 package has content version 19.32.20. Its [construction profile](../reference/shop/README.md) supplies active placement limits, level requirements, prices, timers and production for the supported levels.

Town Hall 18 collectors use the same production table for income, building details and tank fill. Gold Mines and Elixir Collectors produce 8,190 per hour and hold 455,000. Dark Elixir Drills produce 220 per hour and hold 5,060. Existing Supercharges stay on the previous level until the upgrade finishes. Replays with the new collectors require version 325 or later.

## Source

`scripts/import-apk-construction.py` reads the package directly. Each tier inherits omitted count cells from the previous tier. A building needs both a placement slot and a level available at that Town Hall. The later requirement sets the unlock. For example, the Clan Castle has a slot from Town Hall 1 but can first be rebuilt at Town Hall 3.

The Crafting Station’s level row specifies Town Hall 17. The package first allocates its slot at Town Hall 19. An existing station can still be used. New placements wait for that tier. Similarly, a save with more storages or producers than the current tier permits keeps its buildings and resources.

The [18.400.21 reference](../reference/townhall/README.md) remains available for historical comparisons, building stats and artwork. The [content inventory](CONTENT-INVENTORY.md) describes the implemented features and [Replays](REPLAYS.md) covers recording compatibility.

## Town Hall 19

The [Home Village importer](../scripts/import-apk-townhall19.py) reads the Town Hall, Guardian Shrine, three storage upgrades, three army buildings, walls, nine armed buildings and three traps from the supplied package. The [manifest](../reference/full-client/home-19.json) records source hashes and export names. Firecracker Tower levels share a scene graph and load the extra level 2 pages on demand. Older levels retain their original pages.

The upgrade costs 27 million gold and takes 13 days. It moves Guardian housing out of the Town Hall. In the web game, the village keeps the roster on the Hall until the player places the free Shrine. A Guardian can defend or train again as soon as placement succeeds. This timing and the direct placement shortcut are local choices. The package establishes the two housing flags and the Shrine's zero cost and duration.

A village with all upgraded stores holds 33 million each of gold and elixir plus 530,000 dark elixir. The Treasury holds 6.4 million each of gold and elixir plus 34,000 dark elixir. Squad Barracks 12 unlocks the Baby Dragon Squad.

The Shrine unlocks Smasher levels 6 through 10. Prices start at 24 million
elixir and rise by one million per level. Training starts at 12 days and
increases by 12 hours per level. Smasher gains 1,000 hitpoints and 50 DPS
per level, reaching 21,000 hitpoints and 950 DPS. The last upgrade increases
the [Rage radius on defeat](NATIVE-DEFENSES.md#town-hall-weapons-and-guardians).

### Army buildings

| Upgrade | Elixir | Duration | Hitpoints |
| --- | ---: | --- | ---: |
| Squad Barracks 12 | 32,000,000 | 16 days | 1,160 |
| Laboratory 17 | 30,500,000 | 15 days | 1,550 |
| Hero Hall 13 | 30,500,000 | 15 days 12 hours | 6,200 |
| Clan Castle 15 | 31,500,000 | 16 days | 6,200 |

[Laboratory 17](RESEARCH-QUEUE.md#laboratory-17-at-town-hall-19) opens 30
troop and siege upgrades and six spell upgrades in addition to squad research.
Seventeen Super Troops inherit an additional tier from their original troop.

Hero Hall 13 unlocks five more levels per hero. Every step takes eight days.
The Grand Warden uses 31 million to 32 million elixir in increments of
250,000. The others use 500,000 to 520,000 dark elixir in increments of
5,000. The [APK rows](../reference/full-client/hero-upgrades-19.json) give
the following base stats before equipment. Recovery applies on activation.

| Hero | Maximum level | Hitpoints | DPS | Recovery |
| --- | ---: | ---: | ---: | ---: |
| Barbarian King | 115 | 13,975 | 748 | 3,400 |
| Archer Queen | 115 | 3,696 | 825 | 460 |
| Minion Prince | 100 | 4,660 | 780 | 1,100 |
| Grand Warden | 90 | 2,754 | 369 | 295 |
| Royal Champion | 60 | 4,428 | 590 | 1,600 |
| Dragon Duke | 30 | 11,275 | 420 | 5,000 |


The [browser check](../tests/browser/army-buildings19.spec.ts) opens the
Castle, switches to Sleep and checks the practice capacity and portrait.

### Defense upgrades

These upgrades use the supplied package values. Each price is in gold. Walls also accept elixir or Wall Rings.

| Upgrade | Price | Duration | Battle effect |
| --- | ---: | --- | --- |
| Wall 20 | 10,000,000 | Instant | 15,000 hitpoints, up to 150 pieces |
| Air Defense 17 | 28,500,000 | 14 days | 790 damage per rocket and 2,150 hitpoints |
| Air Bomb 14 | 17,500,000 | 8 days 12 hours | 450 damage in a three-tile radius |
| Spring Trap 14 | 17,000,000 | 8 days | 18 housing space, 1,500 damage to larger targets |
| Skeleton Trap 6 | 18,000,000 | 9 days | Six level 2 Skeletons in the selected mode |
| Builder's Hut 9 | 26,000,000 | 14 days | 78 damage per nail, worker restores 75 HP every 0.75 seconds |
| Hidden Tesla 18 | 27,500,000 | 14 days | 126 damage every 0.6 seconds |
| X-Bow 14 | 28,000,000 | 14 days | 34.56 damage per bolt, ground or ground and air |
| Ricochet Cannon 5 | 28,000,000 | 14 days | 352 damage, one bounce at 70% |
| Multi-Archer Tower 5 | 29,000,000 | 14 days 12 hours | Three arrows at 82 damage each |
| Multi-Gear Tower 4 | 30,000,000 | 14 days 12 hours | 430 DPS at 12 tiles or 770 DPS in four-shot bursts at 8 tiles |
| Firecracker Tower 1 | 31,000,000 | 14 days 12 hours | Merge an ungeared Archer Tower 21 and Scattershot 7 for 300 DPS plus fragments |
| Firecracker Tower 2 | 32,000,000 | 15 days | 310 DPS plus fragments |

Spiky Towers use Dark Elixir. Town Hall 19 allows two. The first level costs
500,000 and takes 15 days. The second costs 510,000 and takes 15 days 12 hours.
The tower [counters attackers](NATIVE-DEFENSES.md#spiky-tower) for a fraction
of their maximum health.

Run [the tier audit](../scripts/audit-apk-townhall.py) with the supplied package and `--tier 19` to compare available levels, gates and quotes. The audit counts individual destination rows. It cannot establish screen layout or battle behavior.

Expand **Squad formations** in the Squad Barracks card for deployment order,
member counts, housing, ability levels and all 24 research quotes.
Both upgrades of every squad require Laboratory 17. The character table
lists price and time on the starting level and the Laboratory gate on the
destination level. For example, researching Barch Squad level 2 costs
23.5 million elixir and takes 11 days. Level 3 costs 32.5 million elixir
and takes 15 days 12 hours. The report checks the package
fingerprint for the character, squad and special ability tables. A single delay
applies to a group. A list preserves the individual member offsets. At level
3 the Baby Dragon and P.E.K.K.A. / Electro Titan squads each use two fewer
housing spaces while retaining their level 1 ability.

### Squad training and deployment

The [squad importer](../scripts/import-apk-squads.py) reads the character
and squad tables, the training icons and the dedicated detail portraits.
Town Halls 8–19 allow one Squad Barracks. Each building level unlocks one
new squad. The [Army drawer](../tests/browser/squads.spec.ts) offers all
twelve at three levels. Each member uses its own troop level.

**Squad Stats** shows housing, formation size, deployment waves and the
active ability. **Troop Stats** shows individual health and damage or
healing per second. A portrait opens the member's full details. Back
restores the selected view and focus. The two labels and the help text
come from the package. The switch placement and navigation are web
choices based on the existing troop information panel. The play
button in squad details runs the package demonstration without spending
troops. The simulation scales defense levels from the squad's progress,
applies the package offsets and allows 15 seconds after the last command.

The [Laboratory](RESEARCH-QUEUE.md) upgrades one squad at a time using
the shared research slot. The Baby Dragon and P.E.K.K.A. / Electro Titan
housing reductions apply to prepared armies and saved recipes as soon as
research completes. A live battle keeps its starting levels.

| Ability | Behavior |
| --- | --- |
| Splash Resistance | Limits the number of squad members damaged by one blast. Each command has its own limit. |
| Trap Sense | Reduces trap damage. Spring ejection still depends on housing. |
| Stealthy Start | Hides Wall Breakers for 3 or 4 seconds from the command, including delayed members. |
| Shielded Start | Protects the group for 2 or 3 seconds from the command. |
| Focus Attack | The P.E.K.K.A. and Electro Titan follow a squadmate's valid building target. |
| Tantrum | Baby Dragons ignore only their own squad when checking for other nearby air units. |

The [combat rules](../src/game/squad-combat.ts) use the selected victim
first and simulation order for the remaining blast slots. This ordering,
the handling of separate damage pulses and the choice of the first valid
shared target are local interpretations. The package supplies the limits,
timers and multipliers.

The game uses shared camp housing and counts one command against the
squad's listed housing cost. The package distinguishes `UnitProduction`
from `HousingSpace`. Live housing rules still need verification. Formations
face the center of the map. The [placement code](../src/game/squads.ts)
interprets distances as line widths or arc diameters and pulls blocked
members back toward the legal drop point. Exact offsets and arc angles are
estimates. Delays are relative to the command and resolve on simulation steps.

## Upgrade boosts

The [boost importer](../scripts/import-apk-townhall-boosts.py) reads the four hours columns in
`townhall_levels.csv` and verifies that every enabled effect shares the same deadline.
The clock starts at completion, including offline completion. Older saves with time remaining
on the Star Bonus use that same deadline. Resource production doubles, the Star Bonus pays
four times its base reward, and temporary army levels use the Town Hall cap. Hero Boost
starts at Town Hall 8 and applies to heroes. Hero Potions and Mighty Morsels also cover pets.

| New Town Hall | Duration | Boosts |
| --- | --- | --- |
| 1–3 | None | None |
| 4–6 | 3 days | Power, resources, Star Bonus |
| 7 | 4 days | Power, resources, Star Bonus |
| 8–9 | 4 days | Power, heroes, resources, Star Bonus |
| 10–19 | 5 days | Power, heroes, resources, Star Bonus |

The package supplies the durations, labels and multipliers. Overlap rules are local choices.
A later upgrade refreshes the deadline. Resource Potions and the Town Hall boost cover their
combined time at double production. A fully redundant potion stays in inventory. Temporary
combat levels are captured when a raid starts and never written to permanent research.

## Progression browser

The village, Army drawer, and relevant requirement links open the Town Hall
progression browser. The current village summary shows its own next-tier Gold
quote, duration, free builders, funding/storage and prerequisite blockers, or
its running regular/special Town Hall job with time remaining. At Town Hall
19, there is no next tier. View Town Hall locates the actual building without
spending anything. A picker for the overview and each tier plus Current/Next shortcuts scroll to the
requested section and focus its heading; Back and Close preserve their
originating routes.

Each of the nineteen cards compares the previous tier with its new **entry
allowance** for each building (after earlier required merges), and distinguishes
count-only changes from higher level ceilings. The base allowance is shown if
merges also affect the count; current-village deviations are explained in the
overview. A Town Hall 17 upgrade consumes the Eagle Artillery, and new merged
defenses disclose their inputs rather than implying an ordinary Shop purchase.
The incoming tier also shows costs, durations, Hero Hall gates, and mandatory
merge requirements, as read from the same model and pinned tables.

Army entries use the actual first eligible facility tier. Super Troop entries
are separate boost requirements, using the model's required original troop
level and research/town hall gate, not their Barracks column. Hero and pet
changes show the caps that their facilities can reach; hero slots, Town Hall
weapons, and Guardians have their own milestones. The guide's labels and visual
arrangement are original Crown & Clan presentation; the retained source data
supports the progression rules, not exact native interface parity.

## The ladder

Town Hall 9 unlocks the X-Bow and Hero Hall 3; see the per-tier highlights below. Counts read _count × maximum level_.

| Tier | Headline additions                                                                                                         |
| ---- | -------------------------------------------------------------------------------------------------------------------------- |
| 10   | **Inferno Tower 2×3**, X-Bow 3×4, Bomb Tower 2×4, Giant Bomb 5×4, Skeleton Trap ×4, Cannon 6×13, Wall 275×11               |
| 11   | **Eagle Artillery 1×2** and **Tornado Trap 1×2**, X-Bow 4×5, Wizard Tower 5×10, Cannon 7×15, Air Sweeper 7, Wall 300×12    |
| 12   | Inferno Tower 3×6, Hidden Tesla 5×10, Air Bomb 6×6, Spring Trap 8×7, Cannon 17, Mortar 12                                  |
| 13   | **Scattershot 2×1**, Seeking Air Mine 7×4, Bomb 7×9, Spring Trap 9×8, Cannon 19, Wizard Tower 13                           |
| 14   | **Builder's Hut 2–4**, the first armed huts — Bomb 8×10, Giant Bomb 7×8, Air Bomb 7×9, Wall 325×15, Air Defense 12         |
| 15   | **Monolith 1×1** and **Spell Tower 2×1**, Cannon 21 and Archer Tower 21 — the last of both — Spell Factory 8, Army Camp 12 |
| 16   | Gold Mine and Elixir Collector 17, Spell Factory 9, Dark Elixir Drill 11                                                   |
| 17   | Archer Tower ×9, Seeking Air Mine 9×7, Giant Bomb 8×11, Barracks 19, Spell Factory 10                                                        |
| 18   | Wizard Tower ×6, Air Bomb 8×13, Wall 19, Laboratory 16, Hero Hall 12, King 110, Skeleton Trap 5, Blacksmith 11, Gold Mine and Elixir Collector 18, Dark Elixir Drill 12                     |
| 19   | Guardian Shrine, Crafting Station, Wall ×350 (150 at level 20), Air Defense 17 ×5, Spring Trap 14 ×10, Air Bomb 14, Skeleton Trap 6, Builder's Hut 9, Hidden Tesla 18, X-Bow 14, Ricochet Cannon 5, Multi-Archer Tower 5, Multi-Gear Tower 4, Firecracker Tower ×2 at level 2, Spiky Tower ×2 at level 2, Clan Castle 15, Hero Hall 13, Laboratory 17, Gold and Elixir Storage 20, Dark Elixir Storage 14 |

Army housing rises from 220 at Town Hall 9 to **352** at Town Hall 18 (four Army Camps at level 14). Spell housing reaches 10. The Barbarian King reaches level 110 at Town Hall 18 with Hero Hall 12. Level 115 requires Town Hall 19 and Hero Hall 13.

## Supported levels

Builder’s Hut levels 5–8 have reconstructed previews, activation and aiming. The construction importer reports additional levels outside the playable roster so that artwork, saves and combat can be updated together.

The Clan Castle opens at Town Hall 3 and reaches level 15 at Town Hall 19. Its final level holds 60 troop spaces, four spell spaces and two siege machines. Practice uses a local roster of supported defenders. Sleep keeps them inside the Castle. The game does not connect to a clan donation service.

Reading the Castle's tier needed one rule the ladder did not have. A tier that permits none of a building already forced a zero ceiling; the reverse now holds too, because the source counts one Clan Castle from Town Hall 1 but gates its first level at Town Hall 3.

The pinned catalog also counts buildings and traps introduced after this tier rollout,
including the Dark Barracks, Dark Spell Factory, Siege Workshop and Pet House. Current
implementation coverage is tracked in [the content inventory](CONTENT-INVENTORY.md).
Town Hall weapons are covered in [Native defenses](NATIVE-DEFENSES.md), and the full hero,
equipment and pet roster in [Native heroes](NATIVE-HEROES.md).

## Village economy

Town Hall storage contributes to each resource cap. A fully upgraded Town Hall 18 village holds 31,000,000 gold and 31,000,000 elixir. Each total includes 5,000,000 in the hall and 6,500,000 in each of four stores. The dark elixir cap is 500,000, including 50,000 in the hall. Storage under construction only contributes after it is complete.

A new village starts with 750 gold, 750 elixir and 250 gems. The simulation and Info panel share hourly rates and producer capacities from [the APK profile](../reference/shop/README.md). Each floating collection indicator appears at the level’s own resource threshold and changes to its full frame when the producer reaches capacity. Old saves keep excess produce until collected.

### Production boosts bought with Gems

The blue [Resource Potion action](MAGIC-ITEMS.md#using-magic-items-from-a-building)
on a producer spends an item and applies to the village. The Gem controls below
can target one producer or a group of the same type.

The [production boost record](../reference/hud/collector-boost-19.json) captures
`BoostCost` for all 48 producer levels, the multiplier and duration, prompts,
and the separate phone and standard controls. Run
`python3 scripts/import-apk-collector-boost.py "$APK" --check` to verify them.
The APK sets production to 2× for 1,440 minutes. Its hint places the first
Gold Mine and Elixir Collector boost at level 5. A level 1 Dark Elixir Drill
has a 7 Gem price. The group prompt specifies collectors of the same type.
The upgrade warning says that upgrading ends the boost.

In the web game, Boost All adds up the prices of eligible producers of the
selected type and appears when at least two qualify. It skips construction,
upgrades and existing boosts. The review expires if any target, level or
price changes. A paid boost shares the existing 2× limit with Resource
Potions and Town Hall bonuses. Only a successful upgrade ends an individual
paid boost. These pricing, overlap and eligibility details are web rules
pending verification on a live client.

The [price icon record](../reference/hud/action-prices-19.json) lists the
currency layers in both upgrade controls. Their 16 × 19 images have identical
pixels across the two layouts. The building menu importer checks this before
writing the three shared icons.

### Current production in Building Details

The wallet and Building Details use the same [production calculation](../src/game/collector-boost.ts).
Details shows the selected producer's hourly income and whole units held
against its own capacity. A full or upgrading producer contributes zero.
The comparison table shows rates before temporary boosts, including retained
Supercharges. The renderer shares the 48 immutable base rates across frames.

The package supplies `TID_PRODUCTION_RATE`, `TID_PRODUCTION_CAPACITY` and
`TID_BOOST_LEFT`. Showing current units beside the limit and placing the
meter under the portrait are web choices. A Resource Potion or Town Hall
bonus can affect level 1–4 Gold Mines and Elixir Collectors even though
their Gem boost button unlocks later. When an upgrade cancels a potion,
the producer resumes double production at the start of any purchased
extension. The [offline tests](../tests/collector-boost.test.ts) check that
boundary against a continuously running village.

### Collecting from the village

The supplied APK sets `COLLECT_ALL_RESOURCES_AT_ONCE` to true in
`logic/globals.csv`. It gives each producer a `ProducesResource` and exports a
separate Collect button for each currency. [The collection record](../reference/hud/collection-19.json)
includes the table hashes and six indicator frames. Run
`python3 scripts/import-apk-collection.py "$APK" --check` to reproduce them.

The [phone action sheet](../reference/hud/phone-building-menu-19.json) uses
114-pixel cells. The [standard sheet](../reference/hud/building-menu-19.json)
uses 100-pixel cells. Both record the static layers and live text slots of
each export. Run `python3 scripts/import-apk-building-menu.py "$APK" --check`
to verify both. After a production build, `--check-dist` also compares the
decoded pixels of every WebP cell to its freshly generated APK render.
The web layout switches to the phone sheet at widths up to
700 CSS pixels or heights up to 550. That breakpoint is a web choice.
The web Move button and the portraits inserted in Guardian placeholders
are adaptations. The separate Loot Cart export is unused.

The flag alone does not specify the grouping. The
[Gold Mine history](https://clashofclans.fandom.com/hu/wiki/Aranyb%C3%A1nya/Els%C5%91dleges_falu),
[Elixir Collector description](https://clashofclans.fandom.com/wiki/Elixir_Collector/Home_Village)
and [Dark Elixir Drill guide](https://clash-of-clans.1337wiki.com/dark-elixir-drill/)
describe collection across producers of the same resource. The web game
uses this rule for a bubble or building action, including Dark Elixir Drills.
The separate village shortcut collects all three currencies. It is a web
convenience. Live Android behavior remains unverified.

Each eligible producer contributes whole units up to the remaining storage
limit. A partial payout drains buildings in save order. Fractions, excess
production and resources in buildings under construction or upgrade stay
in their reservoirs. The Starter Pass counts only what entered storage. Collection feedback omits
zero payouts and names each blocked currency using the supplied package's
`TID_RESOURCE_STORAGE_FULL` text. Mixed payouts read all capacities in one pass.
The Treasure shelf also shares one capacity snapshot across all nine cards.
Purchases always recheck current storage and the gem wallet.

### Offline collector catch-up (November 17, 2026)

All three collector families now credit the full elapsed productive interval, stopping
at their own pinned internal capacity. Gold Mines and Elixir Collectors previously
inherited a prototype eight-hour cap that Dark Elixir Drills had already outgrown.
For example, a level-12 mine or collector returning after 24 hours now holds 100,800
instead of 33,600 (4,200/hour, with room for 200,000). After 48 hours it is full.

Upgrade downtime is excluded, Resource Potions apply only during their overlap with
productive time, and existing above-capacity saved amounts remain intact. Loading the
same timestamp twice cannot award the interval twice. [Backward clock corrections](ARCHITECTURE.md#application-flow)
also retain the saved home-time watermark: a previously credited interval stays credited
while the wall clock catches up. Collection still respects the village's resource storage
capacity; this changes home accrual, not replay combat rules.

The rates and capacities remain the unchanged [pinned progression rows](../reference/full-client/progression.json).
Supercell's [maintenance guidance](https://sc-clashofclans.zendesk.com/hc/en-us/articles/49529092773147-Maintenance-Breaks)
confirms collectors continue working during player absence in maintenance; its
[April 2020 update](https://supercell.com/en/games/clashofclans/blog/game-updates/spring-update-sp2/)
also explicitly links collector fill time to internal capacity. Those sources support
continuous capacity-limited production; they do not establish native executable timing
or all live economy behavior.

Builder's Huts are sold the way the original sells them: all five are available from Town Hall 1, and each costs gems rather than gold — the second free, then 500, 1,000 and 2,000. `WORKER_COST_2ND` through `WORKER_COST_5TH` are pinned from the client's own globals table, as are the starting grants.

## Late families at home

The Inferno Tower, Eagle Artillery, Scattershot, Monolith, Spell Tower and Tornado Trap
entered home villages at their original tiers after first appearing in Goblin Map battles.
Artwork loads on first use, including when a home village owns the family. Current home,
practice and campaign combat ownership is documented in [Native defenses](NATIVE-DEFENSES.md).

A home Spell Tower is placed carrying the Rage spell and its context panel cycles through the spells unlocked by its level — Rage, Poison, Invisibility and Earthquake — the way the X-Bow cycles its targeting mode. The choice survives saves, edit undo/redo and layout presets, and travels in recordings; so do the Spell Tower's active spell and the Multi-Gear Tower's Long Range/Fast Attack mode.

The armed Builder's Hut now fights at home too. From Town Hall 14 a hut buys the nail turret the campaign huts already carried, and its turret, Defending Builders and repair behaviour step in home and practice battles exactly as they do in the campaign. A level-one hut stays passive, as it does in the original. Home huts reach level 4 at Town Hall 14, then levels 5, 6, 7 and 8 at Town Halls 15, 16, 17 and 18. Their original damage, hitpoints, prices, durations and Defending Builder repair levels come from the pinned client.

The campaign keeps one thing the home village does not. A campaign-only identity — Goblin Halls, the Goblin Castle, the Foreboding Cave and the rest — is still never a home building.

## Where this game still differs

- **Starting layout.** New villages begin at Town Hall 2 with one Gold Mine and one Elixir Collector, leaving a free slot for each during the first Build task.
- **Research.** The current native roster uses its source level ladders and Laboratory, Barracks and factory gates. The five-level research limit belonged to the initial tier rollout; current troop and spell coverage is listed in [the content inventory](CONTENT-INVENTORY.md).

## Compatibility

Recording version **47** carries the fifth coffin tier and the armed home Builder's Hut; version 46 carries the Town Hall 18 ceilings before it. No combat rule changed and versions 34–46 remain playable, each keeping its own ceilings: a version-46 recording cannot hold a Skeleton Trap above 4 or a Builder's Hut above 4, a version-45 recording still cannot hold a Town Hall above 9, an Archer Tower above 12, a Wall above 16 or a King above 30, and the version-44 and pre-44 limits before it are unchanged. Version 56 adds Builder's Hut levels 5–8; all earlier recordings retain their previous hut ceilings. Save version 4 is unchanged; an existing village loads untouched and nothing is granted retroactively.

A version-45 recording also cannot hold a late family outside a campaign village, because before version 46 the home village could not build one.

The one value correction in the Town Hall 18 pass is the Bomb's level-4 build time, which was 40 minutes locally and is 30 minutes in the source. The Inferno Tower's prices and durations, which had fallen through to the prototype curve, now come from its own pinned catalog like the rest of its table.

## Verification

`tests/townhall-tiers.test.ts` checks the first 18 tiers against `reference/townhall/catalog.json`. `tests/townhall19.test.ts` covers the new slots, prices, capacities, Shrine transfer and replay. The ladder tests check monotonic columns, a zero ceiling wherever a tier permits none of a building, nothing above what the game implements, the absence of withheld levels, the original Town Hall requirement for a spread of levels, army and spell housing, hero caps, affordability of every purchase within its own tier's storage, and shipped artwork for every reachable level. They also cover the Town Hall 8 → 9 → 19 climb, X-Bow construction and its count gate, the Hero Hall 3 path to King 21, building all six late families in a home village and fighting a practice battle that steps their state, the Spell Tower's weapon cycle, and the version-47 recording boundary against real version-44, version-45 and version-46 rejections.

`tests/king-combat.test.ts` compares the first 110 King levels to the pinned catalog. `tests/native-hero-village.test.ts` verifies all 30 additional hero upgrades. The Air Sweeper, Bomb Tower, Cannon, Archer Tower, Hidden Tesla, Dark Elixir Storage, Skeleton Trap, Seeking Air Mine, Army Camp, Wall, trap and army-facility suites each derive their expectations from the same reference.

[The tier browser checks](../tests/browser/townhall-tiers.spec.ts) cover all nineteen
progression cards, late-family shop gates and the original Spell Tower weapon cycle.
[The current Spell Tower checks](../tests/browser/spell-tower-mode-preview.spec.ts) cover all
four home spells, their portraits and Move previews on desktop and phone. See
[QA](QA.md) and [release verification](RELEASE-VERIFICATION.md) for browser, production,
offline and device checks.
