import { startEquipmentDash, stepEquipmentEffects } from './native-equipment-effects';
import { launchWardenFireball } from './native-fireball';
import { launchGiantArrow } from './native-giant-arrow';
import { launchFrostFlake } from './native-frost-flake';
import { launchSpikyBall } from './native-spiky-ball';
import { launchDarkOrb } from './native-dark-orb';
import { launchSeekingShield } from './native-seeking-shield';
import { captureElectroBootsActivation } from './native-electro-boots';
import { itemName } from './native-hero-data';
import { distance2D } from './distance';
import { BUILDINGS, TROOPS, type UnitKind } from './data';
import { flag, nativeRow, num, seconds, text, tiles, type NativeRow } from './native-data';
import { castNativeSpell } from './native-spells';
import { healUnit, unitEffects } from './native-status';
import { mergeBoost } from './native-boost';
import { friendlyCombatant } from './friendly-unit';
import { unitKindForName } from './native-units';
import {
  activeAbilities,
  heroAbilities,
  heroAbilityHeal,
  heroStatsFor,
  itemBonuses,
  type NativeBattleHero,
  type HeroAbility,
} from './native-heroes';
import type { NativeTroopContext } from './native-troops';
import type { Battle, Unit } from './model';

/**
 * Hero ability effects (version 46). The first activation triggers the hero's heal and both
 * equipped items' active abilities; passive abilities run for the whole battle. Every value comes
 * from special_abilities.csv: boosts and speeds in hundredths of a tile, times in milliseconds.
 */
const EPS = 1e-9;

/** Player (or automatic) activation: heal, then every active ability of the loadout. */
export function activateHero(
  ctx: NativeTroopContext,
  hero: NativeBattleHero,
  unit: Unit,
  townhall: number,
  at = ctx.battle.elapsed,
) {
  const knockout = unit.hp <= 0;
  const repeat = hero.repeat;
  if (!repeat) {
    hero.abilityUsed = true;
    hero.abilityAt = at;
    hero.spawned = {};
    // The first activation can rescue a hero from a knockout.
    const heal = heroAbilityHeal(hero, townhall);
    if (heal > 0 && (unit.native?.effects?.phoenixRevive?.until ?? 0) <= at + 1e-9)
      unit.hp = Math.min(unit.maxHp, unit.hp + heal);
  }
  for (const ability of activeAbilities(hero, ctx.battle.equipmentVersion)) {
    if (repeat && ability.name !== repeat.name) continue;
    const uses = num(ability.row, 'MaxActivations');
    if (uses > 1) {
      const until = at + seconds(ability.row, 'DeactivateAfterTime');
      hero.repeat = {
        name: ability.name,
        remaining: (repeat?.remaining ?? uses) - 1,
        until,
        readyAt: until + seconds(ability.row, 'ActivationCooldown'),
      };
    }
    applyAbility(ctx, hero, unit, ability, at, knockout);
  }
  const cast =
    ctx.battle.nativeFrostFlakeCasts?.find(
      (entry) => entry.sourceId === unit.id && entry.at === at,
    ) ??
    ctx.battle.nativeFireballs?.find(
      (entry) => entry.sourceId === unit.id && entry.launched === at,
    ) ??
    ctx.battle.nativeDarkOrbs?.find((entry) => entry.sourceId === unit.id && entry.launched === at);
  ctx.effect({
    type: 'trap',
    x: unit.x,
    y: unit.y,
    text: repeat ? itemName('blizzard-axe').toUpperCase() : abilityLabel(hero),
    color: 0xffcc4d,
    ...(cast ? { abilityCastId: cast.id, at } : {}),
  });
}
const abilityLabel = (hero: NativeBattleHero) =>
  hero.items.map((item) => itemName(item.slug).toUpperCase()).join(' + ') || 'ABILITY';

function applyAbility(
  ctx: NativeTroopContext,
  hero: NativeBattleHero,
  unit: Unit,
  ability: HeroAbility,
  at: number,
  knockout = false,
) {
  launchWardenFireball(ctx, unit, ability, at);
  launchGiantArrow(ctx, unit, ability, at);
  launchFrostFlake(ctx, unit, ability, at);
  launchSpikyBall(ctx, unit, ability, at);
  launchDarkOrb(ctx, unit, ability, at);
  launchSeekingShield(ctx, unit, ability, at, knockout);
  startEquipmentDash(ctx, unit, ability, at);
  const row = ability.row;
  const battle = ctx.battle;
  const duration = seconds(row, 'DeactivateAfterTime');
  const effects = unitEffects(unit);
  if (
    battle.nativeChampionHasteTargetLock &&
    ability.name === 'RoyalChampionHaste' &&
    flag(row, 'DisableRetargeting')
  )
    effects.hasteTargetLockUntil = at + duration;
  const speed = num(row, 'SpeedBoost') / 100;
  const damage = num(row, 'BoostDamagePercentage') / 100;
  const rate = seconds(row, 'AttackSpeed');
  if ((speed || damage || rate) && duration > 0) {
    effects.boost = battle.nativeRageRules
      ? mergeBoost(
          effects.boost,
          `ability:${ability.name}`,
          { until: at + duration, speed, damage, attackSpeed: 0 },
          at,
        )
      : {
          until: Math.max(effects.boost?.until ?? 0, at + duration),
          speed: Math.max(effects.boost?.speed ?? 0, speed),
          damage: Math.max(effects.boost?.damage ?? 0, damage),
          attackSpeed: effects.boost?.attackSpeed ?? 0,
        };
    if (rate > 0)
      effects.attackInterval = {
        until: at + duration,
        seconds:
          rate /
          ((battle.nativeChampionHaste && hero.kind === 'champion') ||
          (battle.nativeKingStickHorse && hero.kind === 'king')
            ? 1 + itemBonuses(hero).attackSpeed
            : 1),
      };
  }
  if (ability.name === 'MPCosmicPortal') {
    effects.portal = {
      at: at + seconds(row, 'PreActivationDelayTime'),
      tier: ability.level,
      radius: tiles(row, 'RecallTroopsRadius'),
      capacity: num(row, 'RecallHousing'),
    };
    if (flag(row, 'Untargetable')) unit.native!.untargetable = true;
  }
  if (ability.name === 'ShieldBroochShield') {
    const capacity = num(row, 'AbsorbChargeMax');
    effects.brooch = {
      start: at,
      capacity,
      remaining: capacity,
      radius: tiles(row, 'BarrierRadius'),
      delay: seconds(row, 'PreDeactivationDelayTime'),
      spell: text(row, 'CastSpell'),
      level: num(row, 'CastSpellLevel'),
    };
  }
  const shield = num(row, 'ShieldProtectionPercent') / 100;
  if (shield > 0 && duration > 0)
    effects.shield = {
      until: Math.max(effects.shield?.until ?? 0, at + duration),
      percent: Math.max(effects.shield?.percent ?? 0, shield),
    };
  if (flag(row, 'IsInvisible') && duration > 0)
    effects.invisibleUntil = Math.max(effects.invisibleUntil ?? 0, at + duration);
  const flat = num(row, 'ExtraDamageFlat');
  if (flat > 0) {
    const hits = num(row, 'DeactivateAfterNumberOfHits');
    effects.extraDamage = {
      until: hits > 0 ? Infinity : at + duration,
      amount: flat,
      hits: hits > 0 ? hits : undefined,
      range: tiles(row, 'AttackRange') || undefined,
      projectile: text(row, 'Projectile') || undefined,
      ...(battle.nativeChampionRocketSpears &&
      hero.kind === 'champion' &&
      tiles(row, 'DamageRadius') > 0
        ? { splash: tiles(row, 'DamageRadius') }
        : {}),
    };
  }
  const splash = tiles(row, 'DamageRadius');
  if (splash > 0 && duration > 0 && num(row, 'GrowthScale'))
    effects.splash = {
      until: at + duration,
      radius: splash,
      ...(battle.nativeKingGauntletSplash && hero.kind === 'king' ? {} : { jumper: true }),
    };
  const self = text(row, 'SelfSpell');
  if (self)
    castNativeSpell(battle, self, num(row, 'SelfSpellLevel', 1) || 1, 'attack', unit.x, unit.y, {
      at: at + seconds(row, 'PreActivationDelayTime'),
      owner: unit.id,
    });
  const aura = text(row, 'AuraSpell');
  if (aura)
    castNativeSpell(battle, aura, num(row, 'AuraSpellLevel', 1) || 1, 'attack', unit.x, unit.y, {
      at,
      follow: unit.id,
      owner: unit.id,
      immediate: true,
    });
  if (flag(row, 'IsJumper')) effects.jumpUntil = Math.max(effects.jumpUntil ?? 0, at + duration);
  if (text(row, 'SpawnedTroop')) releaseSpawns(ctx, hero, unit, ability, at);
}

/** Puppet-style spawns: `SpawnnedTroopsPerHit` every `SpawnDelayBetweenHitsMS` up to `TroopCount`. */
export function releaseSpawns(
  ctx: NativeTroopContext,
  hero: NativeBattleHero,
  unit: Unit,
  ability: HeroAbility,
  at: number,
) {
  const row = ability.row;
  const total = num(row, 'TroopCount');
  const name = text(row, 'SpawnedTroop');
  const kind = unitKindForName(name) as UnitKind | undefined;
  if (!kind || !total || hero.abilityAt === undefined) return;
  if (kind === 'giantgiant' && !ctx.battle.nativeActionFigureSummon) return;
  const perHit = Math.max(1, num(row, 'SpawnnedTroopsPerHit', total));
  const gap = seconds(row, 'SpawnDelayBetweenHitsMS');
  const spawned = (hero.spawned ??= {});
  const done = spawned[ability.name] ?? 0;
  const waves = gap > 0 ? Math.floor((at - hero.abilityAt + EPS) / gap) + 1 : 1;
  const due = Math.min(total, waves * perHit);
  const level = flag(row, 'CopySpawnnedTroopLevelFromAvatar')
    ? (ctx.battle.troopLevels?.[kind as keyof NonNullable<Battle['troopLevels']>] ?? 1)
    : num(row, 'TroopLevel', 1) || 1;
  for (let index = done; index < due; index++) {
    const when = hero.abilityAt + (gap > 0 ? Math.floor(index / perHit) * gap : 0);
    const pattern = text(row, 'SpawnPattern');
    const rearFormation =
      pattern === 'SemiCircleBehind' &&
      ((ctx.battle.nativeHealerPuppetFormation && ability.name === 'ArcherQueenSpawnHealers') ||
        (ctx.battle.nativeEquipmentFormation && ability.name === 'AQCloningCloak'));
    const frontFormation =
      ctx.battle.nativeEquipmentFormation &&
      ability.name === 'MinionSummonAbility' &&
      pattern === 'SemiCircleInFront';
    const offset =
      kind === 'giantgiant' && pattern === 'InFront'
        ? actionFigureOffset(ctx, unit)
        : rearFormation || frontFormation
          ? aimedSummonOffset(ctx, unit, index, total, rearFormation ? -1 : 1)
          : spawnOffset(row, index, perHit);
    const spawn = ctx.spawn?.(kind, level, unit.x + offset.x, unit.y + offset.y, when, unit.id);
    if (!spawn) break;
    spawn.summoned = true;
    if (flag(row, 'GiveAbilityToSpawnedTroop')) {
      const given = nativeRow(
        'abilities',
        text(row, 'GivenAbility'),
        num(row, 'GivenAbilityLevel', 1) || 1,
      );
      applyGiven(spawn, given, when, ctx.battle);
    }
    spawned[ability.name] = index + 1;
  }
}
// Use the hero's current aim, falling back to the usual diagonal before she acquires a target.
function summonAim(ctx: NativeTroopContext, unit: Unit) {
  const target = ctx.buildingsById.get(unit.native?.wallTarget ?? unit.target ?? -1);
  const half = target ? BUILDINGS[target.kind].size / 2 : 0;
  const aim =
    ctx.battle.defenders?.find((d) => d.id === unit.defenderTarget) ??
    (target ? { x: target.x + half, y: target.y + half } : unit.path[0]);
  const dx = aim ? aim.x - unit.x : 1;
  const dy = aim ? aim.y - unit.y : 1;
  const distance = distance2D(dx, dy);
  return distance > EPS
    ? { x: dx / distance, y: dy / distance }
    : { x: Math.SQRT1_2, y: Math.SQRT1_2 };
}

function actionFigureOffset(ctx: NativeTroopContext, unit: Unit) {
  const aim = summonAim(ctx, unit);
  return { x: aim.x * 0.8, y: aim.y * 0.8 };
}

function aimedSummonOffset(
  ctx: NativeTroopContext,
  unit: Unit,
  index: number,
  total: number,
  direction: -1 | 1,
) {
  const aim = summonAim(ctx, unit);
  const angle = Math.PI * ((index + 0.5) / total - 0.5);
  const forward = direction * 0.8 * Math.cos(angle);
  const sideways = 0.8 * Math.sin(angle);
  return { x: aim.x * forward - aim.y * sideways, y: aim.y * forward + aim.x * sideways };
}

/** SpawnPattern places a semicircle in front of the hero; others land on its tile. */
function spawnOffset(row: NativeRow, index: number, perHit: number) {
  if (text(row, 'SpawnPattern') !== 'SemiCircleInFront') return { x: 0, y: 0 };
  const angle = Math.PI * ((index % perHit) / Math.max(1, perHit - 1) - 0.5);
  return { x: Math.cos(angle) * 0.8, y: Math.sin(angle) * 0.8 };
}
/** Boosts a summoned troop carries (Barbarian Puppet rage, Archer Puppet invisibility). */
export function applyGiven(unit: Unit, row: NativeRow, at: number, battle: Battle) {
  const effects = unitEffects(unit);
  const duration = seconds(row, 'DeactivateAfterTime');
  if (duration <= 0) return;
  if (
    battle.nativeMagicMirrorExpiry &&
    unit.kind === 'archerqueen' &&
    text(row, 'Name') === 'ClonedArcherQueenAbility' &&
    flag(row, 'SelfDestruct')
  )
    unit.native!.mirrorExpiresAt = at + duration;
  const speed = num(row, 'SpeedBoost') / 100;
  const damage = num(row, 'BoostDamagePercentage') / 100;
  if (speed || damage)
    effects.boost = battle.nativeRageRules
      ? mergeBoost(
          effects.boost,
          `given:${text(row, 'Name')}`,
          { until: at + duration, speed, damage, attackSpeed: 0 },
          at,
        )
      : { until: at + duration, speed, damage, attackSpeed: 0 };
  if (flag(row, 'IsInvisible'))
    effects.invisibleUntil = Math.max(effects.invisibleUntil ?? 0, at + duration);
}

/** Per-frame hero upkeep: staged spawns, regeneration and other passive abilities. */
export function stepHeroAbilities(
  ctx: NativeTroopContext,
  hero: NativeBattleHero,
  unit: Unit,
  townhall: number,
) {
  const at = ctx.battle.elapsed;
  refreshHeroPassives(ctx, hero, unit);
  stepEquipmentEffects(ctx, hero, unit);
  for (const ability of heroAbilities(hero, ctx.battle.equipmentVersion)) {
    if (!ability.passive && hero.abilityUsed && text(ability.row, 'SpawnedTroop'))
      releaseSpawns(ctx, hero, unit, ability, at);
    if (!ability.passive) continue;
    stepPassive(ctx, hero, unit, ability, at, townhall);
  }
}
/** Prime deployment abilities and recompute continuous effects before combat. */
export function refreshHeroPassives(ctx: NativeTroopContext, hero: NativeBattleHero, unit: Unit) {
  if (!ctx.battle.nativeHeroPassives || unit.hp <= 0 || unit.ejected || unit.native?.recalled)
    return;
  const at = ctx.battle.elapsed;
  let activationId: string | undefined;
  for (const ability of heroAbilities(hero, ctx.battle.equipmentVersion)) {
    if (!ability.passive) continue;
    const row = ability.row;
    if (
      (ctx.battle.nativePrinceNobleIron &&
        hero.kind === 'prince' &&
        num(row, 'ExtraDamageFlat') > 0 &&
        num(row, 'DeactivateAfterNumberOfHits') > 0) ||
      (ctx.battle.nativeKingStickHorse &&
        hero.kind === 'king' &&
        flag(row, 'IsJumper') &&
        seconds(row, 'DeactivateAfterTime') > 0)
    ) {
      const state = (hero.charges ??= {});
      const key = `deploy:${ability.name}`;
      if (!state[key]) {
        state[key] = 1;
        applyAbility(ctx, hero, unit, ability, unit.spawnedAt ?? at);
      }
    }
    // Passive equipment auras start without spending the player's ability. Track
    // the unit id so Recall starts a fresh aura on the newly deployed unit.
    const aura = text(row, 'AuraSpell');
    if (aura) {
      const state = (hero.charges ??= {});
      const key = `aura:${ability.name}`;
      if (state[key] !== unit.id) {
        state[key] = unit.id;
        const auraAt =
          ctx.battle.nativeHeroAuraRevival && hero.auraResume?.unitId === unit.id
            ? hero.auraResume.at
            : at;
        castNativeSpell(
          ctx.battle,
          aura,
          num(row, 'AuraSpellLevel', 1) || 1,
          'attack',
          unit.x,
          unit.y,
          {
            at: auraAt,
            follow: unit.id,
            owner: unit.id,
            immediate: true,
          },
        );
        if (ability.name === 'Electro Boots Aura')
          activationId = captureElectroBootsActivation(ctx.battle, unit, auraAt);
      }
    }
    const radius = tiles(row, 'ActiveWhileAloneRadius');
    if (radius > 0) {
      const crowded = ctx.battle.units.some(
        (other) =>
          other.id !== unit.id &&
          other.id !== hero.petId &&
          other.hp > 0 &&
          (!ctx.battle.nativeFriendlyEligibility || friendlyCombatant(other, at, ctx.battle.nativeRageProximity)) &&
          !other.ejected &&
          !other.native?.recalled &&
          (other.spawnedAt ?? 0) <= at + EPS &&
          isFlyingUnit(other) &&
          heroDistance(unit, other) <= radius + EPS,
      );
      const effects = unitEffects(unit);
      if (crowded) delete effects.rampage;
      else
        effects.rampage = {
          damage: num(row, 'BoostDamagePercentage') / 100,
          attackSpeed: num(row, 'BoostAttackSpeedPercentage') / 100,
          trapProtection: num(row, 'TrapShieldProtectionPercent') / 100,
        };
    }
  }
  if (ctx.battle.nativeHeroAuraRevival) delete hero.auraResume;
  return activationId;
}

function stepPassive(
  ctx: NativeTroopContext,
  hero: NativeBattleHero,
  unit: Unit,
  ability: HeroAbility,
  at: number,
  townhall: number,
) {
  const row = ability.row;
  const regeneration = num(row, 'Regeneration');
  if (regeneration > 0) {
    const interval = seconds(row, 'RegenerationTimeBetweenHitsMS') || 1;
    const state = (hero.charges ??= {});
    const key = `regen:${ability.name}`;
    const nativeClock = ctx.battle.nativeHeroRegeneration;
    const first =
      (nativeClock ? (unit.native?.regenerationAt ?? unit.spawnedAt ?? 0) : (unit.spawnedAt ?? 0)) +
      interval;
    const next = nativeClock ? Math.max(state[key] ?? first, first) : (state[key] ?? first);
    if (at + EPS >= next) {
      if (nativeClock) {
        const count = 1 + Math.floor(Math.max(0, at - next + EPS) / interval);
        for (let pulse = 0; pulse < count; pulse++)
          healUnit(ctx.battle, unit, regeneration, next + pulse * interval);
        state[key] = next + count * interval;
      } else {
        healUnit(ctx.battle, unit, regeneration);
        state[key] = next + interval;
      }
    }
  }
  // Items that boost on deployment (Stick Horse) apply once, for their own duration.
  const duration = seconds(row, 'DeactivateAfterTime');
  if (duration > 0 && (num(row, 'SpeedBoost') || flag(row, 'IsJumper'))) {
    const state = (hero.charges ??= {});
    const key = `deploy:${ability.name}`;
    if (!state[key]) {
      state[key] = 1;
      applyAbility(ctx, hero, unit, ability, unit.spawnedAt ?? at);
    }
  }
  void townhall;
}

/** Damage a hero adds to each hit from its items (Invisibility Vial, Noble Iron, Rocket Spears). */
export function heroExtraDamage(unit: Unit, at: number) {
  const extra = unit.native?.effects?.extraDamage;
  if (!extra || extra.until <= at + EPS) return 0;
  return extra.amount;
}
/** Consumes one charge of a limited-hit item effect. */
export function spendHeroCharge(unit: Unit, at: number) {
  const extra = unit.native?.effects?.extraDamage;
  if (!extra || extra.hits === undefined || extra.until <= at + EPS) return;
  extra.hits -= 1;
  if (extra.hits <= 0) delete unit.native!.effects!.extraDamage;
}
/** Vampstache-style life steal: SelfDamagePerHit is negative for healing. */
export function heroLifeSteal(battle: Battle, hero: NativeBattleHero, unit: Unit) {
  let heal = 0;
  for (const ability of heroAbilities(hero, battle.equipmentVersion)) {
    const value = num(ability.row, 'SelfDamagePerHit');
    if (value < 0) heal -= value;
  }
  if (heal > 0) healUnit(battle, unit, heal);
}
/** Hero attack range and splash can be raised while an ability is active. */
export function heroCombatOverrides(unit: Unit, at: number) {
  const effects = unit.native?.effects;
  const extra = effects?.extraDamage;
  const splash = effects?.splash;
  return {
    range: extra && extra.until > at + EPS ? extra.range : undefined,
    projectile: extra && extra.until > at + EPS ? extra.projectile : undefined,
    splash:
      extra && extra.until > at + EPS && extra.splash !== undefined
        ? extra.splash
        : splash && splash.until > at + EPS
          ? splash.radius
          : undefined,
    jumper: splash && splash.until > at + EPS ? splash.jumper : undefined,
  };
}
/** Attack interval override (Haste Vial, Stick Horse). */
export function heroAttackInterval(unit: Unit, at: number, base: number) {
  const override = unit.native?.effects?.attackInterval;
  return override && override.until > at + EPS ? override.seconds : base;
}
export const heroStats = heroStatsFor;
export const heroDistance = (a: Unit, b: Unit) => distance2D(a.x - b.x, a.y - b.y);
export const isFlyingUnit = (u: Unit) => !!TROOPS[u.kind].flying;
