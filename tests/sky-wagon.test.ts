import { migrateSave, validateSave } from '../src/game/save';
import {
  compatibleReplayVersion,
  REPLAY_VERSION,
  replayBattle,
  validateReplay,
} from '../src/game/replay';
import { GameModel, makeBuilding } from '../src/game/model';
import { makeReplayFile, parseReplayFile } from '../src/game/replay-file';
import { expect, it } from 'vitest';
import { nativeRow, num, seconds, text } from '../src/game/native-data';
import { castNativeSpell } from '../src/game/native-spells';
import { nativeDirectBattle } from './fixtures/native-direct-attacks';

for (const level of [1, 2, 3, 4]) {
  it(`releases level ${level} Sky Wagon reinforcements on their own schedules`, () => {
    const { battle, model } = nativeDirectBattle('archer');
    const unit = nativeRow('characters', 'Air Troop Launcher', level);
    const barrel = nativeRow('projectiles', text(unit, 'Projectile'));
    const impact = battle.elapsed + seconds(barrel, 'FixedTravelTime');
    expect(impact - battle.elapsed).toBeCloseTo(1.5);
    expect(num(unit, 'AttackCount')).toBe(level < 3 ? 4 : 5);
    const cast = castNativeSpell(
      battle,
      text(barrel, 'HitSpell'),
      num(barrel, 'HitSpellLevel'),
      'attack',
      9,
      9,
      { at: impact, immediate: true },
    );
    const advance = (at: number) => {
      while (battle.elapsed < impact + at - 1e-9) model.step(0.05);
    };
    advance(0.05);
    expect(cast.released).toBe(0);
    advance(0.2);
    expect(cast.summonGroups).toEqual([level < 3 ? 1 : 2, 1, 0]);
    advance(0.4);
    const count = Math.min(4, level + 1);
    expect(cast.summonGroups).toEqual([count, 1, 0]);
    advance(0.8);
    expect(cast.ended).toBe(true);
    const cargo = battle.units.filter((u) => u.kind !== 'archer');
    expect(cargo).toHaveLength(count + 2);
    const minions = cargo.filter((u) => u.kind === 'minion');
    expect(minions).toHaveLength(count);
    minions.forEach((u, i) => {
      expect(u.level).toBe(9 + level);
      expect(u.spawnedAt).toBeCloseTo(impact + (0.4 * (i + 1)) / count, 7);
    });
    expect(cargo.find((u) => u.kind === 'balloon')).toMatchObject({
      level: 8 + level,
      spawnedAt: expect.closeTo(impact + 0.2, 7),
    });
    expect(cargo.find((u) => u.kind === 'babydragon')).toMatchObject({
      level: 7 + level,
      spawnedAt: expect.closeTo(impact + 0.6, 7),
    });
  });
}

it('keeps overlapping payload counters independent while sharing the same spell level', () => {
  const { battle, model } = nativeDirectBattle('archer');
  const drop = (delay: number) =>
    castNativeSpell(battle, 'AirTroopSummon', 3, 'attack', 9, 9, {
      at: battle.elapsed + delay,
      immediate: true,
    });
  const first = drop(0);
  const second = drop(0.2);
  for (let i = 0; i < 8; i++) model.step(0.05);
  expect(first.summonGroups).toEqual([4, 1, 0]);
  expect(second.summonGroups).toEqual([2, 1, 0]);
  for (let i = 0; i < 9; i++) model.step(0.05);
  expect(first.ended && second.ended).toBe(true);
  expect(battle.units.filter((u) => u.kind !== 'archer')).toHaveLength(12);
});

for (const level of [1, 2, 3, 4]) {
  it(`flies level ${level} barrels after manual release and replays their landing`, () => {
    const r = nativeDirectBattle('skywagon', level);
    expect(r.unit.native?.siege).toBe(true);
    expect(r.unit.hp).toBe(3400 + 200 * level);
    expect(
      r.battle.nativeMinionWindup &&
        r.battle.nativeBalloonWindup &&
        r.battle.nativeBabyDragonWindup,
    ).toBe(true);
    r.untilAttacks(1);
    const shot = r.battle.projectiles!.find((p) => p.sourceId === r.unit.id)!;
    expect(shot.launched).toBeCloseTo(2, 1);
    expect(shot.impact - shot.launched).toBeCloseTo(1.5);
    expect(shot.native?.name).toBe('Air Troop Launcher Barrel' + level);
    expect(r.model.endSiege()).toBe(true);
    r.until(shot.impact + 0.7);
    expect(r.battle.units.filter((u) => u.kind === 'minion')).toHaveLength(Math.min(4, level + 1));
    expect(r.battle.units.find((u) => u.kind === 'babydragon')?.level).toBe(7 + level);
    const at = r.battle.elapsed;
    const expected = JSON.parse(JSON.stringify(r.battle));
    r.step();
    r.model.finishBattle();
    const viewer = new GameModel();
    expect(
      viewer.openReplay(
        parseReplayFile(JSON.stringify(makeReplayFile(r.model.state.raidLog![0].replay!))),
      ),
    ).toBe(true);
    viewer.seekReplay(at);
    while (viewer.replay!.seeking) viewer.step(0.05);
    expect(JSON.parse(JSON.stringify(viewer.battle))).toEqual(expected);
  });
}

it('requires Workshop 9, uses reserve space and releases cargo once on the last barrel', () => {
  const model = new GameModel();
  model.state.obstacles = [];
  model.state.king = undefined;
  const workshop = makeBuilding(3, 'workshop', 25, 10, 8);
  model.state.buildings = [
    makeBuilding(1, 'townhall', 30, 30, 17),
    makeBuilding(2, 'clancastle', 30, 20, 9),
    workshop,
    ...Array.from({ length: 7 }, (_, i) =>
      makeBuilding(10 + i, 'goldstorage', 13 + 4 * (i % 3), 10 + 4 * Math.floor(i / 3), 18),
    ),
  ];
  model.state.nextId = 100;
  model.clearArmy();
  expect(model.troopUnlocked('skywagon')).toBe(false);
  workshop.level = 9;
  expect(model.troopUnlocked('skywagon')).toBe(true);
  model.train('skywagon', 2);
  expect(model.state.army.skywagon).toBe(2);
  expect(model.siegeCount).toBe(2);
  model.startBattle(0, true, 'valley-v1', undefined, [{ kind: 'giant', level: 5, count: 1 }]);
  const battle = model.battle!;
  model.activeTroop = 'skywagon';
  expect(model.deploy(10, 11)).toBe(true);
  expect(model.deploy(10, 11)).toBe(false);
  const wagon = battle.units[0];
  const launches: number[] = [];
  for (let tick = 0; tick < 900 && !battle.finished && !wagon.spent; tick++) {
    model.step(0.05);
    const shot = battle.projectiles?.find((p) => p.sourceId === wagon.id);
    if (shot && !launches.includes(shot.launched)) launches.push(shot.launched);
  }
  expect(launches).toHaveLength(4);
  expect(launches[1] - launches[0]).toBeCloseTo(8, 1);
  expect(battle.siegeCargo?.released).toBe(true);
  expect(wagon.spent).toBe(true);
  expect(model.endSiege()).toBe(false);
  const previous = battle.units.filter((u) => u.kind === 'minion').length;
  for (let i = 0; i < 44; i++) model.step(0.05);
  expect(battle.units.filter((u) => u.kind === 'minion')).toHaveLength(previous + 2);
  expect(battle.units.filter((u) => u.kind === 'giant')).toHaveLength(1);
});

it('upgrades ordinary village armies while keeping version 306 snapshots on the old roster', () => {
  const original = new GameModel().state;
  const army = { ...original.army };
  delete (army as Partial<typeof army>).skywagon;
  const old = { ...original, army, lastArmy: { ...army } };
  const next = migrateSave(old);
  expect(validateSave(next)).toBe(true);
  expect(next).toMatchObject({ army: { skywagon: 0 }, lastArmy: { skywagon: 0 } });
  expect(old.army).not.toHaveProperty('skywagon');
  const r = nativeDirectBattle('archer', 1, 306);
  r.until(0.5);
  r.model.finishBattle();
  const replay = r.model.state.raidLog![0].replay!;
  for (const counts of [replay.initial.army, replay.initial.troopLevels])
    delete (counts as Partial<typeof counts>).skywagon;
  expect(validateReplay(replay)).toBe(true);
  const restored = parseReplayFile(JSON.stringify(makeReplayFile(replay)));
  const state = replayBattle(restored.initial, restored.version);
  for (const counts of [state.carriedArmy, state.remaining, state.troopLevels])
    expect(counts).not.toHaveProperty('skywagon');
  replay.initial.army.skywagon = 1;
  expect(validateReplay(replay)).toBe(false);
});

it('accepts every released battle version from 34 through the current ruleset', () => {
  for (let version = 34; version <= REPLAY_VERSION; version++)
    expect(compatibleReplayVersion(version)).toBe(true);
  for (const invalid of [33, REPLAY_VERSION + 1, 300.5, NaN, Infinity, null, '307'])
    expect(compatibleReplayVersion(invalid)).toBe(false);
});
