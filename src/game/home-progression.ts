import pinned from '../../reference/full-client/progression.json' with { type: 'json' };
import wagon from '../../reference/full-client/sky-wagon-19.json' with { type: 'json' };

export default {
  ...pinned,
  troopDefs: { ...pinned.troopDefs, skywagon: wagon.characters['Air Troop Launcher'][0] },
};
export const skyWagonTitle = wagon.name;
