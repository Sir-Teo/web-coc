import { expect, it } from 'vitest';
import { GameModel } from '../src/game/model';
import {
  advanceObstacles,
  GEM_BOX,
  GEM_BOX_PERIOD,
  SHOVEL_LIMIT,
  type StashedObstacle,
} from '../src/game/obstacles';
import { parseSaveFile, saveFileText, validateSave } from '../src/game/save';

function village() {
  const m = new GameModel();
  const o = m.obstacles[0];
  o.movable = true;
  o.chargeEffect = false;
  m.selected = -o.id;
  return { m, o };
}

it('only commits a free placement on a valid editor tile and preserves identity and hidden effects', () => {
  const { m, o } = village();
  const { id, x, y } = o;
  expect(m.stashObstacle(id)).toBe(true);
  expect(m.stashObstacle(id)).toBe(false);
  expect(m.obstacles).not.toContain(o);
  const save = parseSaveFile(saveFileText(m.state).text);
  expect(save).toBeTruthy();
  const loaded = new GameModel(save!, m.clock);
  expect(loaded.previewStashedObstacle(id)).toBe(false);
  loaded.beginEdit();
  expect(loaded.previewStashedObstacle(id)).toBe(true);
  expect(loaded.placeObstacle(-1, y)).toBe(false);
  loaded.cancel();
  expect(loaded.state.stashedObstacles).toHaveLength(1);
  expect(loaded.previewStashedObstacle(id)).toBe(true);
  expect(loaded.placeObstacle(x, y)).toBe(true);
  expect(loaded.placeObstacle(x, y)).toBe(false);
  expect(loaded.obstacles.find((item) => item.id === id)).toEqual(o);
  expect(loaded.state.stashedObstacles).toHaveLength(0);
  expect(validateSave(loaded.state)).toBe(true);
});

it('rejects duplicate or recycled IDs and items with timers or invalid ownership', () => {
  const { m, o } = village();
  expect(m.stashObstacle(o.id)).toBe(true);
  const entry = m.state.stashedObstacles![0];
  for (const patch of [
    { id: m.obstacles[0].id },
    { id: m.state.obstacleGrowth!.nextId },
    { removeEnd: 1 },
    { movable: false },
    { chargeEffect: 2 },
    { kind: '__proto__' },
  ]) {
    expect(validateSave({ ...m.state, stashedObstacles: [{ ...entry, ...patch }] })).toBe(false);
  }
  expect(validateSave({ ...m.state, stashedObstacles: [entry, entry] })).toBe(false);
});

it('counts placed and stored obstacles against the package limit without spending a Shovel', () => {
  const { m } = village();
  expect(SHOVEL_LIMIT).toBe(500);
  const g = m.state.obstacleGrowth!;
  m.state.stashedObstacles = Array.from({ length: SHOVEL_LIMIT - 1 }, (): StashedObstacle => ({
    id: g.nextId++,
    kind: 'pine-tree',
    movable: true,
  }));
  expect(validateSave(m.state)).toBe(true);
  m.addMagicItem('shovel-of-obstacles');
  const count = m.magicItemCount('shovel-of-obstacles');
  expect(m.shovelObstacle(m.obstacles[1].id)).toBe(false);
  expect(m.magicItemCount('shovel-of-obstacles')).toBe(count);
  m.state.stashedObstacles.pop();
  expect(m.shovelObstacle(m.obstacles[1].id)).toBe(true);
});

it('keeps a stashed Gem Box unique across missed spawn periods', () => {
  const { m, o } = village();
  o.kind = GEM_BOX;
  expect(m.stashObstacle(o.id)).toBe(true);
  const growth = m.state.obstacleGrowth!;
  const now = growth.gemBoxAt! + 3 * GEM_BOX_PERIOD;
  growth.nextAt = now + 1;
  advanceObstacles(m.obstacles, [], growth, now, [], m.state.stashedObstacles);
  expect(m.obstacles.some((item) => item.kind === GEM_BOX)).toBe(false);
  expect(growth.gemBoxAt).toBeGreaterThan(now);
});
