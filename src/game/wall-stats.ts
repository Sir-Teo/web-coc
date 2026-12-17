import { namedLevels } from './townhall-catalog';

/** Home Village hitpoints from reference/townhall.
 * Source and compatibility notes: docs/WALL-PROGRESSION.md. */
export const WALL_LEVELS = namedLevels('Wall').map((row) => ({ hp: row.hp! }));
