import { magicInventoryView } from '../src/ui/magic-inventory';
import { expect, it, vi } from 'vitest';
import { GameModel, makeBuilding } from '../src/game/model';
import { builderMenu } from '../src/game/builder-menu';
import { startHelperJob } from '../src/game/helpers';
import { buildingFinishAt } from '../src/game/work-forecast';
import { watchBuilderQueue } from '../src/ui/builder-queue';
import { reviewSpeedup, speedupQuote } from '../src/ui/building-speedup';
import { developedSave } from './fixtures/developed-village';

const hour = 3600000;
it('sorts by completion with an Apprentice, keeps a boosted tick cheap and charges for outstanding work', () => {
  const m = new GameModel(developedSave());
  const mine = m.state.buildings.find((b) => b.kind === 'goldmine')!;
  const level = mine.level;
  const now = m.clock;
  mine.upgradeStart = now;
  mine.upgradeEnd = now + 7 * hour;
  m.state.king = { level: 1, upgradeStart: now, upgradeEnd: now + 6 * hour };
  m.state.helpers = { builder: { level: 4 } };
  startHelperJob('builder', m.state.helpers.builder!, { building: mine.id, level }, now);
  m.addMagicItem('builder-potion');
  expect(m.usePotion('builder-potion')).toBe(true);
  m.addMagicItem('book-of-everything');
  const before = structuredClone(m.state);
  const menu = builderMenu(m);
  const watch = watchBuilderQueue(m, menu);
  const end = now + hour / 2;
  expect(menu.jobs.slice(0, 2)).toMatchObject([
    { id: mine.id, end },
    { hero: 'king', end: now + 0.6 * hour },
  ]);
  expect(speedupQuote(m, reviewSpeedup(mine))).toMatchObject({
    seconds: 1800,
    gems: m.finishCost(mine),
  });
  expect(magicInventoryView(m, 'book-of-everything').books.slice(0, 2)).toMatchObject([
    { target: { building: mine.id }, finishAt: end, end: mine.upgradeEnd },
    { target: { hero: 'king' }, finishAt: now + 0.6 * hour },
  ]);
  expect(m.state).toEqual(before);
  m.tick(now + 1000);
  expect(watch.current(m)).toBe(true);
  m.tick(end - 1);
  expect(mine.level).toBe(level);
  m.tick(end);
  expect(mine.level).toBe(level + 1);
  expect(watch.current(m)).toBe(false);
});

it('forecasts recurring work through a snack and ignores assignments to a different level', () => {
  const m = new GameModel(developedSave());
  const mine = m.state.buildings.find((b) => b.kind === 'goldmine')!;
  const level = mine.level;
  mine.upgradeStart = m.clock;
  mine.upgradeEnd = m.clock + 60 * hour;
  m.addMagicItem('builder-bite');
  expect(m.useSnack('builder-bite')).toBe(true);
  m.state.helpers = { builder: { level: 2 } };
  const helper = m.state.helpers.builder!;
  startHelperJob('builder', helper, { building: mine.id, level: level + 1 }, m.clock, true);
  expect(buildingFinishAt(m, mine)).toBe(m.clock + 59 * hour);
  startHelperJob('builder', helper, { building: mine.id, level }, m.clock, true);
  const end = buildingFinishAt(m, mine);
  expect(end).toBeLessThan(m.clock + 57 * hour);
  m.tick(end - 1);
  expect(mine.level).toBe(level);
  m.tick(end);
  expect(mine.level).toBe(level + 1);
});

it('reads builder capacity once for a large village', () => {
  const m = new GameModel(developedSave());
  for (let i = 0; i < 100; i++)
    m.state.buildings.push(makeBuilding(m.state.nextId++, 'cannon', 3, 3, 1));
  const builders = vi.spyOn(m, 'builders', 'get');
  const busy = vi.spyOn(m, 'busy', 'get');
  const menu = builderMenu(m);
  expect(
    [...menu.suggested, ...menu.other].find((o) => o.kind === 'cannon' && o.level === 1)!.ids
      .length,
  ).toBeGreaterThanOrEqual(100);
  expect(builders).toHaveBeenCalledTimes(1);
  expect(busy).not.toHaveBeenCalled();
});
