import board from '../../reference/hud/starting-home.json' with { type: 'json' };
import obstacleCatalog from '../../reference/obstacles/catalog.json' with { type: 'json' };
import { MAGIC_SHIELD, SHIELD_HOUR } from './magic-shield';
import { emptyArmy } from './army';
import { collectorProduction, isCollector, produceCollector } from './collector-production';
import type { BuildingKind } from './data';
import { initialSave, makeBuilding, type Save } from './model';
import { NATIVE_SCENERY } from './native-campaign';

const buildings: Record<number, BuildingKind> = {
  1000001: 'townhall',
  1000004: 'goldmine',
  1000000: 'camp',
  1000015: 'builder',
  1000014: 'clancastle',
};
const obstacleKinds = new Map(obstacleCatalog.obstacles.map((o) => [o.export, o.id]));

/** The playable Home layout has its own coordinates. The Goblin map uses a separate board origin. */
export function openingHome(now = Date.now()): Save {
  const state = initialSave(now);
  state.buildings = board.buildings.map((row, i) => {
    const b = makeBuilding(i + 1, buildings[row.data], row.x, row.y, row.lvl + 1);
    if (row.locked) b.locked = true;
    if (row.res_time !== undefined && isCollector(b.kind)) {
      // The starting board stores seconds remaining until the producer is full.
      const { capacity, perHour } = collectorProduction(b.kind, b.level);
      const elapsed = capacity * 3600 / perHour - row.res_time;
      b.stored = produceCollector(b.kind, b.level, 0, elapsed);
    }
    return b;
  });
  state.obstacles = board.obstacles.map((row, i) => {
    const kind = obstacleKinds.get(NATIVE_SCENERY[row.data].export);
    if (!kind) throw Error('Unknown starting obstacle ' + row.data);
    return { id: i + 1, kind, x: row.x, y: row.y };
  });
  state.nextId = state.buildings.length + 1;
  state.army = emptyArmy();
  state.magicShield = { until: now + MAGIC_SHIELD.newVillageHours * SHIELD_HOUR };
  state.xp = 0;
  state.trophies = 0;
  state.openingMission = 'cannon';
  return state;
}
