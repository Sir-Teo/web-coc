import { describe, expect, it } from 'vitest';
import { GameModel, makeBuilding } from '../src/game/model';
import { superchargeQuote } from '../src/game/native-supercharge';
import { validateSave } from '../src/game/save';

const start = 1_000_000;
function village(level = 5) {
  const model = new GameModel(undefined, start);
  const mine = makeBuilding(3, 'goldmine', 22, 22, level);
  model.state.buildings = [makeBuilding(1, 'townhall', 15, 15, 18), makeBuilding(2, 'builder', 10, 10), mine];
  model.state.nextId = 4;
  model.state.obstacles = [];
  model.state.elixir = 20_000;
  return { model, mine };
}

describe('stopping a Home producer job', () => {
  it('refunds half the original debit once, releases the builder and resumes production at the old level', () => {
    const { model, mine } = village();
    model.buyProducerBoost(model.producerBoostQuote(mine.id, false)!);
    model.upgrade(mine.id);
    const gems = model.state.gems, revision = mine.producerJobRevision!;
    expect(model.producerCancellation(mine)).toEqual({ revision, resource: 'elixir', percent: 50, refund: 3500, credit: 3500 });
    expect(model.busy).toBe(1);
    expect(model.cancelProducerUpgrade(mine.id, revision)).toBe(true);
    expect(model.cancelProducerUpgrade(mine.id, revision)).toBe(false);
    expect([model.state.elixir, model.busy, mine.level, model.state.gems]).toEqual([16_500, 0, 5, gems]);
    expect(mine.productionBoost).toBeUndefined();
    model.tick(start + 3600_000);
    expect(mine.stored).toBe(1000);
  });
  it('keeps a quote valid through clock acceleration and rejects it after a same-tick restart', () => {
    const { model, mine } = village();
    model.upgrade(mine.id);
    const first = mine.producerJobRevision!;
    mine.upgradeEnd! -= 60_000;
    expect(model.cancelProducerUpgrade(mine.id, first)).toBe(true);
    model.upgrade(mine.id);
    expect(model.cancelProducerUpgrade(mine.id, first)).toBe(false);
    expect(model.busy).toBe(1);
    expect(mine.producerJobRevision).toBe(first + 1);
    expect(validateSave(structuredClone(model.state))).toBe(true);
    model.tick(mine.upgradeEnd!);
    expect(mine.producerUpgradePaid).toBeUndefined();
    expect(model.cancelProducerUpgrade(mine.id, first + 1)).toBe(false);
  });
  it.each([200, 0, -100])('credits only available storage when room is %i', room => {
    const { model, mine } = village();
    model.upgrade(mine.id);
    const balance = model.resourceCap('elixir') - room;
    model.state.elixir = balance;
    expect(model.producerCancellation(mine)?.credit).toBe(Math.max(0, room));
    model.cancelProducerUpgrade(mine.id, mine.producerJobRevision!);
    expect(model.state.elixir).toBe(balance + Math.max(0, room));
  });
  it('refunds elixir when gems purchased the missing elixir', () => {
    const { model, mine } = village();
    model.state.elixir = 6999;
    model.state.gems = 100;
    model.upgrade(mine.id);
    const price = model.shortfallOffer!.gems;
    expect(model.buyShortfall()).toBe(true);
    expect(model.state.elixir).toBe(0);
    expect(model.cancelProducerUpgrade(mine.id, mine.producerJobRevision!)).toBe(true);
    expect([model.state.elixir, model.state.gems]).toEqual([3500, 100 - price]);
  });
  it('ends the assigned apprentice shift at cancellation without granting completion XP', () => {
    const { model, mine } = village();
    model.state.buildings.push(makeBuilding(4, 'helperhut', 30, 30));
    model.state.gems = 1000;
    expect(model.buyHelper('builder')).toBe(true);
    model.upgrade(mine.id);
    const xp = model.state.xp;
    expect(model.assignHelper('builder', model.helperJobs('builder')[0].target)).toBe(true);
    model.tick(start + 10_000);
    expect(model.cancelProducerUpgrade(mine.id, mine.producerJobRevision!)).toBe(true);
    expect(model.helper('builder')?.job).toBeUndefined();
    expect(model.helper('builder')?.readyAt).toBeGreaterThan(model.clock);
    expect(model.state.xp).toBe(xp);
  });
  it('recovers a legacy Supercharge payment and preserves the existing charge', () => {
    const { model, mine } = village(17);
    mine.supercharge = 1;
    const quote = superchargeQuote(mine.kind, 1)!;
    model.state.elixir = quote.cost;
    expect(model.supercharge(mine.id)).toBe(true);
    delete mine.producerUpgradePaid;
    delete mine.producerJobRevision;
    expect(model.producerCancellation(mine)?.refund).toBe(Math.floor(quote.cost / 2));
    expect(model.cancelProducerUpgrade(mine.id, 0)).toBe(true);
    expect([mine.level, mine.supercharge, mine.improving, model.busy]).toEqual([17, 1, undefined, 0]);
  });
  it('excludes new construction and accepts an ordinary job saved before the payment record existed', () => {
    const { model, mine } = village();
    mine.upgradeStart = start;
    mine.upgradeEnd = start + 60_000;
    mine.constructing = true;
    expect(model.cancelProducerUpgrade(mine.id, 0)).toBe(false);
    expect(model.busy).toBe(1);
    mine.constructing = false;
    expect(model.producerCancellation(mine)?.refund).toBe(3500);
    mine.producerUpgradePaid = 0;
    expect(model.producerCancellation(mine)?.refund).toBe(0);
  });
});
