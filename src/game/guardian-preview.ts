import source from '../../reference/hud/guardian-previews-19.json' with { type: 'json' };
import { emptyArmy, emptySpells } from './army';
import { BUILDINGS, TROOP_KEYS, maxTroopLevel } from './data';
import { GUARDIAN_SOURCE, type GuardianKind } from './native-guardians';
import { TROOP_SOURCE } from './native-units';
import { GameModel, makeBuilding } from './model';
import type { ReplayData } from './replay';

export function guardianScenario(kind: GuardianKind, level: number) {
  const id = source.levels[GUARDIAN_SOURCE[kind]][level - 1];
  return source.scenes[id as keyof typeof source.scenes];
}

// Build only the requested demonstration. No home state, army, or raid history
// is needed. The package supplies positions and spawn times but no troop levels.
export function guardianPreview(kind: GuardianKind, level: number): ReplayData | null {
  const scenario = guardianScenario(kind, level);
  if (!scenario) return null;
  const runner = new GameModel();
  const [hall, storage, shrine] = scenario.buildings;
  const town = makeBuilding(1, 'townhall', hall.x, hall.y, shrine ? 19 : 18);
  runner.state.buildings = [
    town,
    makeBuilding(2, 'goldstorage', storage.x, storage.y, BUILDINGS.goldstorage.maxLevel),
  ];
  const home = shrine ? makeBuilding(3, 'guardianshrine', shrine.x, shrine.y, 1) : town;
  if (shrine) runner.state.buildings.push(home);
  home.guardian = kind;
  home.guardianLevel = level;
  runner.state.nextId = runner.state.buildings.length + 1;
  runner.state.obstacles = [];
  runner.state.army = emptyArmy();
  const levels = (runner.state.troopLevels = emptyArmy());
  for (const troop of TROOP_KEYS) levels[troop] = 1;
  runner.state.spells = emptySpells();
  const troops = scenario.entries.map(({ name }) =>
    TROOP_KEYS.find((k) => TROOP_SOURCE[k] === name),
  );
  for (const troop of troops) {
    if (!troop) return null;
    runner.state.army[troop]++;
    levels[troop] = maxTroopLevel(troop);
  }
  runner.startBattle(0, true);
  const battle = runner.battle;
  if (!battle) return null;
  const tickMs = 50;
  let ms = 0;
  const advance = (to: number) => {
    while (ms < to && !battle.finished) {
      const step = Math.min(tickMs, to - ms);
      runner.step(step / 1000);
      ms += step;
    }
  };
  for (const [index, entry] of scenario.entries.entries()) {
    advance(entry.ms);
    runner.activeTroop = troops[index]!;
    if (!runner.deploy(entry.x, entry.y)) return null;
  }
  // The preview table has no end time. Stop after the last skirmish or 30 seconds.
  advance(ms + 30000);
  if (!battle.finished) runner.finishBattle();
  return runner.state.raidLog?.[0]?.replay ?? null;
}
