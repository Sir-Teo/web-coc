import data from '../../reference/hud/collector-boost-19.json' with { type: 'json' };
import {
  collectorProduction,
  isCollector,
  resourceBoostStart,
  resourcePotionMultiplier,
  type CollectorKind,
} from './collector-production';
import type { Boost } from './magic-items';
import type { Building, GameModel } from './model';

export const collectorBoostMs = data.minutes * 60000;
export const collectorBoostTexts = data.texts;

// A zero BoostCost below the unlock level is unavailable, not a free boost.
export function collectorBoostCost(b: Building) {
  return isCollector(b.kind) ? (data.costs[b.kind][b.level - 1] ?? 0) : 0;
}

export function localBoostEnd(b: Building, now: number, potion?: Boost) {
  const fromPotion =
    potion && now >= resourceBoostStart(potion, b.resourceBoostCanceledUntil) ? potion.end : 0;
  const end = Math.max(fromPotion, b.gemBoostUntil ?? 0);
  return end > now ? end : 0;
}

/** The wallet can share one Hall lookup across every producer. A full
 * reservoir stops earning, even if its boost is still counting down. */
export function collectorStatus(
  m: GameModel,
  b: Building,
  hallEnd = m.townHallBoostEnd('resources'),
) {
  if (!isCollector(b.kind)) return;
  const { perHour, capacity } = collectorProduction(b.kind, b.level, b.supercharge);
  const paused = !!(b.upgradeEnd || b.constructing);
  const until = paused
    ? 0
    : Math.max(hallEnd, localBoostEnd(b, m.clock, m.state.boosts?.resources));
  const state = paused ? 'paused' : b.stored >= capacity ? 'full' : 'producing';
  return {
    capacity,
    stored: Math.floor(b.stored),
    state,
    until,
    rate: state === 'producing' ? perHour * (until ? resourcePotionMultiplier : 1) : 0,
  };
}

export type CollectorBoostReview = {
  source: Building;
  kind: CollectorKind;
  all: boolean;
  targets: { building: Building; level: number; cost: number }[];
  cost: number;
};

export function reviewCollectorBoost(
  m: GameModel,
  source: Building,
  all: boolean,
): CollectorBoostReview | undefined {
  const kind = source.kind;
  if (!isCollector(kind) || m.battle || m.editing || m.townHallBoostEnd('resources')) return;
  const targets: CollectorBoostReview['targets'] = [];
  let total = 0;
  for (const building of m.state.buildings) {
    if (building.kind !== kind || (!all && building !== source)) continue;
    if (
      building.upgradeEnd ||
      building.constructing ||
      localBoostEnd(building, m.clock, m.state.boosts?.resources)
    )
      continue;
    const cost = collectorBoostCost(building);
    if (!cost) continue;
    targets.push({ building, level: building.level, cost });
    total += cost;
  }
  if (!targets.some((t) => t.building === source) || (all && targets.length < 2)) return;
  return { source, kind, all, targets, cost: total };
}

// A new producer, a different level or a replaced save invalidates an open purchase.
export function currentCollectorBoost(m: GameModel, review: CollectorBoostReview) {
  const next = reviewCollectorBoost(m, review.source, review.all);
  return (
    !!next &&
    next.kind === review.kind &&
    next.cost === review.cost &&
    next.targets.length === review.targets.length &&
    next.targets.every(({ building, level, cost }, i) => {
      const prior = review.targets[i];
      return prior.building === building && prior.level === level && prior.cost === cost;
    })
  );
}

export function purchaseCollectorBoost(m: GameModel, review: CollectorBoostReview) {
  if (!currentCollectorBoost(m, review) || m.state.gems < review.cost) return false;
  m.state.gems -= review.cost;
  for (const { building } of review.targets) building.gemBoostUntil = m.clock + collectorBoostMs;
  m.changed();
  return true;
}

export function collectorBoostPrompt(review: CollectorBoostReview, time: string) {
  const prompt = review.all ? data.texts.group : data.prompts[review.kind];
  return prompt.replace('<number>', String(review.targets.length)).replace('<time>', time);
}
