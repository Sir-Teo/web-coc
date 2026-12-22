# Hero's Journey

The Hero Hall shares its tabs with a horizontal reward gallery. The [package manifest](../reference/hud/journey-19.json) records its slots, artwork and storage warnings. The milestone list comes from the wiki snapshot `reference/official-wiki/heroes-pets/heros-journey.md` (revision 625220). `node scripts/import-heroes-journey.mjs` turns that page into `reference/heroes-journey/catalog.json`, and `--check` confirms the committed catalog still matches it.

## Rules implemented

- **Opening.** From Town Hall 7 with a Hero Hall. The Hero Hall card shows a Journey button, with a badge while a reward is waiting.
- **Progress.** Every hero's level added together. 113 tiers run from 2 to 480.
- **Rewards.** Elixir and Dark Elixir go into storage and any excess is reported as lost. Ore requires a finished Blacksmith. The player reviews the amount kept and lost before claiming excess ore. Magic items go into the item inventory. Skins are recorded but not drawn.
- **Equipment tiers.** They grant the hero's first Epic item not yet owned, from the wiki's fixed order, at the stated level (capped at the item's maximum). If every Epic is already owned, they pay 50 Starry Ore instead.
- **Hero Quests.** Starting a quest tier runs a 14-day quest; one runs at a time.
  - **Counting.** Stars count only from ladder matches, this game's stand-in for multiplayer (see [LADDER.md](LADDER.md)). The named hero must be deployed; for an item quest, that hero must also carry the item. If the Epic isn't owned, the hero's starting item counts instead.
  - **Payout.** 15 stars open three Ore Chests (Shiny, Glowy, Starry) rolled from the normal ranges for your Town Hall (Town Hall 7 uses the Town Hall 8 row). If the Blacksmith cannot receive the entire payout, the original roll is saved for collection on the quest tier.
- **Magic items.** Items obey the client's limits, and a reward that does not fit is sold for its gems; the notice says so. Book of Heroes finishes a hero's or pet's running upgrade, Hero Potions field heroes and pets at their Town Hall maximum, Runes fill storages and Pet Potions speed the Pet House (see [MAGIC-ITEMS.md](MAGIC-ITEMS.md)).

## Mighty Morsel

The [package entry](../reference/hud/morsel-19.json) links `Hero Honey` in
`consumables.csv` to the Mighty Morsel. Each boosts heroes, assigned pets
and equipped items to their Town Hall caps for three battles. Use one
from Journey or Magic Items. Newly earned snacks activate automatically
after 24 hours. Older saves lack acquisition times and retain manual use.

The web game queues simultaneous expirations and spends one battle when
a started campaign or ladder raid settles. Scouting, practice, fixed armies
and replay playback cost nothing. The setup records boosted levels before
the battle, so an activation during a raid applies to the next raid.
Permanent levels and Journey points stay unchanged.

## Not implemented

- The seven-day auto-claim and auto-sell of unclaimed rewards: rewards here wait indefinitely.
- Resuming a failed quest for gems: the wiki gives no price, so an expired quest simply ends.
- The accelerated Ore Chest ranges: the wiki doesn't say who qualifies. The table is imported but not used.


## Journey presentation audit

See [iteration 24](history/UI-PAGE-ITERATIONS.md#24--heros-journey) for the all-tier audit.
The overview distinguishes reached milestones from taken rewards, previews the
actual payout after storage and inventory caps, and shows the next Epic or
Starry Ore fallback. The active quest uses the model's qualifying equipment
(including the starting-item fallback), current hero lineup, countdown and
preparation routes.
