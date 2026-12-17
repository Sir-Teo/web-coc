# First hero and Town Hall progression (historical)

Implemented September 10, 2026. This pass adds the first playable hero and explicit building level gates to the existing local game. It does not reproduce the complete live game's progression or hero system.

This note records the initial King implementation and its early follow-up changes.
Its fixed ability counts, local economy curves and unfinished-feature statements are
historical, not the current game rules. For the current implementation, use:

- [Heroes, equipment and pets](NATIVE-HEROES.md) for the six-hero roster, client-backed abilities, caps and defending heroes.
- [Hero's Journey](HEROES-JOURNEY.md) and [Treasury](TREASURY.md) for Journey rewards and Star Bonus ore.
- [Campaign rules](CAMPAIGN-RULES.md) and [Dark Elixir Storage](DARK-ELIXIR-STORAGE.md) for campaign Dark Elixir and storage accounting.
- [Town Hall tiers](TOWNHALL-TIERS.md), [Army Camp progression](CAMP-PROGRESSION.md), [facility progression](FACILITY-PROGRESSION.md) and [troop progression](TROOP-PROGRESSION.md) for the explicit current progression tables.

## Reference decisions

- Supercell's [May 2026 update](https://supercell.com/en/games/clashofclans/blog/release-notes/may-update/) moves the Barbarian King and Hero Hall to Town Hall 4. Hero Hall 2 remains a Town Hall 8 unlock. Early King strength scales with Town Hall level.
- Supercell's [Heroes & Pets support page](https://support.supercell.com/clash-of-clans/en/articles/about-heroes-pets-9.html) describes reusable heroes, Hero Hall requirements, and the early hero progression change. Permanent hero upgrades begin at Town Hall 7; the default equipment effects are available with the early King. This implementation has no recovery timer.
- Building ceilings for TH1–8 were originally checked against [Clash Ninja's maximum-level tables](https://www.clash.ninja/guides/max-levels-for-each-th). They are now pinned against the client's own tier tables in [reference/townhall](../reference/townhall/README.md), which agree with that column and supply every later tier through Town Hall 18; see [TOWNHALL-TIERS.md](TOWNHALL-TIERS.md). The catalog remains a subset. Building counts, housing, costs, timers, health and damage that the pinned tables do not cover are still local values.
- [Hero Equipment](https://supercell.com/en/games/clashofclans/blog/news/introducing-hero-equipment/) separates abilities into equipment. The default loadout implements Barbarian Puppet and Rage Vial. The TH8 Blacksmith now supports inventory, loadouts, ore balances and upgrades through level 9; see [BLACKSMITH.md](BLACKSMITH.md). Normal ore rewards remain unfinished.

## Updated combat reference

The initial combat estimates have been superseded by [KING-COMBAT.md](KING-COMBAT.md): explicit level 1–20 base values and upgrade prices/timers, 50%/75%/100% early Town Hall scaling, native range/movement, and level-1 Barbarian Puppet/Rage Vial effects. The defaults work from TH4; automatic activation is on lethal damage. The TH8 equipment inventory and Blacksmith are now implemented through level 9; defending heroes and normal ore rewards remain unfinished.

## Playable behavior

Build the Hero Hall at TH4 to unlock a level-1 Barbarian King. Army → Heroes opens his panel. In an attack, select his card or press H, then tap clear ground outside the red boundary. Once deployed, tap his card or press H to activate both default items from TH4. They restore a fixed amount of health, grant 10 seconds of enhanced movement and damage to the King, and summon eight boosted Barbarians in two waves. Automatic activation occurs on lethal damage if the items are unused. Both items activate once per attack. Summons do not consume army housing or alter deployed-troop records.

Before building a Blacksmith, the King's equipped items can be inspected
from the Hero Hall. Barbarian Puppet shows the summon count and level rule.
Rage Vial shows its damage bonus, movement bonus, and duration. These
values come from the same pinned ability rows used in battle. The Details
table is Web CoC's presentation.

The King uses a shared portrait identity and four directional idle/walk/attack sets; see [KING-ART.md](KING-ART.md). The King is separate from the camp army and can attack alone. Defeat never removes him from the village; each fresh attack restores his health and ability. Practice uses the same deployment and combat rules while preserving home troops, spells, and resources. Result history records the hero level and whether his ability was used. Spring Traps deal half damage to heroes and cannot eject them.

At TH7, build a Dark Elixir Drill and Storage. Drills use the pinned per-level production and internal capacity tables, pause while upgrading, and credit elapsed offline production until full (see [collector catch-up](TOWNHALL-TIERS.md#offline-collector-catch-up-november-17-2026)). Storage provides 10,000 capacity per level; uncollectable overflow remains in the drill. Hero upgrades consume dark elixir, occupy one builder, disable deployment while upgrading, and complete once even after reload. Gems can finish an upgrade immediately. The local King cap is 1 before TH7, 10 at TH7/Hero Hall 1, 20 at TH8/Hero Hall 2, 30 at TH9/Hero Hall 3 and 110 at TH18/Hero Hall 12.

## Progression and migration

`src/game/progression.ts` defines independent level ceilings for each building at every supported Town Hall. New construction is locked until the first nonzero ceiling; info panels show the actual Town Hall needed for the next level. Army → Progression lists unlocks and cap increases across all eighteen tiers.

Old villages keep their buildings, levels, army, and resources even when a newly introduced requirement would lock a new construction. The established starter village also retains its demo facilities. Old saves initialize dark elixir to zero; the King is granted only after a completed Hero Hall exists. Validation rejects invalid hero levels, malformed upgrade timers, negative dark elixir, and heroes without a completed hall.

The former linear storage curve made some newly available higher-level upgrades impossible to afford. Early storage levels retain their existing capacity. Above level 5, storage grows by 50% per level. A test checks every available construction/upgrade against its Town Hall's maximum storage, including the next Town Hall itself. These are local economy values; exact live costs/capacities remain future work.

## Verification and limits

Model tests cover unlock completion, builder/resource gates, one-time offline completion, gem finishing, legacy saves, malformed hero state, collector overflow/downtime, hero-only attacks, blocked/duplicate deployment, manual and automatic equipment activation, summons, spring immunity, defeat/reuse, result records, level tables, and upgrade affordability. Browser tests cover hero art, real pointer deployment, H activation, upgrade persistence, and portrait/landscape control reachability.

Remaining hero gaps: ore income beyond the Star Bonus (Clan War and Hero Journey rewards), and exact combat/economy tuning. Dark elixir is earned from drills; campaign villages do not yet award dark loot. Existing simplified building counts, research caps, troop unlocks and army housing still need explicit progression tables.


## Town Hall prerequisites tied to hero unlocks

The retained [Hero Hall dossier](../reference/official-wiki/heroes-pets/hero-hall.md#mechanics) describes unlocking the heroes available at the current Town Hall before advancing. The pinned Hero Hall and hero rows establish building tiers and unlocks. The slot counts come from `TAVERN_LEVEL_TO_HERO_SLOT_COUNT`.

| Town Hall upgrade | Completed Hero Hall | Hero unlocked | Active attack slots before → after |
| --- | ---: | --- | --- |
| 4 → 5 | 1 | Barbarian King | 0 → 1 |
| 8 → 9 | 2 | Archer Queen | 1 → 1 |
| 9 → 10 | 3 | Minion Prince | 1 → 2 |
| 11 → 12 | 5 | Grand Warden | 2 → 3 |
| 13 → 14 | 7 | Royal Champion | 3 → 4 |
| 15 → 16 | 9 | Dragon Duke | 4 → 4 |

Hero Hall 1 is available at Town Hall 4 and unlocks the Barbarian King and first attack slot. The first Hall must finish construction before the Town Hall can advance to level 5. The pinned rows establish the Hall and King unlock, and the retained dossier describes the prerequisite for heroes available at the current Town Hall. The web game now supports [Hero Banner placement](NATIVE-HEROES.md#hero-banner-evidence-and-limits). Requiring every banner before a Town Hall upgrade remains unverified.
