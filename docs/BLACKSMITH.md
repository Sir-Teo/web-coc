# Blacksmith and King equipment

Numeric audit: September 12, 2026 UTC; native client 18.400.21. This work implements the Blacksmith through its original level 10 and the Barbarian Puppet, Rage Vial and Earthquake Boots through equipment level 18, all read from the pinned [equipment reference](../reference/equipment/README.md) rather than transcribed. Every value it produces for the nine levels and four ability tiers this game already shipped reproduces the previous constants exactly, so nothing existing changed. See [TOWNHALL-TIERS.md](TOWNHALL-TIERS.md).

## Blacksmith level 11

The supplied package adds a level at Town Hall 18. Four level 19 Elixir Storages hold 26 million and the Town Hall holds another 5 million. Together they cover the 31 million Elixir upgrade. Construction takes 15 days and 12 hours. Hitpoints rise from 1,600 to 1,700 and all three ore capacities stay the same. The scene uses `blacksmith_lvl6` from `sc/buildings.sc`. A replay containing level 11 requires version 324 or later.

Run `scripts/import-apk-townhall19.py` before `scripts/import-apk-construction.py` to refresh the building and its quote. Both accept the APK path and `--check`.

## Equipment menu in the supplied Android package

The 19.32.21 APK reports content version 19.32.20. To repeat the static inspection from the repository root, use Python 3.11 in a virtual environment with the dependencies in [requirements.txt](../scripts/native_art/requirements.txt).

```sh
python3 scripts/inspect-apk-equipment.py "/path/to/Clash of Clans 19.32.21.apk" --panels output/menu-evidence/apk-native > equipment-layout.json
python3 scripts/import-apk-blacksmith.py "/path/to/Clash of Clans 19.32.21.apk" --check
```

The [inspector](../scripts/inspect-apk-equipment.py) reads the first frame of each inventory export in the embedded `sc/ui.sc`. The SHA-256 of that file is `173525eb0fa6110dfc4d8917ec533e21d2b5b3c276e20d07c108862799daefe4`. The package includes three layouts. The unnumbered version has four counters, `_02` has four hero positions, and `_03` has six. Both numbered versions have a pair of slots per hero and three ore counters.

Open `output/menu-evidence/apk-native/index.html` locally to inspect all three exports. Toggle **Show authored field bounds** to display the title, inventory and drag hint at their original coordinates. The optional `--panels` directory contains the viewer, three PNGs and `panels.json` with the source hashes, crop rectangles, control coordinates and excluded instance paths. These are static renders of frame zero. The numbered panels include the three-counter branch and omit the overlapping one- and two-counter alternatives. The renderer leaves text fields, dynamic gear slots and warnings empty. The purple placeholders are in the source. A device capture is still needed to establish the selected layout, populated icons and runtime scaling.

The web panel uses the six-hero version as a guide. Its title is centered, its inventory area measures 1,274 × 200 authoring units, and its item icon measures 106 × 107. Level badges sit at lower left and equipment or upgrade indicators at upper right. The popup's three background grids are 5965 (outer window), 7540 (inventory panel) and 17811 (recessed item tray). The hero backdrop is shape 15570 inside `hero_window` (17894). The close control uses layer 7963 inside clip 17561, byte-identical to the inventory button. The three ore counters share grid 4070. On the web, the extra building and gem summary is separate from these counters. The web layout resizes the grids independently to accommodate the detail view. The localized drag hint supports dragging equipment into slots. The web panel also provides buttons and keyboard navigation. Its split view, narrow-screen paging and purchase confirmation are web layout choices. Static exports alone cannot establish which layout the running game selects.

The Blacksmith importer also writes [card and socket geometry](../src/ui/blacksmith-geometry.css). It measures the integer PNG crops, applies the parent transform for the tier fill and level badge, and expresses each overlay relative to that fill. The icon in `gear_selection_item` occupies 106 × 107 units. In `slot1` and `slot2` the icon field extends outside the fill. Those socket frames have no level badge. The web buttons retain the level in their accessible names and tooltips. The catalog keeps the visible level.

Of 64 equipment records, 45 omit the deprecated flag or set it to false. Matching the allowed hero and icon export identifies all 42 records from the earlier client, including the internal name change from Piercing Arrow to Giant Arrow. Blizzard Axe, Cosmic Portal and Shield Brooch occur only in the newer table. Their presence does not establish availability in-game. The Blacksmith lists all 45 items. Shield Brooch and Portal Pendant (Cosmic Portal) follow the web Epic purchase rules. The unowned Legendary item is available for preview.

The report compares 918 levels after applying the same inheritance rules as `nativeLevels`. Ore types, costs and required Blacksmith levels agree. Frozen Arrow differs in DPS at levels 21–27. Frost Charm (Frost Flake) differs in DPS at levels 1–27. Fire Heart differs in HP and DPS at levels 1–18. Giant Arrow also has a different ability identifier. The inspector follows both versions’ Queen ability links under `comparison.queenArrows`. Giant Arrow references `ArcherQueenGiantArrow` and `QueenGiantArrowProjectile` in the APK. All seven tiers agree with the earlier data on damage, piercing radius, extra range, preferred building and bonus percentage. Frozen Arrow and the three Monolith Arrow variants use `ProjectileVisOverride` and `csv/skin_projectile_vis.csv`. Across all five references, 98 common metadata fields agree with the shipped projectile graphs. That comparison covers shared fields only. It cannot verify frame timing, texels or the native targeting algorithm.

### Royal Champion’s Shield Brooch

The [equipment data](../reference/equipment/shield-brooch-19.json) links all 27 item levels to their shield ability and burst spell. Verify the data, icon and shield animation with the supplied package.

```sh
python3 scripts/import-apk-shield-brooch.py "/path/to/Clash of Clans 19.32.21.apk" --check
```

The item is marked claimable and Epic. The web shop uses its usual 1,500 gem price. The item table does not confirm a live price or release date. Its record index is 62. The army link example `h4e62u1x0` follows the older client’s equipment index convention.

Replay version 322 allows the Brooch on the Royal Champion. It absorbs 2,650 to 8,500 damage. After the last hit, a 192 ms delay precedes one burst dealing 1,250 to 4,000 damage within 4.5 to 6 tiles. The web simulation applies other protection first, blocks the entire final hit, keeps protection through the delay, and centers the burst on the Champion when it fires. Recall removes the barrier with the old body. These interactions are implementation choices pending an in-game comparison.

The shield dome comes from three clips in `vfx_character.sc`. They share one mask and two 60-frame opacity tracks at 30 fps. The web renderer changes color at thirds of the remaining charge and positions the mask over the Champion. Those thresholds and placement are estimates. Reduced motion keeps the color changes and freezes the pulse. The deployment card shows protection separately from health.

### Minion Prince’s Portal Pendant

The item rows link to `logic/special_abilities.csv` through `MainAbilities` and `MainAbilityLevels`. The [Portal Pendant profile](../reference/equipment/portal-pendant-19.json) retains the item name Cosmic Portal for saves. The army link `h6e61u1x0` infers index 61 from row order. The web shop applies the 1,500 gem Epic price. The live price and availability are unconfirmed.

`python3 scripts/import-apk-portal-pendant.py "/path/to/Clash of Clans 19.32.21.apk" --check` verifies the item, icon and portal ring.

Portal Pendant links 27 item levels to ten `MPCosmicPortal` tiers. The localized description sends the Minion Prince and nearby allies back to the deployment bar. Recall housing ranges from 160 to 400, healing from 22% to 35%, and the speed boost lasts 3.5 to 8 seconds. The ability table gives a 500 ms activation delay.

The battle clock drives the 30-frame ring at 24 fps. The renderer reuses 15 poses from `vfx_chr_mp_cosmicportal_portalring_01` in `sc/vfx_character.sc`. The ring follows the Prince until recall, then stays at the departure point even if he immediately redeploys. Reduced motion holds a single pose. The ground scale and additive lighting are web approximations.

Version 323 replays allow the Pendant. The web simulation protects the Prince during buildup, then samples nearby units at his current position. He gets priority and counts against capacity. The rest follow Recall Spell housing and pet rules. Healing uses each unit’s maximum HP and caps at full health. Time in the deployment bar does not consume Haste. Speed 56 uses the Haste Spell scale of eight units per tile per second. These choices need a live comparison.

### Barbarian King's Blizzard Axe

Run `python3 scripts/import-apk-blizzard-axe.py "/path/to/Clash of Clans 19.32.21.apk" --check` to verify the [axe profile](../reference/equipment/blizzard-axe-19.json) and artwork. The icon's `idle` label starts on frame 72. The card uses the `tier3` fill in `gear_selection_item` without its animated shimmer. Saved army cards use the separate `tier3` shape 5289 from clip 22341. The item is marked Legendary and claimable. The package gives no confirmed unlock route or price. The web game makes no offer. Owned copies in saved villages can be upgraded and equipped. The table index is 63, which the web army code reader uses for the King.

Blizzard Axe links 33 item levels to twelve `BarbarianKingBlizzardAxe` tiers. It allows three activations, blocks use while active and starts a two-second cooldown on deactivation. The active window lasts 4.5 to 6 seconds. The linked `Blizzard Axe Aura` spell includes a pull, a 200 ms hit interval, separate inner and outer damage and slow values, and immunity for walls.

Version 328 recordings permit the axe. The web game applies the King's heal and paired equipment only on the first activation. The heal row specifies one activation. Each swing casts an aura following the King, with the first pulse 400 ms later. The 22–30 pulses may outlast the activation window by 100–200 ms. The web game preserves the full pulse count while the owner is alive and deployed. It interpolates damage and slowing linearly between the inner three tiles and the outer radius, measures distance to a building's footprint and uses its Tornado Trap calculation to pull mobile defenders. These are simulation choices. The tables do not establish the exact falloff, collisions or interactions with other abilities.

The storm uses `Surface`, `WindA` and `WindB` from `sc/vfx_character.sc`. Each has a 16-frame child at 24 fps. The aura row names `ps_chr_bk_blizzardAxe_loop` and sets `DeployEffect2Delay` to 250 ms. The web renderer shares one sheet, selects frames using battle time, and holds the first frame for reduced motion. Layer placement, alpha and projection are web choices. Native particle composition and sound are unverified.

## Playing equipment demonstrations

The play button next to the selected item's name opens a read-only demonstration in the information panel. Owned items use the inspected level. Unowned items use level 1. A pending payment disables playback. Returning restores the item and focus, and previews stay out of the raid log.

Run `python3 scripts/import-apk-equipment-info.py "/path/to/Clash of Clans 19.32.21.apk" --check` to verify the [panel measurements](../reference/hud/equipment-info-19.json), five image crops and [English equipment text](../reference/equipment/texts-19.json). The importer checks the same display and text hashes as the building information panel. It follows `character_items.csv` to each English title and description. Two descriptions contain variables. The Monolith Arrow deactivates its first two stages at 181 and 251 housing spaces, which gives “more than 180 and 250” in the text. Electro Fangs uses the 20% chain reduction. The importer checks that each value stays constant across levels.

The `info_screen_new` export in `sc/ui.sc` contains `info_area_small`. That panel groups `info_video`, `video_border` and `herogear_resources`. Its video child scales height by 0.810546875. In the 901 × 586 frame, the resulting `video_field` runs from (416.45, 86.13) to (882.45, 393.33). The three tier labels and backgrounds come from `gear_rarity`. The web app reuses the frame, portrait background and close control from the same export.

The Android client exited during native library loading on the test emulator. The package establishes the geometry and available controls. The choice of this panel during playback, the item portrait and description arrangement, ore ordering, portrait reflow and playback controls are web decisions pending a live comparison. The simulation uses one canvas. Its camera frames the buildings, deployment positions and scripted defenders inside the measured opening. The replay clock, seeking, speed and restart controls remain available without the raid score overlay.

`python3 scripts/import-apk-unit-previews.py "/path/to/Clash of Clans 19.32.21.apk" --equipment --check` compares the [51 equipment scenarios](../reference/hud/equipment-previews-19.json) against `logic/character_items.csv` and `csv/preview_scenarios.csv`. The importer keeps the building positions, modes and offsets, actor positions and times, camera fields, item names and activation markers. A blank marker and a literal −1 are both preserved. Neither schedules an ability. Each positive marker becomes an event at that millisecond on the preview clock.

| Item | Levels that begin a new scenario |
| --- | --- |
| Monolith Arrow | 1, 15 |
| Dark Crown | 1, 6 |
| Portal Pendant | 1, 13, 19 |
| Shield Brooch | 1, 13 |
| Blizzard Axe | 1, 7 |

The Prince's second deployment is at (18, 24) at 4,990, 5,070 or 4,740 ms respectively. The preview reuses the recalled hero. The 45 items cover 1,005 levels.

Both axe scenarios place the King at (22, 17) at 100 ms, with ability inputs at 3,000 and 13,000 ms. The identical placement is emitted once. Two defending Giants appear at 100 ms. Levels 1–6 deploy four attacking Wizards at 6,000 ms. From level 7, a defending Wizard and Valkyrie join the Giants at 100 ms. The Giants and Wizard use the regular troop tables and walk sheets. The web demo uses the supported level 7 defensive Valkyrie. None of these preview troops require a Clan Castle.

The APK does not specify absolute hero or defense levels in these scenarios. The web player reuses the unit preview level curve, applies building offsets within supported levels and uses the listed item on its own. It frames the whole field with the source scale as a ceiling and allows 15 seconds after the last marker. This is web simulation of the recorded inputs. Native camera offsets, default gear behavior and automatic restart still need a running client for comparison.

### Deployment charge indicators

The equipment inspector reports `chargeControls` from `sc/ui.sc` and the two logic tables. In `hero_slot`, the `hero_ability_charges` clip has 72 frames. The three charge sequences start at frames 0, 24 and 48 and finish at frames 23, 47 and 71. The separate `gear_deployment_slot` contains `bars_charges → ability_charges` with four frames labeled `charge_01`, `charge_02`, `charge_03` and `no_charge` in that order.

Of the abilities linked from the 45 current items, two have explicit `MaxActivations` values above one. Blizzard Axe has a limit of three. Snake Bracelet's damage-triggered ability ranges from 11 to 54 across ability levels. These are activation limits. Neither table specifies which charge indicator the running client displays for each item.

The web tray uses `gear_deployment_slot` for player-triggered equipment with more than one activation. This selects Blizzard Axe and excludes Snake Bracelet. The web layout places the slot beside the King and keeps both inside the same button. This placement and the choice to show remaining uses are web decisions pending a live client comparison. The meter follows the combat counter through the storm and cooldown. It reaches zero on the third use. The Hero Hall describes the duration at the equipped level and the one-time activation of paired gear.

Run `python3 scripts/import-apk-deployment.py "/path/to/Clash of Clans 19.32.21.apk" --check` to verify the [slot geometry](../src/ui/deployment-gear.css), Legendary background and the four-frame meter. Each frame keeps the same base, transformed fill and separators. The importer orders the source frames as 3, 0, 1, 2 to index the sheet by remaining uses. It omits the additive gleam and uses the existing hero level badge. The [touch tests](../tests/browser/hero-deployment.spec.ts) exercise the same hit area in one and two rows.

## Equipment balance and replay compatibility

The [equipment profile](../reference/equipment/profile-19.json) contains the selected columns of the supplied package’s item and ability tables and their source hashes. Replay version 305 uses the same profile as the shop, Blacksmith and Hero Hall. Recordings through version 304 keep the original 18.400.21 equipment rules.

| Equipment | Changes in new battles |
| --- | --- |
| Frozen Arrow | Slow ranges from 30% to 70%. The level 27 damage bonus reaches 175 DPS. |
| Frost Flake | Normal attacks gain 18 to 84 DPS. The active ability continues to use the existing projectile count and freeze duration. |
| Fire Heart | The HP bonus ranges from 830 to 5,150. The passive DPS bonus is gone. Regeneration reaches 140 HP per second. |
| Rocket Backpack | The dash starts 150 ms after activation. A step crossing that boundary moves the Duke only for the time remaining after the delay. |

The inspector also reports the preview and stat fields in `sc/hero_gear.sc`. Ten shared items provide explicit stat ordering. The Blacksmith puts those values first and retains the other useful details beneath them. Green and gold bars compare the current value and next upgrade to the item's maximum for increasing numeric attributes.

The [Blacksmith art manifest](../reference/hud/blacksmith-19.json) traces the blue Equip and green Upgrade controls to grids 84 and 88 in `sc/hero_gear.sc`. Cancel uses grid 85. The stat backgrounds use 96 and 102 and the icon well uses 98. The web panel uses frame zero of the changed background. Later frames carry a separate additive glint. The `stat_icon` field has bounds but no assigned texture. The web mapping selects named `info_icon_*` exports shared with unit details and uses the generic troop ability symbol for unmatched attributes. The play button and its position are web controls.

To compare the generated profile byte for byte, run the following from the project root.

```sh
python3 scripts/inspect-apk-equipment.py "/path/to/Clash of Clans 19.32.21.apk" --profile | cmp - reference/equipment/profile-19.json
```

## Missing ore prices in 19.32.20

The equipment profile also records the SHA-256 of `assets/logic/globals.csv` and five values from its `NumberValue` column. The earlier client’s prices below are historical.

| Ore | APK field | Quantity | Gems |
| --- | --- | ---: | ---: |
| Shiny | `COMMON_ORE_DIAMOND_COST_1` | 1 | 1 |
| Shiny | `COMMON_ORE_DIAMOND_COST_10` | 10 | 5 |
| Shiny | `COMMON_ORE_DIAMOND_COST_100` | 100 | 50 |
| Glowy | `RARE_ORE_DIAMOND_COST` | 1 | 3 |
| Starry | `EPIC_ORE_DIAMOND_COST` | 1 | 20 |

The web app applies its existing [resource price curve](../src/game/gem-costs.ts) to Shiny shortfalls, extending the final segment above 100. The table does not establish native rounding or extrapolation. Glowy and Starry use their individual rates. The review, live updates and final debit use one quote. For a Shield Brooch upgrade from level 8 with 1,790 Shiny, 99 Glowy and 9 Starry, the shortfall is exactly 10, 1 and 1. The listed prices sum to 28 gems. A confirmation ceiling of 27 leaves balances and equipment untouched.

## Primary references

Supercell's [equipment introduction](https://supercell.com/en/games/clashofclans/blog/news/introducing-hero-equipment/) establishes two equipment slots, instant ore upgrades and using gems to cover missing ore. Its original building costs are outdated. The current [support article](https://support.supercell.com/clash-of-clans/en/articles/hero-equipment-ore-5.html) confirms the TH8 unlock and that ore obtained before building a Blacksmith is retained.

Native numeric files are from the immutable Supercell client bundle `7f04bdfdc4124b1f49308423bb8f4aa8b137aae3`:

| File | SHA-256 of downloaded signed file | Fields used |
| --- | --- | --- |
| [buildings.csv](https://game-assets.clashofclans.com/7f04bdfdc4124b1f49308423bb8f4aa8b137aae3/logic/buildings.csv) | `9aed5fed876e2914a22fa7fed688a651c691ab06170d60e2bda8dc9262fbccb1` | Blacksmith footprint, price, time, hitpoints, ore capacities |
| [character_items.csv](https://game-assets.clashofclans.com/7f04bdfdc4124b1f49308423bb8f4aa8b137aae3/logic/character_items.csv) | `66e644c62331a026aec3795980d9a37af95e2120d67dfbad380c729f3645ebad` | Equipment passive stats, recovery, upgrade costs, ability levels, gates |
| [special_abilities.csv](https://game-assets.clashofclans.com/7f04bdfdc4124b1f49308423bb8f4aa8b137aae3/logic/special_abilities.csv) | `c978dd90ff2335e60d988f3476d78bec72672e8c074344d149096e89951181eb` | King rage, Barbarian summons and their separate boost |
| [spells.csv](https://game-assets.clashofclans.com/7f04bdfdc4124b1f49308423bb8f4aa8b137aae3/logic/spells.csv) | `385159e00327e6a1567cd91f1585b4ed0717d3f4475f0823398243482598289d` | Earthquake Boots Spell |
| [globals.csv](https://game-assets.clashofclans.com/7f04bdfdc4124b1f49308423bb8f4aa8b137aae3/logic/globals.csv) | `16210fc28bfb86d00ea04d581a99fe98e128172017b2d4f637b8848c0cf20087` | Common ore gem anchors 1/10/100; Glowy 5; Starry 35 gems each |
| [resources.csv](https://game-assets.clashofclans.com/7f04bdfdc4124b1f49308423bb8f4aa8b137aae3/logic/resources.csv) | `15f321776bb2ae323bef624a7d7f0235d3f5f40420a6a78e1586b33e972a19d0` | Ore identity and native UI hue families |

The signed CSV decoding procedure is recorded in [KING-COMBAT.md](KING-COMBAT.md). Blank cells inherit within a named record. Equipment costs on a current row buy the **next** level; Blacksmith requirements describe the current row. Equipment levels 1–9 require Blacksmith 1; level 10 requires Blacksmith 3 (TH10). Equipment levels 1–9 need only Blacksmith 1; the source gates 10, 13 and 16 behind Blacksmith 3, 5 and 7. Each forge level also stores more ore, from 10,000 Shiny / 1,000 Glowy / 200 Starry at level 1 to 50,000 / 5,000 / 1,000 at level 10. An upgrade past what the built forge allows is refused, naming the level it needs. Ability tiers run to seven: the Puppet's summons rise 8 / 16 / 20 / 30 / 36 / 40 / 44 with a +100 to +220% boost, the Vial reaches +155% damage and 4.8 tiles/s, and the Boots reach 8% of a building's maximum health and 2% of a ground defender's per pulse. These three items never charge Starry Ore at any level. See [TOWNHALL-TIERS.md](TOWNHALL-TIERS.md).

Blacksmith 1 occupies 3×3 tiles, costs 600,000 Elixir, takes 12 hours, has 700 HP, and holds 10,000 Shiny / 1,000 Glowy / 200 Starry Ore. One is available at TH8.

## Data and upgrade rules

All three common items share destination prices: 120; 240 + 20 Glowy; 400; 600; 840 + 100 Glowy; 1,120; 1,440; 1,800 + 200 Glowy, for levels 2–9. The unnamed component is Shiny Ore. Starry Ore is retained for future Epic equipment and is never charged for these items.

Puppet passive HP is 309 / 385 / 467 / 564 / 649 / 734 / 836 / 940 / 1,045; recovery is 110 / 165 / 220 / 275 / 330 / 385 / 440 / 495 / 572. Vial passive DPS is 17 / 22 / 27 / 32 / 37 / 42 / 48 / 54 / 60; recovery is 150 / 225 / 300 / 375 / 450 / 525 / 600 / 675 / 780. Boots HP is 209 / 244 / 278 / 313 / 348 / 383 / 418 / 452 / 522, DPS 13 / 15 / 17 / 19 / 21 / 23 / 26 / 28 / 32, and adds no recovery.

Ability tiers change at levels 1, 3, 6 and 9. Puppet summons 8 / 16 / 20 / 30 Barbarians in batches of at most five, 0.5 seconds apart. Their independent 20-second boost gives +100/120/140/160% damage and +1.2/1.6/2/2.4 tiles/s. Vial gives +120/130/135/140% damage and +2.25/2.8/3.2/3.6 tiles/s for 10 seconds. No attack-speed boost applies.

Boots has an eight-tile radius, five pulses 400ms apart, each dealing 2/4/6/6.8% of maximum building HP and 1/1.2/1.4/1.4% of maximum ground-defender HP. `DestroyWalls=TRUE`; no storage immunity is set. The initial delay uses charging 300ms + hit 400ms = 700ms. That addition is an implementation interpretation of the published fields, not a frame measurement from the native engine. Air defenders and traps are excluded. Broader spell-engine sequencing and the one-millisecond ability's wall-damage modifier remain native verification gaps.

The initial ore acquisition path is the native missing-ore gem purchase within an upgrade, using existing earned local gems. There are no invented campaign ore rewards. Star Bonuses, Clan Wars, Trader offers, Hero Journey and special events still need their own systems before normal ore rewards can be earned here.

## Save, combat and UI integration

Optional `equipment` and `ores` fields extend save version 4 without moving village footprints or changing legacy progress. Missing equipment means the original level-one Puppet/Vial pair. Since the hero roster, `gear` is the one record of every hero's items, the King's included: loading a save folds any `equipment` record into it once (keeping the higher level of each item, and the loadout battles already used) and drops it, so the King's panels, upgrades and battles cannot disagree. `equipKing` and `upgradeEquipment` remain as the classic names for the King's native equip and upgrade. Save imports validate all three integer levels, exactly two distinct known item keys, integer ore balances within the supported caps, and a completed Blacksmith for non-default loadouts/upgrades. Ore may be stored before the building exists. A building under construction does not unlock the forge.

Equipment upgrades are instant and can run while all builders are busy. They charge stored ore first. Only a confirmed gem shortfall can be purchased; each transaction checks the expected item level, confirmed gem ceiling, current balance and current building. A repeated or stale confirmation cannot pay for an unintended second level. Swapping an item already in the other slot exchanges the two positions; duplicates are impossible. Neither upgrade nor equip actions mutate an active battle.

Combat version 24 snapshots all three item levels and both equipped keys. Replay imports require that snapshot, and portable exports copy only known combat fields. Old result records remain readable, but previous-version playback expires. Home upgrades, reload, replay seeking and practice do not alter the snapshot or spend more ore. Puppet waves and their boosts use its own level, and removing the Vial removes its passive DPS/recovery and King rage while preserving Puppet boosts. Earthquake pulses originate at the activation position and continue there if the King moves or dies while the attack remains active. Hidden Teslas are immune until revealed; traps and air defenders are excluded. Ground defenders born after a scheduled pulse do not take damage from that past pulse.

The Blacksmith is available through its building action and through either equipped item in the Hero Hall; it opens on each hero's native loadout (the separate classic King tab is retired). The UI has the three ore balances/caps, two equipped slots, the selected hero's equipment, current/next attribute values, instant upgrade costs and the exact gem shortfall. Locked and unaffordable states explain their requirement. Starry Ore is stored but not spent on Common gear. Narrow screens stack the wallet content, slot row and upgrade action; short landscape screens retain a scrolling modal.

## Artwork and remaining fidelity

The building uses the [original generated artwork](../art/source/blacksmith-v1/README.md). Verify its alpha and registration with `node scripts/blacksmith-assets.mjs --check`. The equipment catalog supplies the item images. The [Blacksmith importer](../scripts/import-apk-blacksmith.py) reads the three ore exports named in `logic/resources.csv` and the socket, counter and inventory artwork from `sc/ui.sc`. The [manifest](../reference/hud/blacksmith-19.json) records their source clips, placements and hashes. The level and maximum-level badge fills match the existing deployment images byte for byte.

Earthquake graphics are local battle-clock fractures and a fading ring, with reduced-motion support and cleanup on exit. They are not native particle/ground-deformation assets. Exact first-pulse native sequencing, percentage rounding, one-millisecond wall-damage modifiers, native targeting and overkill ordering remain open. Live item availability, ore rewards and physical-device performance still need verification.


## Full roster UI audit

The [Blacksmith iteration](history/UI-PAGE-ITERATIONS.md#22--hero-equipment--blacksmith)
checks all 45 equipment items. Player-facing attributes are projected from the
linked level's ability and spell rows, and the UI distinguishes the forge cap
from the item maximum. The inline ore review retains the quoted item, level
and approved ceiling, displays the actual current missing ore cost, and
blocks increased or stale quotes before the existing model transaction.
