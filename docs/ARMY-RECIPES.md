# Army recipes (Cookbook)

From Home, open Army and select **Cookbook**, the third tab after **My Army** and **Saved Recipes**. It lists ready-made recipes for this village’s Town Hall. **Use** prepares the selected army after any required confirmation. The detailed army editor also offers Cookbook beside Quick armies. The wiki's [Version History/2025](https://clashofclans.fandom.com/wiki/Version_History/2025) page (revision 624584, read through the MediaWiki API on October 6, 2026) describes the Cookbook this way:

- "Starter Armies: Simple Army Recipe suggestions catered to your current Town Hall level."
- "Featured/ Creator Armies: Time-limited Army Recipe suggestions based on an on-going Event or hand-crafted by a Creator."
- "Featured and Creator Army Recipes will start appearing at Town Hall 10."

Cookbook unlocks at Town Hall 4. Through Town Hall 3 its tab stays locked in My Army, Saved Recipes and the detailed army editor. Featured and Creator recipes start at Town Hall 10. The TH4–9 starter compositions are still missing from the pinned catalog. [Supercell’s June 2025 release notes](https://supercell.com/en/games/clashofclans/blog/release-notes/welcome-to-lets-get-crafty-update/)

## Source

The client ships the Featured and Creator recipes in `logic/cookbook_armies.csv`. There are 37 rows, for Town Halls 10 to 17:

- **Hot Hog Summer** (by Hog Rider) and **Army of the Month** (by Dragon Rider), one per Town Hall;
- **Miner-a-rama!** and **Wicked Witches**, one per Town Hall;
- Sir Moose's and CorruptYT's creator armies: **Furnace Quake**, **Rooted Yetis**, **Root Titans**, **Root Valks** and **Mass Dragons**.

Each row's `ArmyCode` is the code a shared army link carries:

- `h` lists heroes. Each is `<hero>[m<mode>][p<pet>][e<item>_<item>]`, indexed by record order in `heroes.csv`, `pets.csv` and `character_items.csv`.
- `u` lists troops and siege machines; `s` lists spells.
- `i` and `d` list the Clan Castle's troops and spells.

A troop or spell entry is `<count>x<id>`. The id is the record's `GlobalID` less its table's base: 4000000 for `characters.csv`, 26000000 for `spells.csv`. As a check, Hot Hog Summer at Town Hall 10 reads `u16x11-16x12-8x6`: 16 Hog Riders, 16 Valkyries and 8 Wizards, the 240 spaces of a Town Hall 10 army.

`python3 scripts/import-native-army-recipes.py` decodes every row into client names in `reference/army-recipes/catalog.json`; `--check` verifies the catalog reproduces. The catalog also carries the Cookbook's own strings:

| Use                                     | String                                                                                                | Client ID                                  |
| --------------------------------------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| Tab name                                | "Cookbook"                                                                                            | `TID_TRAINING_TAB_TITLE_COMMUNITY_PRESETS` |
| Subtitle                                | "Here you can view and use pre-made recipe suggestions tailor-made for your Town Hall level."         | `TID_INFO_TOOLTIP_COMMUNITY_RECIPES`       |
| Creator line                            | "by <creator>"                                                                                        | `TID_CREATOR_ARMY_NAME`                    |
| Note on heroes the village cannot match | "Unavailable Heroes, Pets, or Equipment will be swapped or removed to make this Recipe battle-ready." | `TID_POPUP_CONFIRM_AUTOFIX_RECIPE_TEXT`    |
| Message after Use                       | "Recipe <army> set as active army!"                                                                   | `TID_ARMY_PRESET_LOADED`                   |
| Refusal                                 | "You cannot train this army"                                                                          | `TID_COPY_ARMY_CANNOT_TRAIN`               |
| Save button                             | "Save"                                                                                                | `TID_BUTTON_COOKBOOK_RECIPE_SAVE`          |

`src/game/army-recipes.ts` maps the names to this game's troops, spells, heroes, items and pets.

## Using a recipe

A recipe works like a Quick army, through the same rules:

- Its troops, siege machines and spells replace the army, but only if the whole army can be trained here. That means enough troop and spell housing, unlocked troops and spells, and an active boost for any Super Troop.
- If the village cannot train the recipe, its Use button is disabled. Tap the warning beside it for the reason. The detailed editor also spells out the reason under the recipe.
- Heroes, items and pets go where the village has them. When substitutions or omissions are needed, **Use army** opens a confirmation listing the changes before the active army is replaced. Cancel returns to the same recipe. The pinned `TID_POPUP_CONFIRM_AUTOFIX_RECIPE_TEXT` supplies the warning. The web dialog's layout and button labels are local choices. When a requested item is unowned, the web loadout retains a compatible equipped item if one is free and names it in the preview. The pinned warning describes substitutions or removal. The original item priority is unverified.

Each card shows:

- the recipe's housing and its composition;
- its heroes with their items and pets;
- a **Watch guide** link to the creator's video, when the row has one.

## Saving a recipe

Tap **Save** to copy the displayed recipe into the first empty Saved Recipes slot. The slot keeps its name, army, spells, heroes, equipment, pets and requested Clan Castle units. Only **Use** changes the active army.

When all three slots are full, Save opens Saved Recipes and identifies the incoming recipe. Tap **Save Army** on the slot to replace. **Undo** restores that slot. The detailed editor keeps its three numbered overwrite buttons.

## Hero loadouts in Saved Recipes

Open a saved slot and tap **Edit**. Tap the hero portrait to change the hero, the pet strip to assign a pet, or an equipment slot to choose an item. The Pet House adds the pet selector. The player can move an assigned pet between heroes, swap a pair of equipment items, change the lineup order and remove a hero. A horizontal swipe or the arrows reveal more choices. Tap outside the popup or press Escape to return to the draft.

Tap the blue **Info** button on a hero, pet or equipment choice to inspect it. The sword tab shows level-specific stats. The text tab shows the English description. Locked pets and equipment can be inspected. Close or Escape returns to the same choice and horizontal scroll position, including any edits you already made in this draft. [Info screen captures](CORE-SCREEN-CHECKLIST.md#inspecting-a-hero-pet-or-equipment-choice)

**Save** stores edits in the chosen slot. **Use** equips those choices for the next raid. If you remove heroes or equipment, the remaining choices keep their order. You can save, reload or share a recipe with no heroes, or a hero with no equipment. Recipes from earlier saves with no specified heroes retain the village’s existing lineup when used. [Source geometry and recorded deployment](CORE-SCREEN-CHECKLIST.md#editing-recipe-heroes-pets-and-equipment)

## Choices

- **Which recipes appear.** In the original a server calendar picks which rows are live (`EnabledByCalendar`). This game has no server, so the Cookbook shows every row whose Town Hall range includes the village's.
- **Starter Armies.** Town Halls 4 to 9 have names in `texts.csv` (`TID_STARTERARMY_*`) but no rows, because their armies come from the server. Below Town Hall 10 the Cookbook says when its recipes begin.
- **Clan Castle.** Using a Cookbook recipe sets the request in My Army, limited by the receiving Castle’s three housing pools. Tap the Castle strip to add or remove a unit, set the donation level preference and confirm. When editing a saved recipe, Save writes the confirmed selection to that slot. Sharing preserves the request. The live donation service and self-reinforcement purchases remain open.
- **Warden mode.** Some source codes include a numeric mode. The importer records that value. Its mapping to ground or air in these Cookbook records still needs confirmation.
- **Mass Dragons.** The client's Town Hall 11 row carries the same code as Root Titans (Town Hall 16), so a Town Hall 11 village cannot train it. It stays as the client has it.

The Home Cookbook scales its rows to the occupied-slot proportions in the 18.400.21 client. Each unit strip scrolls horizontally and the recipe list scrolls vertically. The detailed editor uses 44 px phone controls. [Landscape and portrait measurements](CORE-SCREEN-CHECKLIST.md#saved-recipes-and-cookbook)

## Tests

`tests/army-recipes.test.ts` checks:

- that all 37 rows decode, and that the Town Hall ranges and client strings are right;
- Hot Hog Summer's army, spells, heroes and Clan Castle against its code;
- the pets on Town Hall 14's heroes;
- Use, which replaces the army and names the missing heroes;
- refusal for lack of housing and for another Town Hall's recipe.
- saving into the first empty slot, refusal when every slot is full, saving over a chosen slot, and undo. The saved state validates, and the army loads later from its slot.

`tests/browser/army-recipes.spec.ts`, at phone size with touch:

- opens the Cookbook from Quick armies;
- checks Town Hall 10's four recipes and the creator line, the note, the guide link and the 44-pixel targets;
- uses Hot Hog Summer and checks the army and the message;
- saves three recipes, checks the 44-pixel "Save over" buttons once the slots are full, and saves over slot 2;
- returns to the Quick armies tab and finds the saved recipes and the undo button;
- checks the message shown below Town Hall 10.

The Home Cookbook test also opens the three-tab Army screen, inspects the strips, uses or cancels a substitution, saves over a selected slot, restores it and opens the capacity warning on a compact screen.

Quick armies can also [share current or saved compositions as local links](ARMY-SHARING.md).
Opening a link offers a preview before applying the receiving village’s housing,
unlock and hero rules. Outgoing shares use a separate local format. The Army link field also accepts
original-game links and source codes through the [pinned code adapter](../reference/army-codes/README.md).
