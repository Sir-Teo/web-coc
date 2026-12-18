import { expect, it, vi } from 'vitest';
import { GameModel, guidedVillage } from '../src/game/model';
import { validateSave } from '../src/game/save';
import { changeChiefName, nameText, reviewName } from '../src/game/chief-name';
import { villageCoach } from '../src/ui/village-coach';
import { deploySpots } from './fixtures/late-defense-battle';

const start = Date.UTC(2026, 11, 18);
function reload(m: GameModel) {
  const save = JSON.parse(JSON.stringify(m.state));
  expect(validateSave(save), 'mission ' + m.state.openingStep).toBe(true);
  return new GameModel(save, m.clock);
}

function fight(m: GameModel, index: number, kind: 'wizard' | 'swordsman') {
  m.startCampaign(index);
  const battle = m.battle!;
  m.activeTroop = kind;
  const town = battle.buildings.find(b => b.kind === 'townhall')!;
  const [spot] = deploySpots(m, town.x, town.y, 1);
  while (battle.remaining[kind]) expect(m.deploy(spot.x, spot.y)).toBe(true);
  for (let i = 0; i < 4000 && !battle.finished; i++) m.step(0.05);
  expect(battle.result?.stars, 'stage ' + index).toBeGreaterThan(0);
  m.returnHome();
}

it('finishes all 12 missions from the starting grant through two real battles and a level 2 Hall', () => {
  let m = new GameModel(guidedVillage(start), start);
  const check = (number: number) => {
    m = reload(m);
    expect(m.state.openingStep).toBe(number);
    expect(villageCoach(m, null, 'All')?.number).toBe(number);
  };
  function build(kind: 'cannon'|'builder'|'collector'|'elixirstorage'|'goldstorage'|'barracks', x: number, y: number) {
    expect(villageCoach(m, null, 'All')?.action).toBe('build:' + kind);
    m.beginBuild(kind);
    expect(m.place(x, y), kind).toBe(true);
    const deadline = m.state.buildings.at(-1)!.upgradeEnd;
    if (deadline) {
      const before = m.state.openingStep;
      m.tick(deadline - 1);
      check(before!);
      m.tick(deadline);
    }
  }
  check(1);
  expect(m.townhallLevel).toBe(1);
  expect(m.armySize).toBe(0);
  expect(m.builders).toBe(1);
  build('cannon', 12, 14);
  check(2);
  expect(m.watchGoblinRaid()).toBe(true);
  m.returnHome();
  check(3);
  fight(m, 0, 'wizard');
  check(4);
  build('builder', 21, 19);
  expect(m.builders).toBe(2);
  expect(m.state.gems).toBe(250);
  check(5);
  build('collector', 17, 4);
  check(6);
  const elixir = m.state.elixir;
  build('elixirstorage', 15, 10);
  check(7);
  expect(m.state.elixir).toBe(elixir + 1500);
  const gold = m.state.gold;
  build('goldstorage', 9, 14);
  check(8);
  expect(m.state.gold).toBe(gold + 1500);
  build('barracks', 4, 15);
  check(9);
  for (let i = 0; i < 19; i++) m.train('swordsman');
  check(9);
  m.train('swordsman');
  check(10);
  fight(m, 1, 'swordsman');
  check(11);
  const review = reviewName(m)!;
  const balance = m.state.elixir;
  expect(changeChiefName(m, review, 'Rook', nameText.CONFIRM_WORD)).toBe(true);
  check(12);
  expect(m.chiefName).toBe('Rook');
  expect(m.state.elixir).toBe(Math.min(balance + 400, m.resourceCap('elixir')));
  expect(m.state.openingCredit).toEqual({ elixir: 400 });
  expect(m.state.chief).toBeUndefined();
  expect(reviewName(m)).toBeUndefined();
  const wallet = m.state.gold;
  m.upgrade(m.townhall!.id);
  expect(m.state.gold).toBe(wallet - 1000);
  m.tick(m.clock + 10000);
  m = reload(m);
  expect(m.state.gold).toBe(wallet - 100);
  expect(m.state.elixir).toBe(balance + 400);
  expect(m.state.openingCredit).toBeUndefined();
  expect(m.townhallLevel).toBe(2);
  expect(m.state.tutorial).toBe(true);
  expect(m.state.openingStep).toBeUndefined();
  expect(m.showBuilderHint).toBe(true);
  const dismissed = reload(m);
  dismissed.acknowledgeBuilderHint();
  expect(reload(dismissed).showBuilderHint).toBe(false);
  expect(dismissed.state.starterHint).toBe('launcher');
  dismissed.acknowledgeStarterHint('rewards');
  expect(dismissed.state.starterHint).toBe('launcher');
  dismissed.acknowledgeStarterHint('launcher');
  expect(reload(dismissed).state.starterHint).toBe('rewards');
  dismissed.acknowledgeStarterHint('rewards');
  expect(reload(dismissed).state.starterHint).toBeUndefined();
  expect(validateSave({ ...m.state, starterHint: 'claim' })).toBe(false);
  m.townhall!.level = 3;
  m.changed();
  expect(m.showBuilderHint).toBe(false);
  expect(m.state.builderHint).toBe(true);
  m.townhall!.level = 4;
  m.changed();
  expect(m.state.builderHint).toBeUndefined();
  m.townhall!.level = 7;
  m.changed();
  expect(m.state.starterHint).toBeUndefined();
  expect(villageCoach(m, null, 'All')).toBeUndefined();
});

it('offers real Barracks after a failed Wizard raid and never mints a second bundle', () => {
  const m = new GameModel(guidedVillage(start), start);
  m.beginBuild('cannon');
  expect(m.place(12, 14)).toBe(true);
  m.tick(start + 5000);
  expect(m.watchGoblinRaid()).toBe(true);
  m.returnHome();
  m.startCampaign(0);
  m.activeTroop = 'wizard';
  for (let i = 0; i < 3; i++) expect(m.deploy(1, 1)).toBe(true);
  m.finishBattle();
  m.returnHome();
  const resumed = reload(m);
  expect(resumed.state.army.wizard).toBe(0);
  expect(resumed.retrain()).toBe(false);
  expect(villageCoach(resumed, null, 'All')?.action).toBe('build:barracks');
  resumed.beginBuild('barracks');
  expect(resumed.place(4, 15)).toBe(true);
  resumed.tick(resumed.clock + 10000);
  expect(villageCoach(resumed, 'army', 'All')?.target).toContain('train:');
  resumed.train('swordsman', 5);
  expect(resumed.armyReady).toBe(true);
  expect(resumed.watchGoblinRaid()).toBe(false);
  expect(resumed.state.openingStep).toBe(3);
});

it('rejects invalid mission indices and balances at the save boundary', () => {
  const s = new GameModel(guidedVillage(start), start).state;
  for (const openingStep of [0, -1, 1.5, 13, '4'])
    expect(validateSave({ ...s, openingStep })).toBe(false);
  for (const openingCredit of [{}, [], { gems: 20 }, { gold: -1 }, { elixir: 1901 }, { gold: 2.5 }])
    expect(validateSave({ ...s, openingCredit })).toBe(false);
});

it('keeps a moved building when the player skips before buying the Cannon', () => {
  const m = new GameModel(guidedVillage(start), start);
  const mine = m.state.buildings.find(b => b.kind === 'goldmine')!;
  expect(m.canPlace('goldmine', 12, 14)).toBe(true);
  mine.x = 12;
  mine.y = 14;
  m.skipTutorial();
  const next = reload(m);
  expect(next.townhallLevel).toBe(1);
  expect(next.state.buildings.find(b => b.kind === 'goldmine')).toMatchObject({ x: 12, y: 14 });
  expect(next.state.tutorial).toBe(true);
});

it('resumes the optional Cannon quote and leaves the free path open without gems', () => {
  const m = new GameModel(guidedVillage(start), start);
  m.state.gems = 0;
  m.beginBuild('cannon');
  expect(m.place(12, 14)).toBe(true);
  const resumed = reload(m);
  const cannon = resumed.state.buildings.find(b => b.kind === 'cannon')!;
  expect(villageCoach(resumed, null, 'All')).toMatchObject({
    speedup: 1, action: 'coach-speedup:' + cannon.id, target: '.coach-speedup',
  });
  expect(villageCoach(resumed, 'shop', 'All')?.action).toBe('');
  resumed.tick(cannon.upgradeEnd!);
  expect(resumed.state.gems).toBe(0);
  const capacity = vi.spyOn(resumed, 'capacity', 'get');
  expect(villageCoach(resumed, null, 'All')).toMatchObject({ number: 2, watch: true });
  expect(capacity).toHaveBeenCalledOnce();
  expect(resumed.watchGoblinRaid()).toBe(true);
  resumed.returnHome();
  capacity.mockClear();
  expect(villageCoach(resumed, null, 'All')?.attack).toBe(0);
  expect(villageCoach(resumed, 'army', 'All')?.attack).toBeUndefined();
  expect(capacity).not.toHaveBeenCalled();
  expect(resumed.battle).toBeFalsy();
  expect(resumed.state.army.wizard).toBe(3);
});
