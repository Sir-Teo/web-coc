import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import catalog from '../reference/magic-items/catalog.json' with { type: 'json' };
import { GameModel, makeBuilding } from '../src/game/model';
import { emptyArmy, emptySpells } from '../src/game/army';
import { maxTroopLevel } from '../src/game/data';
import { MAGIC_ITEMS, advanceBoost, wallRings, type Boost } from '../src/game/magic-items';
import { validateSave } from '../src/game/save';
import { produceCollector } from '../src/game/collector-production';

const HOUR = 3_600_000;

function village(townhall = 10) {
  const m = new GameModel();
  m.state.obstacles = [];
  m.state.buildings = [
    makeBuilding(1, 'townhall', 20, 20, townhall),
    makeBuilding(2, 'builder', 30, 30),
    makeBuilding(3, 'builder', 34, 30),
    makeBuilding(4, 'goldstorage', 10, 10, 10),
    makeBuilding(5, 'elixirstorage', 14, 10, 10),
    makeBuilding(6, 'cannon', 14, 16, 5),
    makeBuilding(7, 'laboratory', 10, 26, 8),
    makeBuilding(8, 'goldmine', 26, 10, 10),
    makeBuilding(9, 'wall', 2, 2, 11),
    makeBuilding(10, 'barracks', 26, 16, 10),
  ];
  m.state.nextId = 11;
  m.state.gold = m.state.elixir = 1000;
  m.state.dark = 0;
  m.state.gems = 0;
  m.state.army = emptyArmy();
  m.state.spells = emptySpells();
  m.state.magicItems = {};
  m.tick(m.clock);
  return m;
}
const save = (m: GameModel) => validateSave(JSON.parse(JSON.stringify(m.state)));

describe('magic items', () => {
  it('reads the client Home Village items with the wiki limits and sell prices', () => {
    const rows = Object.fromEntries(catalog.items.map((i) => [i.name, [i.max, i.gemValue]]));
    expect(rows).toEqual({
      'Book of Fighting': [1, 50],
      'Book of Building': [1, 50],
      'Book of Spells': [1, 50],
      'Book of Heroes': [1, 50],
      'Book of Everything': [1, 50],
      'Power Potion': [5, 10],
      'Resource Potion': [5, 10],
      'Rune of Gold': [1, 50],
      'Rune of Elixir': [1, 50],
      'Rune of Dark Elixir': [1, 50],
      'Wall Ring': [25, 5],
      'Builder Potion': [5, 10],
      'Hammer of Fighting': [1, 100],
      'Hammer of Building': [1, 100],
      'Hammer of Spells': [1, 100],
      'Hammer of Heroes': [1, 100],
      'Shovel of Obstacles': [5, 50],
      'Hero Potion': [5, 10],
      'Research Potion': [5, 10],
      'Super Potion': [5, 10],
      'Pet Potion': [5, 10],
    });
    expect(MAGIC_ITEMS['builder-potion'].effect).toEqual({
      boost: 'builders',
      multiplier: 10,
      seconds: 3600,
    });
    expect(MAGIC_ITEMS['research-potion'].description).toBe(
      'Boost Laboratory research to 24x its regular speed in Home Village for 1h. The Lab Assistant will not be affected.',
    );
    for (const item of catalog.items) {
      const png = readFileSync(`public/${item.icon.path}`);
      expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([
        item.icon.width,
        item.icon.height,
      ]);
    }
  });

  it('keeps what fits, sells the rest for gems and cashes items in', () => {
    const m = village();
    expect(m.addMagicItem('book-of-heroes', 2)).toBe(1);
    expect(m.magicItemCount('book-of-heroes')).toBe(1);
    expect(m.state.gems).toBe(50);
    expect(m.addMagicItem('wall-ring', 30)).toBe(5);
    expect(m.state.gems).toBe(75);
    expect(m.sellMagicItem('wall-ring')).toBe(true);
    expect([m.magicItemCount('wall-ring'), m.state.gems]).toEqual([24, 80]);
    expect(save(m)).toBe(true);
  });

  it('fills storages with a Rune, but not full ones or ones the village lacks', () => {
    // Below Town Hall 7 nothing stores Dark Elixir.
    const m = village(6);
    m.addMagicItem('rune-of-gold');
    m.addMagicItem('rune-of-dark-elixir');
    const cap = m.resourceCap('gold');
    expect(m.resourceCap('dark')).toBe(0);
    expect(m.useRune('rune-of-dark-elixir')).toBe(false);
    expect(m.useRune('rune-of-gold')).toBe(true);
    expect(m.state.gold).toBe(cap);
    m.addMagicItem('rune-of-gold');
    expect(m.useRune('rune-of-gold')).toBe(false);
    expect(m.magicItemCount('rune-of-gold')).toBe(1);
  });

  it('finishes running upgrades with the matching Book, Everything only standing in', () => {
    const m = village();
    m.state.gold = m.state.elixir = 10_000_000;
    m.upgrade(6);
    m.research('archer');
    const cannon = m.state.buildings.find((b) => b.id === 6)!;
    expect(m.booksFor({ building: 6 })).toEqual([]);
    m.addMagicItem('book-of-everything');
    m.addMagicItem('book-of-building');
    m.addMagicItem('book-of-spells');
    // Two books could finish the Cannon: the Book of Building goes first.
    expect(m.booksFor({ building: 6 })).toEqual(['book-of-building']);
    expect(m.useBook('book-of-everything', { building: 6 })).toBe(false);
    expect(m.useBook('book-of-building', { building: 6 })).toBe(true);
    expect([cannon.level, cannon.upgradeEnd]).toEqual([6, undefined]);
    // Troop research: the Book of Spells cannot, so Everything stands in.
    expect(m.booksFor({ research: true })).toEqual(['book-of-everything']);
    expect(m.useBook('book-of-spells', { research: true })).toBe(false);
    expect(m.useBook('book-of-everything', { research: true })).toBe(true);
    expect(m.troopLevel('archer')).toBe(2);
    expect(m.state.research).toBeUndefined();
    expect(m.magicItemCount('book-of-spells')).toBe(1);
  });

  it('upgrades instantly and free with a Hammer, keeping every other rule', () => {
    const m = village();
    m.addMagicItem('hammer-of-building');
    m.addMagicItem('hammer-of-fighting');
    const before = [m.state.gold, m.state.elixir, m.state.dark];
    // Walls take rings, never hammers.
    expect(m.useHammer('hammer-of-building', { building: 9 })).toBe(false);
    // Both builders busy: the Hammer waits, unspent.
    for (const id of [4, 5]) {
      const b = m.state.buildings.find((v) => v.id === id)!;
      b.upgradeStart = m.clock;
      b.upgradeEnd = m.clock + HOUR;
    }
    expect(m.useHammer('hammer-of-building', { building: 6 })).toBe(false);
    expect(m.magicItemCount('hammer-of-building')).toBe(1);
    m.state.buildings.find((v) => v.id === 4)!.upgradeEnd = undefined;
    expect(m.useHammer('hammer-of-building', { building: 6 })).toBe(true);
    expect(m.state.buildings.find((v) => v.id === 6)).toMatchObject({ level: 6 });
    expect(m.state.buildings.find((v) => v.id === 6)!.upgradeEnd).toBeUndefined();
    expect([m.state.gold, m.state.elixir, m.state.dark]).toEqual(before);
    expect(m.magicItemCount('hammer-of-building')).toBe(0);
    // A troop while the lab researches another, but not the troop under research.
    m.state.research = { kind: 'giant', end: m.clock + HOUR };
    expect(m.useHammer('hammer-of-fighting', { research: 'giant' })).toBe(false);
    expect(m.useHammer('hammer-of-spells', { research: 'archer' })).toBe(false);
    expect(m.useHammer('hammer-of-fighting', { research: 'archer' })).toBe(true);
    expect(m.troopLevel('archer')).toBe(2);
    expect(m.state.research?.kind).toBe('giant');
    expect([m.state.gold, m.state.elixir, m.state.dark]).toEqual(before);
    expect(save(m)).toBe(true);
  });

  it('takes one Wall Ring per million of a wall level’s cost and refuses insufficient rings', () => {
    expect([1000, 1_000_000, 1_500_000, 2_000_000, 7_000_000].map(wallRings)).toEqual([
      1, 1, 2, 2, 7,
    ]);
    const m = village(12);
    const wall = m.state.buildings.find((b) => b.kind === 'wall')!;
    // Level 11 to 12 costs 1,000,000: one ring.
    expect(m.wallRingsFor(wall.id)).toBe(1);
    m.addMagicItem('wall-ring', 2);
    expect(m.useWallRing(wall.id)).toBe(true);
    expect([wall.level, m.magicItemCount('wall-ring'), m.state.gold]).toEqual([12, 1, 1000]);
    // Level 12 to 13 costs 1,500,000: two rings, and one is not enough.
    expect(m.wallRingsFor(wall.id)).toBe(2);
    expect(m.useWallRing(wall.id)).toBe(false);
    expect(wall.level).toBe(12);
  });

  it('uses a Wall Ring while every builder is occupied, leaving resource upgrades blocked', () => {
    const m = village(12);
    const wall = m.state.buildings.find((b) => b.kind === 'wall')!;
    for (const b of m.state.buildings.filter((b) => b.kind === 'cannon' || b.kind === 'goldmine')) {
      b.upgradeStart = m.clock;
      b.upgradeEnd = m.clock + HOUR;
    }
    m.addMagicItem('wall-ring', 1);
    expect(m.busy).toBe(m.builders);
    expect(m.wallUpgradeQuote([wall.id], 'gold').issue).toContain('free builder');
    expect(m.wallUpgradeQuote([wall.id], 'elixir').issue).toContain('free builder');
    const before = { gold: m.state.gold, elixir: m.state.elixir, dark: m.state.dark, busy: m.busy };
    expect(m.useWallRing(wall.id)).toBe(true);
    expect(wall.level).toBe(12);
    expect(wall.hp).toBe(wall.maxHp);
    expect(m.magicItemCount('wall-ring')).toBe(0);
    expect({
      gold: m.state.gold,
      elixir: m.state.elixir,
      dark: m.state.dark,
      busy: m.busy,
    }).toEqual(before);
    expect(wall.upgradeEnd).toBeUndefined();
    expect(save(m)).toBe(true);
  });

  it('publishes a Wall Ring upgrade only after spending the ring with resources unchanged', () => {
    const m = village(12);
    const wall = m.state.buildings.find((b) => b.kind === 'wall')!;
    m.addMagicItem('wall-ring', 1);
    const observations: unknown[] = [];
    m.onChange = () =>
      observations.push({
        level: wall.level,
        rings: m.magicItemCount('wall-ring'),
        gold: m.state.gold,
        elixir: m.state.elixir,
        dark: m.state.dark,
      });
    expect(m.useWallRing(wall.id)).toBe(true);
    expect(observations.length).toBeGreaterThan(0);
    for (const observed of observations)
      expect(observed).toEqual({ level: 12, rings: 0, gold: 1000, elixir: 1000, dark: 0 });
  });

  it.each(['maximum', 'constructing'] as const)('keeps Wall Rings for a %s wall', (state) => {
    const m = village(12);
    const wall = m.state.buildings.find((b) => b.kind === 'wall')!;
    if (state === 'maximum') wall.level = m.maxLevel('wall');
    else {
      wall.constructing = true;
      wall.upgradeStart = m.clock;
      wall.upgradeEnd = m.clock + HOUR;
    }
    m.addMagicItem('wall-ring', 10);
    const before = structuredClone(wall);
    expect(m.useWallRing(wall.id)).toBe(false);
    expect(wall).toEqual(before);
    expect(m.magicItemCount('wall-ring')).toBe(10);
    expect([m.state.gold, m.state.elixir, m.state.dark]).toEqual([1000, 1000, 0]);
  });

  it('notifies Hammer observers only after the item is spent and the building is finished', () => {
    const m = village();
    m.addMagicItem('hammer-of-building', 1);
    const building = m.state.buildings.find((b) => b.id === 6)!;
    const observations: unknown[] = [];
    m.onChange = () =>
      observations.push({
        resources: [m.state.gold, m.state.elixir, m.state.dark],
        items: m.magicItemCount('hammer-of-building'),
        level: building.level,
        upgrading: building.upgradeEnd !== undefined,
      });
    expect(m.useHammer('hammer-of-building', { building: building.id })).toBe(true);
    expect(observations.length).toBeGreaterThan(0);
    for (const observed of observations)
      expect(observed).toEqual({
        resources: [1000, 1000, 0],
        items: 0,
        level: 6,
        upgrading: false,
      });
  });

  it.each(['king', 'queen', 'warden'] as const)(
    'notifies %s Hammer observers with the finished hero and real balances',
    (hero) => {
      const m = village(hero === 'warden' ? 11 : 10);
      m.state.buildings.push(makeBuilding(11, 'herohall', 38, 38, hero === 'warden' ? 5 : 4));
      m.state.nextId = 12;
      if (hero === 'king') m.state.king = { level: 1 };
      else m.state.heroes = { [hero]: { level: 1 } };
      m.addMagicItem('hammer-of-heroes', 1);
      const observations: unknown[] = [];
      m.onChange = () =>
        observations.push({
          resources: [m.state.gold, m.state.elixir, m.state.dark],
          items: m.magicItemCount('hammer-of-heroes'),
          level: m.heroProgress(hero)!.level,
          upgrading: m.heroProgress(hero)!.upgradeEnd !== undefined,
        });
      expect(m.useHammer('hammer-of-heroes', { hero })).toBe(true);
      expect(observations.length).toBeGreaterThan(0);
      for (const observed of observations)
        expect(observed).toEqual({
          resources: [1000, 1000, 0],
          items: 0,
          level: 2,
          upgrading: false,
        });
    },
  );

  it('notifies Super Potion observers after spending the item without exposing temporary resources', () => {
    const m = village(11);
    m.state.troopLevels = { ...m.state.troopLevels, swordsman: maxTroopLevel('swordsman') };
    m.addMagicItem('super-potion', 1);
    const observations: unknown[] = [];
    m.onChange = () =>
      observations.push({
        resources: [m.state.gold, m.state.elixir, m.state.dark],
        items: m.magicItemCount('super-potion'),
        boosted: (m.state.superBoosts?.superbarbarian ?? 0) > m.clock,
      });
    expect(m.useSuperPotion('superbarbarian')).toBe(true);
    expect(observations.length).toBeGreaterThan(0);
    for (const observed of observations)
      expect(observed).toEqual({
        resources: [1000, 1000, 0],
        items: 0,
        boosted: true,
      });
  });

  it.each(['success', 'refusal'] as const)(
    'restores normal payment and change notifications after Hammer %s',
    (result) => {
      const m = village();
      const cannon = m.state.buildings.find((b) => b.id === 6)!;
      m.addMagicItem('hammer-of-building', 1);
      const reservations = m.state.buildings.filter(
        (b) => b.kind === 'goldstorage' || b.kind === 'elixirstorage',
      );
      if (result === 'refusal')
        for (const b of reservations) {
          b.upgradeStart = m.clock;
          b.upgradeEnd = m.clock + HOUR;
        }
      let changes = 0;
      m.onChange = () => {
        changes++;
      };
      expect(m.useHammer('hammer-of-building', { building: cannon.id })).toBe(result === 'success');
      expect(m.magicItemCount('hammer-of-building')).toBe(result === 'success' ? 0 : 1);
      if (result === 'refusal') {
        expect(changes).toBe(0);
        for (const b of reservations) {
          delete b.upgradeStart;
          delete b.upgradeEnd;
        }
      }
      m.state.gold = 2_000_000;
      const cost = m.upgradeCost(cannon),
        before = changes;
      m.upgrade(cannon.id);
      expect(m.state.gold).toBe(2_000_000 - cost);
      expect(cannon.upgradeEnd).toBeGreaterThan(m.clock);
      expect(changes).toBeGreaterThan(before);
    },
  );

  it('keeps Builder Potion progress across reload and leaves Laboratory research alone', () => {
    const m = village();
    m.state.gold = m.state.elixir = 10_000_000;
    const start = m.clock;
    const cannon = m.state.buildings.find((b) => b.id === 6)!;
    const mine = m.state.buildings.find((b) => b.id === 8)!;
    m.state.buildings.push(
      makeBuilding(11, 'builder', 30, 34),
      makeBuilding(12, 'herohall', 14, 26, 2),
    );
    m.state.nextId = 13;
    m.upgrade(cannon.id);
    cannon.upgradeEnd = start + 20 * HOUR;
    mine.level = 1;
    mine.constructing = true;
    mine.upgradeStart = start;
    mine.upgradeEnd = start + 5 * HOUR;
    m.state.king = { level: 1, upgradeStart: start, upgradeEnd: start + 15 * HOUR };
    const research = { kind: 'archer' as const, end: start + 15 * HOUR };
    m.state.research = { ...research };
    m.addMagicItem('builder-potion', 2);
    expect(m.usePotion('builder-potion')).toBe(true);

    m.tick(start + HOUR / 4);
    expect(save(m)).toBe(true);
    const restored = new GameModel(structuredClone(m.state), start + HOUR / 2);
    expect(restored.boostLeft('builders')).toBe(1800);
    expect(restored.state.buildings.find((b) => b.id === mine.id)?.constructing).toBe(false);
    expect(restored.state.king?.upgradeEnd).toBe(start + 10.5 * HOUR);
    expect(restored.state.research).toEqual(research);

    restored.tick(start + 2 * HOUR);
    expect(restored.state.buildings.find((b) => b.id === cannon.id)?.upgradeEnd).toBe(
      start + 11 * HOUR,
    );
    expect(restored.state.king?.upgradeEnd).toBe(start + 6 * HOUR);
    expect(restored.state.research).toEqual(research);
    expect(restored.state.boosts?.builders).toBeUndefined();
    expect(restored.magicItemCount('builder-potion')).toBe(1);
    expect(save(restored)).toBe(true);
  });

  it('extends a running potion instead of stacking it', () => {
    const m = village();
    m.addMagicItem('research-potion', 2);
    m.usePotion('research-potion');
    m.usePotion('research-potion');
    expect(m.boostLeft('laboratory')).toBe(7200);
    // Research at 24×: a 48-hour research done in two hours.
    m.state.research = { kind: 'archer', end: m.clock + 48 * HOUR };
    m.tick(m.clock + 2 * HOUR);
    expect(m.state.research).toBeUndefined();
    expect(m.troopLevel('archer')).toBe(2);
  });

  it('doubles collector production for the day a Resource Potion runs', () => {
    const plain = village(),
      boosted = village();
    boosted.addMagicItem('resource-potion');
    boosted.usePotion('resource-potion');
    const mine = (m: GameModel) => m.state.buildings.find((b) => b.id === 8)!;
    plain.tick(plain.clock + HOUR / 4);
    boosted.tick(boosted.clock + HOUR / 4);
    expect(mine(boosted).stored).toBeCloseTo(mine(plain).stored * 2, 3);
  });

  it('keeps an upgraded collector unboosted through reload while other collectors stay boosted', () => {
    const m = village(3);
    m.state.buildings = m.state.buildings.filter((b) => b.id !== 8);
    m.state.buildings.push(
      makeBuilding(8, 'goldmine', 26, 10),
      makeBuilding(11, 'goldmine', 30, 10),
    );
    m.state.nextId = 12;
    m.state.gold = m.state.elixir = 10000;
    m.addMagicItem('resource-potion');
    m.usePotion('resource-potion');
    m.upgrade(8);
    const end = m.state.buildings.find((b) => b.id === 8)!.upgradeEnd!;
    expect(end).toBeLessThan(m.state.boosts!.resources!.end);
    expect(save(m)).toBe(true);
    const restored = new GameModel(structuredClone(m.state));
    restored.tick(end);
    const mine = restored.state.buildings.find((b) => b.id === 8)!;
    const other = restored.state.buildings.find((b) => b.id === 11)!;
    expect(mine.level).toBe(2);
    expect(mine.stored).toBe(0);
    other.stored = 0;
    restored.tick(end + 600_000);
    expect(mine.stored).toBeCloseTo(produceCollector('goldmine', 2, 0, 600));
    expect(other.stored).toBeCloseTo(produceCollector('goldmine', 1, 0, 1200));
  });

  it('moves a timer no further than the moment its work is done', () => {
    const boost: Boost = { start: 0, end: HOUR, applied: 0 };
    const t = {
      end: 5 * HOUR,
      move(ms: number) {
        t.end -= ms;
      },
    };
    expect(advanceBoost(boost, 10, [t], 2 * HOUR)).toBe(true);
    expect(t.end).toBe(HOUR / 2);
    expect(boost.applied).toBe(HOUR);
    expect(advanceBoost(boost, 10, [t], 3 * HOUR)).toBe(false);
  });

  it('fields troops, spells, heroes and pets at the Town Hall maximum under the potions', () => {
    const m = village();
    m.state.buildings.push(
      makeBuilding(11, 'herohall', 4, 30, 2),
      makeBuilding(12, 'spellfactory', 30, 4, 5),
    );
    m.state.king = { level: 5 };
    m.state.army.archer = 10;
    m.state.dark = 0;
    m.addMagicItem('hero-potion');
    m.addMagicItem('power-potion');
    const archerCap = m.townHallTroopLevel('archer');
    const kingCap = m.townHallHeroLevel('king');
    expect(archerCap).toBeGreaterThan(1);
    expect(kingCap).toBeGreaterThan(5);
    expect(m.townHallSpellLevel('lightning')).toBeGreaterThan(1);
    expect(m.usePotion('power-potion')).toBe(true);
    expect(m.usePotion('hero-potion')).toBe(true);
    // Home levels stay; only battles see the boost, and the battle keeps it for replays.
    expect(m.troopLevel('archer')).toBe(1);
    expect(m.armyLevel('archer')).toBe(archerCap);
    m.startLadder();
    expect(m.battle!.troopLevels!.archer).toBe(archerCap);
    expect(m.battle!.spellLevels!.lightning).toBe(m.townHallSpellLevel('lightning'));
    expect(m.battle!.nativeHeroes?.find((h) => h.kind === 'king')?.level).toBe(kingCap);
  });

  it('keeps a Hero Potion when there is no hero to boost', () => {
    const m = village();
    m.addMagicItem('hero-potion');
    expect(m.usePotion('hero-potion')).toBe(false);
    expect(m.magicItemCount('hero-potion')).toBe(1);
  });

  it('makes an obstacle movable for good with a Shovel', () => {
    const m = village();
    m.state.obstacles = [
      { id: 50, kind: 'pine-tree', x: 40, y: 40 },
      { id: 51, kind: 'small-stone-1', x: 44, y: 40 },
    ];
    m.state.obstacleGrowth!.nextId = 52;
    expect(m.moveObstacle(50)).toBe(false);
    expect(m.shovelObstacle(50)).toBe(false);
    m.addMagicItem('shovel-of-obstacles');
    expect(m.shovelObstacle(50)).toBe(true);
    expect(m.magicItemCount('shovel-of-obstacles')).toBe(0);
    expect(m.moveObstacle(50)).toBe(true);
    // Not onto the stone, a building or past the map; the outer edge is fine.
    expect(m.placeObstacle(43, 40)).toBe(false);
    expect(m.placeObstacle(20, 20)).toBe(false);
    expect(m.placeObstacle(47, 0)).toBe(false);
    expect(m.placeObstacle(0, 46)).toBe(true);
    expect(m.obstacles[0]).toMatchObject({ x: 0, y: 46, movable: true });
    expect(m.selectedObstacle?.id).toBe(50);
    // Still movable afterwards, and still removable.
    expect(m.moveObstacle(50)).toBe(true);
    m.cancel();
    expect(m.movingObstacle).toBeNull();
    expect(save(m)).toBe(true);
  });

  it('rejects malformed items and boosts in saves', () => {
    const m = village();
    m.state.boosts = { builders: { start: 10, end: 5, applied: 10 } };
    expect(save(m)).toBe(false);
    m.state.boosts = { sauna: { start: 1, end: 5, applied: 1 } } as never;
    expect(save(m)).toBe(false);
    m.state.boosts = {};
    m.state.magicItems = { 'training-potion': 1 };
    expect(save(m)).toBe(false);
  });
});

describe('Mighty Morsel', () => {
  const snack = 'mighty-morsel';
  function ready() {
    const m = village(14);
    m.state.buildings.push(
      makeBuilding(m.state.nextId++, 'herohall', 4, 30, 8),
      makeBuilding(m.state.nextId++, 'blacksmith', 9, 30, 3),
      makeBuilding(m.state.nextId++, 'pethouse', 14, 30, 1),
    );
    m.state.king = { level: 5 };
    m.state.pets = { levels: { lassi: 1 }, assigned: { king: 'lassi' } };
    m.addMagicItem(snack, 3);
    return m;
  }
  it('boosts only battle setups, skips scouting and practice, and records boosted replays', () => {
    const m = ready(),
      home = m.heroSetups();
    expect(m.useMorsel()).toBe(true);
    expect(m.useMorsel()).toBe(false);
    expect(m.magicItemCount(snack)).toBe(2);
    const boosted = m.heroSetups()[0];
    expect(boosted.level).toBe(m.townHallHeroLevel('king'));
    expect(boosted.pet!.level).toBe(m.townHallPetLevel('lassi'));
    expect(boosted.items[0].level).toBeGreaterThan(home[0].items[0].level);
    expect(m.journeyPoints).toBe(5);
    m.startBattle(0, true);
    for (let i = 0; i < 630; i++) m.step(0.05);
    m.finishBattle();
    m.returnHome();
    m.startLadder();
    expect(m.nextLadderMatch()).toBe(true);
    m.suspendBattle();
    expect(m.morselBattles).toBe(3);
    for (let left = 2; left >= 0; left--) {
      m.startLadder();
      for (let i = 0; i < 630; i++) m.step(0.05);
      expect(m.battle!.started).toBe(true);
      expect(m.settledState().morsels!.battles).toBe(left);
      expect(m.morselBattles).toBe(left + 1);
      m.finishBattle();
      m.finishBattle();
      m.returnHome();
      expect(m.morselBattles).toBe(left);
    }
    expect(m.heroSetups()).toEqual(home);
    expect(m.startReplay(m.state.raidLog![0].id)).toBe(true);
    expect(m.battle!.nativeHeroes![0].items).toEqual(boosted.items);
    m.returnHome();
    expect(m.morselBattles).toBe(0);
    expect(save(m)).toBe(true);
  });

  it('auto-activates only due snacks offline and honors the battle snapshot', () => {
    const m = ready();
    const due = m.clock + 24 * HOUR;
    m.tick(due - 1);
    m.addMagicItem(snack);
    expect(m.morselBattles).toBe(0);
    expect(save(m)).toBe(true);
    m.startLadder();
    m.tick(due);
    for (let i = 0; i < 630; i++) m.step(0.05);
    m.finishBattle();
    m.returnHome();
    expect(m.morselBattles).toBe(9);
    expect(m.magicItemCount(snack)).toBe(1);
    const restored = new GameModel(structuredClone(m.state), due + 24 * HOUR);
    expect(restored.morselBattles).toBe(12);
    expect(restored.magicItemCount(snack)).toBe(0);
    expect(save(restored)).toBe(true);
    restored.state.morsels!.autoAt.push(due);
    expect(save(restored)).toBe(false);
  });
});
