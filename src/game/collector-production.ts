import commands from '../../reference/hud/producer-commands.json' with { type: 'json' };
import bubbles from '../../reference/hud/collection-bubbles.json' with { type: 'json' };
import nativeProgressionSource from '../../reference/full-client/progression.json' with { type: 'json' };
import { produceDarkElixir, darkDrillProduction } from './dark-drill-production';
import { superchargeBonus } from './native-supercharge';

const nativeProgression = nativeProgressionSource as unknown as {
  buildings: Record<string, { levels: { production: number; productionCapacity: number }[] }>;
};

export type CollectorKind = 'goldmine' | 'collector' | 'darkdrill';
export const isCollector = (kind: string): kind is CollectorKind =>
  kind === 'goldmine' || kind === 'collector' || kind === 'darkdrill';

export const producerBoost = commands;
export interface ProductionBoost { start: number; end: number }
export interface ProducerBoostQuote {
  id: number;
  all: boolean;
  targets: number[];
  cost: number;
}

/** Seconds covered by either boost within an actual production interval, counting their overlap once. */
export function boostedProductionSeconds(start: number, end: number, paid?: ProductionBoost, potion?: ProductionBoost) {
  const duration = (from: number, to: number) => Math.max(0, Math.min(end, to) - Math.max(start, from));
  const single = paid ? duration(paid.start, paid.end) : 0;
  const village = potion ? duration(potion.start, potion.end) : 0;
  const both = paid && potion ? duration(Math.max(paid.start, potion.start), Math.min(paid.end, potion.end)) : 0;
  return (single + village - both) / 1000;
}

/** Ready icons occupy the first atlas row. A full producer uses the second row. */
export function collectorBubbleFrame(kind: CollectorKind, level: number, stored: number, supercharge = 0) {
  const icon = bubbles.kinds[kind];
  const limit = icon.limits[Math.max(0, Math.min(level, icon.limits.length) - 1)];
  if (stored < limit) return null;
  return icon.column + (stored >= collectorProduction(kind, level, supercharge).capacity ? 3 : 0);
}

/**
 * Hourly production and capacity of a resource building, supercharges included. Every level
 * reads the pinned native row: the simulation, the Info panel and the fill artwork share it.
 */
export function collectorProduction(kind: CollectorKind, level: number, supercharge = 0) {
  const charged = superchargeBonus(kind, supercharge);
  if (kind === 'darkdrill') {
    const base = darkDrillProduction(level);
    return {
      perHour: base.perHour + charged.production,
      capacity: base.capacity + charged.capacity,
    };
  }
  const levels = nativeProgression.buildings[kind].levels;
  const row = levels[Math.min(levels.length, Math.max(1, Math.floor(level) || 1)) - 1];
  return {
    perHour: row.production + charged.production,
    capacity: row.productionCapacity + charged.capacity,
  };
}

/**
 * Produce for `seconds`. Stored produce above the current capacity (saves made under the old
 * prototype curve held up to 10,000 per level) is kept until collected, never clipped away;
 * production resumes once collection makes room.
 */
export function produceCollector(
  kind: CollectorKind,
  level: number,
  stored: number,
  seconds: number,
  supercharge = 0,
) {
  if (kind === 'darkdrill')
    return produceDarkElixir(level, stored, seconds, superchargeBonus(kind, supercharge));
  const { perHour, capacity } = collectorProduction(kind, level, supercharge);
  const safeStored = !Number.isFinite(stored) || stored < 0 ? 0 : stored;
  const safeSeconds = !Number.isFinite(seconds) || seconds < 0 ? 0 : seconds;
  return Math.max(safeStored, Math.min(capacity, safeStored + (safeSeconds * perHour) / 3600));
}
