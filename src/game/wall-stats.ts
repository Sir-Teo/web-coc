import type { Building } from './model';
import { homeLevels } from './home-expansion';
import { namedLevels } from './townhall-catalog';

/** Home Village hitpoints from reference/townhall.
 * Source and compatibility notes: docs/WALL-PROGRESSION.md. */
export const WALL_LEVELS = [
  ...namedLevels('Wall').map((row) => ({ hp: row.hp! })),
  { hp: homeLevels.wall.hp },
];
export const LIMITED_WALL_LEVEL = homeLevels.wall.level;
export const WALL_UPGRADE_LIMIT = homeLevels.wall.upgradeLimit;

export function remainingWallUpgrades(buildings: readonly Pick<Building, 'kind' | 'level'>[]) {
  let remaining: number = WALL_UPGRADE_LIMIT;
  for (const b of buildings) {
    if (b.kind === 'wall' && b.level === LIMITED_WALL_LEVEL) remaining--;
  }
  return remaining;
}
