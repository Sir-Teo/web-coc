import { expect, it } from 'vitest';
import { GameModel, makeBuilding } from '../src/game/model';
import { replayBattle, type ReplayData } from '../src/game/replay';
import { wizardTowerVillage } from './fixtures/wizard-tower-battle';

it('keeps the Home Village wall and building footprint while turrets fall and Teslas reveal', () => {
  const state = wizardTowerVillage();
  state.buildings.push(makeBuilding(7, 'wall', 10, 10), makeBuilding(8, 'tesla', 13, 10));
  state.nextId = 9;
  const m = new GameModel(state);
  m.startBattle(0, true);
  const battle = m.battle!;
  const setup = (m as unknown as { recording: ReplayData }).recording.initial;
  const wall = battle.buildings.find((b) => b.id === 7)!;
  const tower = battle.buildings.find((b) => b.id === 6)!;
  expect(battle.fixedHomeDeployment).toBe(true);
  expect(m.deployBlocked(8.75, 10.5)).toBe(false);
  expect(m.deployBlocked(9.25, 10.5)).toBe(true);
  expect(m.deployBlocked(10.5, 10.5)).toBe(true);
  expect(m.deployBlocked(16.75, 19)).toBe(false);
  expect(m.deployBlocked(17.25, 19)).toBe(true);
  wall.hp = tower.hp = 0;
  expect(m.deployBlocked(10.5, 10.5)).toBe(true);
  expect(m.deployBlocked(19, 19)).toBe(true);
  expect(m.deployBlocked(13.5, 10.5)).toBe(false);
  battle.revealedTeslas = { 8: 1 };
  expect(m.deployBlocked(13.5, 10.5)).toBe(false);

  // A recorded release on a wall, or on a tile opened by destruction, must still play back.
  m.battle = replayBattle(setup, 307);
  expect(m.deployBlocked(10.5, 10.5)).toBe(false);
  expect(m.deployBlocked(16.75, 19)).toBe(true);
  m.battle.buildings.find((b) => b.id === 6)!.hp = 0;
  expect(m.deployBlocked(19, 19)).toBe(false);
});
