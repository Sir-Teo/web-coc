import { describe, expect, it } from 'vitest';
import { currentCancellation, upgradeCancellation } from '../src/game/building-job';
import { GameModel, makeBuilding } from '../src/game/model';
import { parseSaveFile, saveFileText, validateSave } from '../src/game/save';
import { reviewSpeedup, speedupQuote } from '../src/ui/building-speedup';

function mineJob() {
  const m = new GameModel();
  const b = m.state.buildings.find((v) => v.kind === 'goldmine')!;
  m.state.elixir = 3000;
  m.upgrade(b.id);
  const review = upgradeCancellation(m, b)!;
  expect(review).toMatchObject({ resource: 'elixir', cost: 700, refund: 350 });
  return { m, b, review };
}

describe('Stop upgrade', () => {
  it('restores the paid amount across a reload and releases one builder without completing the job', () => {
    const { m, b } = mineJob();
    const file = saveFileText(m.state);
    const restored = new GameModel(parseSaveFile(file.text)!, m.clock);
    const mine = restored.state.buildings.find((v) => v.id === b.id)!;
    expect(mine.upgradePayment).toEqual({ resource: 'elixir', cost: 700 });
    const { xp, gems } = restored.state;
    const end = mine.upgradeEnd!;
    expect(restored.busy).toBe(1);
    const review = upgradeCancellation(restored, mine)!;
    expect(restored.cancelBuildingUpgrade(review)).toBe(true);
    expect(restored.cancelBuildingUpgrade(review)).toBe(false);
    expect(restored.state.elixir).toBe(2650);
    expect(restored.busy).toBe(0);
    expect(mine.upgradePayment).toBeUndefined();
    expect(mine.upgradeStart).toBeUndefined();
    restored.tick(end + 1);
    expect(mine.level).toBe(b.level);
    expect(restored.state).toMatchObject({ xp, gems });
    expect(validateSave(restored.state)).toBe(true);
  });

  it('rejects a new job even when it has identical times, price and building id', () => {
    const { m, b, review } = mineJob();
    const finish = reviewSpeedup(b);
    expect(m.cancelBuildingUpgrade(review)).toBe(true);
    m.upgrade(b.id);
    expect(b.upgradeEnd).toBe(review.end);
    expect(m.cancelBuildingUpgrade(review)).toBe(false);
    expect(speedupQuote(m, finish).enabled).toBe(false);
    expect(m.state.elixir).toBe(1950);
    expect(m.busy).toBe(1);
  });

  it('preserves the reviewed refund under acceleration and releases only the assigned apprentice', () => {
    const { m, b, review } = mineJob();
    b.upgradeStart! -= 1000;
    b.upgradeEnd! -= 1000;
    const readyAt = m.clock + 86400000;
    m.state.helpers = {
      builder: {
        level: 1,
        readyAt,
        job: {
          target: { building: b.id, level: b.level },
          start: m.clock,
          applied: m.clock,
          repeat: true,
        },
      },
    };
    expect(m.cancelBuildingUpgrade(review)).toBe(true);
    expect(m.state.helpers.builder).toEqual({ level: 1, readyAt });
  });

  it('does not replay a gem purchase on a refund', () => {
    const m = new GameModel();
    const b = m.state.buildings.find((v) => v.kind === 'goldmine')!;
    m.state.elixir = 0;
    m.upgrade(b.id);
    const gems = m.state.gems - m.shortfallOffer!.gems;
    expect(m.buyShortfall()).toBe(true);
    expect(m.cancelBuildingUpgrade(upgradeCancellation(m, b)!)).toBe(true);
    expect(m.state).toMatchObject({ gems, elixir: 350 });
  });

  it('does not quote a refund for new construction, a merger, or a completed job', () => {
    const { m, b, review } = mineJob();
    b.constructing = true;
    expect(upgradeCancellation(m, b)).toBeNull();
    b.constructing = false;
    m.clock = b.upgradeEnd!;
    expect(m.cancelBuildingUpgrade(review)).toBe(false);
    const hall = m.townhall!;
    hall.level = 16;
    hall.upgradeStart = m.clock;
    hall.upgradeEnd = m.clock + 86400000;
    hall.upgradePayment = { cost: 1e7, resource: 'gold' };
    expect(upgradeCancellation(m, hall)).toBeNull();
    m.tick(m.clock);
    expect(b.upgradePayment).toBeUndefined();
    expect(upgradeCancellation(m, b)).toBeNull();
  });

  it('uses matching historical timers only, and rejects changed or malformed payments', () => {
    const { m, b, review } = mineJob();
    b.upgradePayment!.cost = -1;
    expect(validateSave(m.state)).toBe(false);
    expect(currentCancellation(m, review)).toBe(false);
    delete b.upgradePayment;
    expect(validateSave(m.state)).toBe(true);
    expect(upgradeCancellation(m, b)?.refund).toBe(350);
    b.upgradeEnd! += 1000;
    expect(upgradeCancellation(m, b)).toBeNull();
  });

  it('keeps old jobs playable but never refunds an inflated amount or a different currency', () => {
    const { m, b, review } = mineJob();
    const paid = b.upgradePayment!;
    paid.resource = 'dark';
    expect(upgradeCancellation(m, b)).toBeNull();
    expect(m.cancelBuildingUpgrade(review)).toBe(false);
    paid.resource = 'elixir';
    paid.cost = 701;
    expect(validateSave(m.state)).toBe(true);
    expect(upgradeCancellation(m, b)).toBeNull();
    paid.cost = 599;
    expect(m.cancelBuildingUpgrade(review)).toBe(false);
    const discounted = upgradeCancellation(m, b)!;
    expect(discounted.refund).toBe(299);
    expect(m.cancelBuildingUpgrade(discounted)).toBe(true);
    expect(m.state.elixir).toBe(2599);
  });

  it('still refunds a previously paid Inferno Artillery job', () => {
    const m = new GameModel();
    const th = m.townhall!;
    th.level = 17;
    th.improving = 'weapon';
    th.upgradeStart = m.clock;
    th.upgradeEnd = m.clock + 6 * 86400000;
    th.upgradePayment = { resource: 'gold', cost: 10000000 };
    const gold = m.state.gold;
    const review = upgradeCancellation(m, th)!;
    expect(review.refund).toBe(5000000);
    expect(m.cancelBuildingUpgrade(review)).toBe(true);
    expect(m.state.gold).toBe(gold + review.refund);
    expect(th.weaponLevel).toBeUndefined();
    expect(th.improving).toBeUndefined();
  });

  it.each(['gearup', 'guardian', 'module', 'supercharge'] as const)(
    'returns the paid resource without granting a %s upgrade',
    (kind) => {
      const m = new GameModel();
      const hall = m.townhall!;
      hall.level = 18;
      m.state.gold = m.state.elixir = m.state.dark = 100000000;
      const b =
        kind === 'gearup'
          ? makeBuilding(1001, 'cannon', 30, 30, 21)
          : kind === 'module'
            ? makeBuilding(1001, 'craftingstation', 30, 30, 1)
            : kind === 'supercharge'
              ? makeBuilding(1001, 'monolith', 30, 30, 5)
              : hall;
      if (b !== hall) m.state.buildings.push(b);
      const before = structuredClone(b);
      const started =
        kind === 'gearup'
          ? m.gearUp(b.id)
          : kind === 'module'
            ? m.upgradeCraftedModule(b.id, 'candle', 0)
            : kind === 'supercharge'
              ? m.supercharge(b.id)
              : m.upgradeGuardian();
      expect(started).toBe(true);
      const { resource, cost } = b.upgradePayment!;
      expect(m.state[resource]).toBe(100000000 - cost);
      const review = upgradeCancellation(m, b)!;
      expect(m.cancelBuildingUpgrade(review)).toBe(true);
      expect(m.state[resource]).toBe(100000000 - cost + Math.floor(cost / 2));
      expect(b).toEqual(before);
    },
  );
});
