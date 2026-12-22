# Heroes, equipment and pets

Every hero in the game is data: the roster, its levels, its
equipment and its pets are read from client 18.400.21 (`heroes.csv`, `character_items.csv`,
`pets.csv`, `special_abilities.csv`, `tavern_levels.csv`) through
[`native-hero-data.ts`](../src/game/native-hero-data.ts), and battles run them through
[`native-heroes.ts`](../src/game/native-heroes.ts) and
[`native-hero-abilities.ts`](../src/game/native-hero-abilities.ts). Behaviour is cross-checked
against the dossiers in `reference/official-wiki/`.

Replay version 51 introduced the native roster. Recordings from versions 34–50 keep their old rules and
replay byte for byte; every rule below is gated behind the version and the battle's hero roster.
The [version history](history/HERO-VERSIONS.md) covers each later change to equipment, pets, spells
and troops.

## The roster

| Hero           | Client row       | Unlock      | Level cap |
| -------------- | ---------------- | ----------- | --------- |
| Barbarian King | `Barbarian King` | Hero Hall 1 | 110       |
| Archer Queen   | `Archer Queen`   | Hero Hall 2 | 110       |
| Minion Prince  | `Minion Prince`  | Hero Hall 3 | 95        |
| Grand Warden   | `Grand Warden`   | Hero Hall 5 | 85        |
| Royal Champion | `Royal Champion` | Hero Hall 7 | 55        |
| Dragon Duke    | `Dragon Duke`    | Hero Hall 9 | 25        |

Caps are the lower of the hero's own table and the Hero Hall level, exactly as the client computes
them. How many heroes may be taken into a battle comes from `TAVERN_LEVEL_TO_HERO_SLOT_COUNT`:
halls 1, 3, 5 and 7 grant the first, second, third and fourth slot.

Town Halls 4–6 scale the King down with the client's `ScaleByTH` column (50%, 75%, 100% of
hitpoints, damage and healing). The scale applies to the hero's own numbers _and_ to its equipment
contribution, so a low Town Hall cannot import a high-level item's full value.

The Hero Hall can cancel an active hero upgrade after confirmation. The pinned
`HERO_UPGRADE_CANCEL_MULTIPLIER` refunds 50% of the original resource cost.
Cancellation frees the builder, leaves the hero at its current level, and ends
any Apprentice assignment to that job while preserving the helper's cooldown.

## Equipment

Forty-two playable items, each with its own level cap, ore prices and ability rows. An item's
passive columns apply for the whole battle:

- `HitpointsBonus` and `DPSBonus` add to the hero's own numbers before the Town Hall scale.
- `AttackSpeedBonus` divides the attack interval (`rate / (1 + bonus)`), it does not subtract from
  it; a 20% bonus is 1/1.2 of the interval, matching the wiki's listed attack speeds.
- `FrostOnHitTime`, `ChainAttackFactor` and the other combat columns are read straight from
  `special_abilities.csv` and handed to the shared troop rules. Version 71 repairs the missing
  projectile frost snapshot for equipment hits against buildings; see the follow-up below.

Ability activation is one press per battle. It triggers the hero's own ability _and_ the active
ability of both equipped items at once, which is what the wiki means by "abilities activate
together". The press heals by the hero's `HealOnActivation` plus each item's, and that heal ignores
the usual zero floor: a hero knocked to negative hitpoints is pulled back to life by it, which is
how the automatic activation (`SimulatePlayerInputOnDeath`) can save a hero.

Effects the activation can apply, all from the ability row: speed, damage and attack-speed boosts
for `DeactivateAfterTime`; `ShieldProtectionPercent`; invisibility; `ExtraDamageFlat` with its own
`AttackRange` and projectile, limited either by time or by `DeactivateAfterNumberOfHits`; splash
with `GrowthScale`; a `SelfSpell` cast at the hero's feet after `PreActivationDelayTime`; an
`AuraSpell` that follows the hero; jumping; and spawns.

Spawns follow the puppet columns rather than a fixed count: `SpawnnedTroopsPerHit` units every
`SpawnDelayBetweenHitsMS` until `TroopCount` is reached, placed by `SpawnPattern`, at the player's
own researched level when `CopySpawnnedTroopLevelFromAvatar` is set, and carrying `GivenAbility` if
the row grants one. Waves stop when the hero falls; the automatic activation still fires once.

## Pets

Twelve pets plus the Phoenix Egg, unlocked by Pet House level, researched one at a time, and
assigned to one hero each. A pet deploys with its hero and stays within `LeashLength + AttackRange`
of it, per the wiki's leash description.

## Presentation and abilities

`hero-native-scene.ts` lazy-loads the baked hero, pet and Guardian atlases, respecting their
frame rectangles, ground anchors, eight directions and clip timing. Atlas assets are shipped
but excluded from the initial offline precache; they are cached when visited. The rebuild script
and pinned manifests are tracked alongside them.

From Town Hall 7, open **Heroes → Defending Heroes** or tap a hero's shield to place a
2×2 Hero Banner. Select the banner in the village to move it, change its defender or return it
to the Hall. The attack lineup stays independent. Local Practice uses the saved posts and the
heroes' permanent levels. A hero upgrading at home leaves the banner in place without defending.
Defenders engage nearby attackers, return home, obey target layers and can be damaged or frozen.
They do not use attacking equipment or pets. See [Hero Banner evidence and limits](#hero-banner-evidence-and-limits).

Equipment behavior includes Monolith Arrow's housing-dependent projectile and HP bonus;
Dark Crown's highest crossed friendly-loss threshold; Meteor Staff's timed defense-targeted cast;
Snake Bracelet's cumulative-damage spawns; Revenge Deck's projectile return toward the recorded
attacking defense; and Rocket Backpack's continuous dash with one hit per crossed target.
These are local deterministic interpretations of the pinned rows, not a claim of pixel-identical
client behavior. Reflection currently covers damage sources routed through the shared native
and standard projectile damage paths; campaign-specific weapon paths need a separate audit.

## Verification

`tests/native-hero-village.test.ts` covers unlocks, slots, caps, ore prices and pet research.
`tests/heroes.test.ts`, `tests/king-combat.test.ts` and `tests/blacksmith.test.ts` cover deployment,
activation, summon timing, the automatic activation on defeat and the equipment snapshot a recording
keeps. `tests/replay.test.ts` covers the version gate and the portable file round-trip.

`tests/content-expansion.test.ts` covers all six equipment effects, local defending heroes,
new spell timing, siege production and super licences. `tests/browser/native-hero-art.spec.ts`
checks desktop/mobile rendering and missing asset requests. `tests/browser/hero-roster.spec.ts`
covers the roster panel (all six heroes, upgrades, lineup swaps), pet research/assignment, per-hero
forge tabs and multi-hero deployment/activation.

## Matching custom hero art

The five other heroes now use generated portraits and four directional pose sets matching the
approved Barbarian King artwork. The existing King sheets are reused through the same renderer.
Idle, movement, cooldown-driven attacks, reduced motion, ability tint, invisibility and death
fading all use the matching art. Pets and Guardians retain their native animation packs.
See [the source record and exact prompts](../art/source/hero-redesign-v1/README.md).
Run `npm run test:heroes:art` to verify the reproducible image imports. Original native hero
assets remain preserved as references; this change only replaces the presentation.

### Hero size on the battlefield

The [field size importer](../scripts/import-apk-hero-size.py) reads the supplied
19.32.21 APK (content fingerprint 19.32.20). For each default hero skin, it
applies the idle animation to the skinned mesh, projects the referenced
vertices using the package's orthographic camera and viewport, then takes
the median vertical span across sampled frames and eight headings.
The [measurements](../reference/heroes/field-size-19.json) record geometry,
sampled frames, input hashes and per-heading results.

The [hero art script](../scripts/hero-redesign-assets.mjs) measures each
custom pose at alpha 128 or higher. The median idle height matches the
projected height times the same [1.2 world conversion](../src/game/world-scale.json) used for ordinary troops.
A single uniform scale applies to movement, attacks, defense and replays.
The [registration data](../reference/heroes/field-registration-19.json)
also records the highest visible idle pixel above the feet, so the meter
stays still through pose changes. All measurements happen before shipping.

While the animated atlas loads, attacking and defending heroes use the
existing roster portrait. The art script measures the portrait and its
front-left idle pose at the same alpha threshold. It matches the height of
the visible pixels and registers the horizontal center and bottom edge to
the idle pose. This preserves the image proportions, including through
Shrink and Giant Gauntlet growth. Defenders use the same idle height for
their badge before and after the atlas arrives. The [field size browser
test](../tests/browser/hero-field-size.spec.ts) holds the atlas request to
exercise both stages of the six-hero lineup and a defending Queen.

The median comparison, custom artwork, hover offset and world conversion
are web choices. The default idle model does not establish Android screen
size, individual attack poses or temporary ability scaling.

Run the following checks from the project root.

```sh
PYTHONPATH=scripts python3 scripts/import-apk-hero-size.py "$APK" --check
PYTHONPATH=scripts python3 scripts/import-apk-defender-bars.py "$APK" --check
npm run test:heroes:art
```

The [battlefield meter importer](../scripts/import-apk-defender-bars.py)
retains all 101 colors and widths of `hero_health_bar`, its level badge and
the three completed charge states. The web game uses the hero's battle level
and remaining equipment uses. The Shield Brooch and Phoenix lifetime each
stay separate from actual health. The meter is hidden when culled, recalled
or defeated. Charge-up particles, the heart and healing overlay are not
reproduced. The [field comparison](../tests/browser/hero-field-size.spec.ts)
places a Barbarian and Giant beside both lineups at the same camera zoom.

Defending Hero attack clips normalize against the Hero's source interval, matching the interval
used to reset its combat cooldown. The former one-second rendering constant delayed the King and
Warden's windup and advanced the Queen's. Poison and frost advance the same cooldown more slowly,
so their body poses follow it without another speed multiplier. The correction changes presentation
only; old recordings keep their combat rules. `tests/native-unit-presentation.test.ts` checks all
six Hero atlases, slowed clocks, paused redraws and reduced motion. The real King/Queen exchanges
in `tests/browser/defending-hero-animation.spec.ts` check first and repeat attack frames, portable
backward seeks and motion-mode switching on desktop and phone.

Guardian attack clips use their combat action clock and next strike deadline. Their native
non-looping clips hold their final follow-through pose during the remaining cooldown, then restart
for the next windup instead of holding that pose indefinitely. Poison and ranged frost slow the
same action clock, so animation and damage stay together. Walk, leap and death clips retain their
existing clocks. `tests/native-unit-presentation.test.ts` checks all three Guardians over three
cycles at normal, Poison and frost speeds. `tests/browser/guardian-animation.spec.ts` checks real
recorded attacks, uploaded bodies, Poison, portable backward seeks and reduced-motion toggles.

Native attacking Hero/Pet IDs remain positive render keys, while defending Hero/Guardian IDs stay
negative. The former sign-flipping defender key mapped Guardian `-1001` onto attacker `1000`, and
defending Hero `-10000` onto attacker `9999`. The two actors could reuse one sprite and corrupt each
other's pose/motion history. Each now owns its own body through removal and replay reconstruction.
The presentation regression covers both collisions; the recorded Guardian test also uses attacker
`1000` and verifies the real distinct Guardian body.

Attacking pet clips use the status-scaled interval that combat assigned to their cooldown, as
attacking Heroes and native troops already did. Using only the pet's base interval held a poisoned
pet on its first attack frame until the long cooldown fell below that base; attack-speed boosts
could skip ahead instead. `tests/native-unit-presentation.test.ts` checks Frosty, L.A.S.S.I,
Electro Owl and Mighty Yak under Poison, chill and an attack-speed boost. A real Spell Tower Poison
attack in `tests/pet-animation.test.ts` and `tests/browser/pet-animation.spec.ts` checks source
cooldowns, uploaded Frosty poses and green tint, portable backward seeks and reduced-motion toggles
on desktop and phone. The correction changes presentation only.

## Grand Warden attack mode

The Hero Hall's Grand Warden card sets Ground or Air mode for the home army.
Quick armies and local army links carry an explicit selection. Existing saves
default to Ground. The pinned 18.400.21 row sets `IsJumper` for the ground body,
`AltModeFlying` for the air body, ranges of 7 and 6.5 tiles, and attacks against
both target layers. The Air body uses the existing air movement and defense
eligibility paths. The same Warden atlas is shown at air height.

In the battle tray the switch changes just this attack's setup. It stays
available until deployment in battles with an editable lineup. A recalled
Warden keeps the mode he deployed with. The [deployment importer](../scripts/import-apk-deployment.py)
measures the switch against the hero slot and the two mode emblems against
the ordinary and ability portraits. The [generated rules](../src/ui/deployment-layout.css)
place the arrows while the mode is editable and the boot or wing when
locked. The locked badge follows the fitted portrait on two-row trays.

The switch artwork moves with the selected card. Its separate button keeps
a stable target so tapping the switch preserves the active deployment.
Using one indicator at a time and extending the touch area into the row
gap on short screens are web choices. The [tray tests](../tests/browser/hero-deployment.spec.ts)
check the source rectangles, center tap, pet badge and live health at 85%.

Replay version 249 records Air mode on the attacking Hero setup. Ground
deployments retain the historical snapshot, including all older recordings.
Defending Wardens and fixed-army Practice setups use their own settings.
The pinned army-code parser retains numeric mode values. Applying those values
from an original-game link requires a labeled native witness for their mapping.
See the [pinned Warden data](../reference/official-wiki/heroes-pets/grand-warden.json)
and [Supercell's Home Village and Challenge mode notes](https://supercell.com/en/games/clashofclans/blog/release-notes/welcome-to-clash-anytime-update/).


## Hero Hall presentation audit

The [Hero Hall iteration](history/UI-PAGE-ITERATIONS.md#21--hero-hall) uses the model's
actual slots and ready lineup, next-level gates, equipped combat projections,
resource costs, duration, and builder state. The roster index jumps to each
hero, cap messages name the actual next Hall/Town Hall requirements, and
resource offers for non-King heroes revalidate their quoted level and work
requirements before payment.


## Pet House presentation audit

The [Pet House iteration](history/UI-PAGE-ITERATIONS.md#23--pet-house) checks all twelve
companions and House tiers against the native values, shows the selected hero
pairings and actual readiness, and names the exact next-level gate. The existing
resource-shortfall offer now revalidates the reviewed pet and single research
slot before payment; the displayed Book, Hammer and gem finish actions use the
existing model conditions.

## Hero Banner evidence and limits

The [importer](../scripts/import-apk-hero-banners.py) reads the supplied Android 19.32.21
package with content version 19.32.20. Run `python3 scripts/import-apk-hero-banners.py "$APK" --check`
to compare the [manifest](../reference/hud/hero-banners-19.json) and extracted PNG files.

- `hero_flags.csv` gives the 2×2 footprint. The localized `HERO_SLOT_DESCRIPTION` says the post
  survives attacks. `heroes.csv` names the six rally point and base exports. The importer combines
  each pair at its shared origin and keeps all 15 frames at the clip's 24 fps.
- `hero_tavern.sc` places the defense and attack controls on opposite sides of a hero card at
  the same height. `ui.sc` supplies the swap overlay and the portrait and level slots in
  `buildingbutton_hero_swap`. The web picker layout adapts those controls for touch.
- The [retained banner dossier](../reference/official-wiki/heroes-pets/hero-banner.md) describes
  the TH7 defense gate. The web game uses the Hero Hall slot table for capacity. A village that
  has never placed a banner keeps its previous automatic Practice defense. Returning the last
  banner leaves the village without defending heroes. Placing every banner is optional here.
- Local Practice uses the existing 1.5-tile deployment margin for the boundary and input checks.
  The package's `PassableSubtilesAtEdge` value alone does not specify that distance. Native
  interaction timing and spacing remain unverified because the emulator stopped during native loading.
- Replay version 329 stores banner tiles separately from active defenders. Moving a banner later
  leaves recorded attacks unchanged. Older replays and the pinned [Practice lessons](PRACTICE-MODE.md)
  retain their recorded defender positions.

### Inspecting a Hero Banner

Open Hero Hall and choose Defending Heroes to compare alert radii. The picker
marks a hero who is upgrading as off defense. Placing, moving or selecting a
banner shows the alert circle centered on its 2×2 footprint. Select **Info**
to inspect the hero's base level, health, damage, attack interval, targets
and ranges. The stats exclude attack boosts. Closing Info keeps the post
selected for a move or swap. The status updates when the upgrade finishes.

The title and description come from the package's `INFO_SCREEN_TITLE_HERO_FLAG`
and `HERO_FLAG_INFO` labels. The [defending hero rules](history/REPLAY-VERSIONS.md#defending-hero-timing-and-return-paths)
explain the three different distances. The web game draws the outer alert
radius on the village and the Practice scout map. Alert radius measures
detection from the post. Attack range measures reach from the moving hero.
The package establishes the distances. The circle, table and placement
of the Info action are local presentation choices pending device comparison.

[Banner tests](../tests/hero-banners.test.ts) compare each level with the
hero table. [Phone checks](../tests/browser/hero-hall-iteration.spec.ts)
cover the Minion Prince and Archer Queen, including the Queen's 13-tile
radius and the transition from upgrading to defending at level two.

## Defending levels and health

Run `scripts/import-apk-defender-bars.py <apk> --check` against the supplied 19.32.21
package. Its content version 19.32.20 has two exports in `sc/ui.sc`. Clip 11120
(`hero_health_bar_enemy`) and clip 11125 (`guardian_health_bar`) each have 194 frames.
The importer verifies the static layers, the unboosted badge, and a monotonically wider
strip in each frame. The texture stores five layers. The game reuses the same fill for
both bars and draws each defender’s current level with the existing CCBackBeat Light font.

The web renderer maps the remaining health fraction to the nearest frame. It positions
the bar above the tallest idle frame or banner and adjusts the scale at scouting zoom.
Those placement, sampling and visibility rules are web choices. The package establishes
the geometry within each clip. Live placement in the Android client is still unverified.
