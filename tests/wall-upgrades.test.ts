import { describe, it, expect, vi } from 'vitest';
import { GameModel, makeBuilding } from '../src/game/model';
import { wallRow, matchingWalls } from '../src/game/wall-selection';
import { validateSave } from '../src/game/save';

function village() {
  const m = new GameModel();
  m.townhall!.level = 8;
  m.state.gold = m.state.elixir = 200000;
  return m;
}

describe('wall selection and instant upgrades', () => {
  it('selects straight contiguous rows across mixed levels without following corners or gaps', () => {
    const walls = [
      makeBuilding(1, 'wall', 4, 4, 2),
      makeBuilding(2, 'wall', 5, 4, 3),
      makeBuilding(3, 'wall', 6, 4, 5),
      makeBuilding(4, 'wall', 6, 5),
      makeBuilding(5, 'wall', 8, 4),
      makeBuilding(6, 'cannon', 3, 4),
    ];
    expect(wallRow(walls, 2, 'x').map((b) => b.id)).toEqual([1, 2, 3]);
    expect(wallRow(walls, 3, 'y').map((b) => b.id)).toEqual([3, 4]);
    expect(wallRow(walls, 6, 'x')).toEqual([]);
    expect(wallRow(walls, 99, 'x')).toEqual([]);
  });

  it('chooses matching walls by distance and stable ID, with the anchor retained first', () => {
    const walls = [
      makeBuilding(7, 'wall', 4, 4, 2),
      makeBuilding(3, 'wall', 3, 4, 2),
      makeBuilding(2, 'wall', 5, 4, 2),
      makeBuilding(4, 'wall', 6, 4, 3),
    ];
    expect(matchingWalls(walls, 7).map((b) => b.id)).toEqual([7, 2, 3]);
    expect(matchingWalls([...walls].reverse(), 7)).toEqual(matchingWalls(walls, 7));
    walls[1].constructing = true;
    expect(matchingWalls(walls, 7).map((b) => b.id)).toEqual([7, 2]);
  });

  it('adds and removes 1 or 10 walls, respects the available budget and clears stale selections', () => {
    const m = village();
    const anchor = m.state.buildings.find((b) => b.kind === 'wall')!;
    m.selected = anchor.id;
    expect(m.adjustWallSelection(10)).toBe(true);
    expect(m.selectedWalls).toHaveLength(11);
    expect(m.selectedWalls).toContain(anchor);
    expect(m.adjustWallSelection(-10)).toBe(true);
    expect(m.adjustWallSelection(-1)).toBe(false);
    expect(m.adjustWallSelection(1)).toBe(true);
    expect(m.adjustWallSelection(2)).toBe(false);
    m.selected = m.townhall!.id;
    m.selected = anchor.id;
    expect(m.selectedWalls.map((b) => b.id)).toEqual([anchor.id]);
    m.beginEdit();
    expect(m.selectedWalls).toEqual([]);
  });

  it('uses storage capacity for selection and only offers shortfalls that fit', () => {
    const m = village();
    const anchor = m.state.buildings.find((b) => b.kind === 'wall')!;
    m.selected = anchor.id;
    const cost = m.upgradeCost(anchor);
    vi.spyOn(m, 'resourceCap').mockImplementation((kind) => cost * (kind === 'gold' ? 2 : 10));
    m.state.gold = 0;
    expect(m.adjustWallSelection(1)).toBe(true);
    expect(m.adjustWallSelection(1)).toBe(false);
    const ids = m.selectedWalls.map((wall) => wall.id);
    expect(m.wallUpgradeQuote(ids, 'gold')).toMatchObject({ cost: cost * 2, short: true });

    m.addMagicItem('wall-ring', 3);
    expect(m.adjustWallSelection(1)).toBe(true);
    expect(m.adjustWallSelection(1)).toBe(false);
    const group = m.selectedWalls.map((wall) => wall.id);
    expect(m.wallUpgradeQuote(group, 'gold')).toMatchObject({
      cost: cost * 3,
      short: false,
      issue: 'This upgrade exceeds your gold storage capacity.',
    });
    expect(m.upgradeWalls(group, 'gold')).toBe(false);
    expect(m.shortfallOffer).toBeNull();
  });

  it('selects and upgrades multiple walls with Wall Rings and busy builders', () => {
    const m = village();
    const walls = m.state.buildings.filter((b) => b.kind === 'wall');
    const anchor = walls[0];
    m.selected = anchor.id;
    m.state.gold = m.state.elixir = 0;
    for (const cannon of m.state.buildings.filter((b) => b.kind === 'cannon'))
      cannon.upgradeEnd = m.clock + 3600000;
    m.addMagicItem('wall-ring', 2);
    expect(m.adjustWallSelection(1)).toBe(true);
    const ids = m.selectedWalls.map((wall) => wall.id);
    expect(m.busy).toBe(m.builders);
    expect(m.useWallRings([...ids, ids[0]])).toBe(false);
    expect(m.useWallRings([...ids, m.townhall!.id])).toBe(false);
    expect(m.useWallRings([...ids, walls.find((b) => !ids.includes(b.id))!.id])).toBe(false);
    expect(m.magicItemCount('wall-ring')).toBe(2);
    expect(m.useWallRings(ids)).toBe(true);
    expect(m.selectedWalls.map((wall) => wall.level)).toEqual([3, 3]);
    expect(m.magicItemCount('wall-ring')).toBe(0);
    expect(m.state.gold + m.state.elixir).toBe(0);
  });

  it('charges a whole mixed row once, upgrades eligible pieces, and persists without a timer', () => {
    const m = village();
    const walls = m.state.buildings.filter((b) => b.kind === 'wall').slice(0, 3);
    walls[0].level = 5;
    walls[1].level = 6;
    walls[2].level = 8;
    m.selected = walls[0].id;
    const ids = walls.map((b) => b.id);
    const quote = m.wallUpgradeQuote(ids, 'elixir');
    expect(quote.walls).toHaveLength(2);
    expect(quote.skipped).toBe(1);
    const funds = m.state.elixir,
      gold = m.state.gold,
      busy = m.busy;
    const effects: unknown[] = [];
    m.onEffect = (fx) => effects.push(fx);
    expect(m.upgradeWalls(ids, 'elixir')).toBe(true);
    expect(m.state.elixir).toBe(funds - quote.cost);
    expect(m.state.gold).toBe(gold);
    expect(walls.map((b) => b.level)).toEqual([6, 7, 8]);
    expect(walls.every((b) => !b.upgradeEnd && !b.upgradeStart && b.hp === b.maxHp)).toBe(true);
    expect(m.busy).toBe(busy);
    expect(effects).toHaveLength(1);
    const restored = new GameModel(structuredClone(m.state));
    expect(restored.state.elixir).toBe(funds - quote.cost);
    expect(restored.state.buildings.filter((b) => ids.includes(b.id)).map((b) => b.level)).toEqual([
      6, 7, 8,
    ]);
    expect(validateSave(restored.state)).toBe(true);
  });

  it('rejects unaffordable, invalid, in-progress and battle-time batches without partial charges', () => {
    const m = village();
    const walls = m.state.buildings.filter((b) => b.kind === 'wall').slice(0, 3);
    const ids = walls.map((b) => b.id);
    m.state.gold = m.upgradeCost(walls[0]);
    let before = structuredClone(m.state);
    expect(m.upgradeWalls(ids, 'gold')).toBe(false);
    expect(m.upgradeWalls([ids[0], ids[0]], 'gold')).toBe(false);
    expect(m.upgradeWalls([ids[0], m.townhall!.id], 'gold')).toBe(false);
    expect(m.upgradeWalls([ids[0], 999999], 'gold')).toBe(false);
    expect(m.upgradeWalls(ids, 'elixir')).toBe(false);
    expect(m.state).toEqual(before);
    walls[0].upgradeStart = m.clock;
    walls[0].upgradeEnd = m.clock + 10000;
    expect(m.upgradeWalls([ids[0]], 'gold')).toBe(false);
    m.startBattle(0);
    before = structuredClone(m.state);
    expect(m.upgradeWalls([ids[1]], 'gold')).toBe(false);
    m.upgrade(ids[1]);
    expect(m.state).toEqual(before);
  });

  it('requires one available builder for resource upgrades and new walls but never reserves it', () => {
    const m = village();
    m.state.obstacles = [];
    const wall = m.state.buildings.find((b) => b.kind === 'wall')!;
    const level = wall.level;
    const reserved = m.state.buildings.filter((b) => b.kind === 'cannon');
    for (const b of reserved) b.upgradeEnd = m.clock + 60000;
    expect(m.busy).toBe(m.builders);
    expect(m.upgradeWalls([wall.id], 'gold')).toBe(false);
    m.beginBuild('wall');
    expect(m.placement).toBeNull();
    m.placement = 'wall';
    expect(m.place(2, 2)).toBe(false);
    delete reserved[0].upgradeEnd;
    m.upgrade(wall.id);
    expect(wall.level).toBe(level + 1);
    expect(wall.upgradeEnd).toBeUndefined();
    expect(m.busy).toBe(1);
    expect(m.place(2, 2)).toBe(true);
    expect(m.place(3, 2)).toBe(true);
    expect(m.busy).toBe(1);
    expect(validateSave(m.state)).toBe(true);
  });

  it('honors Town Hall ceilings and keeps row selection until a new object or mode is selected', () => {
    const m = village();
    const anchor = m.state.buildings.find((b) => b.kind === 'wall' && b.x === 11 && b.y === 19)!;
    m.selected = anchor.id;
    expect(m.selectWallRow()).toBe(true);
    expect(m.selectedWalls.length).toBeGreaterThan(1);
    expect(m.adjustWallSelection(1)).toBe(false);
    const ids = m.selectedWalls.map((b) => b.id);
    expect(m.upgradeWalls(ids, 'gold')).toBe(true);
    expect(m.selectedWalls.map((b) => b.id)).toEqual(ids);
    m.selectSingleWall();
    expect(m.selectedWalls).toHaveLength(1);
    m.townhall!.level = 2;
    expect(m.upgradeWalls([anchor.id], 'gold')).toBe(false);
    m.startBattle(0);
    expect(m.selectedWalls).toEqual([]);
    expect(m.selectWallRow()).toBe(false);
    m.returnHome();
    expect(m.selectedWalls).toEqual([]);
  });
});

it('respects the shared 150-piece limit without partially charging a row or rings', () => {
  const m = village();
  m.townhall!.level = 19;
  m.state.obstacles = [];
  const walls = Array.from({ length: 152 }, (_, i) =>
    makeBuilding(m.state.nextId++, 'wall', 2 + i % 38, 2 + Math.floor(i / 38), i < 149 ? 20 : i === 151 ? 18 : 19),
  );
  m.state.buildings = [...m.state.buildings.filter(b => b.kind === 'townhall' || b.kind === 'builder'), ...walls];
  const ids = walls.slice(149, 151).map(w => w.id);
  m.state.gold = m.state.elixir = 30_000_000;
  m.addMagicItem('wall-ring', 20);
  m.selected = ids[0];
  expect(m.canAdjustWallSelection(1)).toBe(false);
  expect(m.wallUpgradeQuote(ids, 'gold').limitIssue).toContain('Only 1 more wall');
  expect(m.upgradeWalls(ids, 'elixir')).toBe(false);
  expect(m.state.elixir).toBe(30_000_000);
  expect(m.useWallRings(ids)).toBe(false);
  expect(m.magicItemCount('wall-ring')).toBe(20);
  expect(m.wallRingsFor(ids[0])).toBe(10);
  expect(m.useWallRing(ids[0])).toBe(true);
  expect(walls[149]).toMatchObject({ level: 20, hp: 15000, maxHp: 15000 });
  expect(m.wallRingQuote([ids[1]])).toBeNull();
  expect(m.upgradeWalls([ids[1]], 'gold')).toBe(false);
  expect(m.state.gold).toBe(30_000_000);
  expect(m.upgradeIssue(walls[150])?.reason).toContain('150');
  expect(m.upgradeWalls([walls[151].id], 'gold')).toBe(true);
  expect(walls[151].level).toBe(19);
  expect(validateSave(m.state)).toBe(true);
  Object.assign(walls[150], { level: 20, hp: 15000, maxHp: 15000 });
  expect(validateSave(m.state)).toBe(false);
});

it('quotes both currencies in one pricing pass and rechecks the row at purchase', () => {
  const m = village();
  const walls = m.state.buildings.filter((b) => b.kind === 'wall').slice(0, 3);
  walls.forEach((wall, i) => (wall.level = [4, 5, 8][i]));
  const ids = walls.map((b) => b.id);
  m.state.gold = 0;
  const price = vi.spyOn(m, 'upgradeCost');
  const offers = m.wallUpgradeOffers(ids);
  expect(price).toHaveBeenCalledTimes(2);
  expect(offers.gold).toEqual(m.wallUpgradeQuote(ids, 'gold'));
  expect(offers.elixir).toEqual(m.wallUpgradeQuote(ids, 'elixir'));
  expect(offers.gold.issue).toBeTruthy();
  expect(offers.elixir.issue).toBeNull();
  const before = m.state.elixir;
  walls[1].level = 8;
  m.upgradeWalls(ids, 'elixir');
  expect(m.state.elixir).toBe(before - m.upgradeCost(makeBuilding(901, 'wall', 1, 1, 4)));
  expect(walls.map((wall) => wall.level)).toEqual([5, 8, 8]);
});
