# Local regular and ladder battles

The regular Battle card opens an editable army review and charges the Town Hall’s search fee when the player confirms. A search draws a local opponent from native layouts. A paid Next search chooses a different layout from the current scout whenever the eligible pool has an alternative. The reviewed Town Hall 10 route spends 900 gold per successful search. Each regular battle begins at normal speed. At 120 combat seconds, Fast Forward becomes available and switches between normal and fourfold speed for the rest of that attack. The player can take loot, earn Star Bonus progress, return with the same prepared army and view a replay. The Goblin Map has its own persistent loot and stars. [Battle menu walkthrough and limitations](CORE-SCREEN-CHECKLIST.md#regular-battles-from-my-army)

The Single Player sidebar also offers the project's Trophy Ladder. It uses the following local rules for opponents and trophy offers. [Opponent model](../src/game/ladder.ts)

## Rules

- **Opponent.** A native Goblin map or Challenge layout (never a fan-made one) whose suggested Town Hall is closest to yours, within one level of the closest match. It carries an invented trophy count up to 100 above or below yours. The pick is seeded by `ladderSeed`, the number of matches started, so the Campaign screen's preview is the match you get, and each match started moves on to a new opponent.
- **Offer.** With `gap = opponent − yours`, a three-star win pays `round(30 + gap / 12)` trophies, clamped to 1–59, and a defeat costs `round(20 − gap / 12)`, clamped to 1–39. One and two stars pay a third and two thirds of the win, rounded. No stars loses the stake. Trophies never drop below zero.
- **Battle.** 30 seconds of scouting and three minutes to attack, as in practice. There is no loot, and campaign stars and inventory are untouched. Deployed troops are spent as in a campaign attack. Stars bank toward the Star Bonus.
- **Records.** The raid log marks the attack LADDER with its trophy change. Replays and exported replay files carry the match, and validation rejects a ladder match with loot, run as practice or on anything but a native layout.

## Limits

This is not matchmaking. There are no real opponents, defenses against your village, shields, Legend League or ranked seasons.
