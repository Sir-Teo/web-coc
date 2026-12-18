import pinned from '../../reference/full-client/progression.json' with { type: 'json' };
import wagon from '../../reference/full-client/sky-wagon-19.json' with { type: 'json' };
import construction from '../../reference/shop/construction-19.json' with { type: 'json' };

// Apply balance changes once without mutating the archived level tables.
const buildings = { ...pinned.buildings };
for (const [kind, changes] of Object.entries(construction.hpChanges)) {
  const key = kind as keyof typeof construction.hpChanges;
  const family = buildings[key];
  const levels = family.levels.slice();
  for (const [level, hp] of Object.entries(changes)) {
    const index = Number(level) - 1;
    levels[index] = { ...levels[index], hp };
  }
  buildings[key] = { ...family, levels };
}

export default {
  ...pinned,
  buildings,
  troopDefs: { ...pinned.troopDefs, skywagon: wagon.characters['Air Troop Launcher'][0] },
};
export const skyWagonTitle = wagon.name;
