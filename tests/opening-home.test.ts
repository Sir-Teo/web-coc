import { describe, expect, it } from 'vitest';
import board from '../reference/hud/starting-home.json';
import opening from '../reference/hud/opening-gameplay.json';
import { GameModel } from '../src/game/model';
import { openingHome } from '../src/game/opening-home';
import { validateReplay } from '../src/game/replay';
import { makeReplayFile } from '../src/game/replay-file';
import { validateSave } from '../src/game/save';

const now = 1_750_000_000_000;
function restore(m: GameModel) {
  const saved = JSON.parse(JSON.stringify(m.state));
  expect(validateSave(saved)).toBe(true);
  return new GameModel(saved, m.clock);
}
function placeCannon(m: GameModel) {
  m.state.openingLine = 3;
  expect(m.openingTask).toBe('shop');
  m.beginBuild('cannon');
  expect(m.openingTask).toBe('place');
  const before = m.state.gold;
  expect(m.place(m.townhall!.x, m.townhall!.y)).toBe(false);
  expect(m.state.gold).toBe(before);
  for (let y = 19; y < 40; y++)
    for (let x = 19; x < 40; x++)
      if (m.canPlace('cannon', x, y)) {
        expect(m.place(x, y)).toBe(true);
        return m.state.buildings.find((b) => b.kind === 'cannon')!;
      }
  throw new Error('No clear ground beside the starting village');
}

describe('the fresh Home Village', () => {
  it('keeps the Cannon proposal off the save and spends only on a valid confirmation', () => {
    const m = new GameModel(openingHome(now), now);
    m.state.openingLine = 3;
    m.beginBuild('cannon');
    expect(m.openingPlacementPreview).toEqual({ x: 26, y: 27 });
    const proposed = restore(m);
    expect(proposed.openingTask).toBe('shop');
    expect(proposed.openingPlacementPreview).toBeNull();
    m.moveOpeningPlacementPreview(m.townhall!.x, m.townhall!.y);
    expect(m.place(m.openingPlacementPreview!.x, m.openingPlacementPreview!.y)).toBe(false);
    expect([m.state.gold, m.countOf('cannon'), m.busy]).toEqual([750, 0, 0]);
    m.cancel();
    expect(m.openingPlacementPreview).toBeNull();
    m.beginBuild('cannon');
    expect(m.place(26, 27)).toBe(true);
    expect(m.openingPlacementPreview).toBeNull();
    expect(m.place(26, 27)).toBe(false);
    expect([m.state.gold, m.countOf('cannon'), m.busy]).toEqual([500, 1, 1]);
  });
  it('loads the five original buildings and every starting obstacle into a valid village', () => {
    const m = restore(new GameModel(openingHome(now), now));
    expect(m.state.buildings.map((b) => [b.x, b.y, b.level])).toEqual(
      board.buildings.map((b) => [b.x, b.y, b.lvl + 1]),
    );
    expect(m.obstacles.map((o) => [o.x, o.y])).toEqual(board.obstacles.map((o) => [o.x, o.y]));
    const mine = m.buildings.find(b => b.kind === 'goldmine')!;
    expect(Math.floor(mine.stored)).toBe(579);
    expect(m.state.gold).toBe(750);
    expect(m.armySize).toBe(0);
    expect(m.townhallLevel).toBe(1);
    expect(m.clanCastle).toBeUndefined();
    const ruin = m.state.buildings.find((b) => b.locked)!;
    expect(m.rebuildCastle(ruin.id)).toBe(false);
    m.move(ruin.id);
    expect(m.placement).toBeNull();
    expect(m.watchGoblinRaid()).toBe(false);
  });
  it('allows waiting five seconds or spending one gem on the active Cannon', () => {
    for (const useGem of [false, true]) {
      const m = new GameModel(openingHome(now), now);
      const cannon = placeCannon(m);
      expect(cannon.upgradeEnd! - cannon.upgradeStart!).toBe(5000);
      expect(m.busy).toBe(1);
      if (useGem) {
        expect(m.finishCost(cannon)).toBe(1);
        m.finish(cannon.id);
      } else m.tick(cannon.upgradeEnd! + 1);
      m.finish(cannon.id);
      expect([m.state.gold, m.state.gems, m.busy, m.openingTask]).toEqual([500, useGem ? 249 : 250, 0, 'defend']);
    }
  });
  it('replays the distinct tutorial Goblins and removes the first one struck by the Cannon', () => {
    const m = new GameModel(openingHome(now), now);
    m.state.openingLine = 3;
    m.beginBuild('cannon');
    expect(m.place(26, 27)).toBe(true);
    m.tick(now + 5001);
    const raid = m.goblinRaidRecording()!;
    expect(raid.initial.tutorialGoblins).toBe(true);
    expect(raid.actions.filter(a => a.type === 'troop')).toHaveLength(6);
    expect(validateReplay({ ...raid, version: 304 })).toBe(false);
    const file = makeReplayFile(raid);
    expect(m.openReplay(file.replay)).toBe(true);
    const battle = m.battle!;
    expect(m.troopStats('goblin')).toMatchObject({ hp: 1, speed: 7.5 });
    expect(battle.units[0].maxHp).toBe(1);
    const cannon = battle.buildings.find(building => building.kind === 'cannon')!;
    for (let i = 0; i < 600 && !battle.cannons?.[cannon.id]?.hits.length; i++) m.step(.05);
    const weapon = battle.cannons?.[cannon.id];
    expect(weapon?.hits).toHaveLength(1);
    const target = battle.units.find(unit => unit.id === weapon!.shots[0].targetId);
    expect(target?.hp ?? 0).toBeLessThanOrEqual(0);
    m.returnHome();
    expect(m.troopStats('goblin')).toMatchObject({ hp: 25, speed: 4 });
    expect(m.openReplay({ ...raid, version: 304, initial: { ...raid.initial, tutorialGoblins: undefined } })).toBe(true);
    expect(m.battle!.units[0].maxHp).toBe(25);
  });
  it('resumes construction and defense, grants the Wizards once and starts playable Payback', () => {
    let m = new GameModel(openingHome(now), now);
    const cannon = placeCannon(m);
    m = restore(m);
    expect(m.openingTask).toBe('finish');
    m.tick(cannon.upgradeEnd! + 1);
    expect(m.openingTask).toBe('defend');
    expect(m.watchGoblinRaid()).toBe(true);
    const raid = m.battle!;
    expect(raid.buildings.some((b) => b.kind === 'cannon')).toBe(true);
    expect(raid.buildings.some((b) => b.kind === 'clancastle')).toBe(false);
    m.returnHome();
    expect(m.state.army.wizard).toBe(0);
    expect(m.openingTask).toBe('defend');
    expect(m.watchGoblinRaid()).toBe(true);
    for (let i = 0; i < 3800 && !m.replay?.complete; i++) m.step(0.05);
    expect(m.replay?.complete).toBe(true);
    for (let i = 0; i < 19; i++) m.step(0.05);
    expect(m.openingDefense).toBe(true);
    m.step(0.05);
    expect(m.battle).toBeNull();
    m.returnHome();
    m = restore(m);
    expect(m.state.army.wizard).toBe(opening.wizards);
    expect(m.openingTask).toBe('thanks');
    expect(m.watchGoblinRaid()).toBe(false);
    m.continueOpening();
    expect(m.openingTask).toBe('repair');
    m.continueOpening();
    expect(m.openingTask).toBe('payback');
    m = restore(m);
    m.continueOpening();
    expect(m.battle?.catalog).toBe('goblin-v1');
    expect(m.battle?.index).toBe(0);
    expect(m.battle?.remaining.wizard).toBe(3);
  });
  it('offers the Town Hall 2 shortcut only before the original opening actions', () => {
    const first = new GameModel(openingHome(now), now);
    expect(first.canQuickStart).toBe(true);
    first.skipTutorial();
    expect(restore(first).townhallLevel).toBe(2);
    const played = new GameModel(openingHome(now), now);
    const cannon = placeCannon(played);
    expect(played.canQuickStart).toBe(false);
    played.skipTutorial();
    expect(restore(played).state.buildings).toContainEqual(cannon);
    expect(played.townhallLevel).toBe(1);
  });
  it('can win Payback with one Wizard just outside the Cannon line and keep two at Home', () => {
    const m = new GameModel(openingHome(now), now);
    const built = placeCannon(m);
    m.tick(built.upgradeEnd! + 1);
    m.state.openingMission = 'payback';
    m.state.army.wizard = 3;
    m.continueOpening();
    const battle = m.battle!;
    const cannon = battle.buildings.find(b => b.kind === 'cannon')!;
    const center = cannon.x + 1.5;
    const edge = cannon.y + 4;
    expect(m.deploy(center, edge - 0.05)).toBe(false);
    expect(battle.started).toBe(false);
    expect(m.deploy(center, edge + 0.05)).toBe(true);
    expect(battle.remaining.wizard).toBe(2);
    const wizard = battle.units[0];
    m.step(0.05);
    const ball = battle.projectiles!.find(p => p.sourceId === cannon.id)!;
    expect(ball).toMatchObject({ variant: 1, damage: 1.6, targetId: wizard.id });
    expect(ball.impact - ball.launched).toBeCloseTo((edge + 0.05 - (cannon.y + 1.5)) / 12, 8);
    expect(battle.defenseTargets[cannon.id]).toBe(wizard.id);
    for (let i = 1; i < 5; i++) m.step(0.05);
    expect(wizard.hp).toBe(wizard.maxHp);
    m.step(0.05);
    expect(wizard.hp).toBeCloseTo(wizard.maxHp - 1.6, 8);
    while (battle.elapsed < 1.49) m.step(0.05);
    const fireball = battle.projectiles!.find(p => p.sourceId === wizard.id)!;
    expect(fireball).toMatchObject({ targetId: cannon.id, damage: 75, native: { kind: 'wizard' } });
    expect(fireball.launched).toBeCloseTo(1.5, 8);
    expect(cannon.hp).toBe(250);
    while (battle.elapsed < fireball.impact) m.step(0.05);
    expect(cannon.hp).toBe(175);
    for (let i = 0; i < 1200 && !battle.finished; i++) m.step(0.05);
    expect(battle.result).toMatchObject({ stars: 3, destruction: 100, gold: 500, elixir: 250 });
    m.returnHome();
    const home = restore(m);
    expect(home.state.army.wizard).toBe(2);
    expect(home.state.openingMission).toBe('builderWelcome');
    home.state.openingMission = 'free';
    home.state.tutorial = true;
    expect(restore(home).openingTask).toBe('builderWelcome');
    home.state.stats.trained = 1;
    expect(restore(home).state.openingMission).toBe('free');
    expect([home.state.gold, home.state.elixir]).toEqual([1000, 1000]);
  });
  it('keeps the second Builder free and completes the economy missions once across reloads', () => {
    let m = new GameModel(openingHome(now), now);
    const cannon = placeCannon(m);
    m.tick(cannon.upgradeEnd! + 1);
    m.state.openingMission = 'payback';
    m.state.army.wizard = 3;
    m.continueOpening();
    m.deploy(24.5, 28.05);
    for (let i = 0; i < 1200 && !m.battle!.finished; i++) m.step(.05);
    m.returnHome();
    const gems = m.state.gems;
    for (const [kind, welcome, expectedNext] of [
      ['builder', true, 'collectorWelcome'], ['collector', true, 'elixirWelcome'],
      ['elixirstorage', true, 'goldWelcome'], ['goldstorage', true, 'goldGoblin'],
      ['barracks', false, 'trainWarriors'],
    ] as const) {
      if (welcome) m.continueOpening();
      m = restore(m);
      expect(m.openingShopKind).toBe(kind);
      m.beginBuild(kind);
      const proposed = m.openingPlacementPreview!;
      expect(m.canPlace(kind, proposed.x, proposed.y)).toBe(true);
      expect(m.place(m.townhall!.x, m.townhall!.y)).toBe(false);
      m.cancel();
      expect(m.openingShopKind).toBe(kind);
      m.beginBuild(kind);
      expect(m.place(proposed.x, proposed.y)).toBe(true);
      expect(m.place(proposed.x, proposed.y)).toBe(false);
      const placed = m.state.buildings.at(-1)!;
      if (placed.upgradeEnd) {
        m = restore(m);
        expect(m.openingShopKind).toBeUndefined();
        m.tick(placed.upgradeEnd + 1);
      }
      expect(m.openingTask).toBe(expectedNext);
      if (kind === 'builder') expect([m.builders, m.state.gems]).toEqual([2, gems]);
      if (kind === 'elixirstorage') expect(m.state.elixir).toBeGreaterThan(1500);
      if (kind === 'goldstorage') expect(m.state.gold).toBeGreaterThan(1500);
      const balance = [m.state.gold, m.state.elixir];
      m = restore(m);
      m.tick(m.clock);
      expect([m.state.gold, m.state.elixir]).toEqual(balance);
      if (kind === 'goldstorage') m.continueOpening();
    }
    for (let i = 0; i < opening.trainingGoal; i++) m.train('swordsman');
    expect(m.openingTask).toBe('goblinForest');
    const retry = restore(m);
    const deployForest = (model: GameModel) => {
      model.startCampaign(1);
      for (const kind of ['swordsman', 'wizard'] as const) {
        model.activeTroop = kind;
        for (let count = model.battle!.remaining[kind]; count > 0; count--) expect(model.deploy(22, 27)).toBe(true);
      }
    };
    deployForest(retry);
    retry.finishBattle();
    retry.returnHome();
    expect(restore(retry).openingTask).toBe('trainWarriors');
    deployForest(m);
    for (let i = 0; i < 5000 && !m.battle!.stars; i++) m.step(.05);
    expect(m.battle!.finished).toBe(false);
    expect(m.settledState().openingMission).toBe('nameChief');
    expect(m.state.openingMission).toBe('goblinForest');
    for (let i = 0; i < 5000 && !m.battle!.finished; i++) m.step(.05);
    expect(m.battle!.result?.stars).toBe(3);
    m.returnHome();
    expect(restore(m).openingTask).toBe('nameChief');
    m.state.openingMission = 'free';
    m.state.tutorial = true;
    expect(restore(m).openingTask).toBe('nameChief');
    m.state.openingMission = 'goblinForest';
    expect(restore(m).openingTask).toBeNull();
  });
  it('keeps the name, Hall timer and capped mission rewards once across reloads', () => {
    const saved = openingHome(now);
    saved.openingLine = 3;
    saved.openingMission = 'nameChief';
    let m = new GameModel(saved, now);
    m.state.gold = 1000;
    m.state.elixir = 800;
    expect(m.chooseChiefName('a')).toBe(false);
    expect(m.chooseChiefName('A\nB')).toBe(false);
    expect(m.chooseChiefName('x'.repeat(16))).toBe(false);
    expect(m.chooseChiefName('  E\u0301va  ')).toBe(true);
    expect(m.chooseChiefName('Renamed')).toBe(false);
    expect([m.state.elixir, m.state.chiefName]).toEqual([1000, 'Éva']);
    m = restore(m);
    const hall = m.townhall!;
    m.upgrade(hall.id);
    expect([m.state.gold, m.busy, m.openingTask]).toEqual([0, 1, null]);
    expect(hall.upgradeEnd! - hall.upgradeStart!).toBe(10000);
    m = restore(m);
    m.upgrade(hall.id);
    m.tick(hall.upgradeEnd! + 1);
    expect([m.townhallLevel, m.busy, m.state.gold, m.openingTask]).toEqual([2, 0, 900, 'hallComplete']);
    m = restore(m);
    m.continueOpening();
    expect(m.openingTask).toBe('builderAdvice');
    m = restore(m);
    m.finishBuilderGuide();
    m.finishBuilderGuide();
    expect([restore(m).state.gold, m.openingTask, m.state.tutorial]).toEqual([900, null, true]);
  });
  it('can retry Payback after surrendering the entire gifted army', () => {
    const saved = openingHome(now);
    saved.openingLine = 3;
    saved.openingMission = 'payback';
    saved.army.wizard = 3;
    let m = new GameModel(saved, now);
    m.continueOpening();
    m.activeTroop = 'wizard';
    for (let i = 0; i < 3; i++) expect(m.deploy(2, 2)).toBe(true);
    m.finishBattle();
    m.returnHome();
    m = restore(m);
    expect(m.openingTask).toBe('payback');
    expect(m.state.army.wizard).toBe(0);
    m.continueOpening();
    expect(m.battle?.remaining.wizard).toBe(3);
    expect(m.state.stats.wins).toBe(0);
    expect(m.state.stats.raids).toBe(1);
  });
});
