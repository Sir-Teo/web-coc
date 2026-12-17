import { expect, it } from 'vitest';
import { GameModel, makeBuilding } from '../src/game/model';
import { decodeSharedArmy } from '../src/game/army-share';
import { ARMY_RECIPES } from '../src/game/army-recipes';
import { validateSave } from '../src/game/save';
import { castlePlanView } from '../src/ui/recipe-castle';
import { recipeCargo } from '../src/ui/practice-cargo-view';
import { CASTLE_LEVELS } from '../src/game/castle-art';
import codes from './fixtures/native-army-codes.json' with { type: 'json' };
import army from '../reference/hud/army-19.json' with { type: 'json' };

it('keeps every APK reinforcement list through Cookbook, shared links, and village reload', () => {
  expect(army.castlePlans.codes).toBe(ARMY_RECIPES.length);
  for (const recipe of ARMY_RECIPES) {
    const m = new GameModel();
    m.townhall!.level = recipe.townHall[0];
    expect(m.saveArmyRecipe(recipe.id)).toBe(true);
    const preset = m.state.armyPresets![0]!;
    expect(preset.castle).toEqual(recipe.castle);
    expect(preset.castle).not.toBe(recipe.castle);
    const local = m.armyShareCode(0)!;
    const shared = decodeSharedArmy(local)!;
    expect(shared.preset.castle).toEqual(recipe.castle);
    expect(shared.notes.join()).toContain('Clan Castle');
    expect(m.saveSharedArmy(local)).toBe(true);
    expect(m.saveSharedArmy(codes[recipe.id as keyof typeof codes])).toBe(true);
    expect(m.state.armyPresets!.map((p) => p?.castle)).toEqual([
      recipe.castle,
      recipe.castle,
      recipe.castle,
    ]);
    expect(validateSave(JSON.parse(JSON.stringify(m.state))), recipe.id).toBe(true);
    const before = structuredClone(m.state);
    expect(m.saveSharedArmy(local)).toBe(false);
    expect(m.saveSharedArmy('u1x0s1000x1', 0)).toBe(false);
    expect(m.saveSharedArmy('bad', 0)).toBe(false);
    expect(m.state).toEqual(before);
  }
});

it('tracks all three capacities separately and gates practice without trimming or donating', () => {
  expect(CASTLE_LEVELS.map((c) => [c.housing, c.spellHousing, c.siegeHousing])).toEqual(
    army.castlePlans.capacities.slice(0, CASTLE_LEVELS.length),
  );
  const m = new GameModel();
  m.state.buildings = [
    makeBuilding(1, 'townhall', 24, 18, 10),
    makeBuilding(2, 'clancastle', 36, 32, 6),
    makeBuilding(3, 'darkbarracks', 16, 22, 4),
    makeBuilding(4, 'barracks', 8, 22, 10),
  ];
  m.state.nextId = 5;
  m.saveArmyRecipe('EV_TH10_ClasheramaMassMiners');
  m.saveArmyRecipe('EV_TH10_HotHogSummer');
  expect(recipeCargo(m, 0).reason).toContain('Prepare a Siege Machine');
  m.state.army.wallwrecker = 1;
  const plan = m.state.armyPresets![0]!.castle;
  expect(castlePlanView(m, plan).description).toBe('Troops 35/35 · Spells 1/1 · Siege 1/1');
  const before = structuredClone(m.state);
  expect(recipeCargo(m, 0)).toEqual({
    reason: '',
    troops: [{ kind: 'hogrider', count: 7, level: 1 }],
  });
  expect(recipeCargo(m, 1).troops).toEqual([]);
  expect(recipeCargo(m, 1).reason).toContain('regular troops');
  expect(m.state).toEqual(before);
  m.clanCastle!.level = 5;
  expect(recipeCargo(m, 0).troops).toEqual([]);
  expect(recipeCargo(m, 0).reason).toContain('exceed');
  m.clanCastle!.level = 6;
  m.state.buildings.find((b) => b.kind === 'darkbarracks')!.level = 1;
  expect(recipeCargo(m, 0).troops).toEqual([]);
  expect(recipeCargo(m, 0).reason).toContain('Hog Rider');
  m.clanCastle!.constructing = true;
  expect(recipeCargo(m, 0).reason).toContain('completed Clan Castle');
});

it('uses separate hero frames and a fourth housing badge from the supplied export', () => {
  const { plain, paired } = army.recipe.heroes;
  expect(plain.gear1.x).toBe(plain.gear2.x);
  expect(paired.gear1.y).toBe(paired.gear2.y);
  expect(paired.pet.y).toBeGreaterThan(paired.gear1.y);
  expect(army.assets['recipe-hero'].source.clip).toBe(plain.hero.id);
  expect(army.assets.castle.source.frame).toBe(3);
  expect(army.recipe.slots.cc_capacity.x).toBeGreaterThan(army.recipe.slots.siege_capacity.x);
});

it('releases the saved Castle troop group once in practice and records it without changing home troops', () => {
  const m = new GameModel();
  m.state.buildings = [
    makeBuilding(1, 'townhall', 24, 18, 10),
    makeBuilding(2, 'clancastle', 36, 32, 6),
    makeBuilding(3, 'cannon', 34, 18, 1),
    makeBuilding(4, 'darkbarracks', 16, 22, 4),
  ];
  m.state.nextId = 5;
  m.state.army.battleblimp = 1;
  expect(m.saveArmyRecipe('EV_TH10_ClasheramaMassMiners')).toBe(true);
  const before = structuredClone(m.state.army);
  const cargo = recipeCargo(m, 0);
  expect(cargo.reason).toBe('');
  m.startBattle(0, true, 'valley-v1', undefined, cargo.troops);
  const battle = m.battle!;
  m.activeTroop = 'battleblimp';
  expect(m.deploy(13, 20)).toBe(true);
  m.step(0.05);
  expect(m.endSiege()).toBe(true);
  expect(m.endSiege()).toBe(false);
  for (let i = 0; i < 20; i++) m.step(0.05);
  expect(battle.siegeCargo?.released).toBe(true);
  expect(battle.units.filter((u) => u.kind === 'hogrider')).toHaveLength(7);
  expect(battle.remaining.wallwrecker).toBe(0);
  expect(battle.remaining.hogrider).toBe(0);
  m.finishBattle();
  expect(m.state.army).toEqual(before);
  expect(m.state.raidLog![0].practiceCargo?.troops).toEqual(cargo.troops);
  expect(m.state.raidLog![0].replay?.initial.siegeCargo?.troops).toEqual(cargo.troops);
});
