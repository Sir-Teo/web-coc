import { describe, expect, it } from 'vitest';
import { TROOP_KEYS, maxTroopLevel, type TroopKind } from '../src/game/data';
import { GameModel, makeBuilding, type Building } from '../src/game/model';
import { emptyArmy, emptySpells } from '../src/game/army';
import { guardianStats, guardianUpgrade, type GuardianKind } from '../src/game/native-guardians';
import type { GuardianDefender } from '../src/game/defenders';
import { replayBattle, validateReplay, REPLAY_VERSION, type ReplayData } from '../src/game/replay';
import { nativeRow } from '../src/game/native-data';
import { buildingJobDetail } from '../src/game/builder-menu';
import { validateSave } from '../src/game/save';
import { guardianFreezeBattle } from './fixtures/guardian-freeze';
import { makeReplayFile, parseReplayFile } from '../src/game/replay-file';

function arena(guardian: GuardianKind, level = 5, extra: Building[] = []) {
  const m = new GameModel();
  m.state.obstacles = [];
  m.state.buildings = [
    { ...makeBuilding(1, 'townhall', 22, 22, 18), guardian, guardianLevel: level },
    makeBuilding(2, 'goldmine', 2, 44, 1),
    ...extra,
  ];
  m.state.nextId = 5000;
  m.state.army = { ...emptyArmy(), golem: 3, swordsman: 6 };
  m.state.spells = emptySpells();
  m.state.troopLevels = Object.fromEntries(
    TROOP_KEYS.map((k) => [k, Math.min(10, maxTroopLevel(k))]),
  ) as Record<TroopKind, number>;
  m.startBattle(0, true);
  return m;
}
const run = (m: GameModel, seconds: number, step = 0.05) => {
  for (let t = 0; t < seconds - 1e-9 && !m.battle!.finished; t += step) m.step(step);
};
const guardianOf = (m: GameModel) =>
  m.battle!.defenders?.find((d) => d.kind === 'guardian') as GuardianDefender;

describe('Town Hall 18 Guardians', () => {
  it('reads Guardian stats and upgrades from the client rows', () => {
    const longshot = guardianStats('longshot', 5);
    expect(longshot).toMatchObject({ hp: 11000, range: 11, alert: 19, search: 16, splash: 1 });
    expect(longshot.damage).toBeCloseTo(810, 6);
    expect(longshot.death).toMatchObject({ damage: 1000, radius: 3.5, delay: 0.2, air: true });
    const smasher = guardianStats('smasher', 5);
    expect(smasher).toMatchObject({ hp: 16000, range: 1.25, alert: 14, search: 12, splash: 2.5 });
    expect(smasher.damage).toBeCloseTo(1260, 6);
    expect(smasher.deathSpell?.name).toBe('SmasherRageArea');
    expect(smasher.homeRage).toEqual({ damage: 0.6, speed: 1.5 });
    const logger = guardianStats('logger', 5);
    expect(logger).toMatchObject({ hp: 12000, range: 7, alert: 15, pushback: 1 });
    expect(logger.damage).toBeCloseTo(875, 6);
    expect(logger.pierce).toEqual({ radius: 1.8, extra: 6 });
    expect(guardianUpgrade('longshot', 1)).toEqual({
      level: 2,
      cost: 18_000_000,
      seconds: 7 * 86400,
      resource: 'elixir',
    });
    expect(guardianUpgrade('logger', 5)).toBeNull();
  });

  it('waits on the Town Hall until an attacker enters its alert radius, then leaps down and fights', () => {
    const m = arena('longshot');
    m.activeTroop = 'golem';
    m.deploy(46, 46);
    const golem = m.battle!.units[0];
    golem.springUntil = 1e9;
    run(m, 1);
    const g = guardianOf(m);
    expect(g.phase).toBe('waiting');
    // Move the golem inside the 19-tile alert radius.
    Object.assign(golem, { x: 24, y: 12 });
    run(m, 0.1);
    expect(g.phase).toBe('leaping');
    run(m, 0.8);
    expect(g.phase).toBe('fighting');
    run(m, 3);
    expect(golem.maxHp - golem.hp).toBeGreaterThanOrEqual(810 - 1e-6);
  });

  it('waits through a direct Freeze and preserves historical activation in old replays', () => {
    const current = guardianFreezeBattle();
    current.until(2);
    expect(current.guardian.phase).toBe('waiting');
    expect(current.guardian.frozenUntil).toBeGreaterThan(2);
    const frozen = JSON.parse(JSON.stringify(current.battle));
    const frozenAt = current.battle.elapsed;
    current.until(4.1);
    expect(current.guardian.phase).toBe('leaping');
    current.until(4.9);
    expect(current.guardian.phase).toBe('fighting');
    current.model.finishBattle();
    const viewer = new GameModel();
    const data = current.model.state.raidLog![0].replay!;
    expect(viewer.openReplay(parseReplayFile(JSON.stringify(makeReplayFile(data))))).toBe(true);
    for (const at of [frozenAt, 0, frozenAt]) {
      viewer.seekReplay(at);
      while (viewer.replay!.seeking) viewer.step(0.05);
      if (at === frozenAt) expect(JSON.parse(JSON.stringify(viewer.battle))).toEqual(frozen);
    }

    const old = guardianFreezeBattle(249);
    old.until(2);
    expect(old.guardian.phase).toBe('leaping');
    expect(old.guardian.frozenUntil).toBeUndefined();
  });

  it('enrages the Smasher when its Town Hall falls and releases Rage when it dies', () => {
    const m = arena('smasher');
    m.activeTroop = 'golem';
    m.deploy(24, 18);
    const golem = m.battle!.units[0];
    golem.springUntil = 1e9;
    run(m, 1.5);
    const g = guardianOf(m);
    expect(g.phase).toBe('fighting');
    m.battle!.buildings.find((b) => b.id === 1)!.hp = 0;
    run(m, 0.1);
    expect(g.enraged).toBe(true);
    g.hp = 0;
    g.defeatedAt = m.battle!.elapsed;
    run(m, 0.2);
    expect(m.battle!.nativeSpells?.some((c) => c.name === 'SmasherRageArea')).toBe(true);
  });

  it('rolls Logger logs through every unit in the lane and pushes them back', () => {
    const m = arena('logger');
    m.activeTroop = 'swordsman';
    const lane = [0, 1, 2].map((i) => {
      m.deploy(2, 2);
      const u = m.battle!.units.at(-1)!;
      Object.assign(u, { x: 24, y: 17 - i * 1.2, springUntil: 1e9 });
      return u;
    });
    run(m, 6);
    const hurt = lane.filter((u) => u.hp < u.maxHp || u.hp <= 0);
    expect(hurt.length).toBeGreaterThanOrEqual(2);
  });

  // The Builder's Hut turret and its Defending Builder stay with the released late family in
  // every battle that has one, so that behaviour is covered by tests/builder-hut.test.ts and
  // tests/defending-builder-replay.test.ts rather than here.

  it('chooses and upgrades the Guardian in the village', () => {
    const m = new GameModel();
    m.state.obstacles = [];
    m.state.buildings = [
      makeBuilding(1, 'townhall', 20, 20, 18),
      ...[2, 3, 4, 5, 6].map((id, i) => makeBuilding(id, 'builder', 2 + i * 3, 2, 1)),
    ];
    m.state.nextId = 1000;
    m.state.elixir = 1e9;
    expect(m.selectGuardian('logger')).toBe(true);
    expect(m.upgradeGuardian()).toBe(true);
    const th = m.state.buildings[0];
    expect(th.improving).toBe('guardian');
    expect(validateSave(m.state)).toBe(true);
    m.tick(th.upgradeEnd! + 1);
    expect([th.guardian, th.guardianLevel, th.level]).toEqual(['logger', 2, 18]);
    expect(validateSave(m.state)).toBe(true);
  });
});

it.each([
  [307, 1.5],
  [308, 1],
])('pins Logger travel for recording %i', (version, distance) => {
  const m = arena('logger');
  const setup = (m as unknown as { recording: ReplayData }).recording.initial;
  m.battle = replayBattle(setup, version);
  m.activeTroop = 'golem';
  expect(m.deploy(24, 18)).toBe(true);
  const target = m.battle.units[0];
  target.springUntil = 1e9;
  const before = { x: target.x, y: target.y };
  for (let i = 0; i < 120 && target.hp === target.maxHp; i++) m.step(0.05);
  expect(target.hp).toBeLessThan(target.maxHp);
  expect(target.airPush).toBeDefined();
  target.springUntil = undefined;
  run(m, 0.25);
  expect(Math.hypot(target.x - before.x, target.y - before.y)).toBeCloseTo(distance, 6);
});

function guardianVillage() {
  const m = new GameModel();
  m.state.obstacles = [];
  m.state.buildings = [
    { ...makeBuilding(1, 'townhall', 20, 20, 18), guardian: 'smasher' as const, guardianLevel: 2 },
    makeBuilding(2, 'builder', 3, 3, 1),
    makeBuilding(3, 'builder', 6, 3, 1),
  ];
  m.state.nextId = 1000;
  m.state.elixir = 50_000_000;
  m.state.army = { ...emptyArmy(), giant: 1 };
  return m;
}

it('keeps previously shared levels, price and training identity through switching and save reload', () => {
  const m = guardianVillage();
  const hall = m.townhall!;
  expect(guardianUpgrade('smasher', 2)).toMatchObject({ cost: 16_000_000, seconds: 7 * 86400 });
  expect(m.upgradeGuardian()).toBe(true);
  expect(m.state.elixir).toBe(34_000_000);
  expect(hall.upgradeEnd).toBe(m.clock + 7 * 86400000);
  expect(m.selectGuardian('logger')).toBe(true);
  expect(m.selectGuardian('smasher')).toBe(false);
  expect(buildingJobDetail(hall)).toContain('Smasher');
  expect(validateSave(m.state)).toBe(true);
  const restored = new GameModel(JSON.parse(JSON.stringify(m.state)));
  restored.tick(hall.upgradeEnd!);
  expect(restored.townhall).toMatchObject({
    guardian: 'logger',
    guardianLevel: 2,
    guardianRoster: { longshot: 2, smasher: 3, logger: 2 },
  });
  expect(restored.selectGuardian('smasher')).toBe(true);
  expect(restored.townhall?.guardianLevel).toBe(3);
  expect(validateSave(restored.state)).toBe(true);
  restored.townhall!.guardianRoster!.smasher = 10;
  expect(validateSave(restored.state)).toBe(false);
});

it.each([false, true])(
  'keeps only the free defender in a portable attack (switched %s)',
  (switched) => {
    const m = guardianVillage();
    expect(m.upgradeGuardian()).toBe(true);
    if (switched) expect(m.selectGuardian('longshot')).toBe(true);
    m.startBattle(0, true);
    m.activeTroop = 'giant';
    expect(m.deploy(10, 14)).toBe(true);
    run(m, 0.2);
    expect(guardianOf(m)?.guardian).toBe(switched ? 'longshot' : undefined);
    m.finishBattle();
    const data = parseReplayFile(JSON.stringify(makeReplayFile(m.state.raidLog[0].replay!)));
    expect(data.version).toBe(REPLAY_VERSION);
    expect(data.initial.buildings.find((b) => b.kind === 'townhall')?.guardianTraining).toBe(
      'smasher',
    );
    const viewer = new GameModel();
    viewer.battle = replayBattle(data.initial, data.version);
    viewer.activeTroop = 'giant';
    expect(viewer.deploy(10, 14)).toBe(true);
    run(viewer, 0.2);
    expect(guardianOf(viewer)?.guardian).toBe(switched ? 'longshot' : undefined);
  },
);

it('trains a benched Guardian at its own price while the chosen defender fights', () => {
  const m = guardianVillage();
  const th = m.townhall!;
  th.guardianRoster = { longshot: 1, smasher: 2, logger: 5 };
  expect(m.upgradeGuardian('logger')).toBe(false);
  expect(m.upgradeGuardian('longshot')).toBe(true);
  expect(m.state.elixir).toBe(32_000_000);
  expect(th.guardian).toBe('smasher');
  expect(th.guardianTraining).toBe('longshot');
  expect(m.upgradeGuardian('smasher')).toBe(false);
  expect(m.selectGuardian('longshot')).toBe(false);
  expect(validateSave(m.state)).toBe(true);
  const practice = new GameModel(structuredClone(m.state));
  practice.startBattle(0, true);
  practice.activeTroop = 'giant';
  expect(practice.deploy(10, 14)).toBe(true);
  run(practice, 0.2);
  expect(guardianOf(practice)).toMatchObject({ guardian: 'smasher', level: 2 });
  m.tick(th.upgradeEnd!);
  expect(th.guardianRoster).toEqual({ longshot: 2, smasher: 2, logger: 5 });
  expect(th.guardian).toBe('smasher');
  expect(validateSave(m.state)).toBe(true);
});

function shrineVillage(level: number) {
  const m = guardianVillage();
  m.state.buildings[0] = makeBuilding(1, 'townhall', 20, 20, 19);
  const shrine = makeBuilding(4, 'guardianshrine', 24, 29, 1);
  shrine.guardian = 'smasher';
  shrine.guardianLevel = level;
  shrine.guardianRoster = { longshot: 2, smasher: level, logger: 3 };
  m.state.buildings.push(shrine);
  return m;
}

it('requires the Shrine for Smasher 6–10 and restores the paid job without raising other Guardians', () => {
  const older = guardianVillage();
  older.townhall!.guardianLevel = 5;
  expect(older.upgradeGuardian()).toBe(false);
  older.townhall!.guardianLevel = 6;
  expect(validateSave(older.state)).toBe(false);
  let m = shrineVillage(5);
  for (let i = 0; i < 5; ++i) {
    const home = m.guardianHome!;
    m.state.elixir = 24_000_000 + i * 1_000_000;
    expect(m.upgradeGuardian('smasher')).toBe(true);
    expect(m.state.elixir).toBe(0);
    expect(home.upgradeEnd).toBe(m.clock + (12 + i / 2) * 86400000);
    expect(m.selectGuardian('logger')).toBe(true);
    expect(validateSave(m.state)).toBe(true);
    m = new GameModel(structuredClone(m.state), home.upgradeEnd!);
    expect(m.guardianHome!.guardianRoster).toEqual({ longshot: 2, smasher: 6 + i, logger: 3 });
    expect(m.selectGuardian('smasher')).toBe(true);
    expect(validateSave(m.state)).toBe(true);
    const stats = guardianStats('smasher', 6 + i);
    expect(stats.hp).toBe(17000 + i * 1000);
    expect(stats.damage / stats.interval).toBeCloseTo(750 + i * 50);
    expect(stats.deathSpell?.level).toBe(i === 4 ? 2 : 1);
  }
  expect(m.upgradeGuardian()).toBe(false);
  m.guardianHome!.guardianRoster!.smasher = 11;
  m.guardianHome!.guardianLevel = 11;
  expect(validateSave(m.state)).toBe(false);
});

it.each([319, 320])('uses the correct Smasher rage trigger in recording %i', (version) => {
  const m = shrineVillage(5);
  m.startBattle(0, true);
  const setup = (m as unknown as { recording: ReplayData }).recording.initial;
  m.battle = replayBattle(setup, version);
  m.activeTroop = 'giant';
  expect(m.deploy(31, 34)).toBe(true);
  m.battle.units[0].springUntil = 1e9;
  run(m, 1.5);
  const guardian = guardianOf(m);
  expect(guardian.phase).toBe('fighting');
  m.battle.buildings.find((b) => b.kind === 'guardianshrine')!.hp = 0;
  run(m, 0.1);
  expect(!!guardian.enraged).toBe(version === 319);
  m.battle.buildings.find((b) => b.kind === 'townhall')!.hp = 0;
  run(m, 0.1);
  expect(guardian.enraged).toBe(true);
});

it('releases a six-tile Rage on defeat at level 10 and limits older recordings', () => {
  const m = shrineVillage(10);
  m.startBattle(0, true);
  m.activeTroop = 'giant';
  expect(m.deploy(31, 34)).toBe(true);
  run(m, 1.5);
  const g = guardianOf(m);
  expect(g.maxHp).toBe(21000);
  g.hp = 0;
  g.defeatedAt = m.battle!.elapsed;
  run(m, 0.1);
  const cast = m.battle!.nativeSpells!.find((s) => s.name === 'SmasherRageArea')!;
  expect(cast.level).toBe(2);
  expect(nativeRow('spells', cast.name, cast.level).Radius).toBe('600');
  m.finishBattle();
  const data = m.state.raidLog![0].replay!;
  expect(validateReplay(data)).toBe(true);
  expect(validateReplay({ ...data, version: 319 })).toBe(false);
});
