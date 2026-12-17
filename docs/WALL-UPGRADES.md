# Wall rows and bulk upgrades

Wall selection now supports connected straight rows and groups of same-level walls. Every selected footprint is highlighted in the village; the anchored card shows the count, level range, eligible upgrade count and total resource cost. Controls work with pointer and touch input.

## Reference behavior

- Supercell's [February 10, 2025 update](https://supercell.com/en/games/clashofclans/blog/news/get-geared-up-for-the-latest-update--3/) added selection of multiple same-level walls, with increments of one or ten and a resource/availability limit. The local controls provide +1, +10, −1 and −10. Adding walls is limited by matching pieces and the selection budget; removing pieces retains the anchor.
- The [Home Village wall reference](https://clashofclans.fandom.com/wiki/Wall/Home_Village?page=3) describes instant wall construction and upgrades, the free-builder requirement for resource purchases, and upgrading the eligible pieces in a selected row. A row here follows one grid axis, stops at gaps and never turns around corners. At an intersection, Other row switches direction. Same-level additions prefer nearby walls, with ID as a stable tie-breaker; that ordering is a local interaction choice.
- [Supercell’s June 26, 2022 announcement](https://supercell.com/en/games/clashofclans/blog/news/home-village-changes-2/) unlocks elixir Wall upgrades at TH5. The modern Wall table starts elixir at destination level 5, so each selected piece must already be at least level 4. This supersedes the wiki’s stale row-upgrade prose. Mixed rows containing a lower-level wall offer gold until that wall reaches level 4.
- Supercell's [August 30, 2026 update](https://supercell.com/en/games/clashofclans/blog/release-notes/august-update-3/) specifically removes the free-builder requirement for **Wall Rings**. It does not make ordinary gold/elixir upgrades builder-free. The [Wall Ring action](MAGIC-ITEMS.md) follows that exception and works with every builder occupied.

- [Supercell's March 2025 update](https://supercell.com/en/games/clashofclans/blog/release-notes/welcome-to-clash-anytime-update/) sets the Wall Upgrader's selection budget using the greater of eligible storage capacity and Wall Ring inventory. Gold and Elixir purchases still require the actual balance. A player can confirm the existing gem shortfall purchase if the batch fits in storage. Rings can fund a same-level selection and pay the full ring price for a batch, including eligible pieces of a connected row. Each wall's charge is rounded separately.

Sources checked September 11, 2026; the community wall pages were available through indexed excerpts. Current prices and health read [the native Wall rows](../src/game/wall-stats.ts), with count limits in [the tier catalog](TOWNHALL-TIERS.md); new placement is free. The initial eight-level audit is preserved in [Wall progression](WALL-PROGRESSION.md). Eight original level sprites are documented in [WALL-ART.md](WALL-ART.md).

## Town Hall 19

The [supplied package](../reference/full-client/home-19.json) sets `AmountCanBeUpgraded`
to 150 for the 350 available pieces. Each level 19 to 20 upgrade costs
10 million gold, 10 million elixir or 10 Wall Rings and raises health to 15,000.
The web game limits same-level selection to the remaining allowance. If a connected
row would exceed the allowance, the whole purchase waits for a smaller selection.
This is a local choice to keep the quoted price and the charged price identical.
Older walls can still reach level 19. Ends, turns and T-junctions use the package's
corner exports. The orientation of each arm follows the artwork in its scene.

## Purchase and selection rules

Both new wall placement and gold/elixir upgrades require one available builder. Wall Ring upgrades require no free builder. All wall actions complete immediately and create no timed builder reservation. Ordinary building construction retains its timed reservation. Older saved wall timers still settle through the existing completion path without charging again.

A bulk purchase validates IDs, duplicate selection, wall type, current levels, Town Hall ceiling, resource eligibility, builder availability and total affordability before spending anything. Capped or unfinished pieces in a row are left unchanged, and the card states how many selected pieces can upgrade. The chosen resource is charged once; every eligible piece gains exactly one level and its upgraded hitpoints. No gems are spent and no new wall timer is created. A batch emits one completion effect and sound rather than overlapping a sound for every piece.

A gem shortfall offer covers the eligible pieces quoted when it opened. If the
Town Hall finishes while the offer is open, newly eligible pieces require a
separate upgrade. Confirmation rechecks the quoted pieces, total cost and
builder availability before spending gems or resources.

Upgraded rows remain selected. Selecting another object, returning home from combat, entering edit mode, opening another activity, or canceling discards the transient selection. Reloading retains upgrades and resource balances but does not persist an active selection. Home wall tools cannot alter a village during a battle.

The card supports narrow phones and short landscape viewports, uses at least 44px targets for its controls, and exposes gold/elixir totals before purchase. It avoids the resource counter stack where the viewport has room and keeps the card inside the viewport. Existing individual-wall Move and Info controls remain available. Connected rows also support an atomic move/rotate preview in normal and edit modes; see [WALL-MOVEMENT.md](WALL-MOVEMENT.md).

## Verification and remaining work

Model tests cover straight rows, gaps and corners, mixed levels, stable same-level grouping, quantity limits, partial affordability rejection, duplicate/missing/non-wall IDs, Town Hall caps, unavailable builders, immediate HP changes, one batch charge/effect, battle guards and save/reload behavior.

Browser tests touch a real wall, select and upgrade its row, reload the purchase, adjust same-level quantities, wait for an available builder, upgrade a mixed row with gold then elixir, verify that Info upgrades only its displayed wall, and inspect every primary control on 320px portrait and 844px landscape phones. Label and cost use separate lines, with checks that both remain within each purchase button. Chromium and WebKit exercise these flows; WebKit CI includes the wall suite.

Remaining wall presentation work includes higher-level artwork and closer native connection geometry. Current price and HP rows are read by [wall-stats.ts](../src/game/wall-stats.ts), Town Hall gates by [the tier catalog](TOWNHALL-TIERS.md), and implemented Ring actions are described in [Magic items](MAGIC-ITEMS.md). Broader village and multiplayer requirements remain tracked separately.

Level 1–8 material artwork and shared placement/preview connections are documented in [WALL-ART.md](WALL-ART.md).
