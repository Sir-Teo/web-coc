import { defenderAnimations } from '../src/game/defender-art-demand';
import { garrisonSoundEffects } from '../src/game/garrison-native-sounds';
import { expect, it } from 'vitest';
import { GameModel, makeBuilding } from '../src/game/model';
import { practiceDefense } from '../src/game/practice-defense';
import { validateReplay } from '../src/game/replay';
import { validateSave } from '../src/game/save';
import { castleCapacityRows, statIcon } from '../src/ui/building-stats';
import { CASTLE_LEVELS } from '../src/game/castle-art';
import menu from '../reference/hud/building-menu-19.json';
import { stats } from '../reference/hud/upgrade-window-19.json';
import { wizardTowerVillage } from './fixtures/wizard-tower-battle';

function village() {
  const s = wizardTowerVillage();
  s.buildings[5] = makeBuilding(6, 'clancastle', 18, 18, 4);
  s.troopLevels!.balloon = 5;
  return new GameModel(s);
}

it('uses the named APK layers, stat fields and icon ids for every supported Castle', () => {
  expect(menu.faces.castle_guard.layers).toEqual([24218, 24395]);
  expect(menu.faces.castle_sleep.layers).toEqual([24218, 24396]);
  expect(stats.capacity_siege.id).toBe(18640);
  expect(stats.spell_storage_capacity.id).toBe(18628);
  for (const row of CASTLE_LEVELS) {
    const fields = castleCapacityRows(row.level);
    expect(fields.map(([, label, value]) => [label, Number(value)])).toEqual([
      ['Troop capacity', row.housing],
      ['Spell storage capacity', row.spellHousing],
      ['Siege Machine capacity', row.siegeHousing],
    ]);
    for (const [ic, label] of fields)
      expect(statIcon('clancastle', label, ic)).toContain('building-stat-icon');
  }
});

it('allows exactly 60 housing spaces in the level 15 Castle', () => {
  const m = village();
  m.state.buildings[5] = makeBuilding(6, 'clancastle', 18, 18, 15);
  expect(castleCapacityRows(15).map(([, , value]) => value)).toEqual(['60', '4', '2']);
  for (let i = 0; i < 12; i++) expect(m.setCastleDefense('add', 'balloon')).toBe(true);
  expect(practiceDefense(m.state)).toMatchObject({ used: 60, capacity: 60 });
  expect(m.setCastleDefense('add', 'swordsman')).toBe(false);
  expect(validateSave(m.state)).toBe(true);
});

it('bounds saved defenders by housing, facility, verified level and permanent unlocks', () => {
  const m = village();
  const before = structuredClone(m.state.army);
  expect(validateSave(m.state)).toBe(true);
  for (const kind of ['dragon', 'momma', 'golemite', 'superminion', 'invalid'])
    expect(m.setCastleDefense('add', kind)).toBe(false);
  for (let i = 0; i < 5; i++) expect(m.setCastleDefense('add', 'balloon')).toBe(true);
  expect(m.setCastleDefense('add', 'balloon')).toBe(false);
  expect(practiceDefense(m.state)).toMatchObject({ used: 25, capacity: 25 });
  expect(m.setCastleDefense('remove', 'balloon')).toBe(true);
  expect(m.state.army).toEqual(before);
  expect(validateSave(JSON.parse(JSON.stringify(m.state)))).toBe(true);
  for (const plan of [
    null,
    { mode: 'invalid', troops: [] },
    ...[
      null,
      [['balloon', 0]],
      [['balloon', 6]],
      [['dragon', 1]],
      [
        ['balloon', 1],
        ['balloon', 1],
      ],
      [['goldendragon', 1]],
    ].map((troops) => ({ mode: 'guard', troops })),
  ])
    expect(validateSave({ ...m.state, practiceDefense: plan })).toBe(false);
  m.state.buildings.find((b) => b.kind === 'barracks')!.level = 1;
  expect(validateSave(m.state)).toBe(false);
});

it.each(['guard', 'sleep'] as const)('records and replays %s in practice only', (mode) => {
  const m = village();
  expect(m.setCastleDefense('add', 'balloon')).toBe(true);
  expect(m.setCastleDefense(mode)).toBe(true);
  const copy = new GameModel(structuredClone(m.state));
  copy.startBattle(0);
  expect(copy.battle!.garrisons).toBeUndefined();
  m.startBattle(0, true);
  expect(m.setCastleDefense('remove', 'balloon')).toBe(false);
  m.activeTroop = 'giant';
  expect(m.deploy(14, 19.5)).toBe(true);
  for (let i = 0; i < 40; i++) m.step(0.05);
  const released = mode === 'guard' ? 1 : 0;
  expect(defenderAnimations(m.battle!).size).toBe(released);
  if (mode === 'sleep') {
    expect(m.battle!.garrisons![0].nextSearch).toBe(0);
    expect(garrisonSoundEffects(m.battle!).size).toBe(0);
  }
  expect(m.battle!.garrisons![0].released).toBe(released);
  m.finishBattle();
  const replay = m.state.raidLog![0].replay!;
  expect(replay.initial.garrisons).toEqual([
    { castleId: 6, mode, troops: [{ kind: 'balloon', level: 5, count: 1 }] },
  ]);
  expect(validateReplay(replay)).toBe(true);
  const viewer = new GameModel();
  expect(viewer.openReplay(replay)).toBe(true);
  viewer.seekReplay(100);
  while (viewer.replay!.seeking) viewer.step(0.05);
  expect(viewer.battle!.garrisons![0].released).toBe(released);
});
