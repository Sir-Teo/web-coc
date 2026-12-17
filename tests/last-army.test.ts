import { expect, it } from 'vitest';
import { GameModel } from '../src/game/model';
import { emptyArmy, emptySpells } from '../src/game/army';
import { developedSave } from './fixtures/developed-village';

function village() {
  const m = new GameModel();
  m.state = developedSave();
  m.state.army = { ...emptyArmy(), archer: 1 };
  m.state.spells = { ...emptySpells(), lightning: 1 };
  m.state.lastArmy = { ...emptyArmy(), swordsman: 1 };
  m.state.lastSpells = { ...emptySpells(), rage: 1 };
  return m;
}

it('normal refill keeps existing units and spells and never offers to replace them', () => {
  const m = village();
  expect(m.lastArmyReplacement()).toBeNull();
  expect(m.retrain('replace')).toBe(false);
  expect(m.retrain()).toBe(true);
  expect(m.state.army).toMatchObject({ archer: 1, swordsman: 1 });
  expect(m.state.spells).toMatchObject({ lightning: 1, rage: 1 });
});

it('restores the reviewed troop and spell counts only on explicit replacement', () => {
  const m = village();
  m.state.lastSpells!.rage = 3;
  const before = structuredClone(m.state);
  const plan = m.lastArmyReplacement();
  expect(plan?.removed.archer).toBe(1);
  expect(plan?.removedSpells.lightning).toBe(1);
  expect(plan?.reason).toContain('Spells need');
  expect(m.retrain()).toBe(false);
  expect(m.state).toEqual(before);
  expect(m.retrain('replace')).toBe(true);
  expect(m.state.army).toEqual(before.lastArmy);
  expect(m.state.spells).toEqual(before.lastSpells);
  expect(m.state.elixir).toBe(before.elixir);
  expect(m.state.gems).toBe(before.gems);
  expect(m.retrain('replace')).toBe(false);
});

it('rejects the entire replacement if it can no longer fit, including missing and empty saves', () => {
  const m = village();
  m.state.lastArmy!.swordsman = m.capacity;
  expect(m.lastArmyReplacement()).not.toBeNull();
  m.state.lastArmy!.swordsman++;
  for (const prior of [m.state.lastArmy, emptyArmy(), undefined]) {
    m.state.lastArmy = prior;
    const before = structuredClone(m.state);
    expect(m.lastArmyReplacement()).toBeNull();
    expect(m.retrain('replace')).toBe(false);
    expect(m.state).toEqual(before);
  }
});
