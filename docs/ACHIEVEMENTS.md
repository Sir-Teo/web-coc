# Achievements

The profile's achievement list now holds the client's own Home Village achievements in place of this build's eight invented quests. The [native catalog](../reference/achievements/README.md) gives each its tiers, targets, gems and XP. Claiming a finished tier pays both and fills one of its stars; tiers are claimed in order, once each. The Awards button beside the campaign map counts the currently claimable next tiers (plus eligible Starter Pass rewards), and claimable tiers sort to the top of the list. The profile shows the total claimed tiers and completed achievements, each next tier's exact target, progress, gem and XP rewards, and its completed state. Each claim is tied to the displayed tier, and its receipt and focus follow that card if it changes position in the list. The separate Campaign stars and Goblin map stars statistics distinguish all stages from the achievement-specific Goblin map.

## What counts

36 of the 51 achievements can be earned in this offline village.

| Action          | Achievements                                                         | Counted from                                                                                                                                                                                                                                                                                                                  |
| --------------- | -------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Building level  | Bigger & Better, Bigger Coffers, Empire Builder                      | The highest finished Town Hall, Gold Storage or Clan Castle.                                                                                                                                                                                                                                                                  |
| Unit unlock     | Discover New Troops                                                  | Whether the Archer, Wall Breaker or Dragon is unlocked.                                                                                                                                                                                                                                                                       |
| Campaign stars  | Get those Goblins!, Get those other Goblins!, Get even more Goblins! | Stars on the 90 Goblin map villages; Challenges and fan-made villages are not the Campaign Map.                                                                                                                                                                                                                               |
| Campaign bosses | Dragon Slayer, Ungrateful Child                                      | Defeating the Golden Dragon or M.O.M.M.A garrison in a Goblin village.                                                                                                                                                                                                                                                        |
| Loot            | Gold Grab, Elixir Escapade, Heroic Heist                             | Loot taken in campaign raids and ladder matches, before storage limits; practice takes none.                                                                                                                                                                                                                                  |
| Trophies        | Sweet Victory!                                                       | The most trophies held.                                                                                                                                                                                                                                                                                                       |
| Multiplayer     | Conqueror and the 17 destroy achievements                            | Ladder matches, this build's stand-in for multiplayer: wins with at least one star, and destroyed buildings by kind. A level in the row asks for the weaponized form (Town Hall 12+, Builder's Hut 2+). A Town Hall 17+ also counts toward Anti-Artillery, because its weapon is the Inferno Artillery the achievement names. |
| Village work    | Nice and Tidy, Supercharger, Crafting Connoisseur, Superb Work       | Obstacles cleared, supercharges finished, Crafted Defense module upgrades finished and super troop boosts started.                                                                                                                                                                                                            |
| Treasury        | Clan War Wealth                                                      | Gold collected from the Clan Castle's [Treasury](TREASURY.md). Its tiers read "Collect … Gold from the Clan Castle", and the wiki notes it counts Treasury collections; here the Treasury holds Star Bonus loot rather than war bonuses.                                                                                      |

Event counts start when this version first runs; nothing earlier was recorded. Levels, unlocks, Goblin stars and trophies are read from the village, so they count in full at once. A new village holds 1,248 trophies, so the first two Sweet Victory tiers are ready immediately.

The other 15 need systems this village does not have: donations, Clan Wars and War Leagues, Clan Games, Season Challenges, defending against real attackers, the 2025 ranked leagues and account binding. The list says so in one line rather than showing goals nobody can reach.

## In the village

When a tier becomes ready, the village briefly displays the achievement name
and earned stars. Opening an existing save skips previously earned notices.
Reduced motion keeps the banner still. Only the Claim Reward button pays
the XP and gems. The receipt stays with its row when the list reorders.

The profile uses the [Android profile row and notification artwork](../reference/achievements/README.md#supplied-android-display-records).
The two boss objectives omit numeric counters. Completed objectives with
a record show its current value. Sweet Victory keeps the highest trophy count
from before and after each Ladder match, including the first loss on a save
that has no recorded peak.

`tests/browser/achievement-profile.spec.ts` exercises obstacle completion,
notice timing, claims, counter visibility and the largest loot progress values.

## Saves

`achievements` holds per-achievement event counts and claimed tiers, keyed by achievement id. Validation rejects unknown ids, negative or non-integer counts and claims beyond an achievement's tiers. Older saves keep their `claimedQuests` list, which still validates but no longer pays or shows anything.

Verified October 5, 2026: `tests/achievements.test.ts` covers the catalog, in-order claiming and its save round trip, Sweet Victory, obstacle, loot and ladder counting, weaponized and merged matches, and save validation. `tests/browser/achievements.spec.ts` claims a tier from the Awards button at desktop and phone widths.

The [Achievements and Star Bonus page audit](history/UI-PAGE-ITERATIONS.md#33--achievements--star-bonus)
exercises all 36 supported achievements and 104 reward tiers, the 15 unavailable
entries' explanation, the profile and its navigation. The authored interface
adds section jumps and explicit claim feedback without changing the retained
catalog's costs or rewards.

## Star Bonus preview

The profile uses the claim button and settled star poses from
`starbonus_window_05`. The [importer](../scripts/import-apk-star-bonus.py)
measures the four gaps between stars to reveal only complete stars at each
step. The two-star check follows the saved small pack award. It stays off
when stars accumulate during cooldown and the pack has yet to drop.

The compact payout table and two-column landscape layout are web adaptations.
They show reward, available room used and overflow together. If the displayed
deposit changes before collection, a warning stays beside the refreshed
amounts until the player collects or leaves the profile.

The Town Hall Overview shows the base rewards for levels 1 through 19.
Its selected card uses both light layers from `item_townhall_starbonus`.
The importer compresses their vertical edges to fit the source transforms
and blends them into the panel before adding the rim. The card widens
slightly on short screens to keep the amounts legible.

Swipe, scroll the wheel or use the arrow keys to browse. Home and End
jump to the first and last tiers. Keyboard focus follows the browsed card
while the white rim stays on the village's Town Hall.
