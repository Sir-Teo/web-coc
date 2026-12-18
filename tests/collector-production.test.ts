import { collectionAmounts, collectionQuote } from '../src/game/collection';
import { describe, expect, it, vi } from 'vitest';
import {
  collectionIndicator,
  collectorProduction,
  produceCollector,
} from '../src/game/collector-production';
import { BUILDINGS } from '../src/game/data';
import { GameModel, makeBuilding } from '../src/game/model';

describe('collector production', () => {
  it('reuses immutable base rates across frames for all 48 levels', () => {
    for (const kind of ['goldmine', 'collector', 'darkdrill'] as const) {
      for (let i = 1; i <= (kind === 'darkdrill' ? 12 : 18); i++) {
        const row = collectorProduction(kind, i);
        expect(Object.isFrozen(row)).toBe(true);
        expect(collectorProduction(kind, i, 0)).toBe(row);
      }
    }
  });

  it.each([
    ['goldmine', 18, 8190, 455000],
    ['collector', 18, 8190, 455000],
    ['darkdrill', 12, 220, 5060],
  ] as const)(
    'retains stored %s through a charged upgrade and produces only after completion',
    (kind, level, perHour, capacity) => {
      const m = offlineCollector(kind, level - 1);
      const b = m.state.buildings[0];
      b.supercharge = 1;
      b.stored = 100;
      b.upgradeEnd = m.clock + HOUR;
      m.tick(m.clock + 2 * HOUR);
      expect(b.level).toBe(level);
      expect(b.supercharge).toBeUndefined();
      expect(b.stored).toBe(100 + perHour);
      m.tick(m.clock + 100 * HOUR);
      expect(b.stored).toBe(capacity);
      expect(collectionIndicator(kind, level, b.stored)).toBe('full');
    },
  );

  it('never loses income across an upgrade', () => {
    for (const kind of ['goldmine', 'collector', 'darkdrill'] as const) {
      const max = BUILDINGS[kind].maxLevel;
      for (let level = 1; level < max; level++) {
        const now = collectorProduction(kind, level),
          next = collectorProduction(kind, level + 1);
        expect(next.perHour, `${kind} ${level}`).toBeGreaterThanOrEqual(now.perHour);
        expect(next.capacity, `${kind} ${level}`).toBeGreaterThanOrEqual(now.capacity);
      }
    }
  });

  it('reads the same table on both sides of level 12', () => {
    expect(collectorProduction('goldmine', 12)).toEqual({ perHour: 4200, capacity: 200000 });
    expect(collectorProduction('goldmine', 13)).toEqual({ perHour: 4900, capacity: 250000 });
    expect(collectorProduction('collector', 2)).toEqual({ perHour: 400, capacity: 2000 });
  });

  it('keeps legacy overflow until it is collected', () => {
    // A prototype-era level-2 mine could hold 20,000; the native cap is 2,000.
    expect(produceCollector('goldmine', 2, 20000, 3600)).toBe(20000);
    expect(produceCollector('goldmine', 2, 0, 3600)).toBe(400);
    expect(produceCollector('goldmine', 2, 1900, 3600)).toBe(2000);
  });

  it('a level 13 mine produces more than a level 12 one in the simulation', () => {
    const rates = [12, 13].map((level) => {
      const m = new GameModel();
      const mine = makeBuilding(9000, 'goldmine', 30, 30, level);
      mine.stored = 0;
      m.state.buildings.push(mine);
      m.tick(m.clock + 3600_000);
      return mine.stored;
    });
    expect(rates[1]).toBeGreaterThan(rates[0]);
  });
});

const HOUR = 3_600_000;
const START = 1_000_000;
function offlineCollector(kind: 'goldmine' | 'collector' | 'darkdrill', level = 12) {
  const model = new GameModel();
  model.state.lastTick = START;
  model.state.buildings = [makeBuilding(9000, kind, 30, 30, level)];
  return model;
}

it.each(['goldmine', 'collector'] as const)(
  '%s credits a long absence like hourly updates, up to its actual storage capacity',
  (kind) => {
    const offline = offlineCollector(kind),
      hourly = offlineCollector(kind);
    for (let hour = 1; hour <= 24; hour++) hourly.tick(START + hour * HOUR);
    offline.tick(START + 24 * HOUR);
    // Pinned level 12: 4,200/hour, 200,000 internal capacity (not eight hours).
    expect(offline.state.buildings[0].stored).toBe(100_800);
    expect(offline.state.buildings[0].stored).toBe(hourly.state.buildings[0].stored);
    offline.tick(START + 48 * HOUR);
    expect(offline.state.buildings[0].stored).toBe(200_000);
    offline.tick(START + 72 * HOUR);
    expect(offline.state.buildings[0].stored).toBe(200_000);
  },
);

it.each(['goldmine', 'collector'] as const)(
  '%s accounts for only the expired Resource Potion overlap after an offline upgrade',
  (kind) => {
    const offline = offlineCollector(kind, 11),
      hourly = offlineCollector(kind, 11);
    for (const model of [offline, hourly]) {
      const building = model.state.buildings[0];
      building.upgradeEnd = START + 12 * HOUR;
      model.state.boosts = { resources: { start: START, end: START + 24 * HOUR, applied: 0 } };
    }
    for (let hour = 1; hour <= 30; hour++) hourly.tick(START + hour * HOUR);
    offline.tick(START + 30 * HOUR);
    const building = offline.state.buildings[0];
    expect(building.level).toBe(12);
    // 18 productive hours after completion, plus 12 hours at double production.
    expect(building.stored).toBe(126_000);
    expect(building.stored).toBe(hourly.state.buildings[0].stored);
    expect(offline.state.boosts?.resources).toBeUndefined();
  },
);

it.each(['goldmine', 'collector'] as const)(
  '%s restores all elapsed production once from JSON and keeps preexisting overflow',
  (kind) => {
    const original = offlineCollector(kind),
      state = JSON.parse(JSON.stringify(original.state));
    const restored = new GameModel(state, START + 24 * HOUR);
    expect(restored.state.buildings[0].stored).toBe(100_800);
    const again = new GameModel(JSON.parse(JSON.stringify(restored.state)), START + 24 * HOUR);
    expect(again.state.buildings[0].stored).toBe(100_800);
    again.state.buildings[0].stored = 250_000;
    again.tick(START + 48 * HOUR);
    expect(again.state.buildings[0].stored).toBe(250_000);
    again.state.buildings[0].stored = 0;
    again.tick(START + 72 * HOUR);
    expect(again.state.buildings[0].stored).toBe(100_800);
  },
);

it.each([0, 25, 100])('reports only blocked gold when storage has room for %i gold', (room) => {
  const model = new GameModel();
  const mine = model.state.buildings.find((b) => b.kind === 'goldmine')!;
  const collector = model.state.buildings.find((b) => b.kind === 'collector')!;
  for (const b of model.state.buildings) b.stored = 0;
  mine.stored = 100;
  collector.stored = 50;
  model.state.gold = model.resourceCap('gold') - room;
  model.state.elixir = 0;
  const messages: string[] = [];
  model.onToast = (message) => messages.push(message);

  model.collect();

  expect(model.state.gold).toBe(model.resourceCap('gold'));
  expect(model.state.elixir).toBe(50);
  expect(mine.stored).toBe(100 - room);
  expect(collector.stored).toBe(0);
  expect(messages).toEqual([
    room < 100
      ? `Collected ${room ? room + ' Gold · ' : ''}50 Elixir. Your Gold storage is already full.`
      : `Collected ${room} Gold · 50 Elixir`,
  ]);

  if (room < 100) {
    model.collect(mine.id);
    expect(mine.stored).toBe(100 - room);
    expect(messages.at(-1)).toBe('Your Gold storage is already full.');
  }
});

it('uses the per-level icon limit and waits for the entire charged reservoir to fill', () => {
  for (const [kind, level, limit] of [
    ['goldmine', 1, 6],
    ['collector', 2, 15],
    ['darkdrill', 1, 1],
    ['darkdrill', 11, 8],
  ] as const) {
    const { capacity } = collectorProduction(kind, level);
    expect(collectionIndicator(kind, level, limit - 0.01)).toBeNull();
    expect(collectionIndicator(kind, level, limit)).toBe('ready');
    expect(collectionIndicator(kind, level, capacity)).toBe('full');
  }
  const { capacity } = collectorProduction('darkdrill', 11, 1);
  expect(capacity).toBe(4807);
  expect(collectionIndicator('darkdrill', 11, 4600, 1)).toBe('ready');
  expect(collectionIndicator('darkdrill', 11, capacity, 1)).toBe('full');
});

describe('wallet production per hour', () => {
  it('tracks a boosted and a canceled mine through potion expiry', () => {
    const m = offlineCollector('goldmine');
    const other = makeBuilding(9001, 'goldmine', 34, 30, 2);
    other.resourceBoostCanceledUntil = START + HOUR;
    m.state.buildings.push(other);
    m.tick(START);
    m.state.boosts = { resources: { start: START, end: START + HOUR, applied: 0 } };
    const rate = m.productionPerHour('gold');
    expect(rate).toBe(4200 * 2 + 400);
    m.tick(START + HOUR / 2);
    expect(m.state.buildings[0].stored + other.stored).toBe(rate / 2);
    expect(m.productionPerHour('gold')).toBe(rate);
    m.tick(START + HOUR);
    expect(m.state.buildings[0].stored + other.stored).toBe(rate);
    expect(m.productionPerHour('gold')).toBe(4200 + 400);
  });

  it('includes charges and skips busy, full and overflowing producers per resource', () => {
    const m = offlineCollector('goldmine', 17);
    const mine = m.state.buildings[0];
    mine.supercharge = 3;
    const drill = makeBuilding(9001, 'darkdrill', 34, 30, 1);
    m.state.buildings.push(drill);
    expect(m.productionPerHour('gold')).toBe(collectorProduction('goldmine', 17).perHour + 594);
    expect(m.productionPerHour('dark')).toBe(20);
    expect(m.productionPerHour('elixir')).toBe(0);
    mine.upgradeEnd = m.clock + HOUR;
    drill.constructing = true;
    expect(m.productionPerHour('gold')).toBe(0);
    expect(m.productionPerHour('dark')).toBe(0);
    drill.constructing = false;
    for (const stored of [160, 161]) {
      drill.stored = stored;
      expect(m.productionPerHour('dark')).toBe(0);
    }
  });
});

it('previews only resources that fit, including partial and missing storage', () => {
  const stored = { gold: 300, elixir: 450, dark: 50 };
  expect(
    collectionAmounts(
      stored,
      { gold: 900, elixir: 0, dark: 0 },
      { gold: 1000, elixir: 500, dark: 0 },
    ),
  ).toEqual({
    amounts: { gold: 100, elixir: 450, dark: 0 },
    blocked: true,
    state: 'ready',
  });
  expect(
    collectionAmounts(
      stored,
      { gold: 1100, elixir: 500, dark: 0 },
      { gold: 1000, elixir: 500, dark: 0 },
    ),
  ).toMatchObject({ state: 'blocked', blocked: true, amounts: { gold: 0, elixir: 0, dark: 0 } });
  expect(
    collectionAmounts(
      { gold: 0, elixir: 0, dark: 0 },
      { gold: 0, elixir: 0, dark: 0 },
      { gold: 1000, elixir: 500, dark: 0 },
    ),
  ).toMatchObject({ state: 'waiting', blocked: false });
});

describe('grouped producer collection', () => {
  it.each([
    ['goldmine', 'gold'],
    ['collector', 'elixir'],
    ['darkdrill', 'dark'],
  ] as const)(
    'tapping a %s collects its resource group once and preserves every fractional remainder',
    (kind, resource) => {
      const m = new GameModel();
      const first = makeBuilding(2, kind, 12, 15);
      const second = makeBuilding(3, kind, 18, 15);
      const paused = makeBuilding(4, kind, 21, 15);
      const other = makeBuilding(5, resource === 'gold' ? 'collector' : 'goldmine', 5, 12);
      m.state.buildings = [makeBuilding(1, 'townhall', 10, 10, 18), first, second, paused, other];
      m.state.gold = m.state.elixir = m.state.dark = m.state.stats.collected = 0;
      first.stored = 10.75;
      second.stored = 22.5;
      paused.stored = 99;
      paused.upgradeEnd = m.clock + 1000;
      other.stored = 75;
      const transfers: string[] = [];
      m.onEffect = (fx) => {
        if (fx.type === 'collect') transfers.push(fx.text!);
      };
      const readCap = vi.spyOn(m, 'resourceCap');
      m.collect(second.id);
      expect(readCap.mock.calls).toEqual([[resource]]);
      m.collect(first.id);
      expect(m.state[resource]).toBe(32);
      expect(m.state.stats.collected).toBe(32);
      expect(transfers).toEqual(['+10', '+22']);
      expect([first.stored, second.stored, paused.stored, other.stored]).toEqual([
        0.75, 0.5, 99, 75,
      ]);
    },
  );

  it('rechecks the group limit on tap and only credits whole units delivered to the Starter Pass', () => {
    const m = new GameModel();
    const first = makeBuilding(2, 'goldmine', 12, 15);
    const second = makeBuilding(3, 'goldmine', 18, 15);
    m.state.buildings = [makeBuilding(1, 'townhall', 10, 10, 3), first, second];
    m.state.starter = { counts: {}, claimed: [] };
    m.state.gold = 0;
    first.stored = 10;
    second.stored = 15;
    expect(collectionQuote(m, first).amounts.gold).toBe(25);
    const cap = m.resourceCap('gold');
    m.state.gold = cap - 12.5;
    m.collect(first.id);
    expect([m.state.gold, first.stored, second.stored]).toEqual([cap - 0.5, 0, 13]);
    expect(collectionQuote(m, first).state).toBe('blocked');
    m.collect(first.id);
    expect(m.state.starter.counts.TH3_Home_CollectGold).toBe(12);
    m.state.gold = 0;
    m.collect(first.id);
    expect(m.state.gold).toBe(13);
    expect(m.state.starter.counts.TH3_Home_CollectGold).toBe(25);
  });

  it('cannot turn a missing, mismatched or unfinished source into a village-wide collection', () => {
    const m = new GameModel();
    const mine = m.state.buildings.find((b) => b.kind === 'goldmine')!;
    const other = makeBuilding(m.state.nextId++, 'goldmine', 22, 17);
    m.state.buildings.push(other);
    mine.stored = other.stored = 99;
    m.state.gold = m.state.stats.collected = 0;
    m.collect(999999);
    m.collect(m.townhall!.id);
    m.collect(mine.id, 'elixir');
    mine.upgradeEnd = m.clock + 1000;
    m.collect(mine.id);
    expect([m.state.gold, m.state.stats.collected, mine.stored, other.stored]).toEqual([
      0, 0, 99, 99,
    ]);
  });
});

describe('whole-unit payouts stay independent of tick frequency', () => {
  it.each(['goldmine', 'collector', 'darkdrill'] as const)(
    '%s credits every tier on the hour',
    (kind) => {
      for (let level = 1; level <= BUILDINGS[kind].maxLevel; level++) {
        const { perHour, capacity } = collectorProduction(kind, level);
        let live = 0;
        for (let second = 0; second < 3600; second++) live = produceCollector(kind, level, live, 1);
        expect(live, kind + ' ' + level).toBe(Math.min(perHour, capacity));
        expect(live).toBe(produceCollector(kind, level, 0, 3600));
        // Uneven render intervals, a save/reload, and partial starting storage.
        let mixed = 0.25;
        let ms = 0;
        while (ms < HOUR) {
          const step = Math.min(137 + (ms % 2311), HOUR - ms);
          mixed = produceCollector(kind, level, mixed, step / 1000);
          if (ms < HOUR / 2 && ms + step >= HOUR / 2) mixed = JSON.parse(JSON.stringify(mixed));
          ms += step;
        }
        expect(mixed).toBe(Math.min(capacity, perHour + 0.25));
      }
    },
  );

  it('delivers 200 gold from a first-level mine without making a whole unit available early', () => {
    const m = offlineCollector('goldmine', 1);
    m.state.gold = 0;
    const mine = m.state.buildings[0];
    for (let t = 1; t < 3600; t++) m.tick(START + t * 1000);
    m.tick(START + HOUR - 1);
    expect(collectionQuote(m, mine).amounts.gold).toBe(199);
    m.tick(START + HOUR);
    expect(collectionQuote(m, mine).amounts.gold).toBe(200);
    m.collect(mine.id);
    expect(m.state.gold).toBe(200);
    expect(mine.stored).toBe(0);
  });
});

it('uses a single fresh storage snapshot for a mixed payout', () => {
  const m = new GameModel();
  m.state.gold = m.state.elixir = m.state.dark = 0;
  m.state.buildings = [
    makeBuilding(1, 'townhall', 10, 10, 12),
    makeBuilding(2, 'goldmine', 1, 1),
    makeBuilding(3, 'collector', 5, 1),
    makeBuilding(4, 'darkdrill', 10, 1),
  ];
  for (const b of m.state.buildings.slice(1)) b.stored = 7.75;
  const all = vi.spyOn(m, 'resourceCaps');
  const one = vi.spyOn(m, 'resourceCap');
  m.collect();
  expect(all).toHaveBeenCalledOnce();
  expect(one).not.toHaveBeenCalled();
  expect(m.state).toMatchObject({ gold: 7, elixir: 7, dark: 7 });
});
