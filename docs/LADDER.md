# Ladder matches

This build runs Ladder matches locally. The opponent pool, trophy offer and match rules live in `src/game/ladder.ts`. Trophies determine the league shown on the result screen. The [daily Star Bonus](TREASURY.md) uses the player's Town Hall level, including on a raid that changes leagues.

## Rules

- **Opponent.** A native Goblin map or Challenge layout (never a fan-made one) whose suggested Town Hall is closest to yours, within one level of the closest match. It carries an invented trophy count up to 100 above or below yours. The pick is seeded by `ladderSeed`, the number of matches started, so the Campaign screen's preview is the match you get, and each match started moves on to a new opponent.
- **Offer.** With `gap = opponent − yours`, a three-star win pays `round(30 + gap / 12)` trophies, clamped to 1–59, and a defeat costs `round(20 − gap / 12)`, clamped to 1–39. One and two stars pay a third and two thirds of the win, rounded. No stars loses the stake. Trophies never drop below zero.
- **Battle.** 30 seconds of scouting and three minutes to attack, as in practice. Campaign loot and campaign stars stay unchanged. A victory pays a separate League Bonus to village storage. Deployed troops are spent as in a campaign attack. After rebuilding the Clan Castle, Ladder stars count toward the daily Star Bonus. A completed bonus pays into the Treasury and ore balance at settlement.
- **Records.** The raid log marks the attack LADDER with its trophy change. Replays and exported replay files carry the match, and validation rejects a ladder match with loot, run as practice or on anything but a native layout.

## Attack footer

The supplied Android package 19.32.21 contains two footers in `sc/map.sc`. The [2026 footer](../reference/hud/attack-footer-19.json) is `attack_menu_2025 → bottom_info_02`. It pairs Edit Army with a five-star strip. The clip records the locked, available, pending, multiplied and multiplied-pending layouts. Run `python3 scripts/import-apk-attack-footer.py "$APK" --check` to compare the graphics, text, placement and source hashes with the package.

The Android launch ended before the menu opened, so the condition that selects this footer is unknown. The web game puts it on Campaign, where local Ladder matches earn stars. It shortens the boost message on narrow screens and reserves a separate touch target for the snack. Tapping the strip opens Castle repair, the reward overview or a ready payout for review. Use opens the Star Bonus Snack in Magic Items. Spending the snack takes a separate tap.

The two reward tips use the package's `2star` and `5star` icons and the `available` and `claimed` frames. The timeline has 30 entrance frames and 20 exit frames at 60 fps. Hover, touch hold and keyboard focus are web triggers. The glow turns once while visible. Battery saver and reduced motion use the still pose. The two-star check follows the saved claim flag, since reaching the threshold during cooldown can leave the pack unpaid.

## Victory bonus

The local Ladder uses the [Unranked row](../reference/hud/snacks-19.json) for the player's Town Hall because it has no ranked enrollment. The package pairs 50% destruction with 80% of the bonus and 70% with 100%. The web game interpolates from zero through those points and caps the rate at 100%. This interpolation and the mapping to local matches are estimates.

A Battle Bake multiplies that payment on the next Ladder attack. The result shows what fit in each storage and what was lost. A defeat spends an active Bake once the attack starts. Scouting, campaign battles, practice and replay playback leave it available. The receipt keeps this payment separate from raid loot so replay files remain compatible.

## Limits

This is not matchmaking. There are no real opponents, defenses against your village, shields, Legend League or ranked seasons.

The Campaign page's local Ladder button shows its displayed trophy offer and
identifies the preview as local rather than matchmaking. The dispatch checks
the reviewed stage, opponent and stake against the deterministic current
preview before starting or advancing the seed. A changed offer is refreshed
without starting a battle. This is authored UI safety behavior for this
project's local mode.
