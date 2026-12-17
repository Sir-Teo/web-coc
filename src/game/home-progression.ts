import pinned from '../../reference/full-client/progression.json' with { type: 'json' };
import wagon from '../../reference/full-client/sky-wagon-19.json' with { type: 'json' };
import { TROOP_ROSTER } from './troop-progression';

// Overlay the newly supported Workshop level without modifying the pinned client.
// The character name remains the resource key. Only the displayed title is localized.
const skywagon = TROOP_ROSTER[wagon.sourceName].levels.map((level) => ({
  ...level,
  heal: 0,
  deathDamage: 0,
}));
export default {
  ...pinned,
  troopDefs: { ...pinned.troopDefs, skywagon: wagon.characters['Air Troop Launcher'][0] },
  troops: { ...pinned.troops, skywagon },
};
export const skyWagonTitle = wagon.name;
