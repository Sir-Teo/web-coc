import { expect, it } from 'vitest';
import profile from '../reference/shop/construction-19.json';
import {
  BUILDINGS,
  BUILDING_KEYS,
  buildPrice,
  upgradeCost,
  upgradeSeconds,
} from '../src/game/data';
import { builderMenu } from '../src/game/builder-menu';
import { GameModel, makeBuilding } from '../src/game/model';
import { mergeQuote, townHallMergeInputs } from '../src/game/native-merges';

const day = 86_400;

// Combat and artwork fixtures record an older release. Check all live purchase
// and upgrade paths against the independently verifiable APK import instead.
it('uses each playable destination exactly once, including instant projects', () => {
  expect(profile.version).toBe('19.32.20');
  expect(Object.keys(profile.buildings).sort()).toEqual([...BUILDING_KEYS].sort());
  let destinations = 0;
  for (const kind of BUILDING_KEYS) {
    const { quotes, resource } = profile.buildings[kind];
    const building = BUILDINGS[kind];
    expect(quotes, kind).toHaveLength(building.maxLevel);
    expect(building.resource, kind).toBe(resource);
    expect([building.cost, building.build], kind).toEqual(quotes[0]);
    if (kind !== 'builder')
      expect(buildPrice(kind, 0), kind).toEqual({ resource, cost: quotes[0][0] });
    for (let level = 1; level < quotes.length; level++)
      expect(
        [upgradeCost(kind, level), upgradeSeconds(kind, level)],
        kind + ' ' + (level + 1),
      ).toEqual(quotes[level]);
    destinations += quotes.length;
  }
  expect(destinations).toBe(587);
  expect([1, 2, 3, 4].map((n) => buildPrice('builder', n))).toEqual(
    [0, 500, 1000, 2000].map((cost) => ({ resource: 'gems', cost })),
  );
  expect(upgradeCost('builder', 1)).toBe(3_000_000);
  expect(upgradeCost('wall', 18)).toBe(8_000_000);
  expect(upgradeSeconds('wall', 18)).toBe(0);
  expect(upgradeCost('townhall', 17)).toBe(20_000_000);
  expect(upgradeSeconds('townhall', 17)).toBe(10 * day);
  expect(townHallMergeInputs(17)).toEqual([{ kind: 'eagleartillery', level: 7, geared: false }]);
  expect(townHallMergeInputs(18)).toEqual([]);
});

function village() {
  const m = new GameModel();
  m.townhall!.level = 18;
  m.state.obstacles = [];
  return m;
}

it('charges the Revenge Tower at placement and keeps the deadline across reload', () => {
  const m = village();
  m.state.dark = 334_999;
  const { suggested, other } = builderMenu(m);
  expect([...suggested, ...other].find((row) => row.kind === 'revengetower')).toMatchObject({
    cost: 335_000,
    resource: 'dark',
    seconds: 10 * day,
    missing: 1,
  });
  m.beginBuild('revengetower', false);
  expect(m.placement).toBeFalsy();
  m.state.dark++;
  m.beginBuild('revengetower');
  expect(m.placement).toBe('revengetower');
  expect(m.state.dark).toBe(335_000);
  expect(m.place(2, 2)).toBe(true);
  const tower = m.state.buildings.at(-1)!;
  expect(m.state.dark).toBe(0);
  expect(tower.upgradeEnd! - tower.upgradeStart!).toBe(10 * day * 1000);
  const restored = new GameModel(JSON.parse(JSON.stringify(m.state)));
  const built = restored.state.buildings.find((b) => b.id === tower.id)!;
  restored.tick(tower.upgradeEnd! - 1);
  expect(built.constructing).toBe(true);
  restored.tick(tower.upgradeEnd!);
  expect(built.constructing).toBe(false);
  expect(built.level).toBe(1);
  restored.state.dark = 364_999;
  expect(restored.upgradeIssue(built)?.kind).toBe('resources');
  restored.state.dark++;
  restored.upgrade(built.id);
  expect(restored.state.dark).toBe(0);
  expect(built.upgradeEnd! - built.upgradeStart!).toBe(11 * day * 1000);
});

it('charges the quoted merge once and consumes exactly two level 17 towers', () => {
  const m = village();
  m.state.gold = 24_000_000;
  for (const x of [2, 6])
    m.state.buildings.push(makeBuilding(m.state.nextId++, 'wizardtower', x, 2, 17));
  expect(mergeQuote('superwizardtower')).toEqual({
    resource: 'gold',
    cost: 24_000_000,
    seconds: 10 * day,
    townhall: 18,
  });
  expect(m.merge('superwizardtower')).toBe(true);
  expect(m.state.gold).toBe(0);
  expect(m.countOf('wizardtower')).toBe(0);
  const merged = m.state.buildings.at(-1)!;
  expect(merged.kind).toBe('superwizardtower');
  expect(merged.upgradeEnd! - merged.upgradeStart!).toBe(10 * day * 1000);
  expect(m.merge('superwizardtower')).toBe(false);
  m.tick(merged.upgradeEnd!);
  expect(merged.constructing).toBe(false);
  expect(m.countOf('superwizardtower')).toBe(1);
});

it('keeps the original deadline of work already paid for in an older save', () => {
  const m = village();
  const tower = makeBuilding(m.state.nextId++, 'revengetower', 2, 2, 1);
  tower.constructing = true;
  tower.upgradeStart = m.clock;
  tower.upgradeEnd = m.clock + (13 * day + 5) * 1000;
  m.state.buildings.push(tower);
  const restored = new GameModel(JSON.parse(JSON.stringify(m.state)));
  const job = restored.state.buildings.find((b) => b.id === tower.id)!;
  restored.tick(m.clock + 10 * day * 1000);
  expect(job.constructing).toBe(true);
  expect(job.upgradeEnd).toBe(tower.upgradeEnd);
  restored.tick(tower.upgradeEnd);
  expect(job.constructing).toBe(false);
});

it('matches each individual storage quote across the full Home Village and construction states', () => {
  const m = new GameModel();
  const hall = makeBuilding(1, 'townhall', 4, 4);
  const stores = [
    makeBuilding(2, 'goldstorage', 10, 10),
    makeBuilding(3, 'elixirstorage', 15, 15),
    makeBuilding(4, 'darkstorage', 20, 20),
  ];
  m.state.buildings = [...stores, hall];
  for (let level = 1; level <= 20; level++) {
    hall.level = Math.min(level, BUILDINGS.townhall.maxLevel);
    for (const store of stores) store.level = Math.min(level, BUILDINGS[store.kind].maxLevel);
    for (const constructing of [false, true]) {
      for (const store of stores) store.constructing = constructing;
      expect(m.resourceCaps()).toEqual({
        gold: m.resourceCap('gold'), elixir: m.resourceCap('elixir'), dark: m.resourceCap('dark'),
      });
    }
  }
});
