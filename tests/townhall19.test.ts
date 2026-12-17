import { expect, it } from 'vitest';
import {
  BUILDING_KEYS,
  BUILDINGS,
  maxCountFor,
  maxLevelFor,
  type BuildingKind,
} from '../src/game/data';
import { GameModel, makeBuilding } from '../src/game/model';
import { MERGED_KINDS } from '../src/game/native-merges';
import { validateSave } from '../src/game/save';
import { validateReplay, replayBattle } from '../src/game/replay';
import { emptyArmy } from '../src/game/army';

const roster = { longshot: 1, smasher: 2, logger: 3 };

function village() {
  const m = new GameModel();
  m.state.obstacles = [];
  m.state.buildings = [
    {
      ...makeBuilding(1, 'townhall', 20, 20, 18),
      guardian: 'logger',
      guardianLevel: 3,
      guardianRoster: { ...roster },
    },
    makeBuilding(2, 'builder', 10, 10),
    makeBuilding(3, 'darkstorage', 14, 10, 13),
  ];
  m.state.nextId = 4;
  const add = (kind: BuildingKind, y: number, start = 0) => {
    for (let i = 0; i < maxCountFor(kind, 18); ++i)
      m.state.buildings.push(
        makeBuilding(m.state.nextId++, kind, start + 4 * i, y, maxLevelFor(kind, 18)),
      );
  };
  add('goldstorage', 3);
  add('elixirstorage', 7);
  MERGED_KINDS.forEach((kind, i) => add(kind, 30 + 4 * i));
  m.state.gold = 27_000_000;
  m.state.elixir = 24_000_000;
  m.state.army = { ...emptyArmy(), swordsman: 2 };
  return m;
}

function upgraded() {
  const m = village();
  expect(m.upgradeIssue(m.townhall!)).toBeNull();
  m.upgrade(m.townhall!.id);
  expect(m.state.gold).toBe(0);
  expect(m.townhall!.upgradeEnd! - m.clock).toBe(13 * 86400000);
  expect(validateSave(m.state)).toBe(true);
  const restored = new GameModel(structuredClone(m.state), m.townhall!.upgradeEnd!);
  expect(restored.townhall).toMatchObject({ level: 19, maxHp: 11200, guardianRoster: roster });
  expect(validateSave(restored.state)).toBe(true);
  return restored;
}

it('opens the new slots and upgrades each storage with the level 19 allowance', () => {
  const changes = BUILDING_KEYS.filter((k) => maxCountFor(k, 18) !== maxCountFor(k, 19));
  expect(Object.fromEntries(changes.map((k) => [k, maxCountFor(k, 19)]))).toEqual({
    airdefense: 5,
    wall: 350,
    springtrap: 10,
    guardianshrine: 1,
    craftingstation: 1,
  });
  const m = upgraded();
  for (const b of m.state.buildings) {
    if (!['goldstorage', 'elixirstorage', 'darkstorage'].includes(b.kind)) continue;
    const dark = b.kind === 'darkstorage';
    expect(m.maxLevel(b.kind)).toBe(dark ? 14 : 20);
    expect(m.upgradeCost(b)).toBe(dark ? 24000000 : 18000000);
    expect(m.upgradeSeconds(b)).toBe((dark ? 13 : 11) * 86400);
    m.state[BUILDINGS[b.kind].resource] = m.upgradeCost(b);
    m.upgrade(b.id);
    expect(b.upgradeEnd).toBeDefined();
    m.tick(b.upgradeEnd!);
    expect(b.maxHp).toBe(dark ? 4900 : 4400);
  }
  expect(m.resourceCap('gold')).toBe(33000000);
  expect(m.resourceCap('elixir')).toBe(33000000);
  expect(m.resourceCap('dark')).toBe(530000);
  expect(validateSave(m.state)).toBe(true);
});

it('keeps earned levels through the move, a save, training and a practice replay', () => {
  const m = upgraded();
  expect(m.guardianHome).toBeUndefined();
  expect(m.selectGuardian('smasher')).toBe(false);
  expect(m.upgradeGuardian('longshot')).toBe(false);
  const preview = new GameModel(structuredClone(m.state), m.clock);
  preview.startBattle(0, true);
  preview.step(0.05);
  expect(preview.battle!.defenders?.some((d) => d.kind === 'guardian')).toBeFalsy();
  // The offline upgrade can grow obstacles on the intended site.
  m.state.obstacles = [];
  m.beginBuild('guardianshrine');
  expect(m.place(30, 24)).toBe(true);
  const shrine = m.guardianHome!;
  expect(shrine).toMatchObject({
    kind: 'guardianshrine',
    guardian: 'logger',
    guardianLevel: 3,
    guardianRoster: roster,
    hp: 2000,
  });
  expect(m.townhall!.guardianRoster).toBeUndefined();
  m.beginBuild('guardianshrine');
  expect(m.placement).toBeNull();
  expect(m.upgradeGuardian('longshot')).toBe(true);
  expect(m.selectGuardian('smasher')).toBe(true);
  expect(shrine.guardianLevel).toBe(2);
  expect(validateSave(m.state)).toBe(true);
  const duplicate = structuredClone(m.state);
  duplicate.buildings.push(makeBuilding(duplicate.nextId++, 'guardianshrine', 34, 24));
  expect(validateSave(duplicate)).toBe(false);
  const conflict = structuredClone(m.state);
  conflict.buildings[0].guardian = 'logger';
  expect(validateSave(conflict)).toBe(false);
  const restored = new GameModel(structuredClone(m.state), shrine.upgradeEnd!);
  expect(restored.guardianHome!.guardianRoster).toEqual({ ...roster, longshot: 2 });
  restored.startBattle(0, true);
  restored.activeTroop = 'swordsman';
  restored.deploy(46, 46);
  restored.step(0.05);
  const guards = restored.battle!.defenders!.filter((d) => d.kind === 'guardian');
  expect(guards).toHaveLength(1);
  expect(guards[0]).toMatchObject({
    guardian: 'smasher',
    level: 2,
    sourceId: shrine.id,
    home: { x: 31.5, y: 25.5 },
  });
  restored.finishBattle();
  const data = restored.state.raidLog![0].replay!;
  expect(validateReplay(data)).toBe(true);
  expect(validateReplay({ ...data, version: 310 })).toBe(false);
  const viewer = new GameModel();
  viewer.battle = replayBattle(data.initial, data.version);
  viewer.activeTroop = 'swordsman';
  expect(viewer.deploy(46, 46)).toBe(true);
  viewer.step(0.05);
  expect(viewer.battle.defenders!.filter((d) => d.kind === 'guardian')).toEqual(guards);
});
