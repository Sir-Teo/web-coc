import { describe, expect, it } from 'vitest';
import { BUILDINGS, storageResource, type StorageKind } from '../src/game/data';
import { GameModel, makeBuilding } from '../src/game/model';
import { validateSave } from '../src/game/save';

function village(kind: StorageKind | 'cannon', level = 5) {
  const m = new GameModel(undefined, 1_000_000);
  const b = makeBuilding(3, kind, 24, 24, level);
  m.state.buildings = [makeBuilding(1, 'townhall', 15, 15, 14), makeBuilding(2, 'builder', 10, 10), b];
  m.state.obstacles = [];
  m.state.nextId = 4;
  return { m, b };
}

describe('Home storage and Cannon jobs', () => {
  it.each(['goldstorage', 'elixirstorage', 'darkstorage'] as const)('%s keeps its capacity until the purchased level completes', kind => {
    const { m, b } = village(kind, kind === 'darkstorage' ? 3 : 5);
    const resource = storageResource(kind), capacity = m.resourceCap(resource), payWith = BUILDINGS[kind].resource;
    const cost = m.upgradeCost(b), level = b.level;
    m.state[payWith] = cost;
    m.upgrade(b.id);
    const quote = m.buildingCancellation(b)!;
    expect([m.state[payWith], quote.resource, quote.refund]).toEqual([0, payWith, Math.floor(cost / 2)]);
    expect(m.resourceCap(resource)).toBe(capacity);
    expect(validateSave(structuredClone(m.state))).toBe(true);
    expect(m.cancelBuildingUpgrade(b.id, quote.revision)).toBe(true);
    expect([b.level, m.resourceCap(resource), m.busy, m.state[payWith]]).toEqual([level, capacity, 0, quote.credit]);
    m.state[payWith] = cost;
    m.upgrade(b.id);
    expect(m.cancelBuildingUpgrade(b.id, quote.revision)).toBe(false);
    m.tick(b.upgradeEnd!);
    expect(m.resourceCap(resource)).toBeGreaterThan(capacity);
  });
  it('keeps the gems if a pending storage shortfall belongs to a replaced job', () => {
    const { m, b } = village('goldstorage');
    m.state.elixir = 0; m.state.gems = 1000;
    m.upgrade(b.id);
    expect(m.shortfallOffer?.gems).toBeGreaterThan(0);
    m.state.elixir = m.upgradeCost(b);
    m.upgrade(b.id);
    m.cancelBuildingUpgrade(b.id, m.buildingCancellation(b)!.revision);
    const elixir = m.state.elixir;
    expect(m.buyShortfall()).toBe(false);
    expect([m.state.gems, m.state.elixir, m.busy]).toEqual([1000, elixir, 0]);
  });
  it('rejects an old Gear Up gem quote after a different Cannon takes the slot', () => {
    const { m, b } = village('cannon', 12);
    const second = makeBuilding(4, 'cannon', 20, 25, 12);
    m.state.buildings.push(second, makeBuilding(5, 'builder', 8, 15));
    m.state.gold = 999_999; m.state.gems = 100;
    expect(m.gearUp(b.id)).toBe(false);
    m.state.gold = 1_000_000;
    expect(m.gearUp(second.id)).toBe(true);
    expect(m.buyShortfall()).toBe(false);
    expect([m.state.gems, m.state.gold, m.busy, b.improving]).toEqual([100, 0, 1, undefined]);
  });
  it('distinguishes a level upgrade from a Cannon Gear Up, including after a reload', () => {
    const { m, b } = village('cannon', 12);
    m.state.gold = 10_000_000;
    m.upgrade(b.id);
    const quote = m.buildingCancellation(b)!;
    expect(quote.resource).toBe('gold');
    m.cancelBuildingUpgrade(b.id, quote.revision);
    expect(m.gearUp(b.id)).toBe(true);
    expect(m.buildingCancellation(b)).toBeUndefined();
    expect(m.cancelBuildingUpgrade(b.id, quote.revision)).toBe(false);
    expect(validateSave(structuredClone(m.state))).toBe(true);
    m.addMagicItem('book-of-building');
    expect(m.useBook('book-of-building', { building: b.id })).toBe(true);
    expect([b.geared, b.level, m.busy]).toEqual([true, 12, 0]);
  });
});
