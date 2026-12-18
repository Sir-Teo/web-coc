import { expect, it } from 'vitest';
import { GameModel } from '../src/game/model';
import { constructionTime } from '../src/game/building-timer';
import {
  reviewSpeedup,
  reviewObstacleSpeedup,
  reviewPetSpeedup,
  reviewHeroSpeedup,
  reviewResearchSpeedup,
  speedupQuote,
  speedupBody,
} from '../src/ui/building-speedup';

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

it('tracks the exact pet, countdown, boost and wallet while reviewing a finish', () => {
  const { model: m } = village();
  const research = { kind: 'lassi' as const, start: m.clock, end: m.clock + 3600000 };
  m.state.pets = { levels: { lassi: 1 }, assigned: {}, research };
  const review = reviewPetSpeedup(m)!;
  expect(speedupQuote(m, review)).toMatchObject({ seconds: 3600, gems: 20, enabled: true });
  m.state.boosts = { pets: { start: m.clock, applied: m.clock, end: m.clock + 3600000 } };
  m.state.gems = 19;
  expect(speedupQuote(m, review)).toMatchObject({ seconds: 150, gems: 20, enabled: false });
  m.tick(m.clock + 60000);
  expect(speedupQuote(m, review)).toMatchObject({ seconds: 90, enabled: true });
  m.state.pets.research = { ...research };
  expect(speedupQuote(m, review).active).toBe(false);
  const replacement = reviewPetSpeedup(m)!;
  m.tick(m.clock + 90000);
  expect(speedupQuote(m, replacement).active).toBe(false);
  expect(m.petProgress.levels.lassi).toBe(2);
  expect(m.state.gems).toBe(19);
});

it('preserves a boosted hero review only across the same scheduled job', () => {
  const { model: m } = village();
  const king = (m.state.king = { level: 1, upgradeStart: m.clock, upgradeEnd: m.clock + 3600000 });
  const review = reviewHeroSpeedup(m, 'king')!;
  expect(review.line).toContain('Barbarian King');
  m.state.boosts = { builders: { start: m.clock, applied: m.clock, end: m.clock + 3600000 } };
  expect(speedupQuote(m, review)).toMatchObject({ seconds: 360, gems: 20, enabled: true });
  king.upgradeStart -= 600000;
  king.upgradeEnd -= 600000;
  expect(speedupQuote(m, review).active).toBe(true);
  king.upgradeStart++;
  expect(speedupQuote(m, review).active).toBe(false);
  king.upgradeStart--;
  m.state.king = { ...king };
  expect(speedupQuote(m, review).active).toBe(false);
});

it('settles hero and pet deadlines without charging a minimum gem', () => {
  for (const target of ['king', 'queen', 'lassi'] as const) {
    const { model: m } = village();
    const hero = { level: 1, upgradeStart: m.clock - 60000, upgradeEnd: m.clock };
    if (target === 'lassi')
      m.state.pets = {
        levels: { lassi: 1 },
        assigned: {},
        research: { kind: target, start: m.clock - 60000, end: m.clock },
      };
    else if (target === 'king') m.state.king = hero;
    else m.state.heroes = { queen: hero };
    expect(target === 'lassi' ? m.finishPetResearch() : m.finishRosterHero(target)).toBe(true);
    expect(m.state.gems).toBe(20);
    expect(target === 'lassi' ? m.petProgress.levels.lassi : m.heroProgress(target)?.level).toBe(2);
  }
});

it('quotes only the reviewed Laboratory job, including multi-day minute precision', () => {
  const { model: m } = village();
  const job = (m.state.research = {
    kind: 'swordsman' as const,
    end: m.clock + (13 * 86400 + 12 * 3600 + 1800) * 1000,
  });
  const review = reviewResearchSpeedup(m)!;
  const q = speedupQuote(m, review);
  expect(q.active).toBe(true);
  expect(speedupBody(review, q)).toContain('13d 12h 30m');
  job.end++;
  expect(speedupQuote(m, review).active).toBe(false);
  job.end = m.clock + 60000;
  expect(speedupQuote(m, review)).toMatchObject({ active: true, seconds: 60, gems: 1 });
  m.state.research = { ...job };
  expect(speedupQuote(m, review).active).toBe(false);
  const current = reviewResearchSpeedup(m)!;
  m.clock = job.end;
  expect(speedupQuote(m, current)).toMatchObject({ active: false, gems: 0 });
  m.finishResearch();
  expect(m.state.gems).toBe(20);
  expect(m.researchLevel('swordsman')).toBe(2);
});

it.each([false, true])(
  'obstacle approval is bound to one clearing timer (editing %s)',
  (editing) => {
    const { model: m } = village();
    const o = m.obstacles[0];
    m.editing = editing;
    m.selected = -o.id;
    m.state.elixir = m.state.gold = 50000;
    expect(m.removeObstacle(o.id)).toBe(true);
    const review = reviewObstacleSpeedup(m, o.id)!;
    expect(speedupQuote(m, review)).toMatchObject({ enabled: true, gems: 1 });
    m.state.gems = 0;
    expect(speedupQuote(m, review)).toMatchObject({ enabled: false, active: true });
    m.state.gems = 10;
    m.state.obstacles = [{ ...o }];
    expect(speedupQuote(m, review).active).toBe(false);
    m.state.obstacles = [o];
    m.tick(m.clock + 2000);
    m.cancelObstacleRemoval(o.id);
    m.removeObstacle(o.id);
    expect(speedupQuote(m, review).active).toBe(false);
    const second = reviewObstacleSpeedup(m, o.id)!;
    m.clock = o.removeEnd!;
    expect(speedupQuote(m, second)).toMatchObject({ enabled: false, gems: 0 });
    expect(m.finishObstacleRemoval(o.id)).toBe(true);
    expect(m.state.gems).toBe(16);
    expect(m.finishObstacleRemoval(o.id)).toBe(false);
  },
);
