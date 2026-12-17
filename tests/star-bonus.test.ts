import { describe, expect, it, vi } from 'vitest';
import { GameModel, makeBuilding } from '../src/game/model';
import { validateSave } from '../src/game/save';
import {
  LEAGUES,
  leagueFor,
  STAR_BONUS_COOLDOWN,
  STAR_BONUS_STARS,
  townHallStarBonus,
} from '../src/game/leagues';
import { ORE_KEYS, oreCapacity } from '../src/game/equipment';

function unlockedVillage() {
  const m = new GameModel();
  m.townhall!.level = 8;
  m.state.buildings.push(makeBuilding(m.state.nextId++, 'clancastle', 4, 4, 1));
  return m;
}

describe('Town Hall Star Bonus', () => {
  it('keeps contiguous trophy bands separate from Town Hall payouts', () => {
    expect(LEAGUES).toHaveLength(23);
    expect(LEAGUES[0].trophies).toBe(0);
    for (const [index, league] of LEAGUES.entries()) {
      expect(league.trophies, league.name).toBe(index ? LEAGUES[index - 1].until + 1 : 0);
      expect(leagueFor(league.trophies).name).toBe(league.name);
      expect(leagueFor(league.until).name).toBe(league.name);
    }
    expect(leagueFor(1248).name).toBe('Silver1');
    expect(leagueFor(9_999_999).name).toBe('Legendary');
    expect(townHallStarBonus(1).gold).toBe(1000);
    expect(townHallStarBonus(6).dark).toBe(0);
    expect(townHallStarBonus(7)).toMatchObject({ dark: 1500, shiny: 0, glowy: 0, starry: 0 });
    expect(townHallStarBonus(8)).toEqual({
      gold: 400000,
      elixir: 400000,
      dark: 2000,
      shiny: 480,
      glowy: 33,
      starry: 1,
    });
    expect(townHallStarBonus(18)).toEqual({
      gold: 1500000,
      elixir: 1500000,
      dark: 7500,
      shiny: 1500,
      glowy: 81,
      starry: 2,
    });
    expect(townHallStarBonus(19)).toEqual({
      gold: 1600000, elixir: 1600000, dark: 8000, shiny: 1600, glowy: 87, starry: 3,
    });
  });

  it('preserves a quoted reward through a promotion but rejects it after a Town Hall change', () => {
    const m = unlockedVillage();
    m.townhall!.level = 7;
    m.state.starBonus = { stars: 5, readyAt: 0 };
    m.state.trophies = 399;
    const quote = m.starBonusReview;
    m.state.trophies = 5000;
    expect(m.starBonusReview).toEqual(quote);
    m.townhall!.level = 8;
    expect(m.collectStarBonus(quote)).toBe(false);
    expect(m.starBonus.stars).toBe(5);
    expect(m.starBonusPayout).toEqual(townHallStarBonus(8));
  });

  it('keeps campaign stars separate and banks Ladder overflow after automatic settlement', () => {
    const m = unlockedVillage();
    m.state.ores = { shiny: 0, glowy: 0, starry: 0 };
    m.startBattle(0);
    for (const b of m.battle!.buildings) m.damage(b, b.hp);
    m.finishBattle();
    expect(m.battle!.result!.stars).toBe(3);
    m.returnHome();
    expect(m.starBonus.stars).toBe(0);
    expect(m.collectStarBonus()).toBe(false);
    m.state.starBonus = { stars: 4, readyAt: 0 };
    m.startLadder();
    m.discardRecording();
    for (const b of m.battle!.buildings) m.damage(b, b.hp);
    m.finishBattle();
    const earned = m.battle!.result!.stars;
    expect(earned).toBeGreaterThan(1);
    m.returnHome();
    expect(m.starBonus.stars).toBe(4 + earned - STAR_BONUS_STARS);
    const reward = townHallStarBonus(m.townhallLevel);
    expect(m.treasury.gold).toBe(reward.gold);
    for (const k of ORE_KEYS) expect(m.ores[k], k).toBe(reward[k]);
    expect(m.starBonus.readyAt).toBe(m.clock + STAR_BONUS_COOLDOWN);
    expect(validateSave(m.state)).toBe(true);

    // A second collection waits out the cooldown even with stars still banked.
    m.state.starBonus!.stars = STAR_BONUS_STARS;
    expect(m.starBonusReady).toBe(false);
    expect(m.collectStarBonus()).toBe(false);
    m.tick(m.starBonus.readyAt);
    expect(m.starBonusReady).toBe(true);
  });

  it('unlocks one stacked bonus and preserves the next deadline across reloads', () => {
    // A random Star Snack can activate offline and grant a separate bonus.
    using roll = vi.spyOn(Math, 'random').mockReturnValue(0.01);
    const first = unlockedVillage();
    first.state.starBonus = { stars: STAR_BONUS_STARS * 3, readyAt: 0 };
    expect(first.collectStarBonus()).toBeTruthy();
    const next = first.starBonus.readyAt;
    const stackedAt = next + STAR_BONUS_COOLDOWN;
    const m = new GameModel(structuredClone(first.state), stackedAt);
    expect(m.collectStarBonus()).toBeTruthy();
    expect(m.starBonusReady).toBe(true);
    expect(m.starBonus.readyAt).toBe(stackedAt);

    const restored = new GameModel(structuredClone(m.state), stackedAt + STAR_BONUS_COOLDOWN / 2);
    expect(restored.collectStarBonus()).toBeTruthy();
    expect(restored.starBonus.readyAt).toBe(stackedAt + STAR_BONUS_COOLDOWN);
    expect(restored.starBonus.stars).toBe(0);
    expect(restored.collectStarBonus()).toBe(false);
    expect(validateSave(restored.state)).toBe(true);
  });

  it('never banks ore past what the forge holds, and rejects malformed bonus state', () => {
    const m = unlockedVillage();
    m.townhall!.level = 8;
    const capacity = oreCapacity(1);
    m.state.ores = { ...capacity };
    m.state.starBonus = { stars: STAR_BONUS_STARS, readyAt: 0 };
    m.collectStarBonus();
    for (const k of ORE_KEYS) expect(m.ores[k], k).toBe(capacity[k]);
    for (const bonus of [null, [], {}, { stars: -1, readyAt: 0 }, { stars: 1.5, readyAt: 0 }])
      expect(validateSave({ ...m.state, starBonus: bonus })).toBe(false);
  });
});
