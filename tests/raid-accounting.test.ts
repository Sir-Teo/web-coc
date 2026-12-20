import { expect, it } from 'vitest';
import { GameModel, makeBuilding } from '../src/game/model';
import { emptyArmy, emptySpells } from '../src/game/army';
import { parseSaveFile, saveFileText, validateSave } from '../src/game/save';
import { deployedHousingSpace } from '../src/game/builder-hut';
import { eagleArtilleryDeployedHousing } from '../src/game/eagle-artillery-stats';
import { isolatedSetup, liveBattle } from './fixtures/late-eagle-scattershot-battle';
import { prepareReviveTargeting } from './fixtures/revive-targeting';

it.each([true, false])(
  'Recall cannot create individual reserves from a deployed squad (practice %s)',
  (practice) => {
    const m = new GameModel();
    m.state.army = emptyArmy();
    m.state.spells = { ...emptySpells(), recall: 1 };
    m.state.obstacles = [];
    m.state.buildings = [
      makeBuilding(1, 'townhall', 20, 20, 19),
      makeBuilding(2, 'squadbarracks', 26, 20, 12),
      makeBuilding(3, 'camp', 20, 26, 12),
      makeBuilding(4, 'builder', 32, 30),
    ];
    m.state.nextId = 5;
    expect(m.trainSquad('barchersquad')).toBe(true);
    m.startBattle(0, practice);
    m.selectSquad('barchersquad');
    expect(m.deploy(3, 3)).toBe(true);
    m.activeSpell = 'recall';
    expect(m.castSpell(4, 4)).toBe(true);
    for (let n = 0; n < 50; n++) m.step(0.05);
    expect(m.battle!.remaining).toMatchObject({ swordsman: 0, archer: 0 });
    expect(validateSave(m.settledState())).toBe(true);
    m.finishBattle();
    const record = m.state.raidLog![0];
    expect(record.deployed).toMatchObject({ swordsman: 0, archer: 0, barchersquad: 1 });
    expect(validateSave(m.state)).toBe(true);
    expect(parseSaveFile(saveFileText(m.state).text)?.raidLog).toEqual(m.state.raidLog);

    const damaged = structuredClone(m.state);
    const raid = damaged.raidLog![0];
    raid.deployed.swordsman = raid.deployed.archer = -15;
    raid.levels!.swordsman = raid.levels!.archer = 1;
    expect(validateSave(damaged)).toBe(false);
    expect(parseSaveFile(JSON.stringify(damaged))?.raidLog).toEqual(m.state.raidLog);
    raid.deployed.archer = -16;
    expect(parseSaveFile(JSON.stringify(damaged))).toBeNull();
  },
);

it.each([337, 338])('settles a pending Revive according to recording version %i', (version) => {
  const { model, battle } = prepareReviveTargeting(new GameModel(), 1, 2, version);
  expect(model.deploy(5, 10)).toBe(true);
  while (battle.elapsed < 14.29 && !battle.finished) model.step(0.05);
  expect(model.castReviveOnHero('queen')).toBe(true);
  for (let n = 0; n < 32; n++) model.step(0.05);
  expect(battle.finished).toBe(version === 337);
  expect(battle.units.some((u) => u.hero === 'queen' && u.hp > 0)).toBe(version === 338);
});

it('counts squad housing for the Eagle and Builder Hut', () => {
  const m = liveBattle(
    isolatedSetup(65, makeBuilding(500, 'eagleartillery', 20, 20), {
      giantwizardsquad: 8,
    }),
  );
  m.selectSquad('giantwizardsquad');
  for (let i = 0; i < 8; i++) expect(m.deploy(35, 22)).toBe(true);
  expect(eagleArtilleryDeployedHousing(m.battle!)).toBe(200);
  expect(deployedHousingSpace(m.battle!)).toBe(200);
});

it('counts deployed native heroes for the Builder Hut', () => {
  const setup = isolatedSetup(65, makeBuilding(500, 'builder', 20, 20, 8), { giant: 1 });
  setup.heroes = [{ kind: 'king', level: 100, items: [] }];
  const m = liveBattle(setup);
  expect(deployedHousingSpace(m.battle!)).toBe(0);
  expect(m.deployNativeHero('king', 16, 22)).toBe(true);
  expect(deployedHousingSpace(m.battle!)).toBe(25);
});

it('releases replay seeking snapshots when returning to the village', () => {
  const m = new GameModel();
  m.startBattle(0, true);
  m.activeTroop = 'swordsman';
  expect(m.deploy(3, 3)).toBe(true);
  for (let i = 0; i < 10; i++) m.step(0.05);
  m.finishBattle();
  expect(m.openReplay(m.state.raidLog![0].replay!)).toBe(true);
  m.step(0.05);
  expect(m['replayKeyframes'].length).toBeGreaterThan(0);
  m.returnHome();
  expect(m['replayKeyframes']).toHaveLength(0);
});
