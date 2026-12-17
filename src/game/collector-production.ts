import profile from '../../reference/shop/construction-19.json' with { type: 'json' };
import { MAGIC_ITEMS, boostItem, type Boost } from './magic-items';
import { superchargeBonus } from './native-supercharge';

export type CollectorKind = keyof typeof profile.production;
export const isCollector = (kind: string): kind is CollectorKind =>
  kind === 'goldmine' || kind === 'collector' || kind === 'darkdrill';

function productionRow(kind: CollectorKind, level: number) {
  const rows = profile.production[kind];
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
  const [per100Hours, capacity] = productionRow(kind, level);
  const charged = superchargeBonus(kind, supercharge);
  return { perHour: per100Hours / 100 + charged.production, capacity: capacity + charged.capacity };
}

/** ResourceIconLimit affects the floating button only. The building panel can collect earlier. */
export function collectionIndicator(
  kind: CollectorKind,
  level: number,
  stored: number,
  supercharge = 0,
) {
  const [, capacity, threshold] = productionRow(kind, level);
  if (stored < threshold) return null;
  return stored >= capacity + superchargeBonus(kind, supercharge).capacity ? 'full' : 'ready';
}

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
  const safeSeconds = !Number.isFinite(seconds) || seconds < 0 ? 0 : seconds;
  return Math.max(safeStored, Math.min(capacity, safeStored + (safeSeconds * perHour) / 3600));
}

// A collector upgraded during a potion loses the remaining boost. Use the same
// effective start and multiplier for the live rate and for elapsed production.
export const resourcePotionMultiplier = (
  MAGIC_ITEMS[boostItem('resources')].effect as { multiplier: number }
).multiplier;
export const resourceBoostStart = (potion: Boost, canceledUntil = 0) =>
  Math.max(potion.start, canceledUntil);
