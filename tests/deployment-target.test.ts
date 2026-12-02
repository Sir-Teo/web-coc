import { expect, it } from 'vitest';
import { deploymentTargetFrame, deploymentTargets } from '../src/game/deployment-target';
import { GameModel, makeBuilding } from '../src/game/model';
import { druidBattle } from './fixtures/attacking-druid';
import { deploymentLifecycleBattle } from './fixtures/deployment-lifecycle';
import { nativeDirectBattle } from './fixtures/native-direct-attacks';

it('highlights the first Wizard’s actual target after a legal drop and expires before his first hit', () => {
  const m = new GameModel();
  m.state.army.wizard = 3;
  m.startCampaign(0);
  m.activeTroop = 'wizard';
  const b = m.battle!;
  const cannon = b.buildings.find(v => v.npc === 'tutorial-cannon')!;
  expect(m.deploy(cannon.x + 1.5, cannon.y + 1.5)).toBe(false);
  expect(deploymentTargets(b)).toEqual([]);
  expect(m.deploy(24.5, 28.05)).toBe(true);
  expect(deploymentTargets(b)).toEqual([]);
  m.step(.05);
  expect(b.units[0].target).toBe(cannon.id);
  expect(deploymentTargets(b)).toEqual([{ kind: 'building', id: cannon.id, at: .05 }]);
  for (let i = 0; i < 18; i++) m.step(.05);
  expect(deploymentTargets(b)).toEqual([]);
  expect(cannon.hp).toBe(cannon.maxHp);
  for (let i = 0; i < 500 && cannon.hp > 0; i++) m.step(.05);
  expect(cannon.hp).toBe(0);
  m.step(.05);
  expect(deploymentTargets(b)).toEqual([]);
});

it('shows two targets for one drop location and refreshes an existing crosshair for the next Archer', () => {
  const r = nativeDirectBattle('goblin', 1, undefined, 11.4, 'storage', {}, { layout: [
    makeBuilding(1, 'townhall', 36, 36, 1), makeBuilding(2, 'cannon', 13, 10, 1),
    makeBuilding(3, 'goldstorage', 20, 10, 1),
  ] });
  r.model.activeTroop = 'archer';
  expect(r.model.deploy(11.4, 11.5)).toBe(true);
  r.step();
  expect(deploymentTargets(r.battle)).toEqual([
    { kind: 'building', id: 3, at: .05 }, { kind: 'building', id: 2, at: .05 },
  ]);
  r.until(.3);
  expect(r.model.deploy(11.4, 11.5)).toBe(true);
  r.step();
  expect(deploymentTargets(r.battle)).toEqual([
    { kind: 'building', id: 3, at: .05 }, { kind: 'building', id: 2, at: r.battle.elapsed },
  ]);
});

it('follows the identified defender or healing recipient across separate ID spaces', () => {
  const attackers = nativeDirectBattle('archer', 8, undefined, 11.4, 'garrison');
  attackers.step();
  const target = attackers.unit.defenderTarget;
  expect(target).toBeDefined();
  expect(deploymentTargets(attackers.battle)).toContainEqual({
    kind: 'defender', id: target, at: attackers.battle.elapsed,
  });
  const healer = druidBattle();
  healer.step();
  expect(deploymentTargets(healer.battle)).toContainEqual({
    kind: 'ally', id: healer.target.id, at: healer.battle.elapsed,
  });
});

it('keeps automatically released Siege Barracks troops out of deployment feedback', () => {
  const r = deploymentLifecycleBattle('siegebarracks', 1);
  while (!r.children().some(u => u.kind === 'wizard')) {
    r.step();
    expect(deploymentTargets(r.battle)).toEqual([]);
  }
});

it('restores the crosshair at its recorded age on rewind, including a pending first tick', () => {
  const r = nativeDirectBattle('archer');
  for (let i = 0; i < 22; i++) r.step();
  r.model.finishBattle();
  const data = r.model.state.raidLog![0].replay!;
  r.model.returnHome();
  expect(deploymentTargets(r.model.battle)).toEqual([]);
  const replay = new GameModel();
  expect(replay.openReplay(data)).toBe(true);
  function at(time: number) {
    replay.seekReplay(time);
    while (replay.replay!.seeking) replay.step(.05);
    return deploymentTargets(replay.battle);
  }
  expect(at(1)).toEqual([]);
  const marker = { kind: 'building', id: 2, at: .05 };
  expect(at(.25)).toEqual([marker]);
  expect(at(0)).toEqual([]);
  expect(at(.05)).toEqual([marker]);
  expect(at(1)).toEqual([]);
});

it('samples the original 60 fps strip and holds the authored appearance pose for reduced motion', () => {
  expect([0, 1 / 60, 19 / 60, 29 / 60, 49 / 60, 50 / 60].map(age => deploymentTargetFrame(age, false)))
    .toEqual([0, 1, 19, 29, 49, undefined]);
  expect([0, .4, .8, 1].map(age => deploymentTargetFrame(age, true))).toEqual([19, 19, 19, undefined]);
});
