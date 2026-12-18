# Army unlock progression

The supported roster now unlocks through completed army facilities. One shared table drives training, spell preparation, research eligibility, saved army validation, troop information, building upgrade previews, and the Town Hall progression sheet.

### Training cards

The [training exports](../reference/hud/training-cards-19.json) supply separate
troop, spell and siege frames. Super Troops use the red layer of the troop export.
[Generated positioning](../src/ui/training-geometry.css) follows each frame’s
pixel bounds, including its portrait, housing strip, level badge, info glyph and
optional boost timer. The touch target extends around the glyph. Level badges
keep an 18px minimum for readability. The [browser check](../tests/browser/training-card.spec.ts)
measures the four variants in portrait and landscape. Run
`PYTHONPATH=scripts python3 scripts/import-apk-training-cards.py "$APK" --check`
to verify the extracted artwork and geometry.

### Prepared army

The [lineup geometry](../src/ui/lineup-geometry.css) follows the 64×66 training
troop and previous-army spell frames. Spell counts sit above the portrait and
troop counts below. The grouped overview uses 84×112 frames for both families.
On a short screen, the image narrows inside a tap target at least 44px wide.
The compact minus button sits opposite the count horizontally so it stays
visible. The [lineup check](../tests/browser/army-lineup.spec.ts) covers
crowded rows, swipes and three-digit counts. Run
`PYTHONPATH=scripts python3 scripts/import-apk-army.py "$APK" --check`
to verify the lineup geometry and artwork.

### Overview heroes

The Army strip and overview use the same roster portrait, including the Warden’s
selected mode. The overview uses the package’s 84×112 hero frame with the pet in
the upper left and the upgrade marker in the upper right. The gear frames use
the three tiers in `hero_slot_gear`. The app arranges equipment beside the hero
and shows item levels. The [overview test](../tests/browser/army-overview.spec.ts)
checks four heroes in landscape and portrait. A narrow portrait layout uses two
columns for three or four heroes. Smaller buttons retain names in their accessible
labels and show the upgrade status next to unavailable heroes.

### Sky Wagon

A completed level 9 Siege Workshop at Town Hall 17 unlocks Sky Wagon.
Like other siege machines it occupies one reserve slot and shares the
one-machine deployment limit. The [APK tables](../reference/full-client/sky-wagon-19.json)
supply its unlock, barrel stock and occupants. All three troop groups
use the levels shown in the machine's info panel.

| Machine level | Barrels | Minions | Balloon | Baby Dragon |
| --- | --- | --- | --- | --- |
| 1 | 4 | 2 at level 10 | 1 at level 9 | 1 at level 8 |
| 2 | 4 | 3 at level 11 | 1 at level 10 | 1 at level 9 |
| 3 | 5 | 4 at level 12 | 1 at level 11 | 1 at level 10 |
| 4 | 5 | 4 at level 13 | 1 at level 12 | 1 at level 11 |

### Barracks and spells

| Barracks level | Troop | Earliest local Town Hall |
| --- | --- | --- |
| 1 | Barbarian | 1 |
| 2 | Archer | 2 |
| 3 | Giant | 2 |
| 4 | Goblin | 2 |
| 5 | Wall Breaker | 3 |
| 6 | Balloon | 4 |
| 7 | Wizard | 5 |

| Spell Factory level | Spell | Earliest local Town Hall |
| --- | --- | --- |
| 1 | Lightning | 5 |
| 2 | Healing | 6 |
| 3 | Rage | 7 |
| 4 | Freeze | 9 |
| 4 | Jump | 9 |
| 5 | Clone | 10 |
| 6 | Invisibility | 11 |
| 7 | Recall | 13 |
| 8 | Revive | 15 |
| 9 | Totem | 16 |
| 10 | Heroic | 17 |

Every gate in that table is now read from the source's own `SpellForgeLevel` rather than written here: `SPELL_UNLOCK` is derived from the [pinned spell roster](../reference/troops/README.md), so a gate cannot drift from the client. The three original rows reproduce exactly what was hand-checked below.

The troop sequence and early Barracks caps were checked against [ClashDaddy's Barracks table](https://clashdaddy.com/barracks-max-levels-and-upgrade-cost-clash-of-clans). Its article is dated December 2023; its later roster and historical prices are not adopted here. The spell sequence and Town Hall requirements were checked against [CoC Guide's Spell Factory table](https://coc.guide/army/spell-forge). Sources inspected September 11, 2026. [Facility upgrade behavior](FACILITY-UPGRADES.md) separately documents the official production changes.

The [facility progression audit](FACILITY-PROGRESSION.md) now provides native prices, timers, health and count gates. One Barracks is available from TH1, one Laboratory from TH3 and one Spell Factory from TH5. Multiple imported factories retain their buildings and prepared spells but use only the highest completed factory’s housing.

### Heroic Spell

The [supplied spell rows](../reference/troops/heroic-19.json) give the spell two housing spaces and a five-tile radius. The first pulse lands 1.5 seconds after casting. Levels 1 through 4 pulse 36, 40, 44 or 48 times at quarter-second intervals. Damage reduction rises from 34% to 40%. The shield and movement boost last one second after the last pulse that reaches the unit. Siege Machines and Totems are immune.

Ground troops can cross walls during the boost. This duration is an interpretation of `NoClipping` and the localized description. Movement follows the existing preferred-target and hero rules. The supplied `SpellHeroicSpell` demonstration deploys a Golem, casts at three seconds and sends in two Wizards at nine seconds.

The field uses four poses from `sc/vfx_spells.sc` in a shared 384 × 384 sheet. The radius marker projects onto the same five-tile footprint as the simulation. Opacity, layering and flash timing are web approximations. Reduced motion holds the field steady and skips the flash.

To reproduce the import, run `scripts/import-apk-heroic.py`, `scripts/import-apk-unit-info.py` and `scripts/import-apk-unit-previews.py` in that order with the APK path and `--check`.

## Behavior

- Initial construction grants no unlock. During an upgrade, the facility retains its completed level's unlocks; the new troop or spell becomes available when the upgrade finishes.
- Multiple imported facilities use the highest completed level.
- Train, brew, repeat preparation, and saved armies check unlocks before adding units. A failed composition changes neither troops nor spells.
- Existing saves retain prepared troops and spells, including units above their facility's present level. Players may deploy or remove these units and retain them in a preset. Replenishing them requires the appropriate unlock. No save migration deletes an army.
- Troop and spell research require the corresponding completed facility unlock and their own Laboratory requirements. Both share one research project slot; see [SPELL-PROGRESSION.md](SPELL-PROGRESSION.md).
- Locked cards show the required facility level. Building information identifies the next unlock, and Progression shows which Town Hall tier permits each unlock.
- Phone building menus wrap all actions into a second row, keeping Upgrade, Finish, Train, and other building actions reachable.

## New villages

New games start at Town Hall 2 with Barracks level 2, twelve Barbarians and ten Archers, and no spells. The former prototype's Mortar, Air Defense, Laboratory, and level-2 Spell Factory are no longer prebuilt above their Town Hall requirements. Existing villages are unchanged. Advanced combat and presentation tests use an explicit developed-village fixture; initial village and onboarding tests continue to use the real starter.

The starter's building counts and levels are checked against the progression tables. Its unmodified army can earn a victory in the first campaign raid without upgrades or spells.

## Verification and limits

Unit coverage checks every supported troop and spell threshold, upgrade completion, first construction, research, atomic preset/repeat rejection, existing prepared units, starter legality, and opening-raid viability. Browser coverage walks the phone Barracks upgrade through reload and completes all three factory levels. The Chromium regression suite, selected WebKit checks, and production/offline checks cover the surrounding experience.

The subsequent [Healer, Dragon and P.E.K.K.A expansion](LATE-TROOPS.md) extends this sequence through Barracks 10, for ten troops and three spells. Later troops, later spells, the complete building catalog, exact live-game economic values, and networked village progression remain unfinished. The local starter is a playable early village, not a recreation of the official tutorial or its initial economy.

## Training and Research explanations

A comparison against the pinned roster found matching production building and
level for 40 trainable troops outside the Super Troop system and all 18
playable spells. Laboratory level, cost and duration matched 310 supported
troop research destinations and 114 spell research destinations.

Army, preparation, and rejected research now name the same completed
facility. Earthquake requires Dark Spell Factory level 2, and the pinned
destination row for Earthquake level 2 requires Laboratory level 6,
6,000 Dark Elixir and 12 hours. The factory upgrade leaves Earthquake locked
while it runs. Super Troop cards explain which original troop to research
instead of offering a separate research upgrade. These are Web CoC labels.
The retained rows establish requirements, while the original wording and
panel arrangement remain unverified.

[Pinned roster and destination-row conventions](../reference/troops/README.md)
