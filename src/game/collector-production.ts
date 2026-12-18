import profile from '../../reference/shop/construction-19.json' with { type: 'json' };
import { MAGIC_ITEMS, boostItem, type Boost } from './magic-items';
import { superchargeBonus } from './native-supercharge';

export type CollectorKind = keyof typeof profile.production;
export const isCollector = (kind: string): kind is CollectorKind =>
  kind === 'goldmine' || kind === 'collector' || kind === 'darkdrill';

// The renderer reads these values on every visible reservoir. Share immutable
// level data across frames, while keeping balances and boost state live.
function productionLevels(kind: CollectorKind) {
  return profile.production[kind].map(([per100Hours, capacity, threshold]) => ({
    base: Object.freeze({ perHour: per100Hours / 100, capacity }),
    threshold,
  }));
}
const levels = {
  goldmine: productionLevels('goldmine'),
  collector: productionLevels('collector'),
  darkdrill: productionLevels('darkdrill'),
};

function productionRow(kind: CollectorKind, level: number) {
  const rows = levels[kind];
  const index =
    kind === 'darkdrill'
      ? level - 1
      : Math.min(rows.length, Math.max(1, Math.floor(level) || 1)) - 1;
  const row = rows[index];
  if (!row) throw new Error(`Unsupported ${kind} level: ${level}`);
  return row;
}

/** Simulation, info panels and full indicators share the charged reservoir capacity. */
export function collectorProduction(kind: CollectorKind, level: number, supercharge = 0) {
  const { base } = productionRow(kind, level);
  if (!supercharge) return base;
  const charged = superchargeBonus(kind, supercharge);
  return { perHour: base.perHour + charged.production, capacity: base.capacity + charged.capacity };
}

/** ResourceIconLimit affects the floating button only. The building panel can collect earlier. */
export function collectionIndicator(
  kind: CollectorKind,
  level: number,
  stored: number,
  supercharge = 0,
) {
  const { base, threshold } = productionRow(kind, level);
  if (stored < threshold) return null;
  return stored >= base.capacity + superchargeBonus(kind, supercharge).capacity ? 'full' : 'ready';
}

// Source rates are integral units per 100 hours. One millisecond of production
// therefore adds an integer number of these subunits. Even the largest full
// reservoir fits well inside Number.MAX_SAFE_INTEGER at this scale.
const PRODUCTION_SCALE = 100 * 3600 * 1000;

/** Preserve legacy overflow until collection makes room for production. */
export function produceCollector(
  kind: CollectorKind,
  level: number,
  stored: number,
  seconds: number,
  supercharge = 0,
) {
  const { perHour, capacity } = collectorProduction(kind, level, supercharge);
  const safeStored = !Number.isFinite(stored) || stored < 0 ? 0 : stored;
  if (safeStored >= capacity || !Number.isFinite(seconds) || seconds <= 0) return safeStored;
  const rate = Math.round(perHour * 100);
  const earned = Math.round(seconds * 1000 * rate);
  if (earned <= 0) return safeStored;
  const total = Math.round(safeStored * PRODUCTION_SCALE) + earned;
  return Math.min(total, capacity * PRODUCTION_SCALE) / PRODUCTION_SCALE;
}

// A collector upgraded during a potion loses the remaining boost. Use the same
// effective start and multiplier for the live rate and for elapsed production.
export const resourcePotionMultiplier = (
  MAGIC_ITEMS[boostItem('resources')].effect as { multiplier: number }
).multiplier;
export const resourceBoostStart = (potion: Boost, canceledUntil = 0) =>
  Math.max(potion.start, canceledUntil);

type Window = { start: number; end: number };

/** An existing Hall or Gem boost can expire before the next Hall upgrade completes offline.
 * A potion doubles production only outside those two periods. */
export function productionSeconds(
  from: number,
  to: number,
  previousUntil: number,
  upgrade?: Window,
  potion?: Boost,
  canceledUntil?: number,
) {
  if (from >= to) return 0;
  const duration = to - from;
  if (!potion && previousUntil <= from && !upgrade) return duration / 1000;
  const prior = Math.max(0, Math.min(previousUntil, to) - from);
  const start = Math.max(from + prior, upgrade?.start ?? to);
  const end = Math.min(to, upgrade?.end ?? to);
  let boosted = prior + Math.max(0, end - start);
  if (potion) {
    const left = Math.max(from + prior, resourceBoostStart(potion, canceledUntil));
    const right = Math.min(to, potion.end);
    const overlap = Math.max(0, Math.min(right, end) - Math.max(left, start));
    boosted += Math.max(0, right - left) - overlap;
  }
  return (duration + boosted * (resourcePotionMultiplier - 1)) / 1000;
}
