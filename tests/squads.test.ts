import { expect, it } from 'vitest';
import { GameModel, makeBuilding } from '../src/game/model';
import { decodeArmy, encodeArmy } from '../src/game/army-share';
import { RecipeEditor } from '../src/ui/recipe-editor';
import { quickArmySlot } from '../src/ui/quick-armies';
import { battleResultView } from '../src/ui/battle-result-view';
import { battleLogRow } from '../src/ui/battle-log-view';
import { emptyArmy } from '../src/game/army';
import { SQUAD_KEYS, SQUADS, squadGroups, formationAt } from '../src/game/squads';
import { validateSave } from '../src/game/save';
import { validateReplay } from '../src/game/replay';
import { makeReplayFile, parseReplayFile } from '../src/game/replay-file';

function village(level = 12) {
  const m = new GameModel();
  m.state.army = emptyArmy();
  m.state.obstacles = [];
  m.state.buildings = [
    makeBuilding(1, 'townhall', 20, 20, 19),
    makeBuilding(2, 'squadbarracks', 26, 20, level),
    makeBuilding(3, 'camp', 20, 26, 12),
    makeBuilding(4, 'camp', 26, 26, 12),
    makeBuilding(5, 'builder', 32, 30),
  ];
  m.state.nextId = 6;
  return m;
}

it.each(SQUAD_KEYS)('gates and deploys the complete %s group', kind => {
  const level = SQUADS[kind].unlock;
  const m = village(level);
  const facility = m.state.buildings[1];
  facility.constructing = true;
  expect(m.trainSquad(kind)).toBe(false);
  delete facility.constructing;
  if (level > 1) {
    facility.level--;
    expect(m.trainSquad(kind)).toBe(false);
    facility.level++;
  }
  expect(m.trainSquad(kind)).toBe(true);
  expect(m.armySize).toBe(SQUADS[kind].housing[0]);
  expect(m.trainSquad(kind, 100)).toBe(false);
  expect(validateSave(m.state)).toBe(true);
  m.startBattle(0, true);
  expect(m.activeSquad).toBe(kind);
  expect(m.deploy(21, 21)).toBe(false);
  expect(m.battle!.remaining[kind]).toBe(1);
  expect(m.deploy(1, 1)).toBe(true);
  expect(m.deploy(1, 1)).toBe(false);
  const b = m.battle!;
  const arrivals = [...b.units, ...(b.squadArrivals ?? [])];
  for (const g of squadGroups(kind)) {
    const group = arrivals.filter(u => u.kind === g.troop);
    expect(group).toHaveLength(g.count);
    expect(group.every(u => !m.deployBlocked(u.x, u.y))).toBe(true);
  }
  for (let i = 0; i < 56; i++) m.step(0.05);
  expect(b.squadArrivals).toBeUndefined();
  const members = squadGroups(kind).map(g => g.troop);
  expect(b.units.filter(u => members.some(k => k === u.kind))).toHaveLength(arrivals.length);
  if (kind === 'golemwitchsquad') expect(b.units.filter(u => u.kind === 'skeleton')).toHaveLength(16);
  expect(m.state.army[kind]).toBe(1);
});

it('keeps a delayed wave alive after losing the first Wall Breaker', () => {
  const m = village();
  m.trainSquad('wallbreakersquad');
  m.startBattle(0, true);
  m.deploy(3, 3);
  const b = m.battle!;
  expect(b.units).toHaveLength(1);
  b.units[0].hp = 0;
  for (let i = 0; i < 47; i++) m.step(0.05);
  expect(b.finished).toBe(false);
  expect(b.units.filter(u => u.hp > 0)).toHaveLength(0);
  for (let i = 0; i < 6; i++) m.step(0.05);
  expect(b.units.filter(u => u.hp > 0).map(u => u.spawnedAt)).toEqual([2.4, 2.464, 2.528, 2.592]);
});

it('uses the center-facing line and preserves the supplied offsets', () => {
  const line = formationAt('barchersquad', 12, 24, 24, 0, () => false);
  expect(line[0]).toMatchObject({ kind: 'swordsman', x: 12, y: 23, at: 0 });
  expect(line[14]).toMatchObject({ kind: 'swordsman', x: 12, y: 25, at: 0 });
  expect(line[15]).toMatchObject({ kind: 'archer', x: 12, y: 23, at: 0.4 });
});

it('replays overlapping waves from exported commands without inflating regular stock', () => {
  const m = village();
  m.trainSquad('healersquad');
  m.trainSquad('barchersquad');
  const restored = new GameModel(structuredClone(m.state));
  restored.startBattle(0, true);
  const b = restored.battle!;
  expect(b.carriedArmy.archer).toBe(0);
  expect(restored.selectSquad('healersquad')).toBe(true);
  expect(restored.deploy(2, 2)).toBe(true);
  expect(b.units.map(u => u.kind)).toEqual(['balloon']);
  restored.step(0.05);
  restored.selectSquad('barchersquad');
  restored.deploy(4, 4);
  for (let i = 0; i < 29; i++) restored.step(0.05);
  expect(b.units.filter(u => u.kind === 'healer').map(u => u.spawnedAt))
    .toEqual([1, 1.064, 1.128, 1.192, 1.256]);
  restored.finishBattle();
  const replay = restored.state.raidLog![0].replay!;
  expect(validateReplay(replay)).toBe(true);
  expect(validateReplay({ ...replay, version: 316 })).toBe(false);
  expect(validateReplay({ ...replay, actions: [replay.actions[0], ...replay.actions] })).toBe(false);
  const copy = parseReplayFile(JSON.stringify(makeReplayFile(replay)));
  const viewer = new GameModel();
  expect(viewer.openReplay(copy)).toBe(true);
  for (let i = 0; i < 35; i++) viewer.step(0.05);
  expect(viewer.battle!.units).toEqual(b.units);
});

it('spends one command in a raid and refills the same squads', () => {
  const m = village();
  m.trainSquad('barchersquad', 2);
  m.startBattle(0, false);
  m.selectSquad('barchersquad');
  expect(m.deploy(1, 1)).toBe(true);
  m.step(0.05);
  m.finishBattle();
  expect(m.state.army.barchersquad).toBe(1);
  expect(m.state.raidLog![0].deployed.barchersquad).toBe(1);
  expect(battleResultView(m)!.usage.troops).toBe(1);
  expect(battleLogRow(m, m.state.raidLog![0], 0).troops).toBe(1);
  m.returnHome();
  expect(m.retrain()).toBe(true);
  expect(m.state.army.barchersquad).toBe(2);
  m.clearArmy('troops');
  expect(m.armySize).toBe(0);
  m.state.army.barchersquad = -2;
  expect(validateSave(m.state)).toBe(false);
});

it('retains squad-only recipes through edits, links, reloads and preparation gates', () => {
  const m = village();
  m.trainSquad('healersquad');
  m.saveArmyPreset(0, 'Air support');
  const original = m.state.armyPresets![0]!;
  expect(quickArmySlot(m, 0).state).toBe('matching');
  const editor = new RecipeEditor(0, original, false, original.name);
  editor.adjust('healersquad', 1);
  expect(editor.commit(m)).toBe(true);
  expect(quickArmySlot(m, 0).state).toBe('ready');
  const code = encodeArmy(m.state.armyPresets![0]!)!;
  expect(decodeArmy(code)?.army.healersquad).toBe(2);
  const other = village(8);
  expect(other.saveSharedArmy(code, 0)).toBe(true);
  expect(quickArmySlot(other, 0).state).toBe('blocked');
  other.loadArmyPreset(0);
  expect(other.armySize).toBe(0);
  expect(validateSave(m.state)).toBe(true);
  const restored = new GameModel(structuredClone(m.state));
  restored.loadArmyPreset(0);
  expect(restored.armySize).toBe(140);
});
