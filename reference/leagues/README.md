# Town Hall Star Bonus and league tables

The supplied APK reports version 19.32.20. Run
`python scripts/import-apk-star-bonus.py "$APK" --check` to compare the generated
`star-bonus-19.json` and [window assets](../hud/star-bonus-19.json) with the package.

`logic/star_bonus.csv` contains two groups of 19 Town Hall rows. The small
two-star chest has zero resources and ore. The five-star `StarBonusLarge` row
sets the payout for the player's Town Hall. The web construction catalog
enables levels 1–19. The two milestones each draw one snack from a different reward box.

Run `python scripts/import-apk-snacks.py "$APK" --check` to reproduce the
[pack weights, effects, League Bonus table and menu art](../hud/snacks-19.json).
The importer reads `random_reward_boxes`, `random_rewards`, `consumables`,
`league_tiers` and `globals`. Both frames of `starbonus_info_popup_05`
supply the wood, stars, two pack icons and named control positions. The web
panel leaves out the rotating shine, uses the shared Back and Close controls
and displays current amounts over the resource slots. The lower link opens
the Town Hall comparison. See [Ladder](../../docs/LADDER.md) for assumptions
about local victory payouts and [Treasury](../../docs/TREASURY.md) for
availability and collection rules.

The horizontal comparison uses `starbonus_townhall_info_popup` and
`item_townhall_starbonus` from `sc/ui.sc`. Town Hall thumbnails come from
the project's catalog. Two rotated shine overlays are omitted. The info
buttons in the Treasury and Achievements are web navigation choices.

## Historical league table

The game uses the following catalog for trophy bands, Treasury capacities
and boost durations. Its older league-specific rewards are historical data.

Pinned public client 18.400.21, bundle `7f04bdfdc4124b1f49308423bb8f4aa8b137aae3`, downloaded from `https://game-assets.clashofclans.com/`. This reference holds every league's trophy band and the daily Star Bonus it pays, which is the original's ordinary income for hero equipment ore.

- `catalog.json`: 23 leagues from Unranked to Legendary, each with its trophy band and its own gold, elixir, Dark Elixir, Shiny, Glowy and Starry Ore Star Bonus, plus the stars the bonus costs and how long it takes to come back. It also holds the Treasury the bonus is banked in for each of the 18 Town Halls, and the boost a Town Hall upgrade gives the bonus (see [docs/TREASURY.md](../../docs/TREASURY.md)).

| Source                                                                                                                         | SHA-256                                                            |
| ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------ |
| [leagues.csv](https://game-assets.clashofclans.com/7f04bdfdc4124b1f49308423bb8f4aa8b137aae3/logic/leagues.csv)                 | `a057b99d04e1c0c8c7989dfc1f8cd4031b0c9569acea7848153ea876233211af` |
| [globals.csv](https://game-assets.clashofclans.com/7f04bdfdc4124b1f49308423bb8f4aa8b137aae3/logic/globals.csv)                 | `16210fc28bfb86d00ea04d581a99fe98e128172017b2d4f637b8848c0cf20087` |
| [townhall_levels.csv](https://game-assets.clashofclans.com/7f04bdfdc4124b1f49308423bb8f4aa8b137aae3/logic/townhall_levels.csv) | `2d596bcd08433924c3e566f79f380eb2260076f87c5b5dd30c9ab6f2c3f41472` |

## Reading conventions

- `PlacementLimitLow` and `PlacementLimitHigh` are the league's trophy band. The bands are contiguous — each begins one trophy above the last one's end — and the importer requires that, so every trophy count lands in exactly one league. The last band is open-ended.
- `UseStarBonus` marks a league that pays a bonus at all; every one in this table does, though Unranked pays no ore.
- `CommonOreRewardStarBonus`, `RareOreRewardStarBonus` and `EpicOreRewardStarBonus` are Shiny, Glowy and Starry Ore.
- `DemoteLimit` and `PromoteLimit` describe league movement and are not read here: this game has no league promotion, only the band its trophies fall in.
- `globals.csv` supplies `STAR_BONUS_STAR_COUNT` (five) and `STAR_BONUS_COOLDOWN_MINUTES` (1,440). `ALLOW_STARS_OVERFLOW_IN_STAR_BONUS` is TRUE, so stars past the price are kept. It also supplies `TH_UPGRADE_STAR_BONUS_BOOST_MULTIPLIER` (4), and `TREASURY_SIZE_BASED_ON_TH` is TRUE.
- `townhall_levels.csv` supplies the Treasury from `TreasuryWarGold`, `TreasuryWarElixir` and `TreasuryWarDarkElixir`; the plain `Treasury*` columns hold a legacy zero. Its `StarBonusBoostHours` gives how long a Town Hall upgrade's boost lasts. The importer requires every cell to be filled and no Treasury to shrink.

Reproduce with any Python 3.11+ interpreter; this importer needs no third-party packages:

```sh
python3 scripts/import-native-leagues.py --check
```

## Scope

Only the trophy band and Star Bonus are recorded. League icons, war weights, shields, village guard and the placement and bucket machinery are deliberately absent: this game awards trophies from single-player attacks and has no matchmaking to promote or demote against.
