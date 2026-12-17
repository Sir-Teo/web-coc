import { expect, it } from 'vitest';
import { GameModel } from '../src/game/model';
import { itemStats } from '../src/game/native-hero-data';
import { heroStatsFor } from '../src/game/native-heroes';
import { statsFor } from '../src/game/native-troops';
import { hurtUnit } from '../src/game/native-status';
import { REPLAY_VERSION } from '../src/game/replay';
import { equipmentAttributes } from '../src/ui/equipment-attributes';
import { epicShopPreview } from '../src/ui/epic-shop';
import { heroRegenerationBattle } from './fixtures/hero-regeneration';
import { frostFlakeBattle } from './fixtures/native-frost-flake';
import { heroDefenderBattle } from './fixtures/hero-defender-attacks';
import { equipmentDashDefenderRecording } from './fixtures/equipment-dash-defenders';

it('uses the packaged order in the inspector and in the shop, without empty bonuses', () => {
  expect(equipmentAttributes('fire-heart', 18).slice(0, 3)).toEqual([
    ['Regeneration per pulse', '140'],
    ['Hitpoint increase', '+5,150'],
    ['Death explosion damage', expect.any(String)],
  ]);
  expect(equipmentAttributes('rocket-backpack', 1).map(([label]) => label)).toEqual([
    'Damage along path',
    'Hitpoint recovery',
    'Damage per second',
    'Hitpoint increase',
    'Path radius',
    'Activation delay',
    'Dash speed',
  ]);
  expect(equipmentAttributes('rocket-backpack', 1)).toContainEqual(['Activation delay', '0.15s']);
  expect(epicShopPreview('meteor-staff', 1).attributes.map(([label]) => label)).toEqual([
    'Damage per second',
    'Hitpoint increase',
    'Interval',
  ]);
  expect(epicShopPreview('frozen-arrow', 27).attributes).toEqual([
    ['Target slowdown', '70%'],
    ['Slow duration', '3s'],
    ['Damage per second', '+175'],
  ]);
});

it.each([
  [304, 168, 0.65],
  [REPLAY_VERSION, 175, 0.7],
])('fires a level 27 Frozen Arrow using version %i damage and slow', (version, bonus, percent) => {
  const { model, battle } = heroDefenderBattle(
    'queen',
    1,
    [{ slug: 'frozen-arrow', level: 27 }],
    version,
  );
  expect(model.deployNativeHero('queen', 5, 5)).toBe(true);
  const queen = battle.nativeHeroes![0];
  const unit = battle.units.find((entry) => entry.id === queen.unitId)!;
  const stats = statsFor(battle, unit);
  const base = heroStatsFor({ ...queen, items: [] }, 18);
  expect(stats.dps - base.dps).toBeCloseTo(bonus);
  expect(stats.frostPercent).toBe(percent);
  for (let step = 0; step < 20 && !battle.projectiles?.length; step++) model.step(0.05);
  const shot = battle.projectiles?.find((p) => p.sourceId === queen.unitId);
  expect(shot?.native?.frost).toEqual({ seconds: 3, percent });
  expect(shot?.damage).toBeCloseTo(stats.damage);
});

it.each([
  [304, 0],
  [REPLAY_VERSION, 84],
])('applies the Frost Flake bonus to normal attacks in version %i', (version, bonus) => {
  const { battle, championId } = frostFlakeBattle(27, version);
  const unit = battle.units.find((entry) => entry.id === championId)!;
  const base = heroStatsFor({ ...battle.nativeHeroes![0], items: [] }, 18);
  expect(statsFor(battle, unit).dps - base.dps).toBeCloseTo(bonus);
  expect(itemStats('frost-charm', 1).dps).toBe(18);
});

it.each([
  [304, 5600, 23, 150],
  [REPLAY_VERSION, 5150, 0, 140],
])(
  'keeps version %i Fire Heart health, damage and real healing pulses together',
  (version, hp, dps, heal) => {
    const { battle, hero, unit, model } = heroRegenerationBattle('fire-heart', 18, version);
    const base = heroStatsFor({ ...hero, items: [] }, 18);
    expect(unit.maxHp - base.hp).toBeCloseTo(hp);
    expect(statsFor(battle, unit).dps - base.dps).toBeCloseTo(dps);
    hurtUnit(battle, unit, 500);
    const wounded = unit.hp;
    for (let i = 0; i < 19; i++) model.step(0.05);
    expect(unit.hp).toBe(wounded);
    model.step(0.05);
    expect(unit.hp).toBeCloseTo(wounded + heal);
  },
);

it('holds Rocket Backpack for 150 ms, including a backward seek, and preserves immediate version 304 dashes', () => {
  const { data } = equipmentDashDefenderRecording();
  const viewer = new GameModel();
  const distance = (time: number) => {
    viewer.seekReplay(time);
    while (viewer.replay!.seeking) viewer.step(0.05);
    const duke = viewer.battle!.units.find((u) => u.kind === 'dragonduke')!;
    return Math.hypot(duke.x - 8, duke.y - 8);
  };
  expect(viewer.openReplay(data)).toBe(true);
  expect(distance(1.75)).toBeCloseTo(0);
  expect(distance(1.8)).toBeCloseTo(0.75);
  expect(distance(1.7)).toBeCloseTo(0);
  expect(viewer.openReplay({ ...data, version: 304 })).toBe(true);
  expect(distance(1.75)).toBeCloseTo(2.25);
});
