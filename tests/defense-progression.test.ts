import { describe, it, expect } from 'vitest';
import { BUILDINGS, buildingHp, maxCountFor, upgradeCost, upgradeSeconds } from '../src/game/data';
import { GameModel, initialSave, makeBuilding } from '../src/game/model';
import { validateSave } from '../src/game/save';

const expected = {
  airdefense: {
    costs: [22000, 90000, 210000, 500000, 800000, 1000000],
    seconds: [3600, 7200, 21600, 43200, 64800, 86400],
    hp: [800, 850, 900, 950, 1000, 1050],
    counts: [0, 0, 0, 1, 1, 2, 3, 3],
  },
  wizardtower: {
    costs: [100000, 150000, 250000, 400000, 550000, 660000],
    seconds: [3600, 5400, 14400, 28800, 36000, 43200],
    hp: [620, 650, 680, 730, 840, 960],
    counts: [0, 0, 0, 0, 1, 2, 2, 3],
  },
  cannon: {
    costs: [250, 1000, 4000, 16000, 50000, 60000, 100000, 160000, 250000, 330000],
    seconds: [5, 30, 120, 1200, 1800, 3600, 7200, 10800, 12600, 14400],
    hp: [300, 360, 420, 500, 600, 660, 730, 800, 880, 960],
    counts: [1, 2, 2, 2, 3, 3, 5, 5],
  },
  mortar: {
    costs: [5000, 25000, 90000, 180000, 300000, 500000],
    seconds: [1800, 3600, 7200, 10800, 21600, 28800],
    hp: [400, 450, 500, 550, 600, 650],
    counts: [0, 0, 1, 1, 1, 2, 3, 4],
  },
  archertower: {
    costs: [1000, 2000, 5000, 20000, 70000, 80000, 150000, 200000, 400000, 460000],
    seconds: [15, 120, 1200, 3600, 5400, 7200, 10800, 14400, 18000, 21600],
    hp: [380, 420, 460, 500, 540, 580, 630, 690, 750, 810],
    counts: [0, 1, 1, 2, 3, 3, 4, 5],
  },
};

describe.each(['cannon', 'archertower', 'mortar', 'airdefense', 'wizardtower'] as const)(
  '%s construction progression',
  (kind) => {
    const values = expected[kind];

    it('uses destination prices and timers, retaining current health until each upgrade completes', () => {
      const m = new GameModel();
      m.townhall!.level = 8;
      const b =
        m.state.buildings.find((b) => b.kind === kind) ??
        makeBuilding(m.state.nextId++, kind, 2, 2);
      if (!m.state.buildings.includes(b)) m.state.buildings.push(b);
      b.level = 1;
      b.hp = b.maxHp = values.hp[0];
      for (let level = 1; level < values.hp.length; level++) {
        expect(upgradeCost(kind, level)).toBe(values.costs[level]);
        expect(upgradeSeconds(kind, level)).toBe(values.seconds[level]);
        m.state.gold = values.costs[level] - 1;
        m.upgrade(b.id);
        expect(b.upgradeEnd).toBeUndefined();
        m.state.gold++;
        const start = m.clock;
        m.upgrade(b.id);
        expect(m.state.gold).toBe(0);
        expect(m.busy).toBe(1);
        expect(b.upgradeStart).toBe(start);
        expect(b.upgradeEnd).toBe(start + values.seconds[level] * 1000);
        m.tick(b.upgradeEnd! - 1);
        expect(b.level).toBe(level);
        expect(b.hp).toBe(values.hp[level - 1]);
        m.tick(m.clock + 1);
        expect(b.level).toBe(level + 1);
        expect([b.hp, b.maxHp, buildingHp(kind, b.level)]).toEqual(Array(3).fill(values.hp[level]));
        expect(m.busy).toBe(0);
      }
      m.state.gold = 2000000;
      m.upgrade(b.id);
      expect(b.upgradeEnd).toBeUndefined();
      expect(m.state.gold).toBe(2000000);
    });

    it('builds the first level with its own price, duration, hitpoints and builder reservation', () => {
      const m = new GameModel();
      m.state.obstacles = [];
      m.state.buildings = m.state.buildings.filter((b) => b.kind !== kind);
      m.townhall!.level = values.counts.findIndex((count) => count > 0) + 1;
      expect(BUILDINGS[kind].cost).toBe(values.costs[0]);
      expect(BUILDINGS[kind].build).toBe(values.seconds[0]);
      m.state.gold = values.costs[0];
      m.beginBuild(kind);
      expect(m.place(2, 2)).toBe(true);
      const b = m.state.buildings.at(-1)!;
      expect(m.state.gold).toBe(0);
      expect(b.upgradeEnd).toBe(m.clock + values.seconds[0] * 1000);
      expect(b.constructing).toBe(true);
      expect(b.hp).toBe(values.hp[0]);
      expect(m.busy).toBe(1);
      m.tick(b.upgradeEnd!);
      expect(b.constructing).toBe(false);
      expect(b.level).toBe(1);
      expect(m.busy).toBe(0);
      expect(validateSave(m.state)).toBe(true);
    });

    it('enforces each Town Hall count and preserves grandfathered pieces', () => {
      expect(Array.from({ length: 8 }, (_, i) => maxCountFor(kind, i + 1))).toEqual(values.counts);
      const m = new GameModel();
      expect(m.countOf(kind)).toBe(values.counts[1]);
      m.beginBuild(kind);
      expect(m.placement).toBeNull();
      const extra = makeBuilding(m.state.nextId++, kind, 2, 2, BUILDINGS[kind].maxLevel);
      m.state.obstacles = [];
      m.state.buildings.push(extra);
      const restored = new GameModel(structuredClone(m.state));
      expect(restored.state.buildings.find((b) => b.id === extra.id)).toMatchObject({
        x: 2,
        y: 2,
        level: BUILDINGS[kind].maxLevel,
      });
      restored.placement = kind;
      expect(restored.place(7, 2)).toBe(false);
      expect(validateSave(restored.state)).toBe(true);
    });

    it('normalizes old health without restarting a pending timer or changing its paid cost', () => {
      const save = initialSave();
      const b =
        save.buildings.find((b) => b.kind === kind) ?? makeBuilding(save.nextId++, kind, 2, 2);
      if (!save.buildings.includes(b)) save.buildings.push(b);
      b.level = 2;
      b.maxHp = 2000;
      b.hp = 1000;
      b.upgradeStart = Date.now();
      const previousSeconds = {
        cannon: 600,
        archertower: 2700,
        mortar: 14400,
        airdefense: 36000,
        wizardtower: 21600,
      };
      b.upgradeEnd = b.upgradeStart + previousSeconds[kind] * 1000;
      const end = b.upgradeEnd,
        gold = save.gold;
      const m = new GameModel(save);
      expect([b.hp, b.maxHp]).toEqual([values.hp[1] / 2, values.hp[1]]);
      expect(b.upgradeEnd).toBe(end);
      expect(m.state.gold).toBe(gold);
      m.tick(b.upgradeStart! + values.seconds[2] * 1000);
      expect(b.level).toBe(2);
      expect(b.upgradeEnd).toBe(end);
      m.tick(end);
      expect([b.level, b.hp, b.maxHp]).toEqual([3, values.hp[2], values.hp[2]]);
      expect(m.state.gold).toBe(gold);
      m.tick(end + 1000);
      expect(b.level).toBe(3);
    });

    it('retains a paid construction deadline from before the time reduction through reload', () => {
      const save = initialSave();
      save.obstacles = [];
      const b = makeBuilding(save.nextId++, kind, 2, 2);
      const previousSeconds = {
        cannon: 10,
        archertower: 60,
        mortar: 7200,
        airdefense: 10800,
        wizardtower: 7200,
      };
      b.constructing = true;
      b.upgradeStart = Date.now();
      b.upgradeEnd = b.upgradeStart + previousSeconds[kind] * 1000;
      save.buildings.push(b);
      const gold = save.gold,
        end = b.upgradeEnd;
      const m = new GameModel(structuredClone(save));
      const restored = m.state.buildings.find((v) => v.id === b.id)!;
      m.tick(b.upgradeStart + values.seconds[0] * 1000);
      expect(restored.constructing).toBe(true);
      expect(restored.upgradeEnd).toBe(end);
      expect(m.busy).toBe(1);
      m.tick(end);
      m.tick(end + 1);
      expect([
        restored.level,
        restored.constructing,
        restored.upgradeEnd,
        m.busy,
        m.state.gold,
      ]).toEqual([1, false, undefined, 0, gold]);
      expect(validateSave(m.state)).toBe(true);
    });
  },
);

it('TH2 unlocks a second Cannon and levels two and three', () => {
  const m = new GameModel();
  m.townhall!.level = 1;
  m.state.obstacles = [];
  m.state.buildings = m.state.buildings.filter((b) => b.kind !== 'cannon');
  m.state.gold = 500;
  expect(m.maxCount('cannon')).toBe(1);
  expect(m.maxLevel('cannon')).toBe(1);
  m.beginBuild('cannon');
  expect(m.place(2, 2)).toBe(true);
  m.beginBuild('cannon');
  expect(m.place(32, 2)).toBe(false);
  expect(m.state.gold).toBe(250);
  m.tick(m.clock + 5000);
  m.state.gold = 1000;
  m.beginBuild('cannon');
  expect(m.placement).toBeNull();
  m.placement = 'cannon';
  expect(m.place(2, 5)).toBe(false);
  m.cancel();
  const cannon = m.state.buildings.find((b) => b.kind === 'cannon')!;
  m.upgrade(cannon.id);
  expect(cannon.upgradeEnd).toBeUndefined();
  expect(m.state.gold).toBe(1000);
  m.townhall!.level = 2;
  expect(m.maxCount('cannon')).toBe(2);
  m.state.gold += 250;
  m.beginBuild('cannon');
  expect(m.place(32, 2)).toBe(true);
  m.tick(m.clock + 5000);
  m.upgrade(cannon.id);
  expect(cannon.upgradeEnd).toBe(m.clock + 30000);
  expect(m.state.gold).toBe(0);
  m.tick(cannon.upgradeEnd!);
  expect([cannon.level, cannon.hp]).toEqual([2, 360]);
  m.state.gold = 4000;
  m.upgrade(cannon.id);
  expect(cannon.upgradeEnd).toBe(m.clock + 120000);
  expect(m.state.gold).toBe(0);
});
