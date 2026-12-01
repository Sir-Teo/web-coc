import { expect, it } from 'vitest';
import { emptyArmy, emptySpells, type ArmyPreset } from '../src/game/army';
import { decodeArmy, encodeArmy } from '../src/game/army-share';
import { GameModel, makeBuilding } from '../src/game/model';
import { validateSave } from '../src/game/save';
import { chooseRecipeHeroPart } from '../src/game/recipe-heroes';

function village() {
  const m = new GameModel();
  m.state.obstacles = [];
  m.state.buildings = [
    makeBuilding(1, 'townhall', 20, 20, 14), makeBuilding(2, 'herohall', 4, 4, 7),
    makeBuilding(3, 'builder', 30, 30), makeBuilding(4, 'blacksmith', 8, 4, 6),
    makeBuilding(5, 'camp', 12, 12, 5), makeBuilding(6, 'pethouse', 16, 4, 4),
  ];
  m.state.nextId = 10;
  m.state.king = { level: 10 };
  m.state.heroes = { queen: { level: 5 }, warden: { level: 4 } };
  m.state.pets = { levels: { lassi: 1, unicorn: 1 }, assigned: { queen: 'unicorn' } };
  m.state.army = { ...emptyArmy(), swordsman: 5 };
  return m;
}

it('edits the draft hero order, moves a pet and swaps equipment without changing the live village', () => {
  const m = village();
  m.saveArmyPreset(0);
  const saved = m.state.armyPresets![0]!;
  const draft = structuredClone(saved);
  const active = structuredClone(m.heroSetups());
  expect(chooseRecipeHeroPart(m, draft, { slot: 0, field: 'hero' }, 'queen')).toBe(true);
  expect(draft.heroes!.map(h => h.kind)).toEqual(['queen', 'king', 'warden']);
  expect(chooseRecipeHeroPart(m, draft, { slot: 1, field: 'pet' }, 'unicorn')).toBe(true);
  expect(draft.heroes![0].pet).toBeUndefined();
  expect(chooseRecipeHeroPart(m, draft, { slot: 1, field: 'gear1' }, 'rage-vial')).toBe(true);
  expect(draft.heroes![1].items).toEqual(['rage-vial', 'barbarian-puppet']);
  expect(chooseRecipeHeroPart(m, draft, { slot: 0, field: 'gear1' }, 'rage-vial')).toBe(false);
  expect(chooseRecipeHeroPart(m, draft, { slot: 1, field: 'pet' }, 'phoenix')).toBe(false);
  expect(chooseRecipeHeroPart(m, draft, { slot: 3, field: 'hero' }, 'duke')).toBe(false);
  expect(chooseRecipeHeroPart(m, draft, { slot: 2, field: 'hero' }, 'none')).toBe(true);
  expect(m.replaceArmyPreset(0, saved, draft)).toBe(true);
  expect(m.heroSetups()).toEqual(active);
  m.loadArmyPreset(0);
  expect(m.heroSetups().map(h => [h.kind, h.pet?.kind, h.items.map(i => i.slug)])).toEqual([
    ['queen', undefined, active.find(h => h.kind === 'queen')!.items.map(i => i.slug)],
    ['king', 'unicorn', ['rage-vial', 'barbarian-puppet']],
  ]);
  expect(validateSave(m.state)).toBe(true);
  expect(decodeArmy(m.armyShareCode()!)?.heroes).toEqual(draft.heroes);
});

it('preserves empty hero and equipment selections across use, reload and sharing', () => {
  const m = village();
  const preset: ArmyPreset = { name: 'Solo', army: { ...m.state.army }, spells: emptySpells() };
  chooseRecipeHeroPart(m, preset, { slot: 0, field: 'hero' }, 'king');
  chooseRecipeHeroPart(m, preset, { slot: 0, field: 'gear1' }, 'none');
  chooseRecipeHeroPart(m, preset, { slot: 0, field: 'gear1' }, 'none');
  const code = encodeArmy(preset)!;
  expect(m.useSharedArmy(code)).toBe(true);
  expect(m.heroSetups().map(h => [h.kind, h.items])).toEqual([['king', []]]);
  expect(chooseRecipeHeroPart(m, preset, { slot: 0, field: 'hero' }, 'none')).toBe(true);
  expect(m.useSharedArmy(encodeArmy(preset)!)).toBe(true);
  expect(m.heroSetups()).toEqual([]);
  m.saveArmyPreset(1);
  expect(m.state.armyPresets![1]).toMatchObject({ heroes: [], exactHeroLineup: true });
  expect(validateSave(m.state)).toBe(true);
  const restored = new GameModel(structuredClone(m.state));
  expect(restored.heroSetups()).toEqual([]);
  const old = village();
  expect(old.useSharedArmy(encodeArmy({ name: 'Legacy', army: preset.army, spells: preset.spells })!)).toBe(true);
  expect(old.heroLineup).toEqual(['king', 'queen', 'warden']);
});
