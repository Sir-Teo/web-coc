import { describe, expect, it } from 'vitest';
import { GameModel, guidedVillage, GOBLIN_RAID_SIZE, BATTLE_SECONDS } from '../src/game/model';
import { makeReplayFile } from '../src/game/replay-file';
import { validateReplay } from '../src/game/replay';
import { validateSave } from '../src/game/save';

describe('opening Goblin raid', () => {
  it('records goblins attacking this village without touching it', () => {
    const m = new GameModel();
    const before = JSON.stringify(m.state);
    const data = m.goblinRaidRecording()!;
    expect(JSON.stringify(m.state)).toBe(before);
    expect(validateReplay(data)).toBe(true);
    expect(data.initial.practice).toBe(true);
    expect(data.initial.army.goblin).toBe(GOBLIN_RAID_SIZE);
    const troops = data.actions.filter((a) => a.type === 'troop');
    expect(troops).toHaveLength(GOBLIN_RAID_SIZE);
    expect(troops.every((a) => a.type === 'troop' && a.kind === 'goblin')).toBe(true);
    // The recording stops when the raid does, within the three-minute limit.
    const seconds = data.steps.reduce((n, dt) => n + dt, 0);
    expect(seconds).toBeGreaterThan(3);
    expect(seconds).toBeLessThanOrEqual(BATTLE_SECONDS + 1);
    // The village's own buildings are the target.
    expect(data.initial.buildings.map((b) => b.id).sort()).toEqual(
      m.state.buildings.map((b) => b.id).sort(),
    );
  });

  it('keeps tutorial stats scoped to the opening recording and its portable copy', () => {
    const m = new GameModel();
    const data = m.goblinRaidRecording()!;
    expect(data.initial.army.goblin).toBe(6);
    expect(data.initial.tutorialGoblins).toBe(true);
    expect(validateReplay({ ...data, version: 332 })).toBe(false);
    const copy = makeReplayFile(data).replay;
    expect(m.openReplay(copy)).toBe(true);
    expect(m.troopStats('goblin')).toMatchObject({ hp: 1, speed: 7.5, damage: 11 });
    m.returnHome();
    delete copy.initial.tutorialGoblins;
    copy.version = 332;
    expect(m.openReplay(copy)).toBe(true);
    expect(m.troopStats('goblin')).toMatchObject({ hp: 25, speed: 4 });
    m.returnHome();
    m.startBattle(0, true);
    expect(m.troopStats('goblin')).toMatchObject({ hp: 25, speed: 4 });
  });

  it('plays as a replay and is marked seen on the way home', () => {
    const m = new GameModel();
    expect(m.watchGoblinRaid()).toBe(true);
    expect(m.goblinRaid).toBe(true);
    expect(m.replay).not.toBeNull();
    expect(m.state.raidLog ?? []).toHaveLength(0);
    m.returnHome();
    expect(m.goblinRaid).toBe(false);
    expect(m.state.goblinRaidSeen).toBe(true);
    expect(validateSave(JSON.parse(JSON.stringify(m.state)))).toBe(true);
  });
});

describe('guided opening missions', () => {
  const now = Date.UTC(2026, 11, 18);
  function reload(m: GameModel, at = m.clock) {
    const saved = JSON.parse(JSON.stringify(m.state));
    expect(validateSave(saved)).toBe(true);
    return new GameModel(saved, at);
  }
  function build() {
    const m = new GameModel(guidedVillage(now), now);
    const gold = m.state.gold;
    expect(m.watchGoblinRaid()).toBe(false);
    m.beginBuild('cannon');
    expect(m.place(11, 10)).toBe(false);
    expect(m.state.gold).toBe(gold);
    expect(m.place(12, 14)).toBe(true);
    expect(m.state.gold).toBe(gold - 250);
    expect(m.watchGoblinRaid()).toBe(false);
    return m;
  }
  it('restores the timer, then grants the Wizard bundle once, including across reloads', () => {
    const m = reload(build(), now + 4999);
    expect(m.openingCannonReady).toBe(false);
    m.tick(now + 5000);
    expect(m.openingCannonReady).toBe(true);
    expect(m.watchGoblinRaid()).toBe(true);
    expect(m.state.army.wizard).toBe(0);
    const interrupted = reload(m);
    expect(interrupted.watchGoblinRaid()).toBe(true);
    interrupted.returnHome();
    expect(interrupted.state.army.wizard).toBe(3);
    expect(interrupted.armySize).toBe(12);
    expect(interrupted.capacity).toBe(20);
    const paid = reload(interrupted);
    expect(paid.watchGoblinRaid()).toBe(false);
    paid.returnHome();
    expect(paid.state.army.wizard).toBe(3);
    expect(paid.troopUnlocked('wizard')).toBe(false);
    paid.startCampaign(0);
    expect(paid.battle?.carriedArmy.wizard).toBe(3);
    paid.activeTroop = 'wizard';
    expect(paid.deploy(1, 1)).toBe(true);
    paid.finishBattle();
    paid.returnHome();
    const home = reload(paid);
    expect(home.state.army.wizard).toBe(2);
    expect(home.state.raidLog?.[0].replay?.initial.army.wizard).toBe(3);
    expect(home.retrain()).toBe(true);
    expect(home.state.army.wizard).toBe(2);
  });
  it('avoids overfilling camps or replacing player troops', () => {
    const m = reload(build(), now + 5000);
    m.state.army.archer = 9;
    expect(m.openingWizardSpace).toBe(1);
    expect(m.watchGoblinRaid()).toBe(false);
    m.state.army.archer--;
    expect(m.watchGoblinRaid()).toBe(true);
    m.returnHome();
    expect(m.state.army.wizard).toBe(3);
  });
  it('keeps an immediate skip compatible with the standard starter and a later skip with the placed Cannon', () => {
    const m = new GameModel(guidedVillage(now), now);
    m.beginBuild('cannon');
    m.skipTutorial();
    expect(m.placement).toBeNull();
    expect(reload(m).countOf('cannon')).toBe(2);
    expect(m.state.army.archer).toBe(10);
    const later = build();
    later.skipTutorial();
    expect(reload(later).countOf('cannon')).toBe(1);
    expect(later.state.army.wizard).toBe(0);
  });
});
