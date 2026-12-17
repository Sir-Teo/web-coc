import { TROOP_KEYS } from '../../src/game/data';
import { PRE_ROSTER_TROOP_LEVELS } from '../../src/game/replay';
import { archivedTroopLimit } from '../../src/game/troop-progression';
import type { Army } from '../../src/game/model';

/** Late campaign witnesses use the original ceilings even for later additions to the save. */
export const archivedArmyLevels = () =>
  Object.fromEntries(
    TROOP_KEYS.map(k => [k, Math.min(archivedTroopLimit(k), PRE_ROSTER_TROOP_LEVELS[k])]),
  ) as Army;
