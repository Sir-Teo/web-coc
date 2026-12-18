import { expect, it, vi } from 'vitest';
import { makeBuilding, type Building } from '../src/game/model';
import { nearestNativeBuilding } from '../src/game/native-troops';
import { nativeUnitStats } from '../src/game/native-units';
import { replayBattle } from '../src/game/replay';
import { isolatedSetup } from './fixtures/late-eagle-scattershot-battle';

const origin = { x: 1, y: 1 };
const mine = makeBuilding(10, 'goldmine', 2, 1);
const cannon = makeBuilding(20, 'cannon', 5, 1);
const air = makeBuilding(30, 'airdefense', 10, 1);
const battle = replayBattle(isolatedSetup(65, air, { lavahound: 1 }));

it('checks visibility only for candidates able to improve the current result', () => {
  const visible = vi.fn((_b: Building) => true);
  const row = [
    mine,
    ...Array.from({ length: 200 }, (_, i) =>
      makeBuilding(i + 100, 'goldmine', (i % 20) + 3, Math.floor(i / 20)),
    ),
  ];
  expect(nearestNativeBuilding(battle, origin, nativeUnitStats('lavapup'), row, visible)).toBe(
    mine,
  );
  expect(visible).toHaveBeenCalledTimes(1);
  visible.mockClear();
  expect(
    nearestNativeBuilding(
      battle,
      origin,
      nativeUnitStats('lavahound'),
      [air, cannon, ...row],
      visible,
    ),
  ).toBe(air);
  expect(visible).toHaveBeenCalledTimes(1);
});

it('retains fallback order, live visibility, and lower-ID ties for every layout order', () => {
  const twin = makeBuilding(3, 'airdefense', 1, 10);
  const troops = nativeUnitStats('lavahound');
  for (const buildings of [
    [air, twin, mine, cannon],
    [mine, cannon, twin, air],
    [cannon, air, mine, twin],
  ]) {
    const hidden = new Set<Building>();
    for (const expected of [twin, air, cannon, mine, undefined]) {
      expect(nearestNativeBuilding(battle, origin, troops, buildings, (b) => !hidden.has(b))).toBe(
        expected,
      );
      if (expected) hidden.add(expected);
    }
  }
});

it('uses the far edge and keeps sub-nanotile ID ties on either axis', () => {
  const stats = nativeUnitStats('lavapup');
  const spot = { x: 10, y: 10 };
  const front = makeBuilding(9, 'goldmine', 12, 10);
  for (const [x, y] of [
    [5, 10],
    [10, 5],
    [12, 10],
    [10, 12],
  ]) {
    const tie = makeBuilding(8, 'goldmine', x, y);
    const axis = x === 10 ? 'y' : 'x';
    const direction = tie[axis] < 10 ? -1 : 1;
    const choose = () => nearestNativeBuilding(battle, spot, stats, [front, tie], () => true);
    tie[axis] += direction * 5e-10;
    expect(choose()).toBe(tie);
    tie[axis] += direction * 2e-9;
    expect(choose()).toBe(front);
  }
});
