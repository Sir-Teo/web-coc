import { describe, expect, it } from 'vitest';
import { GameModel, makeBuilding } from '../src/game/model';
import { upgradeCancellation } from '../src/game/building-job';
import { parseSaveFile, saveFileText, validateSave } from '../src/game/save';
import { FANCY_KINDS } from '../src/game/decorations';

function village() {
  const m = new GameModel();
  m.state.buildings = [
    makeBuilding(1, 'townhall', 20, 20, 18),
    makeBuilding(2, 'builder', 4, 4),
    makeBuilding(3, 'monolith', 30, 30, 5),
    makeBuilding(4, 'craftingstation', 8, 8, 1),
  ];
  m.state.nextId = 100;
  m.state.obstacles = [];
  m.state.gold = m.state.elixir = m.state.dark = 100000000;
  m.state.gems = 50000;
  return m;
}

describe('Sparky Stones', () => {
  it('rewards a completed module and supercharge exactly once, including instant finishes', () => {
    const m = village();
    expect(m.upgradeCraftedModule(4, 'candle', 0)).toBe(true);
    expect(m.state.sparkyStones).toBe(0);
    m.finish(4);
    expect(m.state.sparkyStones).toBe(8);
    expect(m.supercharge(3)).toBe(true);
    m.addMagicItem('book-of-building');
    expect(m.useBook('book-of-building', { building: 3 })).toBe(true);
    m.tick(m.clock + 1);
    expect(m.state.sparkyStones).toBe(18);
    expect(m.state.achievements?.counts).toMatchObject({ mini_level: 1, seasonal_defense: 1 });
  });

  it('cancels without awarding stones and caps a timed completion', () => {
    const m = village();
    const tower = m.state.buildings[2];
    expect(m.supercharge(3)).toBe(true);
    const end = tower.upgradeEnd!;
    expect(m.cancelBuildingUpgrade(upgradeCancellation(m, tower)!)).toBe(true);
    m.tick(end + 1);
    expect(m.state.sparkyStones).toBe(0);
    m.state.sparkyStones = 4998;
    m.state.dark = 300000;
    expect(m.supercharge(3)).toBe(true);
    m.tick(tower.upgradeEnd!);
    expect(m.state.sparkyStones).toBe(5000);
  });

  it('credits recorded completions before offline progress, once per old village', () => {
    const m = village();
    expect(m.supercharge(3)).toBe(true);
    delete m.state.sparkyStones;
    m.state.achievements = { counts: { mini_level: 2, seasonal_defense: 3 }, claimed: {} };
    const end = m.state.buildings[2].upgradeEnd!;
    const restored = new GameModel(structuredClone(m.state), end + 1);
    expect(restored.state.sparkyStones).toBe(54);
    expect(new GameModel(restored.state, end + 2).state.sparkyStones).toBe(54);
  });

  it.each(FANCY_KINDS)(
    'charges for %s only on valid placement, including across reloads',
    (kind) => {
      const m = new GameModel();
      m.state.obstacles = [];
      const gems = m.state.gems;
      m.beginDecoration(kind);
      expect(m.decorationPlacement).toBeNull();
      m.state.sparkyStones = 500;
      m.beginDecoration(kind);
      expect(m.placeDecoration(0, -1)).toBe(false);
      expect(m.state.sparkyStones).toBe(500);
      m.state.sparkyStones = 499;
      expect(m.placeDecoration(0, 0)).toBe(false);
      m.state.sparkyStones = 500;
      expect(m.placeDecoration(0, 0)).toBe(true);
      expect(m.state).toMatchObject({ gems, sparkyStones: 0 });
      expect(m.stashDecoration(m.decorations[0].id)).toBe(true);
      m.state.achievements = { counts: { mini_level: 1 }, claimed: {} };
      const save = parseSaveFile(saveFileText(m.state).text);
      expect(save).toBeTruthy();
      const loaded = new GameModel(save!, m.clock);
      loaded.beginDecoration(kind);
      expect(loaded.placeDecoration(0, 0)).toBe(true);
      expect(loaded.state.sparkyStones).toBe(0);
      loaded.state.sparkyStones = 500;
      loaded.beginDecoration(kind);
      expect(loaded.decorationPlacement).toBeNull();
      expect(loaded.decorationCount(kind)).toBe(1);
    },
  );

  it('accepts older saves and rejects invalid balances', () => {
    const { state } = new GameModel();
    delete state.sparkyStones;
    expect(validateSave(state)).toBe(true);
    for (const sparkyStones of [-1, 0.5, 5001, Infinity])
      expect(validateSave({ ...state, sparkyStones })).toBe(false);
  });
});
