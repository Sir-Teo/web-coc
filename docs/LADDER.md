# Ladder matches

This build runs regular battles and Ladder matches locally. The opponent pool, trophy offer and match rules live in `src/game/ladder.ts`. Trophies determine the league shown on the result screen. The [daily Star Bonus](TREASURY.md) uses the player's Town Hall level, including on a raid that changes leagues.

## Rules

- **Opponent.** A native Goblin map or Challenge layout (never a fan-made one) whose suggested Town Hall is closest to yours, within one level of the closest match. It carries an invented trophy count up to 100 above or below yours. The pick is seeded by `ladderSeed`, the number of matches started, so the Campaign screen's preview is the match you get, and each match started moves on to a new opponent.
- **Offer.** With `gap = opponent − yours`, a three-star win pays `round(30 + gap / 12)` trophies, clamped to 1–59, and a defeat costs `round(20 − gap / 12)`, clamped to 1–39. One and two stars pay a third and two thirds of the win, rounded. No stars loses the stake. Trophies never drop below zero.
- **Battle.** 30 seconds of scouting and three minutes to attack, as in practice. Campaign loot and campaign stars stay unchanged. A victory pays a separate League Bonus to village storage. Deployed troops are spent as in a campaign attack. After rebuilding the Clan Castle, Ladder stars count toward the daily Star Bonus. A completed bonus pays into the Treasury and ore balance at settlement.
- **Records.** The raid log marks the attack LADDER with its trophy change. Replays and exported replay files carry the match, and validation rejects a ladder match with loot, run as practice or on anything but a native layout.

## Opponent selection

The preview ranks villages by Town Hall distance before checking each layout.
Once it finds a playable board, it only needs to check the rest of that distance
and the next one. For a new village this checks six boards out of 101 candidates.
The game sorts eligible indices back into campaign order before applying the
seeded roll. The [ladder tests](../tests/ladder.test.ts) compare the ordered
pool against a full scan at every Town Hall.

## Battle menu

Battle opens Multiplayer. Find a Match starts a regular battle at the displayed gold price. The separate Ladder button shows the local trophy offer. The Battle log button is on the Battle card. Test defense and Siege cargo use the home army. Campaign opens the list of all 156 villages. The Single Player tab opens the Goblin map, where the list button returns to Campaign. During the first-raid guide, Battle opens the list directly.

The [recorded placements and league limits](../reference/hud/battle-modes-19.json) come from the supplied 19.32.21 APK. Run `python3 scripts/import-apk-battle-modes.py "$APK" --check` to reproduce the card graphics and the league sheet, including the Unranked badge referenced by `league_tiers.csv`. The ranked minimum in `globals.csv` is Town Hall 7. The Battle card has a `coin_cost` with a gold icon and amount. The Next button in `sc/ui.sc` also has a cost field and coin. The web game uses the [home village AttackCost column](../reference/hud/battle-controls-19.json) for both controls. Run `python3 scripts/import-apk-battle-controls.py "$APK" --check` to verify the Next geometry, prices, countdowns and insufficient resource message.

The server's charging and refund rules are unverified. Locally, each successful regular search costs the displayed amount once, including Next and retries. Leaving a visited village does not refund it. If a price changes before a tap, or the balance cannot cover it, no new opponent opens. The clock on the current opponent continues. Ladder, campaign and practice searches stay free.

The APK contains wide and regular Battle panels, a narrow locked card, a second lock with a battle counter, and a regular Ranked Battle card. It does not establish the live server conditions for choosing each. The web game pairs the wide card with the narrow lock below Town Hall 7 and uses two regular cards from level 7. The league guide shows the 36 ranked rows, their group sizes and battle limits. Its icons come from `LeagueBannerIconHUD`. The web game shares twelve static first-frame poses, places the level suffix from each short name in its text field and leaves out the animated shimmer. The table layout is local. No sign-up is sent. The card pairing, default page, local shortcuts, trophy line, and responsive sizes are web choices.

## Battle Info

Run `python3 scripts/import-apk-battle-guides.py "$APK" --check` to compare [the window, seven pages and 24 text fields](../reference/hud/battle-guides-19.json) against the package. In `sc/ui.sc`, `battle_mode_info_window` has three-tab and four-tab frames. The three `info_content_battle_*` clips cover Overview, Shield and Revenge. The four `info_content_ranked_*` clips cover Overview, Sign-up, Battle and Results. The Ranked overview places three text fields. A fourth localization string about a video has no matching text field on that page.

The web game groups the clips by their export names. It uses the recorded tab positions, row bounds and illustrations at full size. Narrow windows reflow the text and scroll. The back button, local availability note and link to league sizes are web controls. The Android client did not reach these windows on the emulator, so the live page order, video button behavior and server conditions remain unverified.

The Battle overview explicitly describes Next and rules out losing trophies in regular battles. It does not give a trophy formula for a regular win. The web game keeps the trophy total unchanged for both outcomes. Scouting, Next, retry, the Battle log and exported replays preserve this choice. Both local modes share the opponent pool, deployment costs, victory bonus, challenges and daily stars. Shields and Revenge are online features. They remain unavailable here.

## Regular raid loot

The supplied package identifies all 109 layouts in the local native catalog as Single Player records. Run `python3 scripts/import-apk-battle-loot.py "$APK" --check` to verify the village IDs and all three amounts against `logic/npcs.csv` and the [recorded checksums](../reference/hud/battle-loot-19.json).

The regular Battle uses a fresh copy of the chosen NPC's resources and the existing damage rules for that layout. This is a local gameplay choice. The package cannot tell us what is in another player's storages. Campaign depletion is independent. Trophy Ladder matches continue to carry zero raid loot.

The scout reports the most that fits after paying for the search. Raid loot gets priority over the victory bonus in storage. Surrender quotes and settlement share the same calculation. Replays preserve the entry amounts and storage limits without debiting a second fee. Old recordings with no loot remain valid.

## Attack footer

The supplied Android package 19.32.21 contains two footers in `sc/map.sc`. The [2026 footer](../reference/hud/attack-footer-19.json) is `attack_menu_2025 → bottom_info_02`. It pairs Edit Army with a five-star strip. The clip records the locked, available, pending, multiplied and multiplied-pending layouts. Run `python3 scripts/import-apk-attack-footer.py "$APK" --check` to compare the graphics, text, placement and source hashes with the package.

The Android launch ended before the menu opened, so the condition that selects this footer is unknown. The web game puts it on Multiplayer and the Campaign list. Both regular battles and Ladder matches earn these stars. It shortens the boost message on narrow screens and reserves a separate touch target for the snack. Tapping the strip opens Castle repair, the reward overview or a ready payout for review. Use opens the Star Bonus Snack in Magic Items. Spending the snack takes a separate tap.

The two reward tips use the package's `2star` and `5star` icons and the `available` and `claimed` frames. The timeline has 30 entrance frames and 20 exit frames at 60 fps. Hover, touch hold and keyboard focus are web triggers. The glow turns once while visible. Battery saver and reduced motion use the still pose. The two-star check follows the saved claim flag, since reaching the threshold during cooldown can leave the pack unpaid.

## Victory bonus

The [result screen export](../reference/hud/battle-result-19.json) includes a separate `lootBonus` panel. Frame 226 has a percentage heading and three amount slots. The web game shows credited raid loot and the credited League Bonus side by side on regular wins. Surrender and the receipt identify overflow even when only the bonus exceeds capacity. The Star Bonus has its own Treasury receipt. New Battle Log entries keep a separate League Bonus breakdown in Stats. Older entries omit it because the stored loot alone cannot reconstruct the amount credited. This receipt never pays out again on replay or reload.

The live review shares one capacity read across raid and bonus calculations. Settlement takes a fresh reading in case storage changed. The [ladder tests](../tests/ladder.test.ts) check a partial payout after that change. [Browser checks](../tests/browser/battle-modes.spec.ts) cover confirmation, results, the wallet and the historical breakdown. Panel placement, timing and payout order still need comparison with a running client.

Both local modes use the [Unranked row](../reference/hud/snacks-19.json) for the player's Town Hall because it has no ranked enrollment. The package pairs 50% destruction with 80% of the bonus and 70% with 100%. The web game interpolates from zero through those points and caps the rate at 100%. This interpolation and the mapping to local matches are estimates.

A Battle Bake multiplies that payment on the next regular or Ladder attack. The result shows what fit in each storage and what was lost. A defeat spends an active Bake once the attack starts. Scouting, campaign battles, practice and replay playback leave it available. The receipt keeps this payment separate from raid loot so replay files remain compatible.

## Limits

This is not matchmaking. There are no real opponents, defenses against your village, shields, Legend League or ranked seasons.

The Multiplayer page shows the local trophy offer. The game checks
the reviewed stage, opponent and stake against the deterministic current
preview before starting or advancing the seed. A changed offer is refreshed
without starting a battle. This is authored UI safety behavior for this
project's local mode.
