# Treasury

The Clan Castle's **Treasury** is where the Star Bonus is banked, as in the original ("Clan War and Star Bonus loot is greatly protected inside the Treasury"). Open it from the Clan Castle's card (the Treasury button); the button shows a red badge once a resource has filled.

## Source

The [league catalog](../reference/leagues/catalog.json) covers Town Halls 1–18. The [Home Village expansion](../reference/full-client/home-19.json) supplies Town Hall 19. Run `python3 scripts/import-apk-treasury.py "$APK" --check` to verify all 19 capacities and Star Bonus boost durations against the supplied package. The check reads `TreasuryWarGold`, `TreasuryWarElixir` and `TreasuryWarDarkElixir` from `logic/townhall_levels.csv`. These base capacities exclude Clan Perks.

| Town Hall | Gold and Elixir | Dark Elixir |
| --------- | --------------- | ----------- |
| 1         | 50,000          | 0           |
| 2         | 200,000         | 0           |
| 6         | 1,200,000       | 0           |
| 7         | 1,600,000       | 8,000       |
| 10        | 2,800,000       | 14,000      |
| 17        | 5,600,000       | 30,000      |
| 18        | 6,000,000       | 32,000      |
| 19        | 6,400,000       | 34,000      |

The importer also checks `TH_UPGRADE_STAR_BONUS_BOOST_MULTIPLIER` (4) from the globals and each level's `StarBonusBoostHours` (none below Town Hall 4, then 72 hours, 96 from Town Hall 7 and 120 from Town Hall 10).

## Rebuild Clan Castle

Open Rebuild Clan Castle from the locked Star Bonus card or the Shop's purchase button. The castle unlocks at Town Hall 3 and costs 10,000 Elixir. Confirm the location on the map to spend the Elixir. The existing drag gesture in the Shop still goes straight to placement. The web village lets players choose the location because it has no fixed ruined castle.

The [repair screen](../reference/hud/castle-repair-19.json) in the supplied APK explicitly links rebuilding and the daily bonus. The web game counts regular battles and Ladder matches as multiplayer attacks. While the castle is unavailable, the game keeps existing stars and deadlines, blocks claims and credits no new stars. That handling of old saves is a web compatibility decision.

## Town Hall Overview

Open the blue information button beside Star Bonus in Achievements or the Treasury to see the two milestones and current rewards. The link at the bottom compares base rewards across playable levels. The white frame marks the current Town Hall. Gold and Elixir each pay the amount beside the paired icon. Dark Elixir begins at level 7 and ores at level 8. The collection preview includes any active boost and the storage limits at payout.

## Rules

- **Banking.** With a Clan Castle built, collecting the Star Bonus puts its Gold, Elixir and Dark Elixir in the Treasury, up to its room. As the wiki describes for a full Treasury, whatever does not fit is lost. Ore still goes to the Blacksmith. A missing or unfinished Clan Castle locks the bonus. A completed castle remains available during upgrades.
- **Payout.** An eligible ladder result that completes a Star Bonus automatically banks its rewards during settlement, following [Supercell’s Star Bonus description](https://support.supercell.com/clash-of-clans/en/articles/about-multiplayer-and-trophies-3.html). Campaign and practice results leave daily stars unchanged. The Star Bonus card can claim previously saved stars after the castle unlocks. The [19.32.20 Star Bonus table](../reference/leagues/star-bonus-19.json) determines resource and ore rewards by Town Hall level. Trophy changes leave the payout unchanged. After the first payout, the next bonus becomes available after 24 hours. The timer for later bonuses starts at availability. A bonus left available for 24 hours unlocks one immediate follow-up on payout. The village uses its existing `readyAt` field, and a zero deadline still means the first cycle has yet to start. [Supercell's Star Bonus timing](https://supercell.com/en/games/clashofclans/blog/news/how-often-can-you-get-a-star-bonus) describes this cadence.
- **Collecting.** Collect moves every resource at once. What a full storage cannot take stays in the Treasury, as the wiki states. Collected resources count toward "Resources collected", and collected Gold counts toward Clan War Wealth (see [ACHIEVEMENTS.md](ACHIEVEMENTS.md)).
- **Size.** The Treasury follows the Town Hall alone. Clan Perks raise it in the original, but this village has no clan.
- **Town Hall boost.** Finishing a Town Hall upgrade to level 4 or higher multiplies the Star Bonus by four for that level's hours, counted from when the upgrade finished. The boost covers resources and ore, as the wiki says. The Star Bonus card shows the boost and the time it has left, and the reward it shows includes it. Its live preview shows stars, cooldown, carried-over stars, and the gross, fitting and lost amount of each reward at the actual destination (Treasury and ore balance). Manual collection checks the displayed cycle and reward terms before consuming stars and presents a receipt; automatic ladder banking uses the same deposit calculation. The whole-unit calculation leaves fractional free room below one unit unused. The explicit preview check and receipt are authored interface behavior, not a documented native-client rule. A later upgrade's boost never shortens one already running.
- **Saves.** `treasury` holds the three amounts, which must be whole and not negative. `starBonus.boostUntil` holds when the boost ends.

Not included: Clan War, Clan War League and Clan Games deposits, Clan Perk sizes, and the 3% an attacker steals from the Treasury, because nobody attacks this village.

## Snack packs

Two stars award a Battle Bake. Five stars award a second pack alongside the Treasury deposit. Both draws follow the [pack tables](../reference/hud/snacks-19.json). The web game removes locked and full choices before weighting the rest. A saved flag records the small pack until the five-star payout. If a player banks stars during cooldown, the next eligible Battle or Ladder result or manual collection checks for the missing pack.

Magic Items shows the time before automatic use. Builder Bite doubles construction speed for one hour. Study Soup gives four times the normal speed for Laboratory and Pet House work for one hour. Power Pancakes boost troop and spell levels for three battles. Mighty Morsel uses its existing hero, pet and equipment rules. A Star Bonus Snack ends the cooldown or queues an extra cycle. Battle Bakes affect the [Battle and Ladder victory bonus](LADDER.md). Clan Castle Slice and Loot Cart Lolly keep their uses queued because the local game lacks clan reinforcements and defensive Loot Carts.

## Interface

The chest uses two independent clips from the supplied package's
`treasury_resources_content`. At 60 frames per second the light behind the chest
loops after 194 frames and the four glints after 193. The importer registers the
two shared masks against the cropped chest and generates [CSS keyframes](../src/ui/treasury-motion.css).
CSS interpolates the sampled transforms and opacity. The glints use additive
blending. Reduced motion keeps the still chest. No simulation tick drives the light.

The package marks a 400 × 122 area for the resource meters without specifying
their runtime appearance in this clip. The web layout uses the Treasury fills
from the resource bubble in `sc/hud.sc` alongside the village resource icons.
It keeps a 44px touch target for each breakdown. The art and all three resource
rows stay mounted when the storage quote changes.

The Treasury shows the actual bank and village storage capacity separately,
including the full transfer quote and the amount that will stay banked. The
same whole-unit calculation drives Collect; a fractional remainder of free
storage cannot consume part of a banked unit. The receipt reports the actual
completed transfer. The next Star Bonus estimate distinguishes the amount
accepted into the bank from deposit overflow, and the live boost/availability
and storage links lead to Achievements and the Buildings directory. See the
[page-level Treasury audit](history/UI-PAGE-ITERATIONS.md#30--treasury) for tested
Town Hall, facility, legacy and collection states.

## Tests

`tests/treasury.test.ts` checks:

- the Town Hall sizes against the wiki table;
- that a bonus is banked up to the room and the rest is lost;
- collecting everything at once, with leftovers kept;
- the Clan War Wealth and "Resources collected" counts;
- the castle requirement;
- the boost's hours and multiplier, including its expiry;
- save validation.

`tests/browser/treasury.spec.ts` runs at 390 × 844 and 1440 × 960. It collects a boosted bonus into the Treasury, opens it from the Clan Castle card, checks the full-Treasury badge, the rows and the touch-sized Collect button, and collects into the storages.
