import profile from '../../reference/shop/construction-19.json' with { type: 'json' };
import type { BuildingKind } from './data';

export { BUILDING_LEVELS } from './tiers';

/** Effective requirement for the destination level, including placement limits. */
export const requiredTownHall = (kind: BuildingKind, level: number): number | null =>
  profile.buildings[kind].gates[level - 1] ?? null;
