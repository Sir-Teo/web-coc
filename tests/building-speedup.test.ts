import { expect, it } from 'vitest';
import { GameModel } from '../src/game/model';
import { constructionTime } from '../src/game/building-timer';
import { reviewSpeedup, speedupQuote } from '../src/ui/building-speedup';

function village() {
  const model = new GameModel();
  const building = model.state.buildings.find((b) => b.kind === 'goldmine')!;
  building.upgradeStart = model.clock;
  building.upgradeEnd = model.clock + 3600000;
  model.state.gems = 20;
  return { model, building };
}

it('uses the construction, upgrade and Supercharge prompts from the package', () => {
  const { building } = village();
  expect(reviewSpeedup(building).line).toBe('Do you want to finish the upgrade of Gold Mine?');
  building.constructing = true;
  expect(reviewSpeedup(building).line).toBe('Do you want to finish the construction of Gold Mine?');
  building.constructing = false;
  building.improving = 'supercharge';
  expect(reviewSpeedup(building).line).toBe('Do you want to finish Supercharging this Gold Mine?');
});

it('tracks time and prices through a builder boost but rejects a different job or reused id', () => {
  const { model, building } = village();
  const review = reviewSpeedup(building);
  expect(speedupQuote(model, review)).toMatchObject({ enabled: true, gems: 20, seconds: 3600 });
  model.state.gems = 1;
  expect(speedupQuote(model, review).enabled).toBe(false);
  building.upgradeStart! -= 3540000;
  building.upgradeEnd! -= 3540000;
  expect(speedupQuote(model, review)).toMatchObject({ enabled: true, gems: 1, seconds: 60 });
  building.constructing = true;
  expect(speedupQuote(model, review).active).toBe(false);
  building.constructing = false;
  model.state.buildings = model.state.buildings.map((b) => (b === building ? { ...building } : b));
  expect(speedupQuote(model, review).active).toBe(false);
});

it('never charges the one-gem minimum after a job has reached its deadline', () => {
  const { model, building } = village();
  const review = reviewSpeedup(building);
  const level = building.level;
  model.clock = building.upgradeEnd!;
  expect(model.finishCost(building)).toBe(0);
  expect(speedupQuote(model, review)).toMatchObject({ active: false, enabled: false, gems: 0 });
  model.finish(building.id);
  expect(model.state.gems).toBe(20);
  expect(building.level).toBe(level + 1);
  expect(building.upgradeEnd).toBeUndefined();
});

it('displays compact building times without showing zero for unfinished work', () => {
  expect([0, 0.01, 60, 3600, 86400, 90000, 604800].map(constructionTime)).toEqual([
    '0s',
    '1s',
    '1m',
    '1h',
    '1d',
    '1d 1h',
    '7d',
  ]);
});
