# Troop and spell sounds

Inferno Dragon's combat version 94 beam uses one sustained source fire loop per active stage,
at 30% volume and 1.0/1.2/1.4 pitch. Per-hit attack starts are suppressed for that beam.
Pause, seek, replay speed, retargeting and mute use the shared sample player's loop lifecycle.
See the [pinned beam and sound reference](../reference/inferno-dragon/README.md).

Sound preloading uses the battle's carried army and Hero/pet roster, including fixed armies
and portable replays, so the viewing village's home army cannot delay the recording's first
attack or pet deployment samples.

Attacking troops and pets play the client's own sounds when they are deployed, when they attack and when they fall. Spells play theirs as the bottle falls, lands and pulses, and a destroyed building plays the client's crash. They replace the generated tones that stood in before; a tone still plays until its sound has been decoded, and vibration follows the same moments either way.

## Source

`python3 scripts/import-native-troop-sounds.py` reads the pinned client's `logic/characters.csv`, `logic/heroes.csv`, `logic/pets.csv`, `logic/projectiles.csv` and `logic/effects.csv`. It covers the 80 trainable/spawned units, heroes and thirteen pet actors (including Phoenix Egg) in `src/game/native-units.ts` (`TROOP_SOURCE`, `SPAWN_SOURCE`, `HERO_UNIT_SOURCE`, `PET_UNIT_SOURCE`). For each one it records the `DeployEffect`, the `AttackEffect`, the `HitEffect` (the impact on its target) and the `DieEffect`, and for each effect the rows that name a `Sound`, with their volume, pitch range and delay. The heroes' rows name only a hit, and only four of the six name one with a sound: the Barbarian King, Archer Queen, Grand Warden and Royal Champion. That makes 97 unit actors with sounds.

It also covers the 18 player spells and Meteor Staff’s equipment spell, from `logic/spells.csv`. For each spell it records the `PreDeployEffect` (the bottle falling), the `DeployEffect` and `DeployEffect2` (it landing), the `ChargingEffect` and the `HitEffect` (each pulse). Some of these change with level; Freeze, for example, has one deploy effect per level.

The importer also records 21 garrison kinds at their 22 enabled VisualLevels, after resolving
`DefensiveTroop` substitutions. These bindings include campaign-only and spawned defenders;
they do not add NPCs to the attacking troop roster. Version 154 also binds defending
Electro Dragon's `PreAttackEffect` to its active-time charge clock; see the
[charge-audio reference](../reference/garrison/README.md#electro-dragon-charge-audio-recording-version-154).
Version 155 adds Bowler's original windup takes, including the fresh-target charge offset
and natural one-shot tails; see the [Bowler reference](../reference/garrison/README.md#bowler-windup-audio-recording-version-155).

The importer copies 359 Ogg files (5.11 MiB) unchanged to `public/assets/audio/troops-native/` and writes `reference/troop-sounds/sounds.json`. `--check` verifies both against `reference/full-client/manifest.json`. An already shipped sample can supply a missing local source only when its SHA-256 matches that same source pin. Edited outputs cannot supply trusted source bytes; corrupt authoritative cache entries still fail validation.

| Troop     | Deploy                                                     | Attack                                                                                          | Death                                           |
| --------- | ---------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| Barbarian | Barbarian Deploy: `barb_deploy_11` and two more takes, 40% | Barbarian Attack: `barbarian_sword_swing_hit_14` and two more takes, 40%, pitch 0.9–1.1         | Barbarian Die: `barbarian_death_01`, `_02`, 50% |
| Archer    | Archer Deploy: `archer_deploy_09` and two more takes, 70%  | Archer Attack                                                                                   | Archer Die                                      |
| Wizard    | Wizard Deploy                                              | One effect per level: `ps_chr_WizardAttack_01` at levels 1–3, then `_Lvl2`, `_Lvl3` and `_Lvl4` | Wizard Die                                      |

Units created by other units, such as Golemites and Lava Pups, have only the effects their rows name. A level row names an effect only when it changes, so the import carries the last one forward; the Wizard's and Valkyrie's attacks change with level.

All of the client's Home Village destroy effects (Building Destroyed, Town Hall Destroyed and the wall levels) use the same sound, `building_destroyed_01` at 80% and pitch 0.85–0.95, so a destroyed building plays Building Destroyed.

## Takes

An effect's rows that name a sound are read as alternative takes, and one plays per event. They are numbered takes of one line, such as `barb_deploy_11`, `barb_deploy_11v2` and `barb_deploy_11v3`; playing all three together would be a chorus. This is an interpretation, because no column of `effects.csv` says how the rows combine. The earlier Dragon/Balloon garrison path retains its every-row interpretation; version 146's later defenders use the shared stable-take adapter.

The take and its pitch come from a hash of the event's key: the unit's id and the event, plus the battle time for attacks. So a replay chooses the same take as the battle it records.

## When they play

- **Deploy.** Units with a captured birth time use that clock; otherwise the scene notes the battle time of the first frame that shows each deployed unit. Units already on the field when the sound log starts, or after a seek, are noted silently, so seeking through a replay doesn't fire a burst of deploys. Explicitly marked summoned/clone bodies play no deploy sound. Source death-spawned units such as the split Super Hog and Rider retain their named deployment voices at their captured birth times.
- **Attack and hit.** Most attacks use the scene's log of combat events against buildings or defenders, live or replayed. Captured Electromite/Electro Dragon/Super Wizard arcs and Meteor Golem packets keep their own timelines:
  - a melee blow is the attack and the hit at once;
  - a shot attacks at its launch and hits at its impact;
  - a breath attacks.

  A seek starts the log afresh.

- **Death.** A unit's `defeatedAt`, which every fallen unit carries.
- **Destroyed building.** Logged from its `destroy` event, like attacks.
- **Spells.** The game's own spell casts record when they were cast, their first pulse, the time between pulses and how many have resolved. The fall plays at the cast. The landing and charge play after the row's `DeployTimeMS`, as the client's spell timeline runs. Each resolved pulse plays the hit, so a Lightning Spell's bolts and every Healing Spell pulse sound.
  - A battle drops a cast as soon as it ends, while its last pulse may still be sounding, so the log keeps each cast's timeline until it has played out.
  - Older battles without cast records have their fall and landing logged from the cast event instead.

The cues join the defenses' cues in the shared battle-clock player (`SampleAudio.sync`). So they follow pause, battle speed and replay seeking, and at most four voices of one sample play at once, out of 32 in total.

## Loading

Nothing is fetched at boot. When a battle opens with sound on, the scene fetches the sounds of the army's troops, its carried Heroes/pets, spells and the destroyed-building effect. It then fetches each new unit kind's or spell's sounds the first time one appears. A troop's sounds are about 30–60 KB (the Barbarian's eight files are 58 KB).

Failed downloads retry after five seconds, doubling to a five-minute maximum; the browser's
`online` event makes them eligible immediately. Presentation checks these retries even when
the same battle or replay is paused. Pending and successful requests stay deduplicated.
Only the current battle's wanted files retry, including its undeployed army, Heroes/pets and
uncast spells after roster changes. Recovery does not advance the battle or play paused cues.

Troop, pet, spell and equipment downloads carry browser `integrity` values from the pinned
source SHA-256 hashes. A corrupt HTTP 200 response therefore follows the same retry path as a
failed request, including when its length matches the original file. Retries use `cache: reload`
so a broken HTTP-cache response cannot keep supplying the same bytes. The runtime service worker
already verifies source bytes before storing them in its own release cache.

The shared sample decoder quarantines rejected encoded data instead of retrying it every frame.
Registering fresh bytes can recover that sample; an older pending success or failure cannot
replace or discard the newer registration. Successfully decoded samples remain deduplicated,
and compressed bytes are released once decoding completes. This does not change combat, source
volume/pitch, replay clocks or voice limits. Browser checks exercise both 503 and same-length
corrupt responses through cooldown and reconnect recovery while playback stays paused.

## Pet and friendly healing cues

Pet deploy/attack/hit/death effects now come from their own `pets.csv` rows. Phoenix's waiting
bird remains silent until its controller resets `spawnedAt` at hatch. Removing the Egg is
not a casualty and produces no false death sound; its row names only a death effect.
Native healing effects identify their healing weapon, so friendly casts and impacts reach
the same sound logger as attacks. Unicorn plays its original `clash_pet_horse_heal_01.ogg`
cast at 80% volume and 0.95–1.05 pitch, plus its source hit effect. Phoenix's hatch uses
`pet_phoenix_deploy_01.ogg` at 90% and fixed pitch 1. These use the existing local simulation
event times; this presentation change does not change combat or advance the replay version.

The shared sample player supplies pause, mute, speed, seek offsets and voice caps. Browser
checks verify cold carried-pet loading with no actors deployed, actual Unicorn healing and
Phoenix hatch nodes, pause/resume, speed, mute and cleanup. Unit checks cover all pet actors,
source sample parameters, lifetimes, silent waiting Phoenix and the healing effect path.
`tests/test_native_troop_sound_import.py` checks verified offline reuse, altered outputs,
corrupt cache entries and unpinned paths.

Booger adds its four unchanged source deploy/attack/hit/death samples. A carried Sneezy
warms these before deployment in combat version 102, alongside the pet's own samples.
Browser checks verify the Booger deploy cue reaches Web Audio at its recorded birth time.

Frostmite adds its original deploy and jump-death samples. A carried Frosty warms the
samples before deployment in combat version 104; the jump cue is dated at its single-use
attack launch. Its original ballistic projectile and splat replace the spent creature.

Version 105 also warms existing Yetimite and Firemite samples from carried Yetis and
Furnaces before deployment. Their single-use defender jumps play the original death cue
at launch, when the ballistic projectile replaces the creature. Desktop and phone checks
verify those cues reach actual Web Audio nodes through portable replay seeks.

Version 107 warms Electromite's four existing source events from a carried Super Yeti.
A committed chain records the original attack sound once and the original hit sound at
each reached target's scheduled time. Those cues retain the captured tier and survive
the one-use caster's disappearance, alongside its existing death cue. The ten-second
record horizon matches shared sound seeking; desktop and phone checks exercise actual
attack and hit Web Audio nodes after portable replay seeks.

Version 108 adds the three original `Meteor_Golem_Projectile_Hit` takes, named by the
Meteor Golem projectile's `DestroyedEffect`. Character `HitEffect` is empty, so these
use a separate `projectileHit` event. Carried golems warm both body families and their
samples. Captured throw packets preserve the original actor's tier and scheduled times
through its split, death and replay seeks; each cast and impact plays once. The importer
also pins `logic/projectiles.csv`, and the complete 338-file catalog reproduces unchanged
Ogg bytes. Phone/desktop checks exercise actual throw and impact Web Audio nodes.

Version 109 adds `electro_dragon_sfx_atk_01.ogg` for `Electro Dragon Pre Attack`,
bringing the catalog to 339 unchanged files. Charge audio is a source one-shot, at 50%
volume and fixed pitch, stopped on cancellation/firing and held across native Freeze.
Its offset follows active audio time independently of attack slowdown. Captured strikes
retain the primary attack, secondary chain and per-target hit cues through caster death
and reverse seeks. Primary attack uses the original 90% volume and 0.95–1.05 pitch;
chain uses 40% and 0.9–1; hit uses 20% and 0.5–0.7. Carried dragons warm all samples
before deployment. Phone/desktop checks exercise all four events in actual Web Audio.

Version 110 retains Super Wizard's original `ChainAttackEffect`, using the already shipped
`tesla_zap_01.ogg` at 40% volume and 0.9–1 pitch. Each captured secondary plays one chain
and one hit cue; the primary plays its original attack and hit. The sample count remains
339 while the effect catalog reaches 354. Captured tiers and timestamps survive caster
removal and reverse seeks, and identical-roster battle warming loads every sample before
deployment. Phone/desktop checks exercise actual primary and branch Web Audio nodes.

Version 111 captures Super Archer launches for its full piercing flight. One original
`ice_archer_fire_01.ogg` cue plays at launch, with source volume 50% and pitch 0.9–1,
through caster removal and replay seeks. Its character hit effect is silent; crossing
targets add particles without inventing an impact sound. The existing 339-file catalog
is unchanged. Node-generated phone/desktop replay checks exercise the actual firing node.

Version 113 adds the unchanged `overgrowth_spell_retract_01.ogg` sample, bringing the
catalog to 340 files (4.85 MiB) and 357 effects. The original 2×2, 3×3 and 4×4 root stop
records all use that sample at 80% volume and pitch 0.8–1. Captured root deadlines schedule
one deterministic cue per structure, retaining ten seconds of expired history for reverse
seeks. Overlapping casts extend the same deadline; later root cycles receive new keys.
Carried Overgrowth and retained roots warm the sample before it is needed. The shared
player normalizes sub-nanosecond clock roundoff at a cue boundary; future cues remain
silent. Browser checks exercise actual retraction nodes at the expiry tick.

## Tests

`tests/troop-sounds.test.ts` checks:

- the client rows and the per-level Wizard attack;
- that every shipped file matches its pin;
- that a take is chosen stably, with its pitch in range, and that keys spread over all of the takes;
- deploy and death cues, and their silence after a seek;
- attack and ruin logging;
- each spell's effects and their per-level variants;
- a Lightning Spell's fall, landing, charge and bolt, which keep sounding after the battle drops the cast;
- the logged casts of older battles.

`tests/browser/troop-sounds.spec.ts` runs at phone size. It checks that boot fetches no troop sound and that a Barbarian-only battle fetches only the Barbarian's sounds. It then checks that the deploy, hit and death sounds and a Rage Spell's falling bottle actually start playing.

`tests/troop-sound-loader.test.ts` checks failed HTTP, network and response-body requests,
bounded backoff, reconnects, deduplication and changing battle rosters.
`tests/browser/troop-sound-recovery.spec.ts` returns a real 503 for Frost Flake's activation
sample, then verifies automatic and online recovery with unchanged paused replay state.

Not included: the heroes' other sounds (the client's hero rows name only hits, so the rest presumably play from their animations), Siege Machine special effects and movement sounds. Fireball, Frost Flake, Spiky Ball and Dark Orb additionally import their declared equipment cues; other ability-specific effects still need their own source mapping.

Version 114 retains Overgrowth's cast timeline after its one-pulse live record disappears.
The original vial and level-specific field cues now reconstruct on a fresh seek beyond
the pulse, using the same keys as live playback. The live event log skips these captured
casts to avoid duplicates. Retained casts request their samples even when no buildings
were rooted. No samples or sound effects are added; the catalog remains at 340 files and
357 effects. See [cast presentation](history/HERO-VERSIONS.md#version-114-original-overgrowth-cast-and-field).

Version 115 retains Freeze casts after their live pulse disappears. Original bottle and
landing cues reconstruct on a fresh seek using captured cast keys, including cold sample
loading with no live spells or deployed actors. The live cast log skips captured Freeze
casts, preventing duplicates. Original volume and pitch remain unchanged; the catalog
still contains 340 files and 357 effects. See
[Freeze cast presentation](history/HERO-VERSIONS.md#version-115-original-freeze-spell-casts).

Version 116 reads additional captured cast cues from `nativeSpellCastHistory`, enabled
by the recording's versioned `nativeSpellArt` list (Jump in version 116). The live cast
log skips these names so each original key plays once. Cold replay views request samples
from retained history even after all live and remaining Jump spells disappear. Existing
Jump bottle and deployment samples retain their original source parameters; the catalog
remains at 340 files and 357 effects. See
[Jump cast presentation](history/HERO-VERSIONS.md#version-116-original-jump-spell-fields).

Version 117 adds Rage and Haste to the versioned captured-cast presentation list. Original
bottle and deployment cues reconstruct from the shared history without duplicate live
log entries. Cold late-history views request samples even with no live or remaining
spells or deployed actors. Source volume/pitch remain 90%/0.75 for Rage's deployment and
70%/0.97 for Haste's. No samples or sound effects are added: 340 files and 357 effects
remain. See [field presentation](history/HERO-VERSIONS.md#version-117-original-rage-and-haste-fields).

Version 118 adds Healing and Poison cast history. Healing preserves its original bottle,
landing and per-pulse sound keys once each; Poison's landing is the source `deploy2`
phase. Original pulse volume/pitch and late-history sample warming remain in use. The
catalog remains at 340 files and 357 effects. See
[Healing and Poison fields](history/HERO-VERSIONS.md#version-118-original-healing-and-poison-fields).

Version 119 draws Healing's original pulse graphics with the existing
`spell:<id>:hit:<index>` sound keys. It adds no cues, samples or voices; pulse volume,
pitch and timing remain unchanged. See
[Healing pulse graphics](history/HERO-VERSIONS.md#version-119-original-healing-pulse-graphics).

Version 120 retains Clone and Invisibility cast audio in the shared history. Both use
their existing bottle cue at 80% volume and 0.95 pitch. Deployment remains 95%/0.97 for
Clone and 90%/1.0 for Invisibility. Source field art adds no cues or samples; the catalog
remains at 340 files and 357 effects. See
[Clone and Invisibility fields](history/HERO-VERSIONS.md#version-120-original-clone-and-invisibility-fields).

Version 121 retains Recall's original cast cues after its single live pulse ends.
The bottle remains 80%/0.95 pitch; the landing belongs to `deploy2` at 100%/1.0 pitch.
Cold retained-history views warm the existing samples, with no new catalog entries. See
[Recall cast effects](history/HERO-VERSIONS.md#version-121-original-recall-cast-effects).

Version 122 adds the original Recall return cue `RecallRedeployAuraTop` and its
13,999-byte `recall_spell_back_01.ogg` sample. Captured primary redeployment events
produce one stable cue each, at 100% volume and 1.0 pitch; disappearance remains silent.
The loader warms this separate effect only when the new transition capability needs
it, leaving version 121's cast sound list unchanged. The catalog contains 341 files
and 358 effects. See
[unit Recall transitions](history/HERO-VERSIONS.md#version-122-original-unit-recall-transitions).

Version 136 adds Seeking Shield's declared `trollBoulder_destroyed` root and the original
`rock_troll_explo_01.ogg` sample at 40% volume and 98–102% pitch. The projectile declares no
separate bounce effect: only its final or early-ended leg plays the destroyed cue. Ordinary
Champion hit audio does not double these equipment contacts. The catalog now contains 364 effects
and 347 sound files. See [Seeking Shield source details](../reference/seeking-shield/README.md).

## Electro Boots passive activation

Version 140 plays `Ability_Electro_Boots` at each captured passive deployment or aura restoration,
using the unmodified `ability_electro_boots.ogg` at source volume 100%, pitch 1 and zero delay.
A decoded cue replaces the generated deployment tone while preserving vibration. Art readiness
is independent of audio readiness. Pause, seek, muted playback and missing-file retries use the
shared sample lifecycle. The catalog contains 365 effects and 348 sound files. See [Electro Boots
source details](../reference/electro-boots/README.md).

## Meteor Staff source phases

Version 142 adds the equipment-only `MPMeteorStaffSpell` source entry alongside the 18 player
spells. Three unchanged fall takes play at cast time at 70% volume; three impact takes play at
the source visual deployment, 800 ms later, at 100% volume. Both use 95–105% pitch and the shared
deterministic take selector. The physical damage remains at 1.1 seconds. An enabled carried
Meteor Staff warms all six samples before the Prince's first periodic cast. Decoded fall audio
replaces generated cast tones independently of art readiness. Version 141 and earlier neither
play nor preload these new samples. The catalog contains 367 effects and 354 sound files.
See [source phases and lifecycle details](../reference/meteor-staff/README.md#version-142-original-presentation).


## Attacking Bowler impact phases

Version 158 follows every Bowler projectile's source `BounceEffect` and `DestroyedEffect`.
The first contact uses `rock_troll_hit_02.ogg` at 50% volume, 96–104% pitch; the second landing
uses the existing `rock_troll_explo_01.ogg` at 40% volume, 98–102% pitch. Both have zero delay.
Captured exact impact clocks restore one-shot tails after seeks and survive the thrower's
death. Decoded cues cover generated impact tones; missing samples retain fallback and retries.
Older player Bowler battles keep their original preload list. One new 17,176-byte original
Ogg brings the catalog to 374 effects and 360 files. See the [source bindings and scope](../reference/attacking-bowler/README.md#original-boulder-impact-audio-recording-version-158).


## Attacking Bowler pre-attack takes

Version 159 binds the attacking character's `trollAttack` source effect at 70% volume,
98–102% pitch and zero delay. Both original throw takes already ship for defending Bowler.
A separate active-wall-time age holds during Freeze/stun and resumes at its saved offset;
completed releases retain natural one-shot tails. Fresh targets preload the existing 1.1 s
initial charge, while repeat windups begin after recovery. Older player battles keep their
previous throw silence and preload list; defending bindings remain independent. No new asset
or effect is added. See [the alignment convention and limits](../reference/attacking-bowler/README.md#original-attacking-throw-audio-recording-version-159).


## Defending Bowler impact phases

Version 160 follows the defending character's actual projectile links for the first bounce
and final shatter. It reuses the source samples and settings introduced for attacking boulders
in version 158, reading existing resolved impact times and stable attack ordinals. Released
cues survive Freeze/death and reconstruct after seeks. Enabled Bowler reserves warm both
samples before deployment; older garrison replays preserve their previous impact silence and
preloads. The catalog remains at 374 effects and 360 files. See [source links and validation](../reference/garrison/README.md#bowler-bounce-and-shatter-audio-recording-version-160).


## Super Wizard preparation sample (version 200)

Super Wizard's source character names `Electro Dragon Pre Attack`. The
regenerated sound catalog now includes that binding, allowing the ordinary
home/battle roster prewarm to decode its already shipped original sample.
No new audio file or effect definition is added. Its source volume is 0.5,
pitch is 1 and delay is zero.

The shared attack-phase journal records independent fresh/repeat takes with
active wall-time age. Freeze/stun hold and suppress an active take; recovery
waits before the next take; forced retargeting discards an unfinished take.
Completed takes retain their natural tails. Bowler keeps its existing journal,
keys and source samples. Versions 199 and earlier retain the previous Super
Wizard sound path without a journal. See [source evidence and actual portable/Web Audio checks](../reference/attacking-super-wizard/README.md#recording-version-200-source-preparation-sound).


## Super Bowler preparation takes (version 202)

Super Bowler now uses its declared sound-only `SuptrollAttack` effect. The
importer includes the two original `sup_troll_atk_01/02.ogg` takes, adding
37,335 bytes while preserving every prior sample. Their source volume is
0.7 and pitch range is 0.98–1.02. The catalog contains 362 samples and 375
effects and reproduces from pinned source tables and original audio.

Its shared phase journal preserves the source 1.1-second initial precharge,
waits through recovery, holds active wall-time age during Freeze/stun and
cancels unfinished takes on retargeting or defeat. Completed takes keep their
natural tails. Versions 201 and earlier retain their former sound path without
the new journal. Ordinary Bowler and Super Wizard preserve their existing
behavior. See [source limits and actual portable/Web Audio checks](../reference/attacking-super-bowler/README.md#recording-version-202-preparation-audio).


## Super Bowler landing sounds (version 203)

The first two landings now play `suptrollBoulder_bounce` from the original
`sup_troll_rb_01.ogg` (11,803 bytes). The third reuses the original
`trollBoulder_destroyed` sample. Their source volumes are 0.5 and 0.4, with
pitch ranges 0.96–1.04 and 0.98–1.02. The regenerated catalog contains 363
samples and 376 effects, preserving every prior file.

Resolved projectile clocks enter a separate ten-second audio journal that
survives caster defeat and reconstructs through portable seeks. Decoded
originals cover the generated contact tone without duplicate presentation
log entries. Ordinary Bowler impacts, Super Bowler preparation takes and all
physical combat remain unchanged. Versions 202 and earlier retain their
previous sound path. See [source evidence and Web Audio checks](../reference/attacking-super-bowler/README.md#recording-version-203-bounce-and-final-contact-audio).


## Wall Breaker family contacts (version 207)

Ordinary and Super Wall Breaker contacts use the existing original
`wall_breaker_attack_01.ogg` at volume 0.7/pitch 0.95–1.05 and
`cannon_fire3.ogg` at volume 0.6/pitch 0.9–1.1. The existing single-attack
clock reconstructs both cues after forward/backward seeking. The live log
skips duplicate entries. Death samples remain `wall_breaker_die_01.ogg`
(volume 0.7/pitch 0.95–1.1) and Super Wall Breaker's `mortar_hit_01.ogg`
(volume 0.8/pitch 0.6–0.8). When decoded, these original death samples cover
the generated explosion tone and retain its feedback. Failed clips keep
the tone until retry succeeds, including while playback stays paused.
The imported catalog and every sample file remain unchanged. See
[source keys, physical-state comparisons and Web Audio checks](../reference/attacking-wall-breaker/README.md#recording-version-207-contact-audio).

Rolling Log Launcher shots now reconstruct their original launch sample and
physical contact samples from the captured log records, including after rewind
or caster loss. Live event logging skips these owned launch/hit cues so contacts
play once. Scheduled future contacts and expired cues are excluded. Version 223
and earlier keep their original event-log sounds. This is presentation-only and
does not change combat or replay versions; see the [rolling corridor reference](../reference/attacking-log-launcher/README.md).
