import { expect, it } from 'vitest';
import { GameModel } from '../src/game/model';
import { emptyArmy, emptySpells } from '../src/game/army';
import { validateSave } from '../src/game/save';
import { RecipeEditor } from '../src/ui/recipe-editor';

it('edits only the reviewed recipe and keeps saved heroes, undo history and village state separate', () => {
  const m = new GameModel();
  m.saveArmyPreset(0, 'First');
  const source = m.state.armyPresets![0]!;
  source.heroes = [{ kind: 'king', items: [] }];
  const before = structuredClone(m.state);
  const edited = new RecipeEditor(0, source, false, 'Changed');
  edited.adjust('archer', -1);
  expect(edited.commit(m)).toBe(true);
  const saved = m.state.armyPresets![0]!;
  expect(saved.name).toBe('Changed');
  expect(saved.army.archer).toBe(source.army.archer - 1);
  expect(saved.heroes).toEqual(source.heroes);
  expect(m.state).toEqual({ ...before, armyPresets: [saved, null, null] });
  edited.adjust('archer', 1);
  expect(edited.commit(m)).toBe(false);
  expect(saved.army.archer).toBe(source.army.archer - 1);
  expect(m.deleteArmyPreset(0, source)).toBe(false);
  expect(m.undoSlot('preset', 0)).toBe(true);
  expect(m.state).toEqual(before);
  expect(validateSave(m.state)).toBe(true);
});

it('rejects stale, empty, locked or invalid compositions without writing a slot', () => {
  const m = new GameModel();
  const before = structuredClone(m.state);
  const valid = { ...emptyArmy(), swordsman: 2 };
  for (const army of [
    emptyArmy(),
    { ...valid, giant: 1 },
    ...[-1, NaN, 1.5, Infinity, m.capacity + 1].map((swordsman) => ({ ...valid, swordsman })),
  ]) {
    expect(m.saveEditedArmyPreset(0, null, 'Draft', army, emptySpells())).toBe(false);
  }
  expect(m.saveEditedArmyPreset(3, null, 'Draft', valid, emptySpells())).toBe(false);
  expect(m.saveEditedArmyPreset(0, null, 'Draft', valid, { ...emptySpells(), lightning: -1 })).toBe(
    false,
  );
  expect(m.state).toEqual(before);
  const create = new RecipeEditor(0, null, false, 'Draft');
  create.adjust('swordsman', 1);
  m.saveArmyPreset(0, 'Replacement');
  expect(create.commit(m)).toBe(false);
  expect(m.state.armyPresets![0]!.name).toBe('Replacement');
});

it('normalizes short legacy lists and refuses to delete a moved or replaced recipe', () => {
  const m = new GameModel();
  const first = m.currentArmyComposition('First');
  m.state.armyPresets = [first];
  const review = new RecipeEditor(0, first, true, 'First');
  expect(m.moveArmyPreset(0, 2)).toBe(true);
  expect(review.commit(m)).toBe(false);
  expect(m.state.armyPresets).toEqual([null, null, first]);
  expect(m.deleteArmyPreset(2, first)).toBe(true);
  expect(m.state.armyPresets).toEqual([null, null, null]);
  expect(m.undoSlot('preset', 2)).toBe(true);
  expect(m.state.armyPresets).toEqual([null, null, first]);
  const second = m.state.armyPresets![2]!;
  expect(m.deleteArmyPreset(2, second)).toBe(true);
  m.saveArmyPreset(2, 'New recipe');
  expect(m.undoSlot('preset', 2)).toBe(false);
  expect(validateSave(m.state)).toBe(true);
});
