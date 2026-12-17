# Ladder matches

This build runs Ladder matches locally. The opponent pool, trophy offer and match rules live in `src/game/ladder.ts`. Trophies determine the league shown on the result screen. The [daily Star Bonus](TREASURY.md) uses the player's Town Hall level, including on a raid that changes leagues.

## Rules

- **Opponent.** A native Goblin map or Challenge layout (never a fan-made one) whose suggested Town Hall is closest to yours, within one level of the closest match. It carries an invented trophy count up to 100 above or below yours. The pick is seeded by `ladderSeed`, the number of matches started, so the Campaign screen's preview is the match you get, and each match started moves on to a new opponent.
- **Offer.** With `gap = opponent − yours`, a three-star win pays `round(30 + gap / 12)` trophies, clamped to 1–59, and a defeat costs `round(20 − gap / 12)`, clamped to 1–39. One and two stars pay a third and two thirds of the win, rounded. No stars loses the stake. Trophies never drop below zero.
- **Battle.** 30 seconds of scouting and three minutes to attack, as in practice. Campaign loot and campaign stars stay unchanged. A victory pays a separate League Bonus to village storage. Deployed troops are spent as in a campaign attack. After rebuilding the Clan Castle, Ladder stars count toward the daily Star Bonus. A completed bonus pays into the Treasury and ore balance at settlement.
- **Records.** The raid log marks the attack LADDER with its trophy change. Replays and exported replay files carry the match, and validation rejects a ladder match with loot, run as practice or on anything but a native layout.

## Battle menu

Battle opens Multiplayer. Find a Match starts a free local Ladder match with the trophy offer shown on its face. The Battle log button is on that card. Test defense and Siege cargo use the home army. Campaign opens the list of all 156 villages. The Single Player tab opens the Goblin map, where the list button returns to Campaign. During the first-raid guide, Battle opens the list directly.

The [recorded placements and league limits](../reference/hud/battle-modes-19.json) come from the supplied 19.32.21 APK. Run `python3 scripts/import-apk-battle-modes.py "$APK" --check` to reproduce the ten graphics, including the Unranked badge referenced by `league_tiers.csv`. The ranked minimum in `globals.csv` is Town Hall 7. The Battle info screen shows the mobile `AttackCost` from [townhall_levels.csv](../reference/hud/battle-controls-19.json) for comparison. The local balance stays unchanged when searching.

The APK contains wide and regular Battle panels, a narrow locked card, a second lock with a battle counter, and a regular Ranked Battle card. It does not establish the live server conditions for choosing each. The web game pairs the wide card with the narrow lock below Town Hall 7 and uses two regular cards from level 7. The league guide shows the 36 ranked rows and their group sizes and battle limits. No sign-up is sent. The card pairing, default page, local shortcuts, trophy line, and responsive sizes are web choices.

## Attack footer

The supplied Android package 19.32.21 contains two footers in `sc/map.sc`. The [2026 footer](../reference/hud/attack-footer-19.json) is `attack_menu_2025 → bottom_info_02`. It pairs Edit Army with a five-star strip. The clip records the locked, available, pending, multiplied and multiplied-pending layouts. Run `python3 scripts/import-apk-attack-footer.py "$APK" --check` to compare the graphics, text, placement and source hashes with the package.

The Android launch ended before the menu opened, so the condition that selects this footer is unknown. The web game puts it on Multiplayer and the Campaign list. Only Ladder matches earn these stars. It shortens the boost message on narrow screens and reserves a separate touch target for the snack. Tapping the strip opens Castle repair, the reward overview or a ready payout for review. Use opens the Star Bonus Snack in Magic Items. Spending the snack takes a separate tap.

The two reward tips use the package's `2star` and `5star` icons and the `available` and `claimed` frames. The timeline has 30 entrance frames and 20 exit frames at 60 fps. Hover, touch hold and keyboard focus are web triggers. The glow turns once while visible. Battery saver and reduced motion use the still pose. The two-star check follows the saved claim flag, since reaching the threshold during cooldown can leave the pack unpaid.

## Victory bonus

The local Ladder uses the [Unranked row](../reference/hud/snacks-19.json) for the player's Town Hall because it has no ranked enrollment. The package pairs 50% destruction with 80% of the bonus and 70% with 100%. The web game interpolates from zero through those points and caps the rate at 100%. This interpolation and the mapping to local matches are estimates.

A Battle Bake multiplies that payment on the next Ladder attack. The result shows what fit in each storage and what was lost. A defeat spends an active Bake once the attack starts. Scouting, campaign battles, practice and replay playback leave it available. The receipt keeps this payment separate from raid loot so replay files remain compatible.

## Limits

This is not matchmaking. There are no real opponents, defenses against your village, shields, Legend League or ranked seasons.

The Multiplayer page shows the local trophy offer. The game checks
the reviewed stage, opponent and stake against the deterministic current
preview before starting or advancing the seed. A changed offer is refreshed
without starting a battle. This is authored UI safety behavior for this
project's local mode.
