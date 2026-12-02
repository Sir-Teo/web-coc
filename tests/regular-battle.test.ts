import { describe, expect, it } from 'vitest';
import { GameModel } from '../src/game/model';
import { makeReplayFile } from '../src/game/replay-file';
import { replayBattle, validateReplay } from '../src/game/replay';
import { validateSave } from '../src/game/save';

describe('regular Battle matchmaking', () => {
  it('charges the Hall search price only for accepted opponents and holds the scout when a search fails', () => {
    const m = new GameModel();
    m.townhall!.level = 10;
    m.state.gold = 1800;
    expect(m.matchSearchCost).toBe(900);
    expect(m.findRegularMatch()).toBe(true);
    const first = m.battle;
    expect(first).toMatchObject({regularMatch: true, prep: 30, started: false, fixedHomeDeployment: true});
    expect(m.findRegularMatch()).toBe(false);
    expect(m.battle).toBe(first);
    expect(m.findRegularMatch(true)).toBe(true);
    const second = m.battle;
    expect(second).not.toBe(first);
    expect(m.state.gold).toBe(0);
    expect(m.findRegularMatch(true)).toBe(false);
    expect(m.battle).toBe(second);
    expect(m.state.regularMatchSeed).toBe(2);
    m.returnHome();
    expect(m.state.raidLog ?? []).toHaveLength(0);
  });

  it('replaces the scouted village when consecutive regular searches roll the same layout', () => {
    const m = new GameModel();
    m.townhall!.level = 10;
    m.state.gold = 1800;
    m.state.regularMatchSeed = 1;
    expect(m.findRegularMatch()).toBe(true);
    const first = m.battle!.index;
    expect(m.findRegularMatch(true)).toBe(true);
    expect(m.battle!.index).not.toBe(first);
    expect(m.battle!.prep).toBe(30);
    expect(m.state.regularMatchSeed).toBe(3);
    expect(m.state.gold).toBe(0);
  });

  it('banks regular loot within storage limits without spending Goblin Map loot or changing trophies', () => {
    const m = new GameModel(), trophies = m.state.trophies;
    expect(m.findRegularMatch()).toBe(true);
    const gold = m.state.gold;
    m.discardRecording();
    for (const building of m.battle!.buildings) m.damage(building, building.hp);
    m.finishBattle();
    const record = m.state.raidLog![0];
    expect(record).toMatchObject({ regularMatch: true, result: { stars: 3, trophies: 0 } });
    expect(record.result.gold).toBeGreaterThan(0);
    expect(m.state.gold).toBe(gold + record.result.gold);
    expect(m.state.trophies).toBe(trophies);
    expect(m.state.nativeCampaign).toBeUndefined();
    expect(validateSave(m.state)).toBe(true);
  });

  it('spends troops on the field and keeps the prepared army available after an attack', () => {
    const m = new GameModel();
    expect(m.findRegularMatch()).toBe(true);
    const b = m.battle!, start = b.remaining.swordsman;
    for (let x = 1; x < 47 && !b.started; x++) {
      for (let y = 1; y < 47 && !b.started; y++) if (!m.deployBlocked(x, y)) m.deploy(x, y);
    }
    expect(b.remaining.swordsman).toBe(start - 1);
    expect(m.state.army.swordsman).toBe(start);
    expect(m.findRegularMatch(true)).toBe(false);
    m.finishBattle();
    expect(m.state.raidLog![0].deployed.swordsman).toBe(1);
    m.returnHome();
    expect(m.findRegularMatch()).toBe(true);
    expect(m.battle!.remaining.swordsman).toBe(start);
  });

  it('retains the timed regular mode in a shared replay and rejects conflicting match types', () => {
    const m = new GameModel();
    expect(m.findRegularMatch()).toBe(true);
    m.finishBattle();
    const replay = makeReplayFile(m.state.raidLog![0].replay!).replay;
    expect(validateReplay(replay)).toBe(true);
    expect(replayBattle(replay.initial, replay.version)).toMatchObject({ regularMatch: true, prep: 30 });
    expect(validateReplay({...replay, version: 309})).toBe(false);
    expect(validateReplay({...replay, initial: {...replay.initial, ladder: { opponent: 100, win: 10, loss: 5 }}})).toBe(false);
    expect(validateSave(m.state)).toBe(true);
  });
});
