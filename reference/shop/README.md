# Build and Shop in the supplied Android package

The supplied 19.32.21 APK reports content version 19.32.20 in its fingerprint. [The manifest](v19.json) records the display and atlas hashes, the exported controls in source coordinates and the bounds and checksum of each PNG. To verify a matching local package, use the dependencies in [the Python requirements](../../scripts/native_art/requirements.txt).

```sh
python3 scripts/import-apk-shop.py "/path/to/Clash of Clans 19.32.21.apk" --check
```

Omit `--check` to regenerate the assets. The importer reads individual attachments and decodes three texture sheets. Only the selected static images ship to the browser. A new package may change the timeline slots or mesh geometry. Inspect those changes before updating the selected layers.

| Evidence in `sc/shop.sc` | Web use |
| --- | --- |
| `iphone5_shop2` | The top row uses the selected and inactive Home frames and the close face. The title scenery switches between buildings, decorations and treasure. |
| `shop2_item` | A 240 × 328 crop contains the frame, highlight and price recess. The title and info control sit above the artwork. The price has its currency on the right. |
| `shop2_item_info` | A matching back face shows the building description. |
| `shop2_item_merge` | A 496 × 328 crop holds the two input portraits on the left and the merged building on the right. The clock, price and count sit along the bottom. The top-right info control and the price both open the same merge review. |
| `shop2_bottom_bar` | The landscape wallet uses the existing live village balances and shortcuts along the bottom. |

The importer also writes [card geometry](../../src/ui/shop-geometry.css) for standard and Charge Effect offers. Each face uses its own info button coordinates and description bounds. The standard price sits 47.1 source units above the bottom of the 328-unit frame. On the web, the full price row remains tappable and controls have a minimum size of 44 CSS pixels. Opening a description hides purchase and placement controls, brings the card into view and closes the previous description. Escape returns focus to the offer. Short displays reserve space for the close button and allow the description to scroll.

The exports establish the artwork and local coordinates. The installed client stopped during startup, so runtime screen selection, gesture behavior and final spacing remain unverified. The horizontal browser strip, category mapping, improvement shortcuts and narrow-screen adjustments are web adaptations. Browser tests check both swiping and lifting a project for placement. The [catalog](../../src/ui/build-catalog.ts) supplies purchase eligibility and the [renderer](../../src/ui/shop-cards.ts) presents it.

## Construction and upgrades

The [construction profile](construction-19.json) stores the price and duration in seconds of each supported destination level. The import checks the package fingerprint for `buildings.csv`, `traps.csv`, `globals.csv`, `townhall_levels.csv`, `mini_levels.csv` and `weapons.csv`. It also records SHA-256 hashes for these files. To compare the profile with the package, run

```sh
python3 scripts/import-apk-construction.py "/path/to/Clash of Clans 19.32.21.apk" --check
```

The construction importer uses the [Home Village manifest](../full-client/home-19.json) to extend the historical level lists. Check the new portraits, scene graphs and stats before regenerating the construction profile.

```sh
python3 scripts/import-apk-townhall19.py "/path/to/Clash of Clans 19.32.21.apk" --check
```

To view the Town Hall 19 source artwork, placement changes and upgrade quotes together, run

```sh
python3 scripts/audit-apk-townhall.py "/path/to/Clash of Clans 19.32.21.apk" --tier 19
```

The [tier report generator](../../scripts/audit-apk-townhall.py) saves a self-contained page to `output/menu-evidence/townhall-19-source.html`. The report compares each new level or first placement with the web catalog and can hide entries whose price, duration and slot count match. Expand a card to compare selected numeric fields from consecutive package rows. The shaded cells show changes. Range and radius use tiles and the stat label tooltip identifies the source field. These figures describe the package independently of the web catalog check. The report samples a single pose for each building and trap from the package. Dynamic resource fills and combat animation are outside the report. The generated images stay out of the production build.

Expand **Package requirements** on the Hero Hall, Laboratory or Squad Barracks card to see which hero, troop, squad and spell levels reference that building level. The report verifies the hero, character, spell, squad and special ability tables against the supplied fingerprint. These are package requirements only. They do not change the web research roster or count toward construction coverage.

Omit `--check` from the construction import to update the profile. The importer reads six tables directly from the ZIP and lists extra levels that need separate progression, artwork, save and combat support. The older progression table identifies supported families and level counts. The importer verifies their raw level gates against the package before calculating effective unlocks.

- The importer records changes to existing building hitpoints in `hpChanges`. Air Defense level 16 has 2,050 HP in this package. Restoring a village preserves its damage fraction. Saved battle snapshots keep their recorded health.
- Each Town Hall weapon links to one free row. The exporter compares its combat fields with the archived rows and records the unique matching level for practice snapshots. The unlinked `Townhall18` weapon does not grant a weapon to a Guardian Hall.
- Entry zero supplies the first construction price and time. A building at level N uses entry N for its next upgrade. A timer already in a save retains its deadline.
- Builder’s Huts use the worker gem sequence for placement and gold for upgrades.
- Merge requirements apply only on the row that specifies them. Upgrading to Town Hall 17 consumes an Eagle Artillery. Upgrading again to 18 does not consume another.
- The browser displays a merge quote in currency filters. Only directly placeable items appear under Ready.

## Availability and saved villages

The importer combines the first placement slot in `townhall_levels.csv` with each building or trap level requirement. The later tier wins. This matters for the Clan Castle, traps and the Crafting Station. The package first grants the station a slot at Town Hall 19. Existing stations still work at earlier tiers. Older villages keep extra buildings and their stored resources. New placement uses the current limits.

The [guided opening](../../docs/CAMPAIGN-RULES.md#opening-missions) starts at Town Hall 1. Skipping before any village changes loads a Town Hall 2 layout with one producer and one storage of each basic resource. The package supplies the opening balances and limits.

The construction importer checks the wallet tables against all 19 Town Hall levels, 20 Gold Storage levels, 20 Elixir Storage levels and 14 Dark Elixir Storage levels. It also verifies that Gold and Elixir share the same storage curve. The wallet, collection controls and open details use one capacity snapshot per refresh. Collection takes a fresh reading when tapped.

The `production` arrays hold units per 100 hours, reservoir capacity and the floating collection icon threshold. The building panel can still collect a whole unit below the icon threshold. See the [indicator assets](../hud/README.md).

The simulation counts 360,000,000 subunits per resource unit, one for each millisecond in 100 hours. Each elapsed millisecond adds the integer rate from the table, including applicable boosts. Saves retain the existing fractional resource format. The [production tests](../../tests/collector-production.test.ts) compare one-hour updates with one-second and uneven ticks at all 48 levels. A level-one mine yields exactly 200 Gold per hour, with 199 available one millisecond before the hour.

Only buildings linked to a recipe by `MiniLevels` offer a new supercharge. In this package they are Monolith, Inferno Tower, Mortar, Bomb Tower, Firespitter, Revenge Tower and Super Wizard Tower. The quoted costs and times are the base values. The package alone does not establish which temporary discounts are active. Saved jobs and completed charges on older buildings retain their effects for compatibility.

## Fancy Shop

The [Sparky Stone manifest](sparky-stones-19.json) records the input hashes and the two available statue records. Verify both importers against the same package.

```sh
python3 scripts/import-apk-sparky-stones.py "/path/to/Clash of Clans 19.32.21.apk" --check
python3 scripts/import-apk-shop.py "/path/to/Clash of Clans 19.32.21.apk" --check
```

- The decoration importer checks the field order in `logic/decos_logic.scindex` against Torch and White Flag. It excludes Flame Spinner Deco and Crusher Mortar Deco because each has a zero ownership limit. The statue portraits use the first frame in `sc/decos.sc`.
- The shop importer reads `shop2_icon_sapphire` and the sapphire frames of the price icon and heading in `sc/shop.sc`. The heading includes the earning explanation. The regular balance icon comes from `sc/ui.sc`. Putting the balance beside the category tabs and using the regular decoration cards are web layout choices.
- The two rewards come from `CRAFTED_DEFENSE_UPGRADE_REWARD` and `SUPERCHARGE_UPGRADE_REWARD`. The web model interprets `MAX_PRESTIGE_RESOURCE_AMOUNT` as a 5,000-stone ceiling despite the resource's uncapped storage flag. This interpretation and the final spacing still need live verification.
- Save migration uses only recorded achievement counts for prior upgrades. A present balance, including zero, always takes precedence.


### Charge Effect

The APK's `MINI_LEVEL_DECOS_COST` sets the price at 100 Sparky Stones. The copy in `TID_SUPERCHARGE_DECOS_INFO` specifies eligible targets and the ability to hide an effect after purchase. The price, confirmation, visibility labels and messages for empty villages come from [the manifest](sparky-stones-19.json).

The [shop importer](../../scripts/import-apk-shop.py) records the three preview slots from `shop_item_deco_vfx_prestige` and the reverse side from `shop_item_deco_vfx_prestige_info`. Both sides use the same 506 × 329 crop. The web preview fills the three slots with a Torch, Builder Bust and Sunflower Bed. The [building menu importer](../../scripts/import-apk-building-menu.py) renders both action buttons using child 23198 at the positions in `sc/ui.sc`. The web confirmation reuses the small decision dialog.

The glow uses `minilevel_3x3_idle_max` from `sc/buildings.sc`. This is a visual choice. The package does not establish the running client's exact decoration effect or scale. The importer packs alternate frames of the original 60-frame timeline into one 504 × 340 image. The village requests the sheet on demand, shares it between objects, and advances the 30 frames at 12 fps. Reduced motion displays the first frame.
