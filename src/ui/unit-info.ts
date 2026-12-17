import { spellLimitForVersion, troopLimitForVersion } from '../game/replay';
import { levelBoost } from './level-boost';
import {
  BUILDINGS,
  SPELLS,
  TROOPS,
  isSpellKind,
  unlockTownHall,
  type ResearchKind,
  type SpellKind,
  type TroopKind,
} from '../game/data';
import { formatTime as time, type GameModel } from '../game/model';
import { TROOP_UNLOCK, troopFacility } from '../game/army-unlocks';
import { isSiege, superMinimum, superOriginal } from '../game/special-troops';
import { combatUnitStats } from '../game/native-units';
import { flameFlingerBurstStats } from '../game/native-flame-flinger';
import { superDragonBurstStats } from '../game/native-super-dragon';
import { nativeRow, spellRow, num } from '../game/native-data';
import { rageModifiers } from '../game/native-rage';
import {
  invisibilitySeconds,
  HEAL_PULSES,
  freezeSeconds,
  jumpSeconds,
  cloneHousing,
  CLONE_LIFETIME,
  recallHousing,
  reviveFraction,
  HEAL_HERO_MULTIPLIER,
  SPELL_PULSE_INTERVAL,
  RAGE_LINGER,
  SPELL_SOURCE,
} from '../game/spell-progression';
import { spellUnlockLabel } from './army-roster';
import { researchQuote } from './research-queue';
import { spellCombatGuide } from './spell-combat-guide';
import {
  troopAttackTargets,
  troopCombatGuide,
  troopSummonsOnly,
  troopFavoriteTarget,
  troopMovement,
} from './troop-combat-guide';
import { troopDetailAvailability, troopDetailDescription } from './troop-details';
import { spellDetailAvailability, spellDetailDescription } from './spell-details';
import { resource } from './icons';
import { damageNumber, html, n } from './menu-controls';
import { unitWindow } from './unit-window';

function unitInfoResearch(m: GameModel, kind: ResearchKind) {
  const spell = isSpellKind(kind);
  const original = spell ? undefined : superOriginal(kind);
  const base = original ?? kind;
  const name = isSpellKind(base) ? SPELLS[base].name : TROOPS[base].name;
  const q = researchQuote(m, base);
  const available = m.laboratory;
  const requiredTownHall = unlockTownHall('laboratory');
  const buildingLab = m.state.buildings.some((b) => b.kind === 'laboratory' && b.constructing);
  const note = q.max
    ? 'Maximum permanent level reached.'
    : q.active
      ? `Research in progress · ${name} level ${q.nextLevel}`
      : !available
        ? m.townhallLevel < requiredTownHall
          ? `Research unlocks at Town Hall ${requiredTownHall}.`
          : buildingLab
            ? 'Complete Laboratory construction to begin research.'
            : `Build a Laboratory to research this ${spell ? 'spell' : 'troop'}.`
        : q.gated
          ? q.reason
          : m.state.research
            ? 'The Laboratory is busy.'
            : 'Open the Laboratory to review this upgrade.';
  return `<section class="troop-detail-research" data-${spell ? 'spell' : 'troop'}-research-kind="${base}"><span class="${spell ? 'detail-research-label' : 'eyebrow'}">PERMANENT RESEARCH</span><strong>${html(original ? name + ' · ' : '')}Level ${q.level}${q.max ? ' · Max' : ` → ${q.nextLevel}`}</strong><small>${html(note)}${q.active && m.state.research ? ` · <b data-research>${time((m.state.research.end - m.clock) / 1000)}</b> remaining` : ''}</small>${q.max || q.active ? '' : `<span class="troop-research-quote">${resource(q.researchResource)} <b>${n(q.cost)} ${q.currency}</b> · ${time(m.researchSeconds(base))} · Lab level ${q.requiredLab}</span>`}</section>`;
}
export function troopInfo(m: GameModel, kind: TroopKind) {
  const level = m.battle ? m.troopLevel(kind) : m.armyLevel(kind),
    displayLevel = m.troopDisplayLevel(kind) + level - m.troopLevel(kind),
    d = m.troopStats(kind, level),
    native = combatUnitStats(kind, level, m.battle),
    direct = !troopSummonsOnly(native),
    burst =
      kind === 'superdragon' && (!m.battle || m.battle.nativeSuperDragonBurst)
        ? superDragonBurstStats(native.level)
        : undefined,
    flameBurst =
      kind === 'flameflinger' && (!m.battle || m.battle.nativeFlameFlingerBursts)
        ? flameFlingerBurstStats(native.level)
        : undefined,
    stoneSlammer = kind === 'stoneslammer' && (!m.battle || !!m.battle.nativeStoneSlammerAttacks),
    rollingLog = kind === 'loglauncher' && (!m.battle || !!m.battle.nativeLogLauncherPiercing),
    launcher = kind === 'trooplauncher' && (!m.battle || !!m.battle.nativeTroopLauncherFriendly),
    guide = troopCombatGuide(kind, native, {
      battle: m.battle,
      superDragonBurst: !m.battle || !!m.battle.nativeSuperDragonBurst,
      stoneSlammerAttacks: !m.battle || !!m.battle.nativeStoneSlammerAttacks,
      troopLauncherFriendly: !m.battle || !!m.battle.nativeTroopLauncherFriendly,
      logLauncherPiercing: !m.battle || !!m.battle.nativeLogLauncherPiercing,
      drillSurfaceWalls: !m.battle || !!m.battle.nativeDrillSurfaceWalls,
      flameFlingerWallPulse: !m.battle || !!m.battle.nativeFlameFlingerWallPulse,
      flameFlingerBurnOverlap: !m.battle || !!m.battle.nativeFlameFlingerBurnOverlap,
      flameFlingerBursts: !m.battle || !!m.battle.nativeFlameFlingerBursts,
      siegeBarracksTroops: !m.battle || !!m.battle.nativeSiegeBarracksTroops,
      wallWreckerWindup: !m.battle || !!m.battle.nativeWallWreckerWindup,
      battleDrillWindup: !m.battle || !!m.battle.nativeBattleDrillWindup,
    }),
    original = superOriginal(kind),
    power = levelBoost(m, 'army'),
    boostNote =
      power && level > m.troopLevel(kind)
        ? `<p class="hero-stats-note potion-level">${power.name} · Researched ${original ? `${TROOPS[original].name} ` : ''}level ${m.troopLevel(original ?? kind)} · ${power.left}</p>`
        : '',
    description = troopDetailDescription(kind, d.description);
  const healingStats = d.healer ? native : undefined;
  const heroHealingScale =
    kind === 'healer' && m.battle && !m.battle.nativeHealerHeroScaling
      ? 0.55
      : (healingStats?.heroMultiplier ?? 1);
  const target = d.healer
    ? healingStats?.airTargets
      ? 'Friendly ground and air troops'
      : 'Friendly ground troops'
    : troopFavoriteTarget(native);
  const tactic =
    guide.tactic ??
    (d.healer
      ? kind === 'druid'
        ? `Heals friendly ground and air troops with bouncing pulses, then stops healing and transforms into a Bear that targets defenses. The Bear keeps the Druid's health percentage. Heroes receive ${Math.round(heroHealingScale * 100)}% healing.`
        : `Deploy behind a ground army. Healing pulses land where the ally was when cast, restoring nearby ground troops. Heroes receive ${Math.round(heroHealingScale * 100)}% healing. Additional Healers have diminishing effectiveness; eight or more add no further healing to the same group.`
      : kind === 'dragon'
        ? 'Fly over walls and burn clustered buildings. Dragons have no favorite target, so clear outer buildings to guide them toward Air Defenses.'
        : kind === 'pekka'
          ? 'Open the walls and funnel this heavy attacker into the base. Support with Healers or spells; P.E.K.K.A has no preferred target or bonus against walls.'
          : d.wallBreaker
            ? 'Let Giants draw defensive fire first. Reaching a wall deals both attack and death damage; being defeated on the way deals only death damage. Both deal 40× damage to walls.'
            : d.prefersResources
              ? 'Clear a route through the walls, then send Goblins toward storages. Loot is released with each hit, so a quick raid can pay even without a star.'
              : kind === 'balloon'
                ? 'Bombs damage nearby buildings when they land. Remove Air Defenses before sending Balloons over the walls.'
                : d.flying
                  ? 'Fly over Walls to reach exposed buildings. Support against air defenses and spread out to avoid area damage.'
                  : d.prefersDefenses || native.preferredClass === 'Defense'
                    ? 'Deploy first to draw defensive fire, then send your more fragile troops behind.'
                    : 'Spread your deployment to avoid mortar splash. Support your frontline with ranged damage and spells.');
  const rateLabel = d.healer
    ? 'Healing per second'
    : flameBurst
      ? 'Direct damage per second'
      : stoneSlammer
        ? 'Primary damage per second'
        : rollingLog
          ? 'Log damage per second'
          : 'Damage per second';
  const rows: [string, string][] = [
    original
      ? [
          'Boost requirement',
          `TH${m.superMinimumTownHall(kind)} · ${TROOPS[original].name} level ${superMinimum(kind)}`,
        ]
      : ['Unlock requirement', `${BUILDINGS[troopFacility(kind)].name} ${TROOP_UNLOCK[kind]}`],
    ['Favorite target', target],
    ...(direct
      ? ([
          [rateLabel, damageNumber((d.heal ?? d.damage) / d.rate)],
          [
            d.healer
              ? launcher
                ? 'Healing per barrel'
                : 'Healing per pulse'
              : burst
                ? 'Damage per flame'
                : flameBurst
                  ? 'Damage per projectile'
                  : stoneSlammer
                    ? 'Primary damage per hit'
                    : rollingLog
                      ? 'Log damage per hit'
                      : 'Damage per hit',
            damageNumber(d.heal ?? burst?.damage ?? flameBurst?.damage ?? d.damage),
          ],
        ] as [string, string][])
      : []),
    ['Hitpoints', n(d.hp)],
    [isSiege(kind) ? 'Siege reserve space' : 'Housing space', `${d.space}`],
    ['Movement', troopMovement(native)],
    ['Movement speed', `${d.speed} tiles/s`],
    ...(direct
      ? ([
          [
            d.healer ? (launcher ? 'Reinforcement range' : 'Healing range') : 'Attack range',
            `${d.range} tile${d.range === 1 ? '' : 's'}`,
          ],
          [
            d.healer
              ? launcher
                ? 'Barrel interval'
                : 'Healing interval'
              : burst || flameBurst
                ? 'Burst interval'
                : 'Attack interval',
            `${burst?.period ?? flameBurst?.period ?? d.rate}s`,
          ],
        ] as [string, string][])
      : []),
  ];
  if (!d.healer) rows.splice(2, 0, ['Attack targets', troopAttackTargets(native)]);
  // Keep the main health and combat stats ahead of longer ability detail lists.
  const healthRow = rows.findIndex(([label]) => label === 'Hitpoints');
  if (healthRow >= 0) rows.splice(d.healer ? 2 : 3, 0, rows.splice(healthRow, 1)[0]);
  if (d.splash) rows.push([d.healer ? 'Healing radius' : 'Attack splash', `${d.splash} tiles`]);
  if (d.healer)
    rows.push(['Hero healing per second', damageNumber((d.heal! / d.rate) * heroHealingScale)]);
  if (d.deathDamage) {
    rows.push(['Damage on destruction', damageNumber(d.deathDamage)]);
    rows.push(['Death blast radius', `${d.deathRadius} tiles`]);
  }
  if (kind === 'wallbreaker' || kind === 'superwallbreaker') {
    const battle = m.battle;
    const separateBlasts =
      !battle ||
      (kind === 'wallbreaker'
        ? battle.nativeWallBreakerWindup
        : battle.nativeSuperWallBreakerDeath);
    const attackDamage = d.damage * native.preferredMultiplier;
    const deathDamage = (d.deathDamage ?? 0) * native.preferredMultiplier;
    if (separateBlasts) {
      rows.push(
        ['Attack damage vs walls', damageNumber(attackDamage)],
        ['Death damage vs walls', damageNumber(deathDamage)],
      );
    } else {
      rows.push(['Combined blast damage vs walls', damageNumber(attackDamage + deathDamage)]);
    }
  }
  const core = rows.length;
  rows.push(...guide.facts);
  const max = m.troopStats(kind, troopLimitForVersion(m.replayRecording()?.version)(kind));
  return unitWindow(m, {
    kind,
    level: displayLevel,
    role: direct ? d.role : 'SUMMONER',
    rows,
    core,
    description,
    tactic,
    boostNote,
    research: m.battle ? '' : unitInfoResearch(m, kind),
    availability: m.battle ? undefined : troopDetailAvailability(m, kind),
    meters: {
      Hitpoints: [d.hp, max.hp],
      [rateLabel]: [(d.heal ?? d.damage) / d.rate, (max.heal ?? max.damage) / max.rate],
    },
  });
}
// Compare only scalable effects with a like-for-like maximum in the same ruleset.
function spellMeters(
  m: GameModel,
  kind: SpellKind,
  level: number,
): Record<string, [number, number]> {
  const max = spellLimitForVersion(m.replayRecording()?.version)(kind);
  const compare = (read: (level: number) => number): [number, number] => [read(level), read(max)];
  const column = (field: string) =>
    compare((l) => num(spellRow(SPELL_SOURCE[kind], l, m.battle), field));
  switch (kind) {
    case 'lightning':
      return { Damage: column('Damage') };
    case 'poison':
      return { 'Maximum DPS': column('PoisonDPS') };
    case 'heal':
      return {
        'Total troop healing': compare((l) => m.spellStats(kind, l).heal * HEAL_PULSES),
        'Total hero healing': compare(
          (l) => m.spellStats(kind, l).heal * HEAL_PULSES * HEAL_HERO_MULTIPLIER,
        ),
      };
    case 'freeze':
      return { 'Freeze duration': compare(freezeSeconds) };
    case 'invisibility':
      return { 'Spell duration': compare(invisibilitySeconds) };
    case 'jump':
      return { 'Breach holds for': compare(jumpSeconds) };
    case 'rage':
      return { 'Damage increase': compare((l) => m.spellStats(kind, l).damageBoost) };
    case 'clone':
      return { 'Housing copied': compare(cloneHousing) };
    case 'recall':
      return { 'Housing recalled': compare(recallHousing) };
    case 'revive':
      return { 'Hero returns with': compare(reviveFraction) };
    case 'bat':
      return { 'Bats summoned': column('UnitsToSpawn') };
    case 'skeleton':
      return { 'Skeletons summoned': column('UnitsToSpawn') };
    case 'heroic':
      return {
        'Damage blocked': column('ShieldProtectionPercent'),
        'Movement speed': column('SpeedBoost'),
        'Field duration': compare((l) => m.spellStats(kind, l).duration),
      };
    case 'iceblock':
      return { 'Freeze duration': column('FreezeTimeMS') };
    case 'overgrowth':
      return { 'Root duration': column('FreezeTimeMS') };
    default:
      return {};
  }
}

export function spellInfo(m: GameModel, kind: SpellKind) {
  const level = m.battle ? m.spellLevel(kind) : m.armySpellLevel(kind),
    d = m.spellStats(kind, level),
    battle = m.battle,
    currentRules = !battle || !!battle.nativeContentExpansion,
    guide = spellCombatGuide(kind, level, {
      battle,
      fullHaste: !battle || !!battle.nativeHasteTroopSpeed,
      iceBlockBuildingImmunity: !battle || !!battle.nativeIceBlockBuildingImmunity,
    }),
    power = levelBoost(m, 'army'),
    boostNote =
      power && level > m.spellLevel(kind)
        ? `<p class="hero-stats-note potion-level">${power.name} · Researched level ${m.spellLevel(kind)} · ${power.left}</p>`
        : '';
  const rows: [string, string][] = [
    ['Unlock requirement', spellUnlockLabel(kind)],
    ['Housing space', `${d.space}`],
    ['Effect radius', `${d.radius} tiles`],
    [
      'Targets',
      guide?.targets ??
        (kind === 'freeze'
          ? 'Defenses and defending troops'
          : kind === 'clone'
            ? 'Eligible friendly troops'
            : kind === 'recall'
              ? currentRules
                ? 'Deployed friendly troops and heroes'
                : 'Your own troops'
              : kind === 'jump'
                ? 'Walls beneath the ring'
                : kind === 'revive'
                  ? 'Your fallen hero'
                  : 'Ground and air troops'),
    ],
  ];
  if (guide) rows.push(...guide.facts);
  else if (kind === 'jump')
    rows.push(['Damage', 'None'], ['Breach holds for', `${jumpSeconds(level)}s`]);
  else if (kind === 'clone') {
    rows.push(
      ['Damage', 'None'],
      ['Housing copied', `${cloneHousing(level)}`],
      ['Each copy lives', `${CLONE_LIFETIME}s`],
    );
    if (currentRules)
      rows.push([
        'Ineligible targets',
        !battle || battle.nativePetCloneImmunity
          ? 'Heroes, pets, Siege Machines and Totems'
          : 'Heroes, Siege Machines and Totems',
      ]);
  } else if (kind === 'recall') {
    rows.push(['Damage', 'None'], ['Housing recalled', `${recallHousing(level)}`]);
    if (currentRules) {
      rows.push(
        ['Recall priority', 'Heroes, then larger troops'],
        ['Ineligible targets', 'Siege Machines, Totems and Clone copies'],
      );
      if (!battle || battle.nativeRecallPetCapacity)
        rows.push(['Accompanying pets', 'May use extra housing']);
    }
  } else if (kind === 'revive')
    rows.push(
      ['Damage', 'None'],
      ['Hero returns with', `${Math.round(reviveFraction(level) * 100)}%`],
    );
  else if (kind === 'freeze')
    rows.push(['Damage', 'None'], ['Freeze duration', `${freezeSeconds(level)}s`]);
  else if (kind === 'heal')
    rows.push(
      ['Total troop healing', n(d.heal * HEAL_PULSES)],
      ['Total hero healing', damageNumber(d.heal * HEAL_PULSES * HEAL_HERO_MULTIPLIER)],
      ['Healing per pulse', `${d.heal}`],
      ['Pulses', `${HEAL_PULSES} · every ${SPELL_PULSE_INTERVAL}s`],
      ['Spell duration', `${damageNumber(d.duration)}s`],
    );
  else {
    rows.push(
      ['Damage increase', `+${d.damageBoost}%`],
      ['Movement increase', `+${d.speedBoost / 8} tiles/s`],
      ['Spell duration', `${d.duration}s`],
      ['Effect lingers', `${RAGE_LINGER}s after the last pulse`],
      ['Hero effectiveness', '50% of each boost'],
    );
    if (!battle || battle.nativeRageRules) {
      const preferred = rageModifiers(nativeRow('spells', SPELL_SOURCE.rage, level), false, true);
      rows.push([
        'Movement increase with favorite target',
        `+${damageNumber(preferred.speed)} tiles/s`,
      ]);
    }
  }
  const tactic =
    guide?.tactic ??
    (kind === 'jump'
      ? 'Lay it over the wall you want opened, not over your troops. Ground troops walk straight across while the ring holds, and the wall is still standing when it closes.'
      : kind === 'clone'
        ? 'Copy what is already winning, not what is about to die. Copies are made at full health and fade after half a minute whatever happens to them.'
        : kind === 'recall'
          ? currentRules
            ? 'Recall eligible troops and heroes to redeploy them elsewhere. Heroes are selected first, then larger troops; Clone copies, Totems and Siege Machines are not recalled.'
            : 'Take troops back out of a corner they cannot win and send them somewhere better. Recalled troops return to your hand at full count; Clone copies have nowhere to go and are lost.'
          : kind === 'revive'
            ? 'Cast it where your hero fell. The hero stands back up part way healed, keeping whatever ability charge it had left.'
            : kind === 'freeze'
              ? 'Cast it over the defences that are firing, not the ones ahead. Frozen defences stop mid-reload and pick a target again when they thaw, and frozen defenders stop where they stand. It deals no damage, so it buys time rather than destruction.'
              : kind === 'heal'
                ? 'Place Healing where damaged troops will stay. Each spell heals independently, so overlapping rings stack. Heroes receive 55% of the healing; defeated troops cannot be revived.'
                : 'Lead your troops with the ring. Damage and movement increase without changing attack speed. Overlapping Rage spells do not add their boosts, and the stronger spell or hero ability boost takes effect.');
  return unitWindow(m, {
    kind,
    level,
    role: d.role,
    rows,
    core: 4,
    description: spellDetailDescription(kind, d.description, currentRules),
    tactic,
    boostNote,
    research: battle ? '' : unitInfoResearch(m, kind),
    availability: battle ? undefined : spellDetailAvailability(m, kind),
    meters: spellMeters(m, kind, level),
  });
}
