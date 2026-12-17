import pendant from '../../reference/equipment/portal-pendant-19.json' with { type: 'json' };
import source from '../../reference/recall/effects.json' with { type: 'json' };
import { nativeRow, num, seconds } from './native-data';
import { mergeBoost } from './native-boost';
import { unitEffects } from './native-status';
import { SPELL_SPEED_SCALE } from './spell-progression';
import type { Battle, Unit } from './model';
import type { NativeEffectEvent } from './native-effects';
// Spell recalls retain their original numeric queue. Keep the tier on the same
// entry as HP so mixed spell and Pendant returns never shift Haste to another unit.
export type RecallStock = number | { hp: number; portalTier: number };

export function recallHealth(unit: Unit, tier?: number) {
  if (tier === undefined || unit.hp <= 0 || unit.native?.noHealing) return unit.hp;
  const heal = num(nativeRow('abilities', 'MPCosmicPortal', tier), 'RecallHealPercent');
  return Math.min(unit.maxHp, unit.hp + (unit.maxHp * heal) / 100);
}

export function portalHaste(unit: Unit, tier: number, at: number) {
  if (unit.hp <= 0) return;
  const row = nativeRow('abilities', 'MPCosmicPortal', tier);
  const effects = unitEffects(unit);
  effects.boost = mergeBoost(
    effects.boost,
    'portal',
    {
      until: at + seconds(row, 'RecallSpeedBoostTimeMS'),
      damage: 0,
      speed: num(row, 'RecallSpeedBoost') / SPELL_SPEED_SCALE,
    },
    at,
  );
}

export interface RecallEvent {
  key: string;
  unitId: number;
  phase: 'disappear' | 'redeploy';
  portalStart?: number;
  at: number;
  x: number;
  y: number;
}
/** A presentation snapshot of the primary body; health and roster ownership stay in the model. */
export function recordRecallEvent(
  battle: Battle,
  unit: Pick<Unit, 'id' | 'x' | 'y'>,
  phase: RecallEvent['phase'],
  at = battle.elapsed,
  portalStart?: number,
) {
  if (!battle.nativeRecallPresentation) return false;
  (battle.nativeRecallEvents ??= []).push({
    key: `recall:${unit.id}:${phase}`,
    unitId: unit.id,
    phase,
    ...(portalStart === undefined ? {} : { portalStart }),
    at,
    x: unit.x,
    y: unit.y,
  });
  return true;
}
export function portalFrame(battle: Battle, reduced: boolean) {
  const hero = battle.nativeHeroes?.find((h) => h.kind === 'prince');
  if (!hero || hero.abilityAt === undefined || !hero.abilityUsed) return;
  const { ring } = pendant;
  const age = battle.elapsed - hero.abilityAt;
  const frame = Math.floor(age * ring.fps + 1e-9);
  if (frame < 0 || frame >= ring.timeline.length) return;
  // After the pull, the portal closes at the original location even if the
  // player redeploys the Prince immediately. Never attach it to his new body.
  const event = battle.nativeRecallEvents?.find((e) => e.portalStart === hero.abilityAt);
  const owner = event ? undefined : battle.units.find((u) => u.id === hero.unitId);
  if (!event && !owner?.native?.effects?.portal) return;
  if (event && reduced) return;
  const point = event ?? owner!;
  const tick = reduced ? Math.floor(ring.timeline.length / 2) : frame;
  const [sx, sy, dx, dy, flash] = ring.timeline[tick];
  return { x: point.x, y: point.y, pose: Math.floor(tick / 2), sx, sy, dx, dy, flash };
}

export function retireRecallEvents(battle: Battle) {
  if (battle.nativeRecallEvents)
    battle.nativeRecallEvents = battle.nativeRecallEvents.filter(
      (event) => event.at + 10 >= battle.elapsed - 1e-9,
    );
}
/** Also covers a cold replay while recalled troops are still waiting in the bar. */
export function needsRecallPresentation(battle: Battle | null | undefined) {
  return (
    !!battle?.nativeRecallPresentation &&
    (battle.spells.recall > 0 ||
      battle.nativeHeroes?.some(
        (hero) =>
          hero.recalledHp !== undefined || hero.items.some((item) => item.slug === 'cosmic-portal'),
      ) ||
      (battle.nativeRecallEvents?.length ?? 0) > 0 ||
      Object.values(battle.recalledHp ?? {}).some((hp) => (hp?.length ?? 0) > 0) ||
      Object.values(battle.recalledSplits ?? {}).some((stock) => (stock?.length ?? 0) > 0) ||
      battle.hero?.recalledHp !== undefined)
  );
}
/** LifeTimeScale maps battle age to source age without changing the shared legacy sampler. */
export function recallEffectEvents(
  battle: Battle | null,
  reduced: boolean,
  iso: (x: number, y: number) => { x: number; y: number },
  duration: (effect: string) => number | undefined,
): (NativeEffectEvent & { sampleAt: number })[] {
  if (!battle?.nativeRecallPresentation || reduced) return [];
  return (battle.nativeRecallEvents ?? []).flatMap((event) => {
    if (battle.elapsed + 1e-9 < event.at) return [];
    const ground = iso(event.x, event.y);
    return source.phases[event.phase].flatMap(({ effect, timeScale }) => {
      const age = Math.max(0, battle.elapsed - event.at) / timeScale;
      if (age > (duration(effect) ?? 10)) return [];
      return [
        {
          key: `${event.key}:${effect}`,
          effect,
          at: event.at,
          ground,
          depth: ground.y + 2,
          nestedTimelines: true as const,
          sampleAt: event.at + age,
        },
      ];
    });
  });
}
