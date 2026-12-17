# Decorations

The Home Village Shop now has the client's **Decorations** tab. Decorations are purely ornamental: they never fight, produce, need a builder or take build time, and they stay home when the village goes to battle.

## Source

`python3 scripts/import-native-decorations.py "$APK"` reads the 19.32.20 decoration rules from `logic/decos_logic.scindex` and the names from `localization/texts.csv`. The bindings from the earlier `decos.csv` select the base from `sc/buildings.sc` and the body from `sc/decos.sc`. The importer verifies both exports and records input hashes in `reference/decorations/catalog.json`. Add `--check` to reproduce the catalog and portraits.

It imports the twelve decorations the Shop sells for resources, the rows the [wiki's Home Village decorations page](https://clashofclans.fandom.com/wiki/Decorations/Home_Village) (revision 625323, read through the MediaWiki API on October 6, 2026) lists as permanently available. Price, limit, level and footprint come from the client rows (`BuildResource`, `BuildCost`, `MaxCount`, `RequiredExpLevel`, `Width`) and match the wiki's table:

| Decoration                                     | Price          | Limit  | Experience level |
| ---------------------------------------------- | -------------- | ------ | ---------------- |
| Torch                                          | 500 Elixir     | 4      | 1                |
| White Flag                                     | 5,000 Elixir   | 1      | 5                |
| Cornflower Bed, Sunflower Bed                  | 2,500 Elixir   | 4 each | 8                |
| Weather Vane                                   | 10,000 Elixir  | 1      | 10               |
| Rally Flag, Point Flag                         | 15,000 Elixir  | 1 each | 12               |
| Ancient Skull                                  | 500,000 Gold   | 1      | 30               |
| Statue of P.E.K.K.A                            | 1,000,000 Gold | 1      | 75               |
| Pirate Flag, Mighty Statue, Mighty Hero Statue | 500 Gems       | 1 each | 1                |

All twelve are 2×2. The tab's name, the Stash button and its confirmation ("Stash Decoration?" / "<item> will be moved to the Shop and can be placed again at no cost.") are the client's own strings (`TID_SHOP_CATEGORY_DECOS`, `TID_BUTTON_STORE_DECO`, `TID_POPUP_STORE_DECORATION`, `TID_POPUP_TEXT_STORE_DECORATION`).

## Fancy Shop

Build → Fancy sells the Crafted Statue and Builder Bust for 500 Sparky Stones each. Both need a clear 2 × 2 space. Each village can own one of each, including any in storage. Picking up a statue reserves no stones. Placing it successfully pays the cost. Moving it or placing it again from storage is free.

Finishing a Crafted Defense module earns 8 stones and a Supercharge earns 10. Older saves receive credit once for upgrades recorded in their achievement counts, before offline jobs finish. The [package notes](../reference/shop/README.md#fancy-shop) cover the data and artwork.

### Charge Effect

Choose **Add Charge Effect** in the Fancy Shop, then tap a highlighted object or pick it from the list. You can also start from the object's own menu. Any placed decoration or obstacle made movable with a Shovel qualifies unless the obstacle is being cleared. Confirming spends 100 stones once for that copy. Show Effect and Hide Effect are free. The effect is cosmetic and stays in the Home Village.

Moving or stashing a decoration preserves its effect and visibility. Stored copies with a purchased effect return first, in the order they were stashed. The saved flags supplement the existing counts, so older villages require no conversion. The web game chose this ordering because the original stash order could not be verified.

## Exclusions

Left out: event, pass and purchase rewards (`NotInShop`), the national flags (removed from the game on June 27, 2022), the League-Medal statues (no Clan War Leagues here) and the free Town Hall 17 Eagle Monument (its art uses masks the compositor does not draw).

## Rules

- **Buying.** A tile shows owned/limit, counting placed and stashed decorations together; one below its experience level shows the level it needs. Tapping it picks the decoration up; the tap that places it pays.
- **Placement.** Anywhere on the map that is clear of buildings, obstacles and other decorations, including the two-tile edge outside the building area, which (as the wiki says) only obstacles and decorations may use. Buildings, edit-mode drags and wall-row moves cannot be put on a decoration.
- **Move and Stash.** The village action row offers Move and Stash. Stash opens a confirmation dialog tied to the selected decoration. Changing the selection or replacing the object invalidates the decision. A stashed decoration returns to the Shop, where its tile reads "n in Shop" and places it again at no cost, even below its level or without the resources to buy another.
- **Layouts.** Restoring a saved layout, undo and redo place buildings where the layout says; any decoration under them is stashed and the toast says so.
- **Obstacles.** Regrowing trees and the Gem Box keep their one-tile buffer from decorations, as from buildings.
- **Saves.** `decorations` (id, kind, tile) and `stashedDecorations` (count by kind) are saved with the village. A save is rejected if a kind is unknown, a decoration leaves the map or overlaps a building, obstacle or another decoration, a stash count is not a positive integer, or a kind is owned past its limit. Only current-grid saves may hold decorations.

## Art

Each portrait draws the row's `ExportNameBase` (plinth, flagpole foot or patch of ground) under its `ExportName` at frame 0, at the native buildings' 1.2 scale. The client's ground pieces (`statue_base`, `deco_flowerbox1_base`, …) centre about 40 source pixels below the export's origin, so that point stands on the footprint's centre (`DECORATION_GROUND`). A placed kind's portrait loads at boot; a kind bought later loads when it first draws. The placement ghost turns red over occupied ground and the footprint shows under it, as for buildings.

The Torch flame, waving White and Pirate Flags and turning Weather Vane now use the client's native nested timelines. `python3 scripts/import-native-decoration-timelines.py "$APK"` exports their original base/body graphs and cropped texture pages from the same pinned inputs; `--report` measures without writing and `--check` reproduces every generated byte. `reference/decorations/timelines.json` records source hashes, clip lengths and decoded texture hashes. The four packs together use about 0.6 MB of decoded RGBA pixels and 126 KB of PNG texture data before production conversion.

A pack loads only when its kind is placed. Its portrait remains visible while loading or after a failed request; the shared native loader retries with bounded backoff and immediately after an online event. Native artwork uses the same ground registration, scale, depth and moving opacity as the portrait. The transparent portrait retains its selection bounds, including when its image failed but the native pack loaded. Reduced Motion freezes the native timelines at frame 0. Stashing, replacing a decoration's kind or entering battle removes its old native objects; scene shutdown destroys its native views and prevents pending images from registering. Decorations cannot be dragged in edit mode yet; use Move.

## Tests

`tests/decorations.test.ts` checks the Shop rows, the client strings and the portrait sizes; buying, edge placement, overlaps, limits and experience levels; moving and stashing with free re-placement; save validation; the starting obstacles an older save is given kept off its decorations; regrowth around decorations; layouts stashing covered decorations; and wall rows kept off them. `tests/browser/decorations.spec.ts` buys a Torch at phone size, places it on the edge with a tap, waits for its portrait, stashes it through the confirmation, places it again for free and finds it after a reload.

`tests/decoration-timelines.test.ts` checks pinned sources, graph and decoded texture hashes, base/body exports and advancing nested clips. `tests/browser/decoration-animation.spec.ts` checks lazy loading, rendered animation and Reduced Motion, selection and movement, stash/battle cleanup, failed-pack recovery, selection without a portrait and saved-kind replacement. The production smoke test decodes all four packs' converted WebP textures in Chromium and WebKit and repeats that check offline in Chromium.

Related browser checks cover Shop pickup and drag placement, camp capacity, map-edge
footprints, legacy village relocation, rejected overlapping imports, wall movement and
phone controls. Run the relevant checks in Chromium and WebKit using the
[testing guide](QA.md); native wall visibility is covered in [wall movement](WALL-MOVEMENT.md).
