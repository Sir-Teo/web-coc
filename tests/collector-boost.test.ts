import { describe, expect, it } from 'vitest';
import data from '../reference/hud/collector-boost-19.json';
import {
  collectorStatus,
  collectorBoostCost,
  collectorBoostMs,
  currentCollectorBoost,
  purchaseCollectorBoost,
  reviewCollectorBoost,
} from '../src/game/collector-boost';
import { collectorProduction, resourcePotionMultiplier } from '../src/game/collector-production';
import { GameModel, makeBuilding } from '../src/game/model';
import { validateSave } from '../src/game/save';

const start = 1800000000000;
const hour = 3600000;
function village() {
  const m = new GameModel(undefined, start);
  m.townhall!.level = 10;
  m.state.gems = 100;
  const mine = m.state.buildings.find((b) => b.kind === 'goldmine')!;
  mine.level = 5;
  mine.stored = 0;
  return { m, mine };
}

describe('production boosts paid in Gems', () => {
  it('uses the APK level table including the drill exception and both multiplier sources', () => {
    expect(collectorBoostMs).toBe(24 * hour);
    expect(data.multiplier).toBe(resourcePotionMultiplier);
    for (const kind of ['goldmine', 'collector', 'darkdrill'] as const) {
      const costs =
        kind === 'darkdrill'
          ? [7, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60]
          : [0, 0, 0, 0, 4, 5, 6, 7, 8, 9, 10, 10, 11, 11, 11, 11, 11, 11];
      expect(costs.map((_, i) => collectorBoostCost(makeBuilding(1, kind, 0, 0, i + 1)))).toEqual(
        costs,
      );
    }
  });

  it('reviews eligible producers of the tapped type and pays once', () => {
    const { m, mine } = village();
    const peers = [6, 4, 8, 9].map((level, i) =>
      makeBuilding(m.state.nextId++, 'goldmine', i * 4, 25, level),
    );
    peers[2].upgradeEnd = start + hour;
    peers[3].constructing = true;
    const pump = makeBuilding(m.state.nextId++, 'collector', 25, 25, 6);
    m.state.buildings.push(...peers, pump);
    const quote = reviewCollectorBoost(m, mine, true)!;
    expect(quote.cost).toBe(9);
    expect(purchaseCollectorBoost(m, quote)).toBe(true);
    expect(purchaseCollectorBoost(m, quote)).toBe(false);
    expect(m.state.gems).toBe(91);
    expect(m.state.buildings.filter((b) => b.gemBoostUntil)).toEqual([mine, peers[0]]);
    expect(reviewCollectorBoost(m, peers[1], false)).toBeUndefined();
    expect(reviewCollectorBoost(m, pump, true)).toBeUndefined();
    expect(reviewCollectorBoost(m, pump, false)?.cost).toBe(5);
  });

  it('rejects changed membership, changed levels even at the same price, stale saves and short wallets', () => {
    const { m, mine } = village();
    const other = makeBuilding(m.state.nextId++, 'goldmine', 20, 22, 11);
    m.state.buildings.push(other);
    const quote = reviewCollectorBoost(m, mine, true)!;
    other.level = 12;
    expect(purchaseCollectorBoost(m, quote)).toBe(false);
    other.level = 11;
    other.gemBoostUntil = start + hour;
    expect(currentCollectorBoost(m, quote)).toBe(false);
    delete other.gemBoostUntil;
    m.state.gems = quote.cost - 1;
    expect(purchaseCollectorBoost(m, quote)).toBe(false);
    expect(m.state.gems).toBe(13);
    expect(mine.gemBoostUntil).toBeUndefined();
    m.state.buildings = structuredClone(m.state.buildings);
    expect(currentCollectorBoost(m, quote)).toBe(false);
  });

  it('restores the timer and applies only the remaining seconds across expiry', () => {
    const { m, mine } = village();
    const rate = collectorProduction('goldmine', 5).perHour;
    const base = m.productionPerHour('gold');
    expect(purchaseCollectorBoost(m, reviewCollectorBoost(m, mine, false)!)).toBe(true);
    expect(m.productionPerHour('gold')).toBe(base + rate);
    m.tick(start + 23 * hour);
    mine.stored = 0;
    expect(validateSave(m.state)).toBe(true);
    const next = new GameModel(structuredClone(m.state), start + 25 * hour);
    const restored = next.state.buildings.find((b) => b.id === mine.id)!;
    expect(restored.stored).toBeCloseTo(3 * rate);
    expect(restored.gemBoostUntil).toBeUndefined();
    expect(next.productionPerHour('gold')).toBe(base);
    expect(next.state.gems).toBe(96);
  });

  it('rejects invalid deadlines and non-producer timers', () => {
    const { m, mine } = village();
    for (const value of [start, start + collectorBoostMs + 1, NaN]) {
      mine.gemBoostUntil = value;
      expect(validateSave(m.state)).toBe(false);
    }
    delete mine.gemBoostUntil;
    m.townhall!.gemBoostUntil = start + hour;
    expect(validateSave(m.state)).toBe(false);
  });

  it('counts an overlapping potion and Hall bonus once, never sells a redundant boost', () => {
    const { m, mine } = village();
    const rate = collectorProduction('goldmine', 5).perHour;
    const review = reviewCollectorBoost(m, mine, false)!;
    m.state.starBonus = { stars: 0, readyAt: 0, boostUntil: start + hour };
    expect(currentCollectorBoost(m, review)).toBe(false);
    delete m.state.starBonus;
    m.state.boosts = { resources: { start, end: start + hour, applied: start } };
    expect(currentCollectorBoost(m, review)).toBe(false);
    delete m.state.boosts;
    expect(purchaseCollectorBoost(m, review)).toBe(true);
    m.state.starBonus = { stars: 0, readyAt: 0, boostUntil: start + hour };
    m.state.boosts = { resources: { start, end: start + 3 * hour, applied: start } };
    m.tick(start + 2 * hour);
    expect(mine.stored).toBeCloseTo(rate * 4);
  });

  it('only a successful upgrade cancels production boost', () => {
    const { m, mine } = village();
    purchaseCollectorBoost(m, reviewCollectorBoost(m, mine, false)!);
    m.state.elixir = 0;
    m.upgrade(mine.id);
    expect(mine.gemBoostUntil).toBe(start + collectorBoostMs);
    m.state.elixir = m.upgradeCost(mine);
    m.upgrade(mine.id);
    expect(mine.upgradeEnd).toBeGreaterThan(start);
    expect(mine.gemBoostUntil).toBeUndefined();
    m.tick(mine.upgradeEnd! + hour);
    expect(mine.stored).toBeCloseTo(collectorProduction('goldmine', 6).perHour);
  });
});

it('resumes production at the exact potion extension boundary online and offline', () => {
  const { m, mine } = village();
  m.state.boosts = { resources: { start, end: start + 3 * hour, applied: start } };
  mine.resourceBoostCanceledUntil = start + hour;
  const before = structuredClone(m.state);
  m.tick(start + hour - 1);
  expect(collectorStatus(m, mine)).toMatchObject({ until: 0, rate: 1000, stored: 999 });
  const revision = m.structuralRevision;
  m.tick(start + hour);
  expect(m.structuralRevision).toBeGreaterThan(revision);
  expect(mine.resourceBoostCanceledUntil).toBeUndefined();
  expect(collectorStatus(m, mine)).toMatchObject({
    until: start + 3 * hour,
    rate: 2000,
    stored: 1000,
  });
  m.tick(start + 4 * hour);
  const reloaded = new GameModel(before, start + 4 * hour);
  const restored = reloaded.state.buildings.find((b) => b.id === mine.id)!;
  expect(collectorStatus(m, mine)).toMatchObject({ until: 0, rate: 1000, stored: 6000 });
  expect(collectorStatus(reloaded, restored)).toEqual(collectorStatus(m, mine));
});

it.each(['goldmine', 'collector', 'darkdrill'] as const)(
  'shows active, paused and full %s income including overflow and overlapping boosts',
  (kind) => {
    const { m, mine } = village();
    mine.kind = kind;
    mine.level = 1;
    const { capacity, perHour } = collectorProduction(kind, 1);
    m.state.starBonus = { stars: 0, readyAt: 0, boostUntil: start + 2 * hour };
    m.state.boosts = { resources: { start, end: start + hour, applied: start } };
    expect(collectorStatus(m, mine)).toMatchObject({ rate: 2 * perHour, until: start + 2 * hour });
    mine.stored = capacity + 1.75;
    expect(collectorStatus(m, mine)).toMatchObject({
      state: 'full',
      stored: capacity + 1,
      rate: 0,
    });
    mine.upgradeEnd = start + hour;
    expect(collectorStatus(m, mine)).toMatchObject({ state: 'paused', rate: 0, until: 0 });
  },
);
