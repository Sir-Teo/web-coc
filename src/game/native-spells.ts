import { splashFilter } from './squad-combat';
import { flameFlingerPoisonDamage } from './native-flame-flinger-poison';
import { fieldSpellHistoryUntil } from './field-spell-effects';
import { cancelNativeAttackWindup } from './native-attack-windup';
import { cancelElectroDragonCharge } from './native-electro-dragon';
import { reviveHeroAuras } from './native-hero-aura-revival';
import { resetHeroRegeneration } from './native-hero-regeneration';
import {
  recordOvergrowthRoot,
  retireOvergrowthRoots,
  retireOvergrowthCasts,
} from './native-overgrowth';
import { distance2D } from './distance';
import { BUILDINGS, TROOPS, combatHousing, isTrap, type BuildingKind, type UnitKind } from './data';
import { damageDefenders, hurtDefender, isGarrisonDefender, type Defender } from './defenders';
import { mergeBoost } from './native-boost';
import { rageModifiers } from './native-rage';
import { garrisonStats } from './garrison-kinds';
import {
  flag,
  nativeGlobal,
  spellRow,
  nativeRow,
  num,
  seconds,
  text,
  tiles,
  type NativeRow,
} from './native-data';
import { buildingEffects, healUnit, hurtUnit, unitEffects } from './native-status';
import { concealedTesla, revealTesla } from './hidden-tesla';
import { freezeDefendingBuilders } from './defending-builder-freeze';
import { recordPoisonArea } from './poison-avoidance';
import { poisonDefendingBuilders } from './defending-builder-poison';
import { defendingBuilderLightning } from './defending-builder-lightning';
import { unitKindForName, isHeroUnitKind, isPetUnitKind, nativeUnitStats } from './native-units';
import { applyDefenderFrost } from './defender-frost';
import { tornadoPoint, tornadoPulse } from './native-traps';
import { SPELL_SPEED_SCALE } from './spell-progression';
import { retireRecallEvents } from './native-recall';
import { isSplitHog } from './recalled-split-troops';
import { revivableHero } from './revive-targets';
import type { Battle, Building, FX, Unit } from './model';

/** Buildings immune to storage/Town Hall flags, following the client's building classes. */
const TOWN_HALL_OR_CASTLE = new Set<BuildingKind>(['townhall', 'clancastle']);
const STORAGES = new Set<BuildingKind>(['goldstorage', 'elixirstorage', 'darkstorage']);

export type SpellSide = 'attack' | 'defense';
export interface NativeSpellCast {
  id: number;
  name: string;
  level: number;
  side: SpellSide;
  x: number;
  y: number;
  /** Aura center follows this living attacker. */
  follow?: number;
  /** Unit or building excluded by DoesNotAffectOwner. */
  owner?: number;
  castAt: number;
  firstHit: number;
  hits: number;
  total: number;
  interval: number;
  /** Deterministic sequence for random strike and spawn offsets. */
  seed: number;
  /** Remaining clone/recall housing budget. */
  budget?: number;
  /** Units already affected by once-per-cast effects (anger). */
  touched?: number[];
  /** Summons released so far by skeleton/bat style spells. */
  released?: number;
  summonGroups?: number[];
  ended?: boolean;
  /** Version 123: a direct Hero control retains the selected body through the cast delay. */
  reviveTargetId?: number;
  /** Source success effects stay at the body and time that actually received Revive. */
  revivePresentation?: { targetId: number; x: number; y: number; at: number };
  /** Version 142: the attached Meteor Staff aura retains its final owner point after Recall. */
  activationOrigin?: { x: number; y: number; air: boolean };
}
export interface NativeSpellContext {
  battle: Battle;
  /** `spell` marks spell damage, which cannot trigger defenses that watch attacker hits. */
  damageBuilding(target: Building, amount: number, at: number, spell?: boolean, sourceId?: number): void;
  effect(fx: FX): void;
  /** Creates a housing-free unit; supplied by the troop context. */
  spawn?(kind: UnitKind, level: number, x: number, y: number, at: number, owner?: number): Unit;
  /** Returns a unit to the deployment bar; supplied by the model. */
  recall?(unit: Unit, at?: number, portalTier?: number): void;
}

export { spellRow };

/** The client scales hero movement boosts (including signed Poison slows) with integer truncation. */
function poisonMoveBoost(battle: Battle, row: NativeRow, hero: boolean) {
  const speed = num(row, 'SpeedBoost');
  return (
    (hero && battle.nativeHeroPoisonSpeed
      ? Math.trunc((speed * nativeGlobal('HERO_RAGE_SPEED_MULTIPLIER', 50)) / 100)
      : speed) / 100
  );
}

/** Client timeline: deploy, charge and hit delays precede the first pulse. */
export function castNativeSpell(
  battle: Battle,
  name: string,
  level: number,
  side: SpellSide,
  x: number,
  y: number,
  options: {
    at?: number;
    follow?: number;
    owner?: number;
    immediate?: boolean;
    reviveTargetId?: number;
  } = {},
) {
  const row = spellRow(name, level, battle);
  const at = options.at ?? battle.elapsed;
  const delay = options.immediate
    ? seconds(row, 'HitTimeMS')
    : seconds(row, 'DeployTimeMS') + seconds(row, 'ChargingTimeMS') + seconds(row, 'HitTimeMS');
  battle.nativeSpellSequence = (battle.nativeSpellSequence ?? 0) + 1;
  const cast: NativeSpellCast = {
    id: battle.nativeSpellSequence,
    name,
    level,
    side,
    x,
    y,
    ...(options.follow !== undefined ? { follow: options.follow } : {}),
    ...(options.owner !== undefined ? { owner: options.owner } : {}),
    castAt: at,
    firstHit: at + delay,
    hits: 0,
    total: Math.max(1, num(row, 'NumberOfHits', 1)),
    interval: seconds(row, 'TimeBetweenHitsMS'),
    seed: (Math.imul(battle.seed, 7919) + Math.imul(battle.nativeSpellSequence, 104729)) >>> 0,
    ...(options.reviveTargetId !== undefined ? { reviveTargetId: options.reviveTargetId } : {}),
    ...(num(row, 'DuplicateHousing') ? { budget: num(row, 'DuplicateHousing') } : {}),
    ...(num(row, 'RecallHousing') ? { budget: num(row, 'RecallHousing') } : {}),
  };
  (battle.nativeSpells ??= []).push(cast);
  if (battle.nativeOvergrowthCastPresentation && name === 'Overgrowth')
    (battle.nativeOvergrowthCasts ??= []).push(cast);
  if (battle.nativeFreezeCastPresentation && name === 'Freeze')
    (battle.nativeFreezeCasts ??= []).push(cast);
  if (battle.nativeSpellArt?.includes(name)) (battle.nativeSpellCastHistory ??= []).push(cast);
  return cast;
}

/** Stateless integer hash; the same cast resolves the same offsets during every replay. */
export function spellRandom(seed: number, index: number) {
  let v = (seed ^ Math.imul(index + 1, 0x9e3779b1)) >>> 0;
  v = Math.imul(v ^ (v >>> 16), 0x85ebca6b) >>> 0;
  v = Math.imul(v ^ (v >>> 13), 0xc2b2ae35) >>> 0;
  return ((v ^ (v >>> 16)) >>> 0) / 0x100000000;
}
export const randomPoint = (cast: NativeSpellCast, index: number, radius: number) => {
  const angle = spellRandom(cast.seed, index * 2) * Math.PI * 2;
  const reach = Math.sqrt(spellRandom(cast.seed, index * 2 + 1)) * radius;
  return { x: cast.x + Math.cos(angle) * reach, y: cast.y + Math.sin(angle) * reach };
};

export function buildingSpellImmune(row: NativeRow, b: Building) {
  return (
    isTrap(b.kind) ||
    (b.kind === 'wall' && flag(row, 'ImmunityWalls')) ||
    (TOWN_HALL_OR_CASTLE.has(b.kind) && flag(row, 'ImmunityTH_CC')) ||
    (STORAGES.has(b.kind) && flag(row, 'ImmunityStorages')) ||
    (b.kind !== 'wall' &&
      !TOWN_HALL_OR_CASTLE.has(b.kind) &&
      !STORAGES.has(b.kind) &&
      flag(row, 'ImmunityOtherBuildings'))
  );
}
/** Native spells distinguish Heroes, Guardians and ordinary defending characters. */
function defenderSpellImmune(row: NativeRow, defender: Defender) {
  return flag(
    row,
    defender.kind === 'hero'
      ? 'ImmunityHeroes'
      : defender.kind === 'guardian'
        ? 'ImmunityGuardians'
        : 'ImmunityOtherCharacters',
  );
}
export const footprintDistance = (x: number, y: number, b: Building) => {
  const size = BUILDINGS[b.kind].size;
  return distance2D(Math.max(b.x - x, 0, x - b.x - size), Math.max(b.y - y, 0, y - b.y - size));
};
// Retained Angry Spell exceptions. Lava and Ice Hounds still switch off Air Defenses.
const angryImmuneKinds = new Set<Unit['kind']>([
  'balloon', 'giant', 'golem', 'hogrider', 'rootrider', 'dragonrider',
  'icegolem', 'bear', 'royalchampion', 'healer', 'druid', 'ruinwitch',
]);
const isTotem = (u: Unit) => u.kind === 'totem';
const liveAttacker = (u: Unit, at: number) =>
  u.hp > 0 &&
  !u.ejected &&
  !u.native?.recalled &&
  !u.native?.phoenixWaiting &&
  (u.spawnedAt ?? 0) <= at + 1e-9;
/** Normal deployment-card eligibility; versioned split reserves are handled separately. */
const deployable = (u: Unit) => !!u.hero || u.level === undefined;

const fixedFlamePool = (cast: NativeSpellCast) =>
  cast.name === 'FireSpiritExplosion' && cast.side === 'attack' && cast.follow === undefined;

/** Shared burn budgets receive physical pulse order, including overdue and staggered areas. */
function stepFlamePools(ctx: NativeSpellContext) {
  for (;;) {
    let next: NativeSpellCast | undefined,
      nextAt = Infinity;
    for (const cast of ctx.battle.nativeSpells ?? []) {
      if (cast.ended || !fixedFlamePool(cast) || cast.hits >= cast.total) continue;
      const at = cast.firstHit + cast.hits * cast.interval;
      if (at > ctx.battle.elapsed + 1e-9) continue;
      if (at < nextAt || (at === nextAt && cast.id < next!.id)) {
        next = cast;
        nextAt = at;
      }
    }
    if (!next) return;
    resolvePulse(ctx, next, nextAt);
    next.hits++;
  }
}

/** Cast order, with new Flame Flinger groups resolving their shared pulses chronologically. */
export function stepNativeSpells(ctx: NativeSpellContext) {
  const battle = ctx.battle;
  retireOvergrowthRoots(battle);
  retireOvergrowthCasts(battle);
  retireRecallEvents(battle);
  if (battle.nativeFreezeCastPresentation && battle.nativeFreezeCasts)
    battle.nativeFreezeCasts = battle.nativeFreezeCasts.filter(
      (cast) =>
        cast.firstHit + seconds(spellRow('Freeze', cast.level), 'FreezeTimeMS') + 10 >=
        battle.elapsed - 1e-9,
    );
  if (battle.nativeSpellCastHistory)
    battle.nativeSpellCastHistory = battle.nativeSpellCastHistory.filter(
      (cast) =>
        Math.max(spellEndTime(cast) + 10, fieldSpellHistoryUntil(cast)) >= battle.elapsed - 1e-9,
    );
  let flamePulsesResolved = false;
  for (const cast of battle.nativeSpells ?? []) {
    if (cast.ended) continue;
    if (battle.nativeFlameFlingerBurnOverlap && !flamePulsesResolved && fixedFlamePool(cast)) {
      stepFlamePools(ctx);
      flamePulsesResolved = true;
    }
    while (cast.hits < cast.total) {
      const at = cast.firstHit + cast.hits * cast.interval;
      if (at > battle.elapsed + 1e-9) break;
      if (cast.follow !== undefined) {
        const owner = battle.units.find((u) => u.id === cast.follow);
        if (
          !owner ||
          owner.hp <= 0 ||
          (battle.nativeHeroPassives && (owner.ejected || owner.native?.recalled))
        ) {
          cast.ended = true;
          break;
        }
        cast.x = owner.x;
        cast.y = owner.y;
      }
      resolvePulse(ctx, cast, at);
      cast.hits++;
    }
    const row = spellRow(cast.name, cast.level, battle);
    stepSpellSummons(ctx, cast, row);
    if (cast.hits >= cast.total && !pendingSummons(cast, row)) cast.ended = true;
  }
  if (battle.nativeSpells?.some((cast) => cast.ended))
    battle.nativeSpells = battle.nativeSpells.filter((cast) => !cast.ended);
}

function resolvePulse(ctx: NativeSpellContext, cast: NativeSpellCast, at: number) {
  const battle = ctx.battle;
  const row = spellRow(cast.name, cast.level, battle);
  const randomRadius = flag(row, 'RandomRadiusAffectsOnlyGfx') ? 0 : tiles(row, 'RandomRadius');
  let x = cast.x,
    y = cast.y;
  // Area buffs, healing and statuses use the aimed/following center. Positive-damage strikes
  // (Electro Dragon death lightning) retain their actual scatter; repeat feedback keeps its cadence.
  if (randomRadius > 0 && !(battle.nativeSpellAreaCenters && num(row, 'Damage') <= 0)) {
    const p = randomPoint(cast, cast.hits, randomRadius);
    x = p.x;
    y = p.y;
  }
  const radius = tiles(row, 'Radius');
  const inRange = (distance: number) => distance <= radius + 1e-9;
  if (cast.side === 'attack') {
    harmDefense(ctx, cast, row, at, x, y, radius);
    supportAttackers(battle, cast, row, at, x, y, radius);
    if (flag(row, 'Overgrowth')) overgrow(ctx, row, at, x, y, radius, cast.id);
    if (num(row, 'DuplicateHousing')) cloneUnits(ctx, cast, row, at, radius);
    if (num(row, 'RecallHousing')) recallUnits(ctx, cast, at, radius);
    if (num(row, 'ResurrectHitpointPercentage')) reviveHero(ctx, row, x, y, cast, at);
    const chain = text(row, 'ChainSpell');
    if (chain && cast.hits === 0)
      castNativeSpell(battle, chain, num(row, 'ChainSpellLevel', 1) || 1, cast.side, x, y, { at });
  } else {
    if (num(row, 'TornadoForce1') > 0) tornadoPulse(battle, cast, row, at, radius);
    else harmAttackers(ctx, cast, row, at, x, y, inRange);
    supportDefense(battle, cast, row, at, x, y, radius);
  }
  if (cast.hits === 0 || randomRadius > 0)
    ctx.effect({ type: 'spell-native', x, y, radius, text: cast.name, sourceId: cast.id });
  // Quake spells (Earthquake, Earthquake Boots) drive the battle-clock fracture graphic.
  if (cast.hits === 0 && num(row, 'BuildingDamagePermil') > 0)
    ctx.effect({ type: 'quake', x, y, radius });
}

/** Harmful effects of an attacker's spell on buildings and defending units. */
function harmDefense(
  ctx: NativeSpellContext,
  cast: NativeSpellCast,
  row: NativeRow,
  at: number,
  x: number,
  y: number,
  radius: number,
) {
  const battle = ctx.battle;
  const damage = num(row, 'Damage');
  const freeze = seconds(row, 'FreezeTimeMS');
  const freezePercent = num(row, 'FreezePercent') / 100;
  const stun = seconds(row, 'StunTimeMS');
  // The axe specifies the center and edge values. The web simulation uses
  // linear falloff between the two source radii, sampled before displacement.
  const axe = cast.name === 'Blizzard Axe Aura';
  const core = axe ? tiles(row, 'MinRadius') : 0;
  const falloff = (distance: number) => Math.min(1, Math.max(0, (distance - core) / (radius - core)));
  const strength = (peak: number, floor: string, distance: number) =>
    peak + (num(row, floor) - peak) * falloff(distance);
  const quakeBuilding = num(row, 'BuildingDamagePermil') / 1000;
  const quakeTroop = num(row, 'TroopDamagePermil') / 1000;
  const poison = num(row, 'PoisonDPS');
  const groundPoison =
    battle.nativeFlameFlingerGroundPoison && fixedFlamePool(cast) && !flag(row, 'PoisonAffectAir');
  const drillWalls =
    battle.nativeDrillSurfaceWalls && cast.name === 'DrillerSurfacing' && flag(row, 'DestroyWalls');
  const flameWallPulse =
    battle.nativeFlameFlingerWallPulse &&
    cast.name === 'FireSpiritExplosion' &&
    text(row, 'PreferredTarget') === 'Wall';
  const overgrowth = flag(row, 'Overgrowth');
  const freezeBuildings =
    freeze > 0 &&
    !overgrowth &&
    !(battle.nativeIceBlockBuildingImmunity && cast.name === 'Ice Block');
  const invisible =
    battle.nativeInvisibilityTargets && !overgrowth ? seconds(row, 'InvisibilityTime') : 0;
  if (poison > 0)
    poisonDefendingBuilders(
      battle,
      x,
      y,
      radius,
      at,
      Math.max(seconds(row, 'BoostTimeMS'), cast.interval || 0.4),
      num(row, 'SpeedBoost') / 100,
      num(row, 'AttackSpeedBoost') / 100,
    );
  if (battle.nativeBuilderLightning && cast.name === 'Lightning')
    defendingBuilderLightning(battle, x, y, radius, at);
  if (freeze > 0 && freezePercent === 0 && !overgrowth)
    freezeDefendingBuilders(battle, x, y, radius, at, freeze);
  if (
    damage > 0 ||
    freezeBuildings ||
    stun > 0 ||
    quakeBuilding > 0 ||
    poison > 0 ||
    invisible > 0 ||
    drillWalls
  ) {
    for (const b of battle.buildings) {
      if (b.hp <= 0 || concealedTesla(battle, b)) continue;
      const distance = footprintDistance(x, y, b);
      if (distance > radius + 1e-9) continue;
      // ImmunityWalls excludes the stun; the intrinsic surfacing destruction is separate.
      if (drillWalls && b.kind === 'wall') {
        ctx.damageBuilding(b, b.maxHp, at, true);
        continue;
      }
      if (buildingSpellImmune(row, b)) continue;
      if (damage > 0)
        ctx.damageBuilding(
          b,
          (axe ? strength(damage, 'MinDamage', distance) : damage) *
            (flameWallPulse && b.kind === 'wall' ? num(row, 'PreferredTargetDamageMod', 1) : 1),
          at,
          true,
        );
      // Burning areas carry poison damage without building immunities.
      if (poison > 0) {
        const tick = cast.interval || 0.4;
        if (battle.nativeFlameFlingerBurnOverlap && fixedFlamePool(cast))
          ctx.damageBuilding(b, flameFlingerPoisonDamage(battle, b, row, at, tick), at, true);
        else {
          const e = buildingEffects(battle, b),
            key = `${cast.id}`,
            exposure = (e.burn ??= {});
          exposure[key] ??= at;
          const ramp = flag(row, 'PoisonIncreaseSlowly')
            ? Math.min(1, (at - exposure[key] + tick) / 5)
            : 1;
          ctx.damageBuilding(b, poison * tick * ramp, at, true);
        }
      }
      if (quakeBuilding > 0) quake(ctx, cast, row, b, quakeBuilding, at);
      if (freezeBuildings) {
        const e = buildingEffects(battle, b);
        if (freezePercent > 0)
          e.chill = {
            until: Math.max(e.chill?.until ?? 0, at + freeze),
            percent: axe ? strength(freezePercent * 100, 'MinFreezePercent', distance) / 100 : freezePercent,
          };
        else {
          e.frozenUntil = Math.max(e.frozenUntil ?? 0, at + freeze);
          battle.defenseStuns[b.id] = Math.max(battle.defenseStuns[b.id] ?? 0, e.frozenUntil);
          delete battle.defenseTargets[b.id];
        }
      }
      if (stun > 0) {
        const e = buildingEffects(battle, b);
        e.stunUntil = Math.max(e.stunUntil ?? 0, at + stun);
        battle.defenseStuns[b.id] = Math.max(battle.defenseStuns[b.id] ?? 0, e.stunUntil);
        delete battle.defenseTargets[b.id];
      }
      if (invisible > 0) {
        const e = buildingEffects(battle, b);
        e.invisibleUntil = Math.max(e.invisibleUntil ?? 0, at + invisible);
      }
    }
  }
  if (damage > 0 && !battle.nativeDefenderSpellRules)
    damageDefenders(battle, { x, y }, damage, radius, 'both');
  for (const d of battle.defenders ?? []) {
    if (
      battle.nativeGuardianActivationFreeze &&
      cast.name === 'Freeze' &&
      d.kind === 'guardian' &&
      d.phase === 'waiting' &&
      d.hp > 0 &&
      !defenderSpellImmune(row, d) &&
      distance2D(d.x - x, d.y - y) <= radius + 1e-9
    ) {
      d.frozenUntil = Math.max(d.frozenUntil ?? 0, at + freeze);
      continue;
    }
    // Defenders still inside their coffin or hut take nothing.
    if (d.hp <= 0 || d.spawnedAt > at + 1e-9) continue;
    const distance = distance2D(d.x - x, d.y - y);
    if (distance > radius + 1e-9) continue;
    if (axe) {
      if (defenderSpellImmune(row, d)) continue;
      hurtDefender(battle, d, strength(damage, 'MinDamage', distance));
      if (d.hp <= 0 || d.kind === 'repairer') continue;
      applyDefenderFrost(d, {
        seconds: freeze, percent: strength(freezePercent * 100, 'MinFreezePercent', distance) / 100,
      }, at);
      // All ten ground and air force columns match. Keep anchored guardians in place.
      if (distance > 1e-6 && d.kind !== 'guardian') {
        const point = tornadoPoint(cast, row, cast.interval, d.x - x, d.y - y, distance, tiles(row, 'TornadoForce1'));
        if (d.mode === 'air' || !battle.buildings.some(b => b.hp > 0 && !isTrap(b.kind) &&
          b.kind !== 'wall' && footprintDistance(point.x, point.y, b) === 0)) {
          d.x = point.x;
          d.y = point.y;
          d.path = [];
          d.pathAt = 0;
        }
      }
      continue;
    }
    if (battle.nativeDefenderSpellRules) {
      if (defenderSpellImmune(row, d)) continue;
      if (damage > 0) {
        const scale = d.kind === 'hero' ? num(row, 'HeroDamageMultiplier', 100) / 100 : 1;
        hurtDefender(battle, d, damage * scale);
        if (d.hp <= 0) continue;
      }
    }
    if ((freeze > 0 && !overgrowth) || stun > 0)
      d.stunnedUntil = Math.max(d.stunnedUntil ?? 0, at + Math.max(freeze, stun));
    if (invisible > 0) d.invisibleUntil = Math.max(d.invisibleUntil ?? 0, at + invisible);
    if (
      battle.nativeDefenderFreezeCue &&
      freeze > 0 &&
      freezePercent === 0 &&
      stun === 0 &&
      !overgrowth
    )
      d.frozenUntil = Math.max(d.frozenUntil ?? 0, at + freeze);
    if (quakeTroop > 0 && d.mode === 'ground' && d.kind !== 'repairer') {
      let damage = d.maxHp * quakeTroop;
      if (battle.nativeDefenderQuakeFalloff) {
        const seen = (d.quakeCasts ??= []);
        let index = seen.indexOf(cast.id);
        if (index === -1) index = seen.push(cast.id) - 1;
        damage /= 2 * index + 1;
      }
      hurtDefender(battle, d, damage);
    }
    if (poison > 0 && (!groundPoison || d.mode === 'ground')) {
      poisonDefender(battle, d, row, at, cast.interval);
      if (
        (battle.nativePoisonAvoidance && isGarrisonDefender(d)) ||
        (battle.nativeIdlePoisonAvoidance && (d.kind === 'hero' || d.kind === 'skeleton'))
      )
        recordPoisonArea(
          d,
          {
            id: cast.id,
            x,
            y,
            radius,
            until:
              (battle.nativeIdlePoisonAvoidance &&
              (d.kind === 'hero' || d.kind === 'skeleton') &&
              cast.follow === undefined
                ? cast.firstHit + Math.max(0, cast.total - 1) * cast.interval
                : at) + Math.max(seconds(row, 'BoostTimeMS'), cast.interval || 0.4),
          },
          at,
        );
    }
  }
}

/** Earthquakes weaken with each earlier quake on the same building; walls use their own curve. */
function quake(
  ctx: NativeSpellContext,
  cast: NativeSpellCast,
  row: NativeRow,
  b: Building,
  permil: number,
  at: number,
) {
  const e = buildingEffects(ctx.battle, b);
  const key = `${cast.id}`;
  const seen = (e.quakeCasts ??= []);
  if (!seen.includes(key)) {
    seen.push(key);
    e.quakes = (e.quakes ?? 0) + 1;
  }
  const n = seen.indexOf(key) + 1;
  const hits = Math.max(1, num(row, 'NumberOfHits', 1));
  if (b.kind === 'wall') {
    // Earthquake Boots destroy every wall they reach outright (DestroyWalls, official wiki).
    if (flag(row, 'DestroyWalls')) return ctx.damageBuilding(b, b.maxHp, at, true);
    const extra = (num(row, 'PreferredTargetDamageMod', 5) * (n - 1) ** 2) / 100 / hits;
    ctx.damageBuilding(b, b.maxHp * (permil / n + extra), at, true);
  } else ctx.damageBuilding(b, (b.maxHp * permil) / (2 * n - 1), at, true);
}

/** Ramping poison: exposure raises damage toward the level's maximum; slows follow the cloud. */
function poisonDefender(battle: Battle, d: Defender, row: NativeRow, at: number, interval: number) {
  const tick = interval || 0.4;
  const state = (d.poison ??= { since: at, until: at, speed: 0, attack: 0 });
  const active = state.until > at;
  if (state.until + 6 < at) state.since = at;
  const until = at + Math.max(seconds(row, 'BoostTimeMS'), tick);
  state.until = battle.nativeDefenderPoisonOverlap ? Math.max(state.until, until) : until;
  const speed = poisonMoveBoost(battle, row, d.kind === 'hero');
  state.speed = battle.nativeDefenderPoisonOverlap
    ? Math.min(active ? state.speed : 0, speed)
    : speed;
  state.attack = battle.nativeDefenderPoisonOverlap
    ? Math.min(active ? state.attack : 0, num(row, 'AttackSpeedBoost') / 100)
    : num(row, 'AttackSpeedBoost') / 100;
  const ramp = flag(row, 'PoisonIncreaseSlowly') ? Math.min(1, (at - state.since + tick) / 5) : 1;
  // Defending heroes use the spell's hero multiplier; older recordings keep their full damage.
  // Guardians retain their released 30% poison path (GUARDIAN_POISON_* globals).
  const scale =
    d.kind === 'hero' && battle.nativeDefendingHeroPoison
      ? num(row, 'HeroDamageMultiplier', 100) / 100
      : d.kind === 'guardian'
        ? nativeGlobal('GUARDIAN_POISON_SPEED_MULTIPLIER', 100) / 100
        : 1;
  const dps = num(row, 'PoisonDPS') * scale;
  let damage = dps * tick * ramp;
  if (battle.nativeDefenderPoisonOverlap) {
    // Clouds may accelerate the ramp, but share the strongest spell's maximum damage rate.
    // A one-pulse allowance preserves the source's discrete hits, including staggered casts.
    const old = active ? state.damage : undefined;
    const maximum = Math.max(dps, old?.dps ?? 0);
    const cap = maximum * tick;
    const budget = Math.min(
      cap,
      old ? old.budget + Math.max(0, at - old.at) * maximum + Math.max(0, cap - old.cap) : cap,
    );
    damage = Math.min(damage, budget);
    state.damage = {
      // Casts resolve their overdue pulses in cast order; an older pulse cannot rewind refills.
      at: battle.nativePoisonClock ? Math.max(at, old?.at ?? at) : at,
      budget: budget - damage,
      cap,
      dps: maximum,
    };
  }
  hurtDefender(battle, d, damage);
}

/** A deployment joins active fields without advancing their clocks or resolving a new pulse. */
export function applyDeploymentSpells(battle: Battle, unit: Unit, at = battle.elapsed) {
  if (!battle.applyActiveSpellsOnDeploy || !battle.nativeSpells?.length) return;
  for (const cast of battle.nativeSpells) {
    if (cast.side !== 'attack' || cast.ended || !cast.hits || cast.hits >= cast.total) continue;
    if (at < cast.firstHit - 1e-9 || at >= spellEndTime(cast) - 1e-9) continue;
    let center: Pick<Unit, 'x' | 'y'> = cast;
    if (cast.follow !== undefined) {
      const owner = battle.units.find((u) => u.id === cast.follow);
      if (!owner || !liveAttacker(owner, at)) continue;
      center = owner;
    }
    const row = spellRow(cast.name, cast.level, battle);
    supportAttackers(battle, cast, row, at, center.x, center.y, tiles(row, 'Radius'), unit);
  }
}

/** Share target filters, stacking and status durations with ordinary pulses. */
function supportAttackers(
  battle: Battle,
  cast: NativeSpellCast,
  row: NativeRow,
  at: number,
  x: number,
  y: number,
  radius: number,
  arrival?: Unit,
) {
  const damage = num(row, 'Damage');
  const heroScale = num(row, 'HeroDamageMultiplier', 100) / 100;
  const boostTime = seconds(row, 'BoostTimeMS');
  const jump = seconds(row, 'JumpBoostMS');
  const wallPass = flag(row, 'NoClipping');
  const invisible = seconds(row, 'InvisibilityTime');
  const shieldTime = seconds(row, 'ShieldTime');
  const extraPermil = num(row, 'ExtraHealthPermil');
  const immortal = seconds(row, 'ImmortalTime');
  const given = text(row, 'GiveSpecialAbility');
  const overgrowth = flag(row, 'Overgrowth');
  const targetInfo = text(row, 'TargetInfoString');
  const groundOnly = targetInfo.includes('TYPE_GROUND') && !targetInfo.includes('AIR');
  const poison = num(row, 'PoisonDPS') > 0;
  const boostsAttackers = boostTime > 0 && !poison && given !== 'AngrySpellAnger';
  const freezeFriendly = given === 'IceBlockSpell' ? seconds(row, 'FreezeTimeMS') : 0;
  if (!(
    (!arrival && damage < 0) ||
    boostsAttackers ||
    jump ||
    (invisible && !overgrowth) ||
    (shieldTime && !overgrowth) ||
    extraPermil ||
    immortal ||
    given
  ))
    return;
  const immuneSieges = flag(row, 'ImmunitySiegeMachines');
  const excludesOwner = flag(row, 'DoesNotAffectOwner');
  const extraHealthCap = num(row, 'ExtraHealthMax');
  const affectsTotems =
    (battle.nativeHealingTotem && cast.name === 'Healing') ||
    (battle.nativeInvisibilityTotem &&
      cast.name === 'Invisibility' &&
      !flag(row, 'ImmunityTotems'));
  for (const u of arrival ? [arrival] : battle.units) {
    if (!liveAttacker(u, at) || u.native?.effects?.portal || (isTotem(u) && !affectsTotems)) continue;
    if (u.native?.siege && immuneSieges) continue;
    if (excludesOwner && u.id === cast.owner) continue;
    if (distance2D(u.x - x, u.y - y) > radius + 1e-9) continue;
    const flying = !!TROOPS[u.kind].flying;
    if (!arrival && damage < 0 && !(groundOnly && flying) && !u.native?.noHealing)
      healUnit(battle, u, -damage * (u.hero ? heroScale : 1));
    if (boostsAttackers) {
      const scale = u.hero ? 0.5 : 1;
      const hero = !!u.hero || isHeroUnitKind(u.kind);
      const stats =
        battle.nativeRageRules && !hero ? nativeUnitStats(u.kind, u.level ?? 1) : undefined;
      const preferred = !!(stats?.preferredClass || stats?.preferredBuilding);
      const fullHaste = battle.nativeHasteTroopSpeed && cast.name === 'Haste';
      const modifiers = battle.nativeRageRules
        ? rageModifiers(row, hero, preferred && !fullHaste)
        : {
            speed: (num(row, 'SpeedBoost') / SPELL_SPEED_SCALE) * scale,
            damage: (num(row, 'DamageBoostPercent') / 100) * scale,
            attackSpeed: num(row, 'AttackSpeedBoost') / 100,
          };
      const speed = modifiers.speed;
      const boostDamage = modifiers.damage;
      const e = unitEffects(u);
      const old = e.boost;
      // Rage-like boosts never stack; each component keeps the strongest active source.
      e.boost = battle.nativeRageRules
        ? mergeBoost(old, `spell:${cast.id}`, { until: at + boostTime, ...modifiers }, at)
        : old && old.until > at + 1e-9
          ? {
              until: Math.max(old.until, at + boostTime),
              speed: Math.max(old.speed ?? 0, speed),
              damage: Math.max(old.damage, boostDamage),
              attackSpeed: Math.max(old.attackSpeed ?? 0, num(row, 'AttackSpeedBoost') / 100),
            }
          : {
              until: at + boostTime,
              speed,
              damage: boostDamage,
              attackSpeed: num(row, 'AttackSpeedBoost') / 100,
            };
    }
    if (wallPass && !flying) {
      const e = unitEffects(u);
      e.wallPassUntil = Math.max(e.wallPassUntil ?? 0, at + boostTime);
    }
    if (jump && !flying) {
      const e = unitEffects(u);
      e.jumpUntil = Math.max(e.jumpUntil ?? 0, at + jump);
    }
    if (invisible && !overgrowth) {
      const e = unitEffects(u);
      e.invisibleUntil = Math.max(e.invisibleUntil ?? 0, at + invisible);
    }
    if (shieldTime && !overgrowth) {
      const e = unitEffects(u);
      const percent = num(row, 'ShieldProtectionPercent') / 100;
      e.shield =
        e.shield && e.shield.until > at + 1e-9 && e.shield.percent > percent
          ? e.shield
          : { until: at + shieldTime, percent };
    }
    if (extraPermil > 0) {
      const e = unitEffects(u);
      const amount = Math.min(
        extraHealthCap > 0 ? extraHealthCap : Infinity,
        (u.maxHp * extraPermil) / 1000,
      );
      const until = at + (cast.interval || 0.3) + 1e-6;
      const previous = e.extraHp && e.extraHp.until >= at - 1e-9 ? e.extraHp : undefined;
      if (battle.nativeHeroPassives) {
        // Overlapping life auras use the strongest live source. Refreshing the
        // radius must neither replenish consumed health nor stack two auras.
        const sources = Object.fromEntries(
          Object.entries(previous?.sources ?? {}).filter(([, source]) => source.until >= at - 1e-9),
        );
        sources[cast.id] = { until, capacity: amount };
        let capacity = amount;
        let expires = until;
        for (const source of Object.values(sources)) {
          capacity = Math.max(capacity, source.capacity);
          expires = Math.max(expires, source.until);
        }
        e.extraHp = {
          sources,
          capacity,
          until: expires,
          amount: previous
            ? Math.max(0, previous.amount + capacity - (previous.capacity ?? capacity))
            : capacity,
        };
      } else e.extraHp = { until, amount: previous ? Math.max(previous.amount, amount) : amount };
    }
    if (immortal) {
      const e = unitEffects(u);
      e.immortalUntil = Math.max(e.immortalUntil ?? 0, at + immortal);
    }
    if (given === 'IceBlockSpell' && !u.native?.burrowed) {
      const ability = nativeRow('abilities', given, num(row, 'GivenSpecialAbilityLevel', 1) || 1);
      const e = unitEffects(u);
      e.frozenUntil = Math.max(e.frozenUntil ?? 0, at + freezeFriendly);
      const percent = num(ability, 'ShieldProtectionPercent') / 100;
      const shieldKey = battle.independentIceBlockShield ? 'iceBlockShield' : 'shield';
      const prior = e[shieldKey];
      e[shieldKey] = {
        until: Math.max(prior?.until ?? 0, at + freezeFriendly),
        percent: Math.max(percent, prior && prior.until > at ? prior.percent : 0),
      };
    }
    if (given === 'AngrySpellAnger') {
      if (battle.angrySpellEligibility && angryImmuneKinds.has(u.kind)) continue;
      if (cast.touched?.includes(u.id)) continue;
      (cast.touched ??= []).push(u.id);
      const ability = nativeRow('abilities', given, num(row, 'GivenSpecialAbilityLevel', 1) || 1);
      const state = (u.native ??= {});
      state.angryUntil = at + seconds(ability, 'DeactivateAfterTime');
      if (
        battle.nativeAngryChargeReset ||
        (battle.nativeBarbarianWindup && u.kind === 'swordsman' && !u.hero) ||
        (battle.nativeGoblinWindup && u.kind === 'goblin') ||
        (battle.nativeWizardWindup && u.kind === 'wizard') ||
        (battle.nativeSuperBarbarianWindup && u.kind === 'superbarbarian') ||
        (battle.nativeSneakyGoblinWindup && u.kind === 'sneakygoblin')
      ) {
        cancelNativeAttackWindup(u);
        if (battle.nativeAngryChargeReset) cancelElectroDragonCharge(u);
      }
      u.target = null;
      u.path = [];
      u.pathAt = 0;
    }
  }
}

/** Overgrowth roots every non-wall building in range: disabled, untargetable and immune. */
function overgrow(
  { battle, effect }: NativeSpellContext,
  row: NativeRow,
  at: number,
  x: number,
  y: number,
  radius: number,
  castId: number,
) {
  const duration = seconds(row, 'ShieldTime') || seconds(row, 'FreezeTimeMS');
  for (const b of battle.buildings) {
    if (
      b.hp <= 0 ||
      b.kind === 'wall' ||
      isTrap(b.kind) ||
      footprintDistance(x, y, b) > radius + 1e-9
    )
      continue;
    const e = buildingEffects(battle, b);
    e.overgrownUntil = Math.max(e.overgrownUntil ?? 0, at + duration);
    recordOvergrowthRoot(battle, b, at, e.overgrownUntil, castId);
    if (battle.overgrowthRevealsTesla && concealedTesla(battle, b))
      revealTesla(battle, b, at, effect);
    battle.defenseStuns[b.id] = Math.max(battle.defenseStuns[b.id] ?? 0, e.overgrownUntil);
    delete battle.defenseTargets[b.id];
  }
  for (const u of battle.units)
    if (u.target !== null && battle.buildingEffects?.[u.target]?.overgrownUntil) {
      u.target = null;
      u.path = [];
      u.pathAt = 0;
    }
}

/** One copy per eligible unit each pulse, earliest deployment first, within the housing budget. */
function cloneUnits(
  ctx: NativeSpellContext,
  cast: NativeSpellCast,
  row: NativeRow,
  at: number,
  radius: number,
) {
  if (!ctx.spawn || (cast.budget ?? 0) <= 0) return;
  const lifetime = seconds(row, 'DuplicateLifetime');
  const inside = ctx.battle.units
    .filter(
      (u) =>
        liveAttacker(u, at) &&
        !u.hero &&
        !(ctx.battle.nativePetCloneImmunity && isPetUnitKind(u.kind)) &&
        !isTotem(u) &&
        !u.native?.siege &&
        distance2D(u.x - cast.x, u.y - cast.y) <= radius + 1e-9,
    )
    .sort((a, b) => (a.spawnedAt ?? 0) - (b.spawnedAt ?? 0) || a.id - b.id);
  for (const source of inside) {
    const space = combatHousing(source);
    if (space > (cast.budget ?? 0)) continue;
    cast.budget! -= space;
    const p = randomPoint(cast, 1000 + cast.hits * 17 + source.id, radius);
    const copy = ctx.spawn(
      source.kind,
      source.level ??
        ctx.battle.troopLevels?.[source.kind as keyof NonNullable<Battle['troopLevels']>] ??
        1,
      p.x,
      p.y,
      at,
      source.native?.owner,
    );
    copy.summoned = true;
    copy.native = { ...copy.native, cloneUntil: at + lifetime };
    if (source.level === undefined) delete copy.level;
  }
}

/** Recall prefers heroes, then the largest housing, then the earliest deployment. */
export function recallUnits(
  ctx: NativeSpellContext,
  cast: Pick<NativeSpellCast, 'x' | 'y' | 'budget'>,
  at: number,
  radius: number,
  portal?: { prince: number; tier: number },
) {
  if (!ctx.recall) return;
  const { battle } = ctx;
  const candidates = battle.units
    .filter(
      (u) =>
        liveAttacker(u, at) &&
        // A squad member has no independent card or stock to return to.
        !u.squadMember &&
        !u.native?.effects?.portal &&
        (deployable(u) || (battle.nativeSplitRecall && isSplitHog(u.kind))) &&
        !isTotem(u) &&
        !u.native?.siege &&
        !u.native?.cloneUntil &&
        distance2D(u.x - cast.x, u.y - cast.y) <= radius + 1e-9,
    )
    .sort(
      (a, b) =>
        Number(b.id === portal?.prince) - Number(a.id === portal?.prince) ||
        Number(!!b.hero) - Number(!!a.hero) ||
        combatHousing(b) - combatHousing(a) ||
        (a.spawnedAt ?? 0) - (b.spawnedAt ?? 0) ||
        a.id - b.id,
    );
  for (const u of candidates) {
    const hero =
      battle.nativeRecallPetCapacity && u.hero
        ? battle.nativeHeroes?.find(({ unitId }) => unitId === u.id)
        : undefined;
    const pet = hero?.petId == null ? undefined : battle.units.find(({ id }) => id === hero.petId);
    // The attached Jelly returns for free, and an independent Raven stays on the field.
    const carriesPet =
      pet &&
      liveAttacker(pet, at) &&
      !(battle.nativeIndependentRavenRecall && pet.kind === 'greedyraven') &&
      pet.native?.jellyAttachedRange === undefined;
    const space = combatHousing(u) + (carriesPet ? 20 : 0);
    if (space > (cast.budget ?? 0)) continue;
    cast.budget! -= space;
    ctx.recall(u, at, portal?.tier);
  }
}

function reviveHero(
  ctx: NativeSpellContext,
  row: NativeRow,
  x: number,
  y: number,
  cast: NativeSpellCast,
  at: number,
) {
  const targetId = cast.reviveTargetId;
  const reach = tiles(row, 'TargetingRadius');
  const fallen = ctx.battle.units
    .filter(
      (u) =>
        revivableHero(ctx.battle, u) &&
        (targetId === undefined || u.id === targetId) &&
        distance2D(u.x - x, u.y - y) <= reach + 1e-9,
    )
    .sort((a, b) => distance2D(a.x - x, a.y - y) - distance2D(b.x - x, b.y - y) || a.id - b.id)[0];
  if (!fallen) return;
  fallen.hp = (fallen.maxHp * num(row, 'ResurrectHitpointPercentage')) / 100;
  fallen.spent = false;
  delete fallen.defeatedAt;
  fallen.target = null;
  fallen.path = [];
  fallen.pathAt = 0;
  if (ctx.battle.nativeRevengeDeck && fallen.native) delete fallen.native.revengeHits;
  const activationId = reviveHeroAuras(ctx.battle, fallen, at);
  resetHeroRegeneration(ctx.battle, fallen, at);
  if (ctx.battle.nativeSpellArt?.includes('Revive'))
    cast.revivePresentation = { targetId: fallen.id, x: fallen.x, y: fallen.y, at };
  ctx.effect({
    type: 'spawn',
    x: fallen.x,
    y: fallen.y,
    ...(activationId ? { abilityCastId: activationId } : {}),
  });
}

// Native level rows are immutable. Split the launcher's parallel columns once per
// level, keeping release counts on each cast so concurrent barrels stay independent.
const summonRows = new WeakMap<NativeRow, NativeRow[]>();
function splitSummons(row: NativeRow) {
  const cached = summonRows.get(row);
  if (cached) return cached;
  const groups = text(row, 'SummonTroop')
    .split(';')
    .map((name): Record<string, string> => ({
      SummonTroop: name,
      Radius: text(row, 'Radius'),
      RandomRadius: text(row, 'RandomRadius'),
    }));
  for (const key of ['UnitsToSpawn', 'SpawnUpgradeLevel', 'SpawnDuration', 'SpawnFirstGroupSize']) {
    const values = text(row, key).split(';');
    groups.forEach((group, i) => {
      group[key] = values[i] ?? values[0];
    });
  }
  summonRows.set(row, groups);
  return groups;
}

function stepSpellSummons(ctx: NativeSpellContext, cast: NativeSpellCast, row: NativeRow) {
  if (text(row, 'SummonTroop').includes(';')) {
    const groups = splitSummons(row);
    const counts = (cast.summonGroups ??= groups.map(() => 0));
    groups.forEach((group, i) => {
      counts[i] = releaseSummons(ctx, cast, group, counts[i]);
    });
    cast.released = counts.reduce((sum, n) => sum + n, 0);
  } else if (text(row, 'SummonTroop') && cast.hits && ctx.spawn) {
    cast.released = releaseSummons(ctx, cast, row, cast.released ?? 0);
  }
}

function releaseSummons(
  ctx: NativeSpellContext,
  cast: NativeSpellCast,
  row: NativeRow,
  released: number,
) {
  const troop = text(row, 'SummonTroop');
  const count = num(row, 'UnitsToSpawn');
  if (!troop || !count || !ctx.spawn || cast.hits === 0) return released;
  const kind = unitKindForName(troop) as UnitKind | undefined;
  if (!kind) return released;
  // An explicit zero delays the whole group across SpawnDuration. Missing means
  // an immediate group. Zero duration releases everything at impact either way.
  const first = Math.min(count, num(row, 'SpawnFirstGroupSize', count));
  const duration = seconds(row, 'SpawnDuration');
  const radius = tiles(row, 'Radius') + tiles(row, 'RandomRadius');
  while (released < count) {
    const index = released;
    const due =
      index < first || count === first || duration <= 0
        ? cast.firstHit
        : cast.firstHit + ((index - first + 1) * duration) / (count - first);
    if (due > ctx.battle.elapsed + 1e-9) break;
    const p = randomPoint(cast, 5000 + index, radius);
    ctx.spawn(kind, num(row, 'SpawnUpgradeLevel', 1) || 1, p.x, p.y, due);
    released++;
  }
  return released;
}
function pendingSummons(cast: NativeSpellCast, row: NativeRow) {
  if (!text(row, 'SummonTroop')) return false;
  const total = text(row, 'UnitsToSpawn').includes(';')
    ? splitSummons(row).reduce((sum, group) => sum + num(group, 'UnitsToSpawn'), 0)
    : num(row, 'UnitsToSpawn');
  return (cast.released ?? 0) < total;
}

/** Harmful effects of a defensive spell (Spell Tower, Town Hall weapons) on attackers. */
function harmAttackers(
  ctx: NativeSpellContext,
  cast: NativeSpellCast,
  row: NativeRow,
  at: number,
  x: number,
  y: number,
  inRange: (distance: number) => boolean,
) {
  const battle = ctx.battle;
  const damage = num(row, 'Damage');
  const heroScale = num(row, 'HeroDamageMultiplier', 100) / 100;
  const freeze = seconds(row, 'FreezeTimeMS');
  const freezePercent = num(row, 'FreezePercent') / 100;
  const poison = num(row, 'PoisonDPS');
  const quake = num(row, 'TroopDamagePermil') / 1000;
  const interval = seconds(row, 'TimeBetweenHitsMS') || 0.4;
  const canDamage = splashFilter(battle);
  const townHallPoison =
    battle.nativeTownHallHeroPoison && (cast.name === 'TH14 Poison' || cast.name === 'TH15 Poison');
  const groundOnly =
    text(row, 'TargetInfoString').includes('TYPE_GROUND') &&
    !text(row, 'TargetInfoString').includes('AIR');
  for (const u of battle.units) {
    if (!liveAttacker(u, at) || u.native?.burrowed) continue;
    if (u.native?.siege && flag(row, 'ImmunitySiegeMachines')) continue;
    const flying = !!TROOPS[u.kind].flying;
    if (poison > 0 && flying && !flag(row, 'PoisonAffectAir')) continue;
    if (groundOnly && flying) continue;
    if (!inRange(distance2D(u.x - x, u.y - y))) continue;
    const scale = u.hero ? heroScale : 1;
    if (damage > 0 && canDamage(u)) hurtUnit(battle, u, damage * scale, at);
    if (quake > 0) {
      // Repeated Spell Tower quakes on one unit deal 1/(2n-1) of the damage (official wiki).
      const e = unitEffects(u);
      const seen = (e.quakeCasts ??= []);
      if (!seen.includes(cast.id)) seen.push(cast.id);
      const n = seen.indexOf(cast.id) + 1;
      hurtUnit(battle, u, (u.maxHp * quake) / (2 * n - 1), at);
    }
    if (poison > 0) {
      const e = unitEffects(u);
      const since = e.poison && e.poison.until + 6 >= at ? e.poison.since : at;
      // Overlapping clouds never stack: the unit takes poison for the time since its last tick.
      const last = e.poison?.tickAt;
      const exposure = last !== undefined && last > at - interval ? at - last : interval;
      e.poison = {
        until: battle.nativeAttackerPoisonClock
          ? Math.max(e.poison?.until ?? 0, at + Math.max(seconds(row, 'BoostTimeMS'), interval))
          : at + Math.max(seconds(row, 'BoostTimeMS'), interval),
        speed: Math.min(
          e.poison && e.poison.until > at ? e.poison.speed : 0,
          u.hero && townHallPoison
            ? num(row, 'SpeedBoost2') / 100
            : poisonMoveBoost(battle, row, !!u.hero),
        ),
        attackSpeed: Math.min(
          e.poison && e.poison.until > at ? e.poison.attackSpeed : 0,
          num(row, 'AttackSpeedBoost') / 100,
        ),
        dps: Math.max(poison, e.poison && e.poison.until > at ? e.poison.dps : 0),
        since,
        // Cast-order catch-up can visit an older pulse after a later cloud's pulse.
        // Keep the paid-through time monotonic so that time cannot be charged twice.
        tickAt: battle.nativeAttackerPoisonClock ? Math.max(at, last ?? at) : at,
      };
      const ramp = flag(row, 'PoisonIncreaseSlowly') ? Math.min(1, (at - since + interval) / 5) : 1;
      if (exposure > 0) hurtUnit(battle, u, poison * exposure * ramp * scale, at);
    }
    if (freeze > 0) {
      const e = unitEffects(u);
      if (freezePercent > 0)
        e.chill = { until: Math.max(e.chill?.until ?? 0, at + freeze), percent: freezePercent };
      else e.frozenUntil = Math.max(e.frozenUntil ?? 0, at + freeze);
    }
  }
}

/** Friendly effects of a defensive spell on buildings (Spell Tower Rage, Invisibility). */
function supportDefense(
  battle: Battle,
  cast: NativeSpellCast,
  row: NativeRow,
  at: number,
  x: number,
  y: number,
  radius: number,
) {
  const boost = num(row, 'BuildingDamageBoostPercent') / 100;
  const invisible = seconds(row, 'InvisibilityTime');
  // Guardians take full strength; version 93 also covers present combat defenders.
  const unitBoost = num(row, 'DamageBoostPercent') / 100;
  if (unitBoost > 0)
    for (const d of battle.defenders ?? [])
      if (d.hp > 0 && distance2D(d.x - x, d.y - y) <= radius + 1e-9) {
        if (battle.nativeRageRules) {
          if (d.kind === 'repairer' || d.spawnedAt > at + 1e-9 || defenderSpellImmune(row, d))
            continue;
          const modifiers = rageModifiers(
            row,
            d.kind === 'hero',
            isGarrisonDefender(d) && garrisonStats(d.kind, d.level).preferredTarget,
          );
          d.boost = mergeBoost(
            d.boost,
            `spell:${cast.id}`,
            { until: at + seconds(row, 'BoostTimeMS'), ...modifiers },
            at,
          );
        } else if (d.kind === 'guardian')
          d.boost = {
            until: Math.max(d.boost?.until ?? 0, at + seconds(row, 'BoostTimeMS')),
            damage: unitBoost,
            speed: num(row, 'SpeedBoost') / SPELL_SPEED_SCALE,
          };
      }
  if (!boost && !invisible) return;
  if (battle.nativeInvisibilityTargets && invisible > 0 && !flag(row, 'Overgrowth'))
    for (const d of battle.defenders ?? [])
      if (
        d.hp > 0 &&
        d.spawnedAt <= at + 1e-9 &&
        !defenderSpellImmune(row, d) &&
        distance2D(d.x - x, d.y - y) <= radius + 1e-9
      )
        d.invisibleUntil = Math.max(d.invisibleUntil ?? 0, at + invisible);
  for (const b of battle.buildings) {
    if (
      b.hp <= 0 ||
      b.kind === 'wall' ||
      isTrap(b.kind) ||
      footprintDistance(x, y, b) > radius + 1e-9
    )
      continue;
    const e = buildingEffects(battle, b);
    if (boost)
      e.boost = battle.nativeRageRules
        ? mergeBoost(
            e.boost,
            `spell:${cast.id}`,
            { until: at + seconds(row, 'BoostTimeMS'), damage: boost },
            at,
          )
        : {
            until: Math.max(e.boost?.until ?? 0, at + seconds(row, 'BoostTimeMS')),
            damage: boost,
          };
    if (invisible) e.invisibleUntil = Math.max(e.invisibleUntil ?? 0, at + invisible);
  }
}

export const spellEndTime = (cast: NativeSpellCast) =>
  cast.firstHit + Math.max(0, cast.total - 1) * cast.interval;
/** Walls inside an active Jump Spell are passable for every ground attacker. */
export function jumpWalls(battle: Battle) {
  const walls = new Set<number>();
  for (const cast of battle.nativeSpells ?? []) {
    const row = spellRow(cast.name, cast.level, battle);
    const linger = seconds(row, 'JumpBoostMS');
    if (!linger || cast.side !== 'attack' || cast.firstHit > battle.elapsed + 1e-9) continue;
    if (spellEndTime(cast) + linger < battle.elapsed - 1e-9) continue;
    const radius = tiles(row, 'Radius');
    for (const b of battle.buildings)
      if (
        b.kind === 'wall' &&
        b.hp > 0 &&
        distance2D(b.x + 0.5 - cast.x, b.y + 0.5 - cast.y) <= radius + 1e-9
      )
        walls.add(b.id);
  }
  return walls;
}

/** A cast that will still damage buildings or release attackers. */
export function nativeSpellCanStillFight(cast: NativeSpellCast, battle: Battle) {
  if (cast.ended || cast.side !== 'attack' || cast.follow !== undefined) return false;
  const row = spellRow(cast.name, cast.level, battle);
  return (
    (cast.hits < cast.total &&
      (num(row, 'Damage') > 0 ||
        num(row, 'BuildingDamagePermil') > 0 ||
        (battle.nativeDeploymentAccounting && num(row, 'ResurrectHitpointPercentage') > 0) ||
        num(row, 'PoisonDPS') > 0)) ||
    pendingSummons(cast, row) ||
    (!!text(row, 'ChainSpell') && cast.hits === 0)
  );
}
