# Native Town Hall defenses

## Town Hall 19

The [upgrade table](TOWNHALL-TIERS.md#defense-upgrades) gives the new prices
and firing profiles. The [importer](../scripts/import-apk-townhall19.py)
captures each level from the supplied 19.32.20 content. The Multi-Archer
Tower uses the `Archer14` block in `animations.csv` for its three rooftop
defenders. Each has three directional idle and attack clips. The web game
uses the Archer Tower height convention and local horizontal spacing.
The Multi-Gear Tower switches between two bodies in the same pack. Its
long-range projectile has a separate flight pack.

## Town Halls 11–18

Version 45 battles (`REPLAY_VERSION` 45) run the Town Hall 11–18 defenses, Town Hall weapons,
Guardians, traps and village upgrade systems from the pinned client 18.400.21 tables in
`reference/full-client/combat.json`, cross-checked against the official Clash of Clans Wiki
dossiers in `reference/official-wiki/defenses/` (retrieved September 15, 2026). Recordings from
versions 34–44 keep their original rules byte-for-byte; none of the systems below activate in them.

Source modules:

| Module                             | Contents                                                                                                                                                                      |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/game/native-defense-stats.ts` | Weapon rows: buildings, weapons.csv (Town Hall, Spell Tower), Alt (gear-up) columns, Revenge Tower stage abilities, Monolith projectile bands, Builder's Hut repair character |
| `src/game/native-defenses.ts`      | Battle engine: activation, weapon clock, targeting, bursts, projectiles, chains, piercing balls, Spell Tower casts, Town Hall death bombs                                     |
| `src/game/native-traps.ts`         | Client values for every trap level, Tornado Trap pull, Giga Bomb                                                                                                              |
| `src/game/native-guardians.ts`     | Longshot, Smasher and Logger                                                                                                                                                  |
| `src/game/defending-builder.ts`    | Shared released Defending Builder repairs; duplicate native-hut module removed                                                                                                |
| `src/game/native-merges.ts`        | Merge recipes, merged-input limits, gear-up prices                                                                                                                            |
| `src/game/native-supercharge.ts`   | Linked supercharge rows (`superchargeRows` in combat.json)                                                                                                                    |

Tests: `tests/native-defenses.test.ts`, `tests/native-guardians.test.ts`,
`tests/native-village-upgrades.test.ts`. Builder repair targeting, stacking, Rage, Invisibility
and Lightning are covered by [the Builder tests](../tests/defending-builder.test.ts), with
[replay coverage](../tests/defending-builder-replay.test.ts) for stacked repairs and seeking.

## Shared weapon rules

- **Weapon clock.** Each defense keeps its own clock that stops while frozen, stunned or rooted by
  Overgrowth and runs slower under frost/chill (`buildingAttackIntervalScale`). All release times
  are clock deadlines mapped back to battle time, so frame length never changes cadence.
- **Wind-up.** `AttackSpeed − CoolDownOverride` is the delay between acquiring a target and the
  first release. The Spell Tower's 1.2 s trigger dwell on the wiki is exactly this value
  (70 000 − 68 800 ms), which anchors the interpretation. `NewTargetAttackDelay` (Scattershot 2.2 s)
  replaces the wind-up when switching to another target.
- **Damage per release.** `DPS × AttackSpeed`. Burst weapons (`BurstCount` > 1) start bursts on
  whole 64 ms combat steps: cycle = ceil(AttackSpeed / 64 ms) × 64 ms + (count − 1) × BurstDelay,
  per-ball damage = DPS × cycle / count. This reproduces the wiki's frame counts and in-game
  per-hit values exactly: Firespitter 2.24 s and 46.03 per ball (level 1), Multi-Gear Fast Attack
  0.96 s and 156 per ball, geared-up Cannon 2.176 s and 174.08 per ball.
- **Targets.** Live, deployed, visible attackers within `[MinAttackRange, AttackRange]` of the
  building center on the weapon's layers; a defense keeps its target while it stays eligible.
  Totems are valid targets except for the Spell Tower (`TargetingImmunityTotems`).
- **Boosts.** Spell Tower Rage and the Smasher's death Rage raise building damage by
  `BuildingDamageBoostPercent` (not the Monolith hitpoint bonus, pools or death bombs). Version 45
  also boosts the older defenses (Cannon, Mortar, Air Defense, Wizard Tower, Hidden Tesla, Bomb
  Tower, Archer Tower, X-Bow, Inferno Tower) and slows the generic-loop defenses and X-Bow under
  frost/chill; Archer Tower draws and Inferno ramps are not slowed yet. Inferno damage now passes
  through shields and immunities.
- **Invisibility.** Invisible buildings cannot be chosen by attackers but keep attacking; only
  concealment (Hidden Tesla) and Overgrowth stop a defense.

## Defenses

| Defense            | Implemented rules                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | Interpretations / gaps                                                                                                                                                     |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Eagle Artillery    | Dormant until 200 deployed housing (troops by housing, heroes 25, spells × `SPELL_HOUSING_COST_MULTIPLIER`); wakes after `WakeUpSpeed`. Each volley picks the unit whose `TargetGroupsRadius` (5 tiles) holds the most `EnemyGroupWeight` (Healers 30, Golems 3000, King 2500), fires 3 shells 0.75 s apart, 30 volleys of ammunition. Shells track the unit, land at the range edge if it leaves range, deal `Eagle Artillery Hit Spell` damage (225–525, 0.75 tiles) plus the building `Damage` shockwave from 0.75 to 3 tiles that pushes units of ≤ 3 housing 0.5 tiles. | Flight uses `FixedTravelTime` 5 s + `DamageDelay` 0.58 s. Siege Machine wake weight (1) and exclusions for Clan Castle/pet/equipment units apply once those systems exist. |
| Scattershot        | 3–10 tiles, 403.5–613.3 per direct hit (`DPS × 3.228`), 2.2 s retarget delay, 90 shots. Fragments hit only the struck unit's layer inside a 90° cone behind the impact: from the direct hit to `Damage` within the 1-tile `DamageRadius`, then linearly to `MinDamage` at 5 tiles.                                                                                                                                                                                                                                                                                           | The wiki quotes a 3.2 s observed cadence; the client 3.228 s is used. Charge 1 `ProjectileSpellDamageBoost` is not applied (the wiki lists unchanged splash values).       |
| Spell Tower        | Rage, Poison, Invisibility, Earthquake unlocked by level and chosen in the village. Rage/Poison/Earthquake cast after a unit stays 1.2 s inside 9 tiles (Rage centered on the tower, others on the unit); Invisibility casts 1.2 s after an attacker hits a building within 4.5 tiles if one of those attackers survives. Recharge 70/70/50/50 s. A loaded spell is released on destruction. Troop earthquakes deal 30% max HP with 1/(2n − 1) on repeated casts. From version 66, overdue Poison pulses cannot rewind the shared attacker damage clock or shorten the slow deadline. | Home Invisibility applies to buildings; campaign defender concealment uses a local translucent cue.                                                                        |
| Monolith           | 225–337.5 base + 11–15% of the target's maximum hitpoints; projectile variant by target maximum hitpoints.                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | —                                                                                                                                                                          |
| Multi-Archer Tower | Three arrows every 0.6 s; distinct nearest units first, doubling up when fewer than three are in range.                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | The wiki's same-distance tie rules are approximated by distance then unit id.                                                                                              |
| Ricochet Cannon    | Ground only, 288–329.6 per shot, one ricochet to the nearest other ground unit within 3.5 tiles for 70%.                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | —                                                                                                                                                                          |
| Multi-Gear Tower   | Long Range (12 tiles, 1 s) or Fast Attack (8 tiles, 4-ball bursts), saved per building.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | —                                                                                                                                                                          |
| Firespitter        | Four facings along tile edges, 150° arc, 20-ball bursts; balls fly 1 tile past the aim point and strike up to two units within 0.5 tiles of their path. The burst stops when its target dies.                                                                                                                                                                                                                                                                                                                                                                                | `TargetPosRandomRadius` 768 is read in logic units (512 per tile), a 1.5-tile deterministic spread around the target.                                                      |
| Revenge Tower      | Dormant until 5 destroyed buildings; stages at 5/25/50 use `DebrisTowerTier2–4` damage, speed and bounces (4.5 tiles, −40% per bounce).                                                                                                                                                                                                                                                                                                                                                                                                                                      | The wiki's "~2 tiles" bounce reach is an observation; the client 4.5 tiles is used.                                                                                        |
| Super Wizard Tower | 377–416 primary hit, then up to 15 units within 4 tiles of the primary at 40%, 128 ms apart. Deterministic random target choice (`RandomizeTarget`).                                                                                                                                                                                                                                                                                                                                                                                                                         | —                                                                                                                                                                          |
| Builder's Hut 2–8  | Turret wakes after the first deployment plus 1.6 s. The Defending Builder chooses the most damaged visible non-wall building within 4 tiles of the hut center to its footprint, then keeps it until repaired, destroyed or hidden. Repairs restore 50–95 HP/s in 0.75 s hits; defensive Rage increases each repair and movement speed. The Builder cannot be attacked and retreats when the hut falls. Repair slots use 100/100/90/90/70/40/10/0%; Lightning resets the repair target, including native spell pulses from version 58. From version 57, full offensive freezes hold movement, repair and recovery timers. Version 59 applies native Poison movement and repair slows without damaging the worker.    | —                                                                                                                              |

## Town Hall weapons and Guardians

- **Giga Tesla (TH12) and Giga Infernos (TH13–16).** Wake `CombatActivationDelay` 0.5 s after the
  Town Hall is damaged, or when destruction passes the hidden-building global (50%). Four distinct
  targets within 10 tiles; TH12 zaps every 0.5 s, TH13–16 hold beams ticking every 0.128 s. On
  destruction the bomb (500/700/1000/1000/1100 in 4–4.5 tiles) explodes after 1.6 s, followed by
  TH13 Frost (−50% for 8 s) or TH14–16 Poison. The client TH14 death damage (1000) differs from
  the wiki (900); the client value is used. An upgrading Town Hall neither fires nor explodes, and
  a Town Hall counts as a defense for defense-targeting troops only while its weapon is awake.
- **Inferno Artillery (TH17).** Arms one second into battle. Every 3.5 seconds it launches
  four homing fireballs for 210 damage each. Fire distributes across up to four targets,
  with spare hits going to the closest targets. The `TH17WeaponAreaDamage` pool deals
  75 DPS for 6.8 seconds within 2.5 tiles. Overlapping pools and poisons never stack.
  Fireballs keep tracking a dying target's last position.
  The [19.32.20 profile](../reference/shop/README.md) provides a single free weapon
  equivalent to the old level five. New practices record that combat level. Earlier
  recordings retain their own damage. Previously paid jobs may finish or be cancelled.
  The transition to Town Hall 18 clears obsolete weapon levels from the village.
- **Guardians (TH18–19).** Town Hall 18 houses the selected Guardian. At Town Hall 19,
  [the Guardian Shrine](TOWNHALL-TIERS.md#town-hall-19) takes over. The Guardian waits there untargetable until an
  attacker enters its `AlertRadius` (19/14/15 tiles, matching the wiki; the stale guardians.csv
  `ActivationRadius` is ignored) or its home is destroyed, leaps down in 0.75 s, then fights
  attackers within `MaxSearchRadiusForDefender` of home. Longshot: 11-tile explosive bolt with a
  1-tile same-layer splash, 1000 death damage. Smasher: 1.25-tile swing with 2.5-tile splash that
  reaches air. Losing the Town Hall gives Smasher 60% more damage and 1.5
  extra tiles/s even after moving to the Shrine. Defeat releases `SmasherRageArea`
  with a radius of five tiles through level 9 and six at level 10. Logger: 7-tile log that rolls 5–6 tiles past the target, striking and
  pushing every unit within 1.8 tiles of its path by one tile in replay version 308.
  Older replays keep the 1.5-tile push. Poison affects Guardians at the client's 30%.
  Defensive Rage applies fully. [Version 19 upgrade data](../reference/hud/guardians-19.json)
  uses `GuardianSmasher` for Smasher and `GuardianGeneral` for Longshot and Logger.
  Each Guardian trains separately at its current home. You can change defenders during
  training, but the Guardian in training cannot defend.
  Longshot search radius is 16 tiles in the client versus
  17 on the wiki.

## Traps

Every trap level in version 45 battles uses traps.csv damage, radius, trigger radius, spring
capacity and Skeleton Trap spawn counts, so Town Hall 9–18 trap levels are no longer empty.
Bombs and Giant Bombs push troops of ≤ 3 housing by `Pushback` (1 tile).

- **Tornado Trap** (TH11): any ground or air unit within 3 tiles starts the `Tornado Trap` spell
  (39/47/55 hits every 128 ms, 1 damage each, 4-tile radius). Each hit pulls units toward and
  around the center by weight class (housing / 3 rounded up, maximum 5; heroes 5; Siege Machines
  `TORNADO_SIEGE_FORCE_TIER`): `TornadoForceN`/`TornadoForceAirN` are read as pull speeds in
  hundredths of a tile per second, at 100% inside `TornadoInnerRadius` and 65% outside, scaled by
  `TornadoSpeedTowardsCenter`, with `TornadoRotationSpeed` degrees per second of swirl. Underground
  units are not moved. The force units are an interpretation; the wiki gives no numeric pull.
- **Giga Bomb** (TH17): always visible; explodes `ActionFrame`/24 s after the combined housing of
  trap-triggering units within 3.5 tiles reaches 18, dealing 1100–1400 to ground and air units in
  4.5 tiles, throwing them 2 tiles (Siege Machines excepted) and forcing them to retarget.

## Village systems

- **Merges.** `MergeRequirement` on the merged defense's level 1 row: Ricochet Cannon and
  Multi-Archer Tower take two non-geared level 21 inputs, Multi-Gear Tower a geared-up Archer Tower
  and Cannon, Super Wizard Tower two level 17 Wizard Towers. The merged building is constructed at
  the first input's position, the inputs disappear, and each merged defense lowers its inputs'
  building limits (townhall_levels.csv never does). Every merge available at the current Town Hall
  must be built before the next Town Hall upgrade. Upgrading to Town Hall 17 merges the level 7
  Eagle Artillery (Town Hall row `MergeRequirement`).
  The Shop merge details present these exact model requirements, distinct
  owned candidates, occupied and allowed result counts, funding and builder
  availability, and level-one result stats. See [iteration 19](UI-PAGE-ITERATIONS.md#19--defense-merge-details).
  The review retains ordered input IDs and the actual result tile through
  cancellation and resource confirmation. A gem offer rechecks these inputs,
  the builder and storage before charging; see [iteration 20](UI-PAGE-ITERATIONS.md#20--defense-merge-review).
- **Gear-ups.** One Cannon (level 7+), Archer Tower (10+) and Mortar (8+) can gear up for
  1 M / 3 M / 6 M Gold and 2/7/14 days (client `GearUp*`, `<Name>_gearup` limit 1). This village
  has no Builder Base, so the Master Builder prerequisite (Double Cannon 4, BB Archer Tower 6,
  Multi Mortar 8) is waived. Geared defenses use the client `Alt*` attack in version 45 battles:
  burst Cannon, fast Archer Tower, burst Mortar with 1.5-tile ground splash.
- **Supercharges.** Buildings at their maximum level take the linked mini-level charges (16
  buildings). Bonuses are cumulative: DPS (normal and Alt), Inferno ramp DPS, hitpoints, collector
  production and capacity, and Revenge Tower ability levels. The unlinked Monolith and Builder's
  Hut rows predate the wiki's August 31, 2026 charges and are not offered.
- **Owner choices.** The Spell Tower spell, Multi-Gear mode, Firespitter facing and TH18
  Guardian are saved on the building and validated in saves and replays.

Builder's Huts reach all eight source tiers: level 4 at Town Hall 14 and levels 5–8 at Town Halls 15–18. Armed home huts use the activation and aimed turret presentation exclusively, replacing the dormant village body during battle. Original portraits also cover Info and Move. [The hut reference](../reference/builder-hut/README.md) records the source rows, level-eight direction holds and replay-version boundary.

Selection rings and scouting labels share the configured building range. Multi-Gear Tower uses
12 tiles in Long Range and 8 in Fast Attack. Geared Cannon and Archer Tower use 7 and 8 tiles,
respectively; their normal ranges remain 9 and 10. Mortar keeps its 11-tile range and 4-tile blind
spot in both modes. Armed Builder's Huts (levels 2–8) show their seven-tile turret range and
can be inspected while scouting; level 1 has no attack ring. Inferno, X-Bow and Spell Tower retain their mode-specific ranges, and traps
keep their separate trigger radius. These displayed values follow the source weapon columns;
combat behavior and saved configurations are unchanged.

Multi-Gear Tower context, Info and Move portraits follow the saved Long Range/Fast Attack mode
at all three levels. Fast Attack uses the original `merged_cat_cannon_lvl1..3` exports and shared
`rapidfire_base`; the original Long Range portraits remain unchanged. The shorter Fast Attack
image is padded to the matching Long Range canvas so both previews keep the same ground anchor.
These are frame-zero snapshots; the live native body retains its existing timeline renderer.
Rebuild with `scripts/import-native-multi-gear-art.py` (`--check` verifies all six source images
and the unchanged Fast Attack crop); provenance is in
[the portrait index](../reference/multi-gear/portraits.json).

## Presentation status

Imported client timelines now drive supported defense bodies, turret poses and projectile art.
[NativeProjectilePresentation](../src/game/native-projectile-scene.ts) loads flight artwork,
shadows, trails and spawn/impact effects on demand. A ready flight pack keeps its native
projectile while an indexed impact effect that is still loading retains a local hit flash;
[the impact-loading regression](../tests/browser/native-projectile-effect-loading.spec.ts)
checks that handoff and cleanup on desktop and phone, plus recovery after an HTTP 503.
[NativeDefensePresentation](../src/game/native-defense-scene.ts)
handles rooftop defenders, beams and declared attack, hit, activation, death and spell effects,
including chained zaps. Local fallback paths remain available while art loads. A loaded
defense graph suppresses the local zap only after that attack’s separate native effect
graphs are ready; primary and chain attacks check their own effect artwork. The
[loading regression](../tests/browser/native-defense-effect-loading.spec.ts) holds those graphs
back, verifies visible fallback sparks, then checks native playback and cleanup after loading.

Campaign Spell Tower Invisibility draws affected living garrison bodies and Skeleton Trap
defenders at 35% opacity, a local visibility cue matching the attacking troop presentation.
Royal Ghosts return to 55% opacity while their own stealth remains active. Body opacity follows
battle time through pause, reduced motion and time changes; death animations use their own fades.
[The defender visibility regression](../tests/browser/defender-invisibility.spec.ts) checks both
renderers and overlapping Royal Ghost stealth on desktop and phone.

Longshot, Smasher and Logger use their baked Guardian atlases through
[HeroNativePresentation](../src/game/hero-native-scene.ts). The dedicated
[Guardian browser audit](../tests/browser/native-guardian-art.spec.ts) verifies each body while
waiting, leaping, attacking and dying, then checks that its expired sprite is removed. All three
cases pass in Chromium and WebKit without failed asset requests, page errors or WebGL errors.

World registration, particle motion and action-frame alignment remain local interpretations of
the source data. These rendering checks do not establish native executable parity.

## Freezing a waiting Guardian

Replay version 250 lets a direct Freeze pulse covering the waiting Guardian
delay its launch until thaw. The waiting body stays hidden from damage and
other targeting. This uses the source spell's radius, timing and immunity
rules and applies to the dormant phase. Version 249 and earlier keep their
historical launch behavior. [Supercell's Sound of Clash update](https://supercell.com/en/games/clashofclans/blog/release-notes/the-sound-of-clash-update/)
documents that a frozen Guardian cannot activate.

## Town Hall 19 Firecracker Tower

A level 21 Archer Tower without a gear upgrade and a level 7 Scattershot
supply one tower. The merge consumes both inputs and their placement slots.
Town Hall 19 allows two towers. Levels 1 and 2 have 6,500 and 6,700 HP.
Each fires every 1.792 seconds at a ground or air target within ten tiles.

| Level | Direct hit | Fragments at 1 tile | Fragments at 5 tiles |
| --- | ---: | ---: | ---: |
| 1 | 537.6 | 365 | 190 |
| 2 | 555.52 | 385 | 200 |

Each projectile selects its own level of `Firecracker Tower Hit Spell`.
The web simulation uses the Scattershot calculation for distance falloff
in a 90° cone behind the target and limits fragments to the struck layer.
The [combat tests](../tests/native-defenses.test.ts) check the cone boundary
cases and both replay levels. The Android client exited before the village
loaded, so the falloff and visual alignment still need a live comparison.

The [rocket importer](../scripts/native3d/rocket.py) projects the supplied
rigid mesh and texture once at the package camera scale with local side
lighting. Both levels share the baked sprite. The [trail renderer](../src/game/rocket-trail.ts)
projects four emitters onto the screen. It retains every fourth birth from
the 100 Hz spark emitter and uses deterministic lateral drift to approximate
3D curl noise. Sparks live for half a second. The [browser check](../tests/browser/firecracker19.spec.ts)
follows two shots through launch, impact and cleanup in a practice battle.

## Spiky Tower

The supplied building rows specify 5,959 and 6,363 HP and a 600 ms cooldown.
Smart Spikes return 6% or 9% of the attacker's maximum HP. The ability text
says Freeze and invisibility do not stop this response. The projectile follows
the attacker, including air targets, at the package speed of 35 tiles per
second. The web game applies the cooldown separately to each attacker and
does not launch on a killing blow. Both choices still need a live comparison.

The [importer](../scripts/import-apk-townhall19.py) resolves the battle clip
through `SpikyTowerBattleClip` and keeps it separate from the home pose.
The package marks the clip `ActiveOnAttackBegin`. The web game starts
`active_start` when scouting ends and loops from `active_idle`. Reduced
motion holds the first extended idle pose. Only the active level's battle
textures upload.
The [browser test](../tests/browser/spiky-tower19.spec.ts) checks the home
pose, a visible spike, the return to details and texture release.

The level 1 and 2 preview scripts place the defense at (24, 24) and send five
and seven attackers respectively. They specify deployment times and coordinates.
The web viewer uses maximum supported troop levels and a 15-second tail after
the last deployment because these tables omit troop levels and an end time.
