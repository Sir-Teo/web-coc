# Super Troop boost requirements

Open **Army**, find the troop and tap **Boost** or **Super Potion**.
The review shows the original troop, its Super version and both levels.
Choose **25,000 Dark Elixir** or **one Super Potion** to activate the
boost for 72 hours. Closing the review spends nothing. To try the troop
for free, open its information screen and choose [Try](PRACTICE-MODE.md#super-troop-playground).

If Dark Elixir runs short, the payment button opens a separate gem quote.
When storage cannot hold the missing funds, only a held potion is offered.
The game rechecks your inventory, research and boost slots before payment.

## Requirements

Town Hall 11 opens the first boosts. Some troops need a higher Town Hall
to reach their required Laboratory level. The client stores the minimum
research level as a zero-based `MinOriginalLevel` index. For example, index
7 means research level 8. The [Super Minion](../reference/official-wiki/spells-siege-super/super-minion.md)
and [Rocket Balloon](../reference/official-wiki/spells-siege-super/rocket-balloon.md)
comparisons document this convention.

| Super Troop | Original troop | Required research level | Town Hall |
| --- | --- | ---: | ---: |
| Super Barbarian | Barbarian | 8 | 11 |
| Sneaky Goblin | Goblin | 7 | 11 |
| Super Giant | Giant | 9 | 12 |
| Super Wall Breaker | Wall Breaker | 7 | 11 |
| Super Archer | Archer | 8 | 11 |
| Super Witch | Witch | 5 | 12 |
| Inferno Dragon | Baby Dragon | 6 | 12 |
| Super Valkyrie | Valkyrie | 7 | 12 |
| Super Minion | Minion | 8 | 12 |
| Super Wizard | Wizard | 9 | 12 |
| Ice Hound | Lava Hound | 5 | 12 |
| Rocket Balloon | Balloon | 8 | 12 |
| Super Bowler | Bowler | 4 | 12 |
| Super Dragon | Dragon | 7 | 12 |
| Super Miner | Miner | 7 | 13 |
| Super Hog Rider | Hog Rider | 10 | 13 |
| Super Yeti | Yeti | 3 | 13 |

The shared requirement drives direct activation, Super Potion activation,
training availability, Army button states and labels. Troop Info shows the
boost requirement and describes activation instead of naming a misleading
production-facility level. Rejected activation names the original troop and
exact required level, and spends neither currency nor an item.

Locked Army cards show the first missing requirement. They check
the Town Hall, original troop level, boost and production facility in order. Their tooltips, direct Add/Fill messages and saved-army preparation
errors use the same check. A missing or expired Super Minion boost now says
**Boost to train** instead of asking for a Dark Barracks that already exists.
Clock expiry refreshes the controls while retaining prepared troops. Ordinary
facility requirements continue to name their correct Barracks or Dark Barracks.

The pinned `MAX_ACTIVE_SUPER_LICENCES` is two. The retained Super Troop
reference also describes a separate check on the types in the camps and
queue. If those already contain two different Super Troop types, both
activation methods block a third type until one is used or removed. A player
can still reboost a type already prepared if an active boost slot is free.
Training also checks the two prepared types after a boost expires. Replacing
the army checks the new lineup, so it can swap one type for another.

## Stopping a boost

Choose **Cancel boost** to see how many prepared troops you would lose.
**Cancel** keeps them. **Stop boost** removes them. If the count or boost
deadline changes, open the review again. Cancellation frees the boost slot,
clears that type from the camps and queue, and returns neither Dark Elixir nor
the Super Potion. The cancellation rule appears in [Supercell's June 2023
patch notes](https://supercell.com/en/games/clashofclans/blog/release-notes/patch-notes-june-2023-2/)
and the [retained Super Troop reference](../reference/official-wiki/spells-siege-super/super-troops.md).

Saved boost deadlines and prepared troops remain intact. New training requires
the corrected research level, including when an older boost was activated one
level early. Already prepared troops can still deploy. Combat research levels,
source event tiers, saved data structure and recorded battle rules do not
change; this correction needs no replay-version bump.

## Verification

[Purchase checks](../tests/super-boost.test.ts) compare all 17 prices,
currencies and durations with the [APK manifest](../reference/hud/super-boost-19.json).
[Touch checks](../tests/browser/super-boost.spec.ts) cover five screen sizes,
closing without payment and changes during review.

`tests/super-troop-minimums.test.ts` checks all seventeen independent level
boundaries, currency and potion spending, 72-hour duration, training, unchanged
state after rejection, and deployment of an older prepared troop.
`tests/browser/super-troop-minimums.spec.ts` checks real disabled/enabled Army
buttons, accurate Info requirements, currency and potion activation, and
training on phone and desktop. Existing magic-item and troop-guide browser
checks retain their coverage.

`tests/army-training-issues.test.ts` checks the shared missing-requirement
messages, unchanged state after rejected Add/Fill/composition changes, valid
training, retained prepared compositions and clock expiry.
`tests/browser/army-training-issues.spec.ts` follows Town Hall, research,
activation and expiry through the real Army controls on phone and desktop,
then verifies an ordinary Wizard's Barracks gate.
