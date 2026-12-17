import { describe, expect, it, vi } from 'vitest';
import { GameModel, makeBuilding } from '../src/game/model';
import {
  checkedUpgrade,
  reviewSupercharge,
  reviewUpgrade,
  upgradeFooter,
} from '../src/ui/upgrade-window';

function mine() {
  const model = new GameModel();
  const building = model.state.buildings.find((b) => b.kind === 'goldmine')!;
  model.selected = building.id;
  model.state.elixir = 2000;
  const review = reviewUpgrade(model, building);
  return { model, building, review };
}

describe('upgrade review', () => {
  it('rejects a changed Supercharge offer without authorizing another purchase', () => {
    const model = new GameModel();
    const building = makeBuilding(1001, 'monolith', 30, 30, 5);
    model.state.buildings.push(building);
    model.townhall!.level = 18;
    model.selected = building.id;
    model.state.dark = 500000;
    const review = reviewSupercharge(model, building)!;
    expect(checkedUpgrade(model, review)).toMatchObject({
      canPurchase: true,
      charge: 1,
      resource: 'dark',
      cost: 220000,
    });
    for (const change of [
      { cost: 1 },
      { seconds: 1 },
      { resource: 'gold' as const },
      { charge: 2 },
    ])
      expect(checkedUpgrade(model, { ...review, ...change })).toBeNull();
    model.state.dark = 0;
    expect(checkedUpgrade(model, review)).toMatchObject({ state: 'storage', canPurchase: false });
    model.townhall!.level = 16;
    expect(checkedUpgrade(model, review)).toMatchObject({ state: 'locked', canPurchase: false });
    model.townhall!.level = 18;
    building.supercharge = 1;
    expect(checkedUpgrade(model, review)).toBeNull();
    expect(reviewSupercharge(model, building)).toMatchObject({ charge: 2, cost: 200000 });
    building.supercharge = 2;
    expect(reviewSupercharge(model, building)).toBeNull();
    expect(model.shortfall).toBeNull();
  });

  it('allows a fresh wallet offer while keeping the full cost and time fixed', () => {
    const { model, review } = mine();
    expect(checkedUpgrade(model, review)).toMatchObject({ state: 'ready', canPurchase: true });
    model.state.elixir = 0;
    expect(checkedUpgrade(model, review)).toMatchObject({
      state: 'short',
      cost: review.cost,
      seconds: review.seconds,
      canPurchase: true,
    });
    expect(upgradeFooter(model, review)).toContain('Need 700 more elixir.');
    expect(model.shortfall).toBeNull();
  });

  it.each(['upgradeCost', 'upgradeSeconds'] as const)('rejects a changed %s', (field) => {
    const { model, building, review } = mine();
    vi.spyOn(model, field).mockReturnValue(model[field](building) + 1);
    expect(checkedUpgrade(model, review)).toBeNull();
    expect(upgradeFooter(model, review)).not.toContain('confirm-upgrade');
  });

  it('rejects another selection or a replacement building with a reused ID', () => {
    const { model, building, review } = mine();
    model.selected = model.townhall!.id;
    expect(checkedUpgrade(model, review)).toBeNull();
    model.selected = building.id;
    model.state.buildings = model.state.buildings.map((b) => (b === building ? { ...b } : b));
    expect(checkedUpgrade(model, review)).toBeNull();
  });

  it('rejects a running job and cannot authorize a second level', () => {
    const { model, building, review } = mine();
    model.upgrade(building.id);
    expect(checkedUpgrade(model, review)).toBeNull();
    model.tick(building.upgradeEnd! + 1);
    expect(building.level).toBe(review.level + 1);
    expect(checkedUpgrade(model, review)).toBeNull();
  });
});
