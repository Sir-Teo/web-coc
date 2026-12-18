import { nonWallBuildings } from './building-lists';
import { battleMapSize } from './grid';
import { poisonAvoidanceTarget } from './poison-avoidance';
import { defenderHitPoisonScales } from './defender-hit-poison';
import { defenderFrostScales } from './defender-frost';
import { defenderRageStats } from './native-rage';
import { TROOPS } from './data';
import { heroRow, HERO_UNIT, type HeroKind } from './native-hero-data';
import { nativeUnitStats } from './native-units';
import { tiles } from './native-data';
import { hurtUnit, unitHidden } from './native-status';
import { distance2D } from './distance';
import { findUnitById } from './friendly-unit';
import { findPath, type Battle, type FX, type Unit } from './model';
import type { HeroDefender } from './defenders';
export interface DefendingHeroSetup {
  kind: HeroKind;
  level: number;
  x: number;
  y: number;
}
export function defendingHero(setup: DefendingHeroSetup, index: number): HeroDefender {
  const stats = nativeUnitStats(HERO_UNIT[setup.kind], setup.level);
  return {
    id: -10000 - index,
    sourceId: -10000 - index,
    kind: 'hero',
    hero: setup.kind,
    level: setup.level,
    home: { x: setup.x, y: setup.y },
    x: setup.x,
    y: setup.y,
    mode: stats.flying ? 'air' : 'ground',
    hp: stats.hp,
    maxHp: stats.hp,
    spawnedAt: 0,
    cooldown: 0,
    target: null,
    path: [],
    pathAt: 0,
    attacking: false,
  };
}
/** Local practice snapshots defenders with their levels; equipment and pets belong to attacks. */
export function stepDefendingHeroes(battle: Battle, dt: number, effect: (fx: FX) => void) {
  for (const d of battle.defenders ?? []) {
    if (d.kind !== 'hero' || d.hp <= 0) continue;
    d.attacking = false;
    const stunnedUntil = d.stunnedUntil ?? 0;
    if (stunnedUntil > battle.elapsed) continue;
    const activeDt =
      battle.nativeDefendingHeroStunTime && stunnedUntil > 0
        ? Math.min(dt, Math.max(0, battle.elapsed - stunnedUntil))
        : dt;
    if (activeDt <= 0) continue;
    const stats = battle.nativeRageRules
        ? defenderRageStats(battle, d, nativeUnitStats(HERO_UNIT[d.hero], d.level))
        : nativeUnitStats(HERO_UNIT[d.hero], d.level),
      row = heroRow(d.hero, d.level);
    const alert = tiles(row, 'AlertRadius') || 12,
      leash = tiles(row, 'MaxSearchRadiusForDefender') || 10;
    const guard = battle.nativeHeroGuard;
    const radius = d.alerted ? leash : alert;
    // The search radius limits replacement targets. Dropping a locked target
    // still inside the alert ring would reacquire it every other step.
    const retain = guard ? alert : radius;
    const elapsed = battle.elapsed;
    const homeX = d.home.x,
      homeY = d.home.y;
    const airTargets = stats.airTargets;
    let target: Unit | undefined;
    if (d.target !== null) {
      const current = findUnitById(battle, d.target);
      if (
        current &&
        current.hp > 0 &&
        !current.ejected &&
        (!TROOPS[current.kind].flying || airTargets) &&
        !unitHidden(current, elapsed)
      ) {
        const hx = current.x - homeX,
          hy = current.y - homeY;
        if (
          hx <= retain &&
          hx >= -retain &&
          hy <= retain &&
          hy >= -retain &&
          distance2D(hx, hy) <= retain
        )
          target = current;
      }
    }
    if (!target) {
      let bestDist = Infinity;
      const dx0 = d.x,
        dy0 = d.y;
      const units = battle.units;
      for (let i = 0; i < units.length; i++) {
        const u = units[i];
        if (u.hp <= 0 || u.ejected) continue;
        if (TROOPS[u.kind].flying && !airTargets) continue;
        const hx = u.x - homeX;
        if (hx > radius || hx < -radius) continue;
        const hy = u.y - homeY;
        if (hy > radius || hy < -radius) continue;
        if (unitHidden(u, elapsed)) continue;
        if (distance2D(hx, hy) > radius) continue;
        const dist = distance2D(u.x - dx0, u.y - dy0);
        if (target === undefined || dist < bestDist || (dist === bestDist && u.id < target.id)) {
          target = u;
          bestDist = dist;
        }
      }
    }
    const changed = d.target !== (target?.id ?? null);
    if (guard && changed && (d.target !== null || d.x !== homeX || d.y !== homeY)) {
      // Stop following the old victim or returning to the banner on a new lock.
      d.path = [];
      d.pathAt = 0;
    }
    d.target = target?.id ?? null;
    d.alerted = !!target;
    const wasAvoiding = !!d.avoidingPoison;
    const escape = !target ? poisonAvoidanceTarget(battle, d, d.home) : undefined;
    if (escape) d.avoidingPoison = true;
    else delete d.avoidingPoison;
    if (wasAvoiding !== !!escape) {
      d.path = [];
      d.pathAt = 0;
    }
    const point = target ?? escape ?? d.home,
      distance = distance2D(point.x - d.x, point.y - d.y);
    const poison = d.poison && d.poison.until > battle.elapsed ? d.poison : undefined;
    const hitPoison = defenderHitPoisonScales(d, battle.elapsed);
    const frost = defenderFrostScales(d, battle.elapsed);
    const areaAttackScale = battle.nativeDefendingHeroPoison
      ? Math.max(0.05, 1 + (poison?.attack ?? 0))
      : 1 - (poison?.attack ?? 0);
    const attackScale = hitPoison ? Math.min(areaAttackScale, hitPoison.attack) : areaAttackScale;
    const attackDt = activeDt * attackScale * frost.attack;
    if (guard && changed && target) d.cooldown = Math.max(d.cooldown, stats.newTargetDelay);
    // Preserve the fractional remainder of an active swing. Time spent ready
    // outside attack range cannot be cashed in as several consecutive hits.
    const cooling = d.cooldown > 0;
    d.cooldown -= attackDt;
    if (guard && (!cooling || !target || distance > stats.range))
      d.cooldown = Math.max(0, d.cooldown);
    if (target && distance <= stats.range) {
      d.attacking = true;
      if (guard && d.path.length) d.path = [];
      if (d.cooldown <= (guard ? 1e-9 : 0)) {
        d.cooldown += stats.rate;
        if (guard && d.cooldown < 0) d.cooldown = 0;
        hurtUnit(
          battle,
          target,
          stats.damage,
          battle.elapsed,
          battle.nativeRevengeDeck ? d.id : undefined,
        );
        effect({ type: 'hit', x: d.x, y: d.y, toX: target.x, toY: target.y, sourceId: d.id });
      }
      continue;
    }
    const returning = guard && !target && !escape;
    if (distance < (returning ? 1e-9 : 0.05)) {
      if (escape) d.path = [];
      continue;
    }
    d.pathAt -= activeDt;
    if (d.mode === 'air') d.path = [point];
    else if (d.pathAt <= 0 || !d.path.length) {
      // Follow the unit's actual position and return to the center of the post.
      const goal = guard || escape
        ? point
        : { ...battle.buildings[0], x: point.x, y: point.y, kind: 'wall' as const };
      d.path = findPath(
        d,
        goal,
        nonWallBuildings(battle),
        target ? stats.range : returning ? 0 : 0.1,
        false,
        [],
        false,
        battleMapSize(battle),
      );
      d.pathAt = 1;
    }
    const areaMoveScale = battle.nativeDefendingHeroPoison
      ? Math.max(0, 1 + (poison?.speed ?? 0))
      : 1 - (poison?.speed ?? 0);
    const moveScale = hitPoison ? Math.min(areaMoveScale, hitPoison.move) : areaMoveScale;
    let travel = stats.speed * activeDt * moveScale * frost.move;
    while (travel > 0 && d.path.length) {
      const p = d.path[0],
        length = distance2D(p.x - d.x, p.y - d.y),
        step = Math.min(length, travel);
      if (length > 0) {
        d.x += ((p.x - d.x) * step) / length;
        d.y += ((p.y - d.y) * step) / length;
      }
      travel -= step;
      if (step >= length) d.path.shift();
      else break;
    }
  }
}
