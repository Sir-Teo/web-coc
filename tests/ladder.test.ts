import { describe, expect, it, vi } from 'vitest';
import { surrenderView } from '../src/ui/surrender-view';
import { GameModel, BATTLE_SECONDS } from '../src/game/model';
import {
  ladderOffer,
  ladderOpponent,
  localOpponents,
  ladderTrophies,
  LADDER_SPREAD,
  validLadderMatch,
} from '../src/game/ladder';
import { NATIVE_CAMPAIGN, nativeCampaignIssues, freshNativeCampaign } from '../src/game/native-campaign';
import { validateSave } from '../src/game/save';
import { replayBattle, validateReplay } from '../src/game/replay';
import { makeReplayFile, parseReplayFile } from '../src/game/replay-file';

it('preserves the complete ordered opponent pool at every Town Hall', () => {
  const eligible = NATIVE_CAMPAIGN.flatMap((stage, index) =>
    stage.family !== 'forged' &&
    stage.stage <= 150 &&
    stage.recommendedTownHall !== null &&
    !nativeCampaignIssues(index).length
      ? [index]
      : [],
  );
  for (let hall = 1; hall <= 19; hall++) {
    const distance = (index: number) => Math.abs(NATIVE_CAMPAIGN[index].recommendedTownHall! - hall);
    const nearest = Math.min(...eligible.map(distance));
    const expected = eligible.filter((index) => distance(index) <= nearest + 1);
    const pool = localOpponents(hall);
    expect(pool).toEqual(expected);
    pool.length = 0;
    expect(localOpponents(hall)).toEqual(expected);
  }
});

describe('ladder offers', () => {
  it('stakes more against stronger opponents and less against weaker ones', () => {
    expect(ladderOffer(1000, 1000)).toEqual({ opponent: 1000, win: 30, loss: 20 });
    const stronger = ladderOffer(1000, 1100),
      weaker = ladderOffer(1000, 900);
    expect(stronger.win).toBeGreaterThan(30);
    expect(stronger.loss).toBeLessThan(20);
    expect(weaker.win).toBeLessThan(30);
    expect(weaker.loss).toBeGreaterThan(20);
    // Extreme gaps stay inside the stake limits.
    expect(ladderOffer(0, 100_000)).toMatchObject({ win: 59, loss: 1 });
    expect(ladderOffer(100_000, 0)).toMatchObject({ win: 1, loss: 39 });
  });

  it('pays thirds of the win by stars and takes the stake with none', () => {
    const match = { opponent: 1000, win: 30, loss: 20 };
    expect([0, 1, 2, 3].map((stars) => ladderTrophies(match, stars))).toEqual([-20, 10, 20, 30]);
  });

  it('picks a playable native layout near the Town Hall, the same one for the same seed', () => {
    for (const townhall of [2, 5, 9, 13, 18]) {
      for (let seed = 0; seed < 40; seed++) {
        const { index, match } = ladderOpponent(seed, townhall, 1248);
        const stage = NATIVE_CAMPAIGN[index];
        expect(stage.family ?? 'goblin').not.toBe('forged');
        expect(nativeCampaignIssues(index)).toEqual([]);
        expect(Math.abs(match.opponent - 1248)).toBeLessThanOrEqual(LADDER_SPREAD);
        expect(validLadderMatch(match)).toBe(true);
        expect(ladderOpponent(seed, townhall, 1248)).toEqual({ index, match });
        if (townhall <= 15)
          expect(Math.abs(stage.recommendedTownHall! - townhall)).toBeLessThanOrEqual(2);
      }
    }
    // Opponents vary from match to match.
    const picks = new Set(Array.from({ length: 20 }, (_, s) => ladderOpponent(s, 9, 1248).index));
    expect(picks.size).toBeGreaterThan(1);
  });
});

describe('regular battles', () => {
  it('checks the Starter Pass single-raid ceiling over every eligible local target', () => {
    const pool = [2,3,4,5,6].flatMap(localOpponents);
    expect(Math.max(...pool.map(i => NATIVE_CAMPAIGN[i].gold))).toBe(200_000);
  });
  it('debits exactly one home village search fee per successful scout at every Town Hall', () => {
    const costs = [5, 10, 50, 100, 150, 250, 350, 550, 750, 900, 1000, 1100, 1200, 1300, 1400, 1500, 1600, 1700, 1800];
    for (const [index, fee] of costs.entries()) {
      const m = new GameModel();
      m.townhall!.level = index + 1;
      m.state.gold = fee * 2;
      expect(m.searchCost).toBe(fee);
      m.startLocalMatch('casual');
      expect(m.state.gold).toBe(fee);
      expect(m.nextLadderMatch()).toBe(true);
      expect(m.state.gold).toBe(0);
      const scout = m.battle!;
      m.step(1);
      expect(m.nextLadderMatch()).toBe(false);
      expect(m.battle).toBe(scout);
      expect(scout.prep).toBeCloseTo(29);
      expect(m.state.ladderSeed).toBe(2);
      m.finishBattle();
      expect(validateReplay(m.state.raidLog![0].replay)).toBe(true);
      m.returnHome();
      m.startLocalMatch('casual');
      expect(m.battle).toBeNull();
      expect(m.state.ladderSeed).toBe(2);
      m.startLadder();
      expect(m.battle!.ladder!.loss).toBeGreaterThan(0);
      expect(m.state.gold).toBe(0);
    }
  });

  it('does not charge a refused scout or refund a visited village on exit', () => {
    const m = new GameModel();
    const before = m.state.gold;
    expect(m.checkSearchCost(m.searchCost + 1)).toBe(false);
    m.startLocalMatch('casual');
    const paid = before - m.searchCost;
    m.startLocalMatch('casual');
    m.returnHome();
    expect(m.state.gold).toBe(paid);
    m.clearArmy();
    m.startLocalMatch('casual');
    expect(m.battle).toBeNull();
    expect(m.state.gold).toBe(paid);
    expect(m.state.ladderSeed).toBe(1);
  });

  it('preserves the no-loss mode on Next, save and replay without changing the Ladder offer', () => {
    const m = new GameModel();
    const old = m.ladderPreview;
    const before = m.state.trophies;
    m.startLocalMatch('casual', old);
    expect(m.nextLadderMatch()).toBe(true);
    expect(m.state.ladderSeed).toBe(2);
    const match = m.battle!.ladder!;
    expect(match).toMatchObject({ casual: true, win: 0, loss: 0 });
    expect([0, 1, 2, 3].map(stars => ladderTrophies(match, stars))).toEqual([0, 0, 0, 0]);
    expect(validLadderMatch({ ...match, loss: 1 })).toBe(false);
    expect(validLadderMatch({ ...match, casual: undefined })).toBe(false);
    expect(validLadderMatch({ ...old.match, casual: true })).toBe(false);
    expect(m.battleSettlementQuote()?.trophies).toBe(0);
    m.finishBattle();
    const record = m.state.raidLog![0];
    expect(record.result.trophies).toBe(0);
    expect(m.state.trophies).toBe(before);
    expect(validateSave(JSON.parse(JSON.stringify(m.state)))).toBe(true);
    const exported = parseReplayFile(JSON.stringify(makeReplayFile(record.replay!)));
    expect(exported.initial.ladder).toEqual(match);
    expect(replayBattle(exported.initial, exported.version).ladder).toEqual(match);
    m.returnHome();
    m.startLocalMatch('casual', old);
    expect(m.battle).toBeFalsy();
    expect(m.state.ladderSeed).toBe(2);
    m.startLadder(m.ladderPreview);
    expect(m.battle!.ladder!.loss).toBeGreaterThan(0);
  });

  it('uses the NPC amount even after campaign depletion and limits the combined receipt', () => {
    const m = new GameModel();
    const { index } = m.ladderPreview;
    m.state.nativeCampaign = freshNativeCampaign();
    m.state.nativeCampaign.remaining[index].gold = 0;
    const campaign = structuredClone(m.state.nativeCampaign);
    const cap = m.resourceCap('gold');
    m.state.gold = cap;
    m.startLocalMatch('casual');
    expect(m.battle!.availableLoot!.gold).toBe(NATIVE_CAMPAIGN[index].gold);
    expect(m.battle!.lootRoom!.gold).toBe(m.searchCost);
    m.discardRecording();
    for (const v of m.battle!.buildings) m.damage(v, v.hp);
    m.refreshBattleScore();
    expect(m.battleSettlementQuote()?.gold).toBe(m.searchCost);
    expect(m.ladderReward?.rows.find(row=>row.kind==='gold')?.received).toBe(0);
    m.finishBattle();
    m.finishBattle();
    expect(m.state.gold).toBe(cap);
    expect(m.state.nativeCampaign).toEqual(campaign);
    expect(m.state.raidLog![0].result.lostLoot?.gold).toBe(NATIVE_CAMPAIGN[index].gold - m.searchCost);
    expect(validateSave(m.state)).toBe(true);
  });

  it('shares one capacity read between raid and bonus, refreshing at settlement', () => {
    const m = new GameModel();
    m.townhall!.level = 6;
    m.startLocalMatch('casual');
    m.discardRecording();
    const b = m.battle!;
    b.started = true;
    const cap = m.resourceCap('gold');
    const capacities = vi.spyOn(m, 'resourceCaps');
    const single = vi.spyOn(m, 'resourceCap');
    expect(surrenderView(m)?.settlement.gold).toBe(0);
    expect(capacities).not.toHaveBeenCalled();
    for (const v of b.buildings) m.damage(v, v.hp);
    m.refreshBattleScore();
    m.state.gold = cap - b.loot.gold - 7;
    const review = surrenderView(m)!;
    expect(review.settlement.gold).toBeGreaterThan(0);
    const row = review.leagueReward!.rows[0];
    expect(row.received).toBe(7);
    expect(row.lost).toBeGreaterThan(0);
    expect(capacities).toHaveBeenCalledTimes(1);
    expect(single).not.toHaveBeenCalled();
    m.state.gold += 4;
    m.finishBattle();
    expect(capacities).toHaveBeenCalledTimes(2);
    const saved = JSON.parse(JSON.stringify(m.state));
    expect(validateSave(saved)).toBe(true);
    const record = saved.raidLog[0];
    expect(record.leagueReward).toEqual(m.ladderReward);
    record.leagueReward.rows[0].received++;
    expect(validateSave(saved)).toBe(false);
    delete record.leagueReward;
    expect(validateSave(saved)).toBe(true);
    expect(m.ladderReward!.rows[0]).toEqual({ ...row, received: 3, lost: row.lost + 4 });
    expect(m.state.gold).toBe(cap);
  });

  it('accepts old empty scouts and exact NPC inventories but rejects modified raid amounts', () => {
    const m = new GameModel();
    m.startLocalMatch('casual');
    m.finishBattle();
    const replay = structuredClone(m.state.raidLog![0].replay!);
    const setup = replay.initial;
    expect(setup.availableLoot!.gold).toBe(NATIVE_CAMPAIGN[setup.index].gold);
    expect(validateReplay(replay)).toBe(true);
    setup.lootRoom = { gold: 0, elixir: 0 };
    setup.availableLoot!.gold -= 1;
    expect(validateReplay(replay)).toBe(false);
    setup.availableLoot = {gold: 0, elixir: 0};
    expect(validateReplay(replay)).toBe(true);
  });

  it('pays the victory bonus without changing trophies or the campaign', () => {
    const m = new GameModel();
    m.townhall!.level = 6;
    const before = m.state.trophies;
    m.startLocalMatch('casual');
    m.discardRecording();
    for (const v of m.battle!.buildings) m.damage(v, v.hp);
    m.refreshBattleScore();
    const gold = m.state.gold;
    const bonus = m.ladderReward!.rows.find(row => row.kind === 'gold')!.received;
    expect(bonus).toBeGreaterThan(0);
    m.finishBattle();
    const amount = NATIVE_CAMPAIGN[m.battle!.index].gold;
    expect(m.battle!.result!.gold).toBe(amount);
    expect(m.state.gold).toBe(gold + amount + bonus);
    expect(m.battle!.result).toMatchObject({ stars: 3, trophies: 0 });
    expect(m.state.trophies).toBe(before);
    expect(m.state.nativeCampaign).toBeUndefined();
    expect(validateSave(m.state)).toBe(true);
  });
});

describe('ladder matches', () => {
  it('starts a timed, loot-free match and moves trophies without touching the campaign', () => {
    const m = new GameModel();
    const { index, match } = m.ladderPreview;
    const trophies = m.state.trophies,
      gold = m.state.gold;
    m.startLadder();
    const b = m.battle!;
    expect(b).toMatchObject({ index, catalog: 'goblin-v1', practice: false, ladder: match });
    expect(b.prep).toBe(30);
    expect(Object.values(b.availableLoot!).every((v) => v === 0)).toBe(true);
    expect(m.state.ladderSeed).toBe(1);
    m.finishBattle();
    expect(b.result).toMatchObject({ gold: 0, elixir: 0, stars: 0, trophies: -match.loss });
    expect(m.state.trophies).toBe(trophies - match.loss);
    expect(m.state.gold).toBe(gold);
    expect(m.state.nativeCampaign).toBeUndefined();
    const record = m.state.raidLog![0];
    expect(record.ladder).toEqual(match);
    expect(record.result.trophies).toBe(-match.loss);
    expect(validateSave(JSON.parse(JSON.stringify(m.state)))).toBe(true);
    // The next match is against a new opponent.
    m.returnHome();
    expect(m.ladderPreview).not.toEqual({ index, match });
  });

  it('awards the win for stars and never takes trophies below zero', () => {
    const m = new GameModel();
    m.startLadder();
    const match = m.battle!.ladder!;
    const before = m.state.trophies;
    m.discardRecording();
    for (const v of m.battle!.buildings) m.damage(v, v.hp);
    m.finishBattle();
    expect(m.battle!.result!.stars).toBe(3);
    expect(m.state.trophies).toBe(before + match.win);
    expect(m.starBonusUnlocked).toBe(false);
    expect(m.starBonus.stars).toBe(0);
    m.returnHome();
    m.state.trophies = 3;
    m.startLadder();
    m.finishBattle();
    expect(m.state.trophies).toBe(0);
    expect(m.battle!.result!.trophies).toBe(-3);
    expect(m.state.raidLog![0].result.trophies).toBe(-3);
    m.returnHome();
    m.startLadder();
    m.finishBattle();
    expect(m.battle!.result!.trophies).toBe(0);
    expect(validateSave(m.state)).toBe(true);
  });

  it('ends at the three-minute deadline after thirty seconds of scouting', () => {
    const m = new GameModel();
    m.startLadder();
    const b = m.battle!;
    m.step(30);
    expect(b.started).toBe(true);
    for (let t = 0; t < BATTLE_SECONDS + 1 && !b.finished; t += 0.5) m.step(0.5);
    expect(b.finished).toBe(true);
    expect(b.elapsed).toBe(BATTLE_SECONDS);
  });

  it('records a replay that carries the match and survives export', () => {
    const m = new GameModel();
    m.startLadder();
    m.finishBattle();
    const replay = m.state.raidLog![0].replay!;
    expect(validateReplay(replay)).toBe(true);
    expect(replay.initial.ladder).toEqual(m.state.raidLog![0].ladder);
    expect(replayBattle(replay.initial, replay.version)).toMatchObject({
      ladder: replay.initial.ladder,
      prep: 30,
    });
    const file = parseReplayFile(JSON.stringify(makeReplayFile(replay)));
    expect(file.initial.ladder).toEqual(replay.initial.ladder);
    // A ladder match never carries loot or runs as practice.
    const looted = structuredClone(replay);
    looted.initial.availableLoot!.gold = 1;
    expect(validateReplay(looted)).toBe(false);
    const practice = structuredClone(replay);
    practice.initial.practice = true;
    expect(validateReplay(practice)).toBe(false);
  });

  it('records valid loot-free matches against Dark Elixir villages at every Town Hall', () => {
    let darkVillages = 0;
    for (let townhall = 2; townhall <= 18; townhall++) {
      const m = new GameModel();
      m.townhall!.level = townhall;
      for (let match = 0; match < 3; match++) {
        m.startLadder();
        const b = m.battle!;
        const dark = NATIVE_CAMPAIGN[b.index].darkElixir > 0;
        expect(b.availableLoot!.dark === 0).toBe(dark);
        if (dark) darkVillages++;
        m.finishBattle();
        expect(validateReplay(m.state.raidLog![0].replay)).toBe(true);
        m.returnHome();
      }
      expect(validateSave(JSON.parse(JSON.stringify(m.state)))).toBe(true);
    }
    expect(darkVillages).toBeGreaterThan(0);
  });

  it('rejects saves with an impossible trophy result or ladder seed', () => {
    const m = new GameModel();
    m.startLadder();
    m.finishBattle();
    const saved = JSON.parse(JSON.stringify(m.state));
    saved.raidLog[0].result.trophies = -saved.raidLog[0].ladder.loss - 1;
    expect(validateSave(saved)).toBe(false);
    const seed = JSON.parse(JSON.stringify(m.state));
    seed.ladderSeed = -1;
    expect(validateSave(seed)).toBe(false);
  });
});

it('settles a ladder fight that started at the end of scouting even without a deployment', () => {
  const model = new GameModel();
  const trophies = model.state.trophies;
  model.startLadder();
  model.suspendBattle();
  expect(model.state.stats.raids).toBe(0);
  expect(model.state.trophies).toBe(trophies);

  model.startLadder();
  const loss = model.battle!.ladder!.loss;
  for (let i = 0; i < 30; i++) model.step(1);
  expect(model.battle?.started).toBe(true);
  expect(model.battle?.units).toHaveLength(0);
  const checkpoint = model.settledState();
  expect(checkpoint.stats.raids).toBe(1);
  expect(checkpoint.trophies).toBe(trophies - loss);
  expect(checkpoint.raidLog).toHaveLength(1);
  expect(validateReplay(checkpoint.raidLog![0].replay)).toBe(true);
  expect(model.state.trophies).toBe(trophies);

  model.suspendBattle();
  model.suspendBattle();
  expect(model.state).toEqual(checkpoint);
});
