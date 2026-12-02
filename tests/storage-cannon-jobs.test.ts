import { describe, expect, it } from 'vitest';
import { BUILDINGS, storageResource, type StorageKind } from '../src/game/data';
import { GameModel, makeBuilding } from '../src/game/model';
import { buildingRange } from '../src/game/building-range';
import { makeReplayFile, parseReplayFile } from '../src/game/replay-file';
import { validateReplay } from '../src/game/replay';
import { validateSave } from '../src/game/save';

function village(kind: StorageKind | 'cannon' | 'archertower' | 'mortar', level = 5) {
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
  it('keeps Gear Up ownership while switching modes, reloading and restoring a saved layout', () => {
    const { m, b } = village('cannon', 12);
    m.selected = b.id;
    expect(m.setCannonMode(b.id, 'normal')).toBe(false);
    b.cannonMode = 'normal'; expect(validateSave(m.state)).toBe(false); delete b.cannonMode;
    b.geared = true;
    expect(buildingRange(b)).toBe(7);
    const wallet = [m.state.gold, m.state.gems, m.busy];
    expect(m.setCannonMode(b.id, 'normal')).toBe(true);
    expect(m.setCannonMode(b.id, 'normal')).toBe(false);
    expect([b.geared, buildingRange(b), m.state.gold, m.state.gems, m.busy]).toEqual([true, 9, ...wallet]);
    expect(validateSave(m.state)).toBe(true);
    const saved = new GameModel(structuredClone(m.state), m.clock);
    expect(buildingRange(saved.buildings.find(v => v.id === b.id)!)).toBe(9);
    m.beginEdit(); m.selected = b.id; m.saveLayout(0);
    expect(m.setCannonMode(b.id, 'burst')).toBe(true);
    m.undo(); expect(buildingRange(b)).toBe(9);
    m.redo(); expect(buildingRange(b)).toBe(7);
    m.loadLayout(0); expect(buildingRange(b)).toBe(9);
    delete m.state.layouts![0].slots.find(slot => slot.id === b.id)!.cannonMode;
    m.loadLayout(0); expect(buildingRange(b)).toBe(9);
    m.endEdit();
    const other = makeBuilding(4, 'cannon', 30, 30, 12);
    m.state.buildings.push(other);
    expect(m.gearUpIssue(other)).toMatch(/Only 1 Cannon/);
    b.upgradeEnd = m.clock + 10000; m.selected = b.id;
    expect(m.setCannonMode(b.id, 'burst')).toBe(false);
  });

  it.each(['normal', 'burst'] as const)('records the selected %s weapon for practice and replay', mode => {
    const { m, b } = village('cannon', 12);
    b.geared = true; m.selected = b.id;
    if (mode === 'normal') m.setCannonMode(b.id, mode);
    m.state.army.golem = 1; m.startBattle(0, true);
    const defending = m.battle!.buildings.find(v => v.id === b.id)!;
    expect(buildingRange(defending)).toBe(mode === 'normal' ? 9 : 7);
    expect(m.setCannonMode(b.id, mode)).toBe(false);
    m.activeTroop = 'golem'; expect(m.deploy(1, 1)).toBe(true); m.step(.05); m.finishBattle();
    const record = m.state.raidLog![0].replay!;
    expect(validateReplay(record)).toBe(true);
    const file = parseReplayFile(JSON.stringify(makeReplayFile(record)));
    const snapshot = file.initial.buildings.find(v => v.id === b.id)!;
    expect(snapshot.cannonMode).toBeUndefined();
    expect(buildingRange(snapshot)).toBe(mode === 'normal' ? 9 : 7);
    expect(b.geared).toBe(true);
  });
  it('preserves the permanent Archer Tower Gear Up across mode changes, layout undo and save reload', () => {
    const { m, b } = village('archertower', 10);
    m.selected = b.id;
    expect(m.setArcherTowerMode(b.id, 'long')).toBe(false);
    b.gearMode = 'long'; expect(validateSave(m.state)).toBe(false); delete b.gearMode;
    b.geared = true;
    expect(buildingRange(b)).toBe(8);
    const wallet = [m.state.gold, m.state.gems, m.busy];
    m.beginEdit(); m.selected = b.id; m.saveLayout(0);
    expect(m.setArcherTowerMode(b.id, 'long')).toBe(true);
    expect(m.setArcherTowerMode(b.id, 'long')).toBe(false);
    expect([b.geared, buildingRange(b), m.state.gold, m.state.gems, m.busy]).toEqual([true, 10, ...wallet]);
    expect(validateSave(m.state)).toBe(true);
    expect(buildingRange(new GameModel(structuredClone(m.state), m.clock).buildings.find(v => v.id === b.id)!)).toBe(10);
    m.undo(); expect(buildingRange(b)).toBe(8);
    m.redo(); expect(buildingRange(b)).toBe(10);
    m.loadLayout(0); expect(buildingRange(b)).toBe(8);
    delete m.state.layouts![0].slots.find(slot => slot.id === b.id)!.gearMode;
    m.setArcherTowerMode(b.id, 'long'); m.loadLayout(0); expect(buildingRange(b)).toBe(10);
    m.endEdit();
    m.state.buildings.push(makeBuilding(4, 'archertower', 31, 31, 10));
    expect(m.gearUpIssue(m.buildings[3])).toMatch(/Only 1 Archer Tower/);
    b.upgradeEnd = m.clock + 10000; m.selected = b.id;
    expect(m.setArcherTowerMode(b.id, 'fast')).toBe(false);
  });

  it('keeps the installed Mortar gear through Normal mode, reload, and old layouts', () => {
    const { m, b } = village('mortar', 8);
    m.selected = b.id;
    expect(m.setBurstMode(b.id, 'mortar', 'normal')).toBe(false);
    m.state.gold = 6000000;
    expect(m.gearUp(b.id)).toBe(true);
    expect(b.upgradeEnd! - m.clock).toBe(14 * 86400000);
    m.tick(b.upgradeEnd!);
    m.beginEdit(); m.selected = b.id;
    m.saveLayout(0);
    expect(m.setBurstMode(b.id, 'mortar', 'normal')).toBe(true);
    expect(m.setBurstMode(b.id, 'mortar', 'normal')).toBe(false);
    expect(validateSave(m.state)).toBe(true);
    expect(new GameModel(structuredClone(m.state), m.clock).buildings.find(v => v.id === b.id)).toMatchObject({ geared: true, mortarMode: 'normal' });
    m.undo(); expect(b.mortarMode).toBe('burst');
    m.redo(); expect(b.mortarMode).toBe('normal');
    m.loadLayout(0); expect(b.mortarMode).toBe('burst');
    delete m.state.layouts![0].slots.find(slot => slot.id === b.id)!.mortarMode;
    m.setBurstMode(b.id, 'mortar', 'normal'); m.loadLayout(0); expect(b.mortarMode).toBe('normal');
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
