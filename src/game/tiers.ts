import profile from '../../reference/shop/construction-19.json' with { type: 'json' };
import type { BuildingKind } from './data';

export const MAX_TOWNHALL = profile.buildings.townhall.gates.length;

/** The first tier where a building has both a level and a placement slot.
 * This can be above the playable ceiling for a future unlock. */
export const unlockTownHall = (kind: BuildingKind) => profile.buildings[kind].gates[0];

export const BUILDING_COUNTS = {} as Record<BuildingKind, readonly number[]>;
export const BUILDING_LEVELS = {} as Record<BuildingKind, readonly number[]>;

for (const kind of Object.keys(profile.buildings) as BuildingKind[]) {
  const { gates, counts } = profile.buildings[kind];
  BUILDING_COUNTS[kind] = counts;
  // The hall is itself the tier selector. Its upgrade checks run separately.
  BUILDING_LEVELS[kind] = counts.map((limit, index) => {
    if (kind === 'townhall') return MAX_TOWNHALL;
    return limit ? gates.filter((required) => required <= index + 1).length : 0;
  });
}
