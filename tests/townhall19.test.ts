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
import { nativeRow } from '../src/game/native-data';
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

it('merges the exact level 21 Archer Tower and level 7 Scattershot at Town Hall 19', () => {
  const m = village();
  const archer = makeBuilding(m.state.nextId++, 'archertower', 30, 14, 21);
  const scatter = makeBuilding(m.state.nextId++, 'scattershot', 36, 14, 6);
  m.state.buildings.push(archer, scatter);
  m.state.gold = 31_000_000;
  const kind = 'firecrackertower';
  expect(m.mergeCandidates(kind).issue).toContain('Town Hall 19');
  m.townhall!.level = 19;
  expect(m.mergeCandidates(kind).issue).toContain('Scattershot level 7');
  Object.assign(scatter, makeBuilding(scatter.id, 'scattershot', 36, 14, 7));
  archer.geared = true;
  expect(m.mergeCandidates(kind).issue).toContain('Archer Tower level 21');
  delete archer.geared;
  expect(m.merge(kind, scatter.id)).toBe(true);
  expect(m.state.gold).toBe(0);
  const tower = m.state.buildings.find((b) => b.kind === kind)!;
  expect(tower).toMatchObject({ x: archer.x, y: archer.y, level: 1, constructing: true,
    upgradeEnd: m.clock + 14.5 * 86400000 });
  expect(m.state.buildings.some((b) => b.id === archer.id || b.id === scatter.id)).toBe(false);
  expect(validateSave(m.state)).toBe(true);
  const restored = new GameModel(structuredClone(m.state), tower.upgradeEnd!);
  expect(restored.state.buildings.find((b) => b.id === tower.id)).toMatchObject({ hp: 6500, maxHp: 6500 });
  expect(restored.maxCount('scattershot')).toBe(maxCountFor('scattershot', 19) - 1);
  expect(validateSave(restored.state)).toBe(true);
});

it('places and upgrades a Spiky Tower using Dark Elixir and saves both deadlines', () => {
  const m = upgraded();
  const store = m.state.buildings.find(b => b.kind === 'darkstorage')!;
  Object.assign(store, makeBuilding(store.id, 'darkstorage', store.x, store.y, 14));
  m.state.obstacles = [];
  m.state.dark = 500_000;
  m.beginBuild('spikytower');
  expect(m.place(30, 24)).toBe(true);
  const first = m.state.buildings.find(b => b.kind === 'spikytower')!;
  expect(m.state.dark).toBe(0);
  expect(first.upgradeEnd).toBe(m.clock + 15 * 86400000);
  expect(validateSave(m.state)).toBe(true);
  const built = new GameModel(structuredClone(m.state), first.upgradeEnd!);
  const tower = built.state.buildings.find(b => b.id === first.id)!;
  expect(tower).toMatchObject({ hp: 5959, level: 1 });
  built.state.dark = 510_000;
  built.upgrade(tower.id);
  expect(built.state.dark).toBe(0);
  expect(tower.upgradeEnd).toBe(built.clock + 15.5 * 86400000);
  expect(validateSave(built.state)).toBe(true);
  const done = new GameModel(structuredClone(built.state), tower.upgradeEnd!);
  expect(done.state.buildings.find(b => b.id === first.id)).toMatchObject({ hp: 6363, level: 2 });
});

it('opens the new slots and upgrades each storage with the level 19 allowance', () => {
  const changes = BUILDING_KEYS.filter((k) => maxCountFor(k, 18) !== maxCountFor(k, 19));
  expect(Object.fromEntries(changes.map((k) => [k, maxCountFor(k, 19)]))).toEqual({
    airdefense: 5,
    firecrackertower: 2,
    spikytower: 2,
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

it.each([
  ['airdefense', 17, 28_500_000, 14, 2150],
  ['airbomb', 14, 17_500_000, 8.5, 1],
  ['springtrap', 14, 17_000_000, 8, 1],
  ['skeletontrap', 6, 18_000_000, 9, 1],
  ['wall', 20, 10_000_000, 0, 15000],
  ['builder', 9, 26_000_000, 14, 2200, 313],
  ['tesla', 18, 27_500_000, 14, 1950, 313],
  ['xbow', 14, 28_000_000, 14, 5450, 313],
  ['multiarchertower', 5, 29_000_000, 14.5, 5900, 313],
  ['multigeartower', 4, 30_000_000, 14.5, 4700, 313],
  ['ricochetcannon', 5, 28_000_000, 14, 6500, 313],
  ['firecrackertower', 2, 32_000_000, 15, 6700, 314],
  ['squadbarracks', 12, 32_000_000, 16, 1160, 317],
  ['spellfactory', 10, 18_500_000, 10.5, 1220, 326, 17],
  ['goldmine', 18, 8_500_000, 3, 1450, 325, 18],
  ['collector', 18, 8_500_000, 3, 1450, 325, 18],
  ['darkdrill', 12, 12_500_000, 6.5, 1650, 325, 18],
  ['blacksmith', 11, 31_000_000, 15.5, 1700, 324, 18],
  ['laboratory', 17, 30_500_000, 15, 1550, 315],
  ['herohall', 13, 30_500_000, 15.5, 6200, 315],
  ['clancastle', 15, 31_500_000, 16, 6200, 315],
] as const)(
  'upgrades %s, reloads it and gates its practice replay at the first compatible version',
  (kind, level, cost, days, hp, version = 312, gate = 19) => {
    const m = village();
    const item = makeBuilding(m.state.nextId++, kind, 30, 24, level - 1);
    m.state.buildings.push(item);
    const currency = BUILDINGS[kind].resource;
    if (gate < 18) {
      // Guardians only move into the Town Hall at level 18.
      m.state.buildings[0] = makeBuilding(1, 'townhall', 20, 20, gate);
    }
    m.state[currency] = cost;
    m.townhall!.level = gate - 1;
    expect(m.upgradeIssue(item)?.kind).toBe('townhall');
    m.townhall!.level = gate;
    if (kind === 'blacksmith') {
      expect(m.resourceCap('elixir')).toBe(cost);
      m.state.ores = { shiny: 50000, glowy: 5000, starry: 1000 };
    }
    m.upgrade(item.id);
    expect(m.state[currency]).toBe(0);
    if (kind === 'blacksmith') expect(validateSave(m.state)).toBe(true);
    if (days) expect(item.upgradeEnd).toBe(m.clock + days * 86400000);
    else expect(item.upgradeEnd).toBeUndefined();
    const restored = new GameModel(structuredClone(m.state), item.upgradeEnd ?? m.clock);
    expect(restored.state.buildings.find((b) => b.id === item.id)).toMatchObject({
      level,
      hp,
      maxHp: hp,
    });
    if (kind === 'blacksmith') {
      expect(restored.oreCapacity).toEqual(m.state.ores);
      expect(restored.state.ores).toEqual(m.state.ores);
    }
    expect(validateSave(restored.state)).toBe(true);
    restored.startBattle(0, true);
    restored.activeTroop = 'swordsman';
    expect(restored.deploy(46, 46)).toBe(true);
    restored.step(0.05);
    restored.finishBattle();
    const replay = restored.state.raidLog![0].replay!;
    expect(validateReplay(replay)).toBe(true);
    expect(validateReplay({ ...replay, version })).toBe(true);
    expect(validateReplay({ ...replay, version: version - 1 })).toBe(false);
  },
);

it.each([
  ['goldmine', 17], ['collector', 17], ['darkdrill', 11],
  ['tesla', 17], ['xbow', 13], ['multigeartower', 3], ['ricochetcannon', 4], ['multiarchertower', 4],
] as const)('retains a charged %s at the previous cap through a version 312 replay', (kind, level) => {
  const m = village();
  const tower = makeBuilding(m.state.nextId++, kind, 30, 24, level);
  m.state.buildings.push(tower);
  tower.supercharge = 1;
  expect(validateSave(m.state)).toBe(true);
  m.startBattle(0, true);
  m.activeTroop = 'swordsman';
  expect(m.deploy(46, 46)).toBe(true);
  m.step(0.05);
  m.finishBattle();
  const replay = m.state.raidLog![0].replay!;
  expect(validateReplay({ ...replay, version: 312 })).toBe(true);
  m.returnHome();
  tower.level++;
  expect(validateSave(m.state)).toBe(false);
});

it('applies the APK health rebalance to new and damaged saved Air Defenses', () => {
  const m = village();
  const tower = makeBuilding(m.state.nextId++, 'airdefense', 30, 24, 16);
  expect(tower).toMatchObject({ hp: 2050, maxHp: 2050 });
  expect(nativeRow('buildings', 'Air Defense', 16).Hitpoints).toBe('2050');
  expect(nativeRow('buildings', 'Air Defense', 17).Hitpoints).toBe('2150');
  m.state.buildings.push({ ...tower, hp: 1000, maxHp: 2000 });
  const restored = new GameModel(m.state, m.clock);
  expect(restored.state.buildings.at(-1)).toMatchObject({ hp: 1025, maxHp: 2050 });
  restored.tick(m.clock + 1000);
  expect(restored.state.buildings.at(-1)).toMatchObject({ hp: 1025, maxHp: 2050 });
});

it('keeps charged Air Defense 16 saves and replays until the level 17 upgrade completes', () => {
  const m = village();
  const tower = makeBuilding(m.state.nextId++, 'airdefense', 30, 24, 16);
  m.state.buildings.push(tower);
  tower.improving = 'supercharge';
  tower.upgradeStart = m.clock;
  tower.upgradeEnd = m.clock + 1000;
  expect(validateSave(m.state)).toBe(true);
  m.tick(tower.upgradeEnd);
  expect(tower.supercharge).toBe(1);
  expect(m.superchargeOffer(tower)).toBeNull();
  expect(validateSave(m.state)).toBe(true);
  m.startBattle(0, true);
  m.activeTroop = 'swordsman';
  expect(m.deploy(46, 46)).toBe(true);
  m.step(0.05);
  m.finishBattle();
  const replay = m.state.raidLog![0].replay!;
  expect(validateReplay({ ...replay, version: 311 })).toBe(true);
  m.returnHome();
  m.townhall!.level = 19;
  m.state.gold = 28_500_000;
  m.upgrade(tower.id);
  expect(tower.supercharge).toBe(1);
  expect(validateSave(m.state)).toBe(true);
  m.tick(tower.upgradeEnd!);
  expect(tower).toMatchObject({ level: 17, hp: 2150 });
  expect(tower.supercharge).toBeUndefined();
  expect(validateSave(m.state)).toBe(true);
  tower.supercharge = 1;
  expect(validateSave(m.state)).toBe(false);
});

it('fires a 790 damage rocket against an airborne target in practice', () => {
  const m = new GameModel();
  m.state.buildings = [
    makeBuilding(1, 'townhall', 22, 22, 19),
    makeBuilding(2, 'airdefense', 10, 10, 17),
  ];
  m.state.nextId = 3;
  m.state.army = { ...emptyArmy(), balloon: 2 };
  m.startBattle(0, true);
  m.activeTroop = 'balloon';
  expect(m.deploy(16, 11)).toBe(true);
  for (let i = 0; i < 20 && !m.battle!.projectiles?.length; i++) m.step(0.05);
  expect(m.battle!.projectiles).toContainEqual(
    expect.objectContaining({ weapon: 'rocket', damage: 790, sourceId: 2 }),
  );
});
