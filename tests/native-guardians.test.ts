import { guardianPatrolRadius } from '../src/game/native-guardians';
import { describe, expect, it } from 'vitest';
import { TROOP_KEYS, maxTroopLevel, type TroopKind } from '../src/game/data';
import { GameModel, makeBuilding, type Building } from '../src/game/model';
import { emptyArmy, emptySpells } from '../src/game/army';
import { guardianStats, guardianUpgrade, type GuardianKind } from '../src/game/native-guardians';
import type { GuardianDefender } from '../src/game/defenders';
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
  m.battle!.defenders!.find((d) => d.kind === 'guardian') as GuardianDefender;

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
    expect(logger).toMatchObject({ hp: 12000, range: 7, alert: 15, pushback: 1.5 });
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
    expect(m.busy).toBe(1);
    expect(th.upgradeEnd).toBeUndefined();
    expect(validateSave(m.state)).toBe(true);
    m.tick(m.guardianProgress('logger').upgradeEnd! + 1);
    expect([th.guardian, th.guardianLevel, th.level]).toEqual(['logger', 2, 18]);
    expect(validateSave(m.state)).toBe(true);
  });
  it('keeps two builders and two levels independent after switching and reloading', () => {
    const m = new GameModel();
    m.skipTutorial();
    m.townhall!.level = 18;
    m.townhall!.guardianLevel = 3;
    m.state.elixir = 60_000_000;
    const original = m.guardianOffer('smasher')!;
    expect(m.upgradeGuardian('smasher', original.key)).toBe(true);
    expect(m.guardianProgress('longshot').level).toBe(3);
    expect(m.upgradeGuardian('longshot')).toBe(true);
    expect(m.busy).toBe(2);
    expect(m.selectGuardian('logger')).toBe(true);
    expect(m.selectGuardian('smasher')).toBe(false);
    expect(m.guardianProgress('logger').level).toBe(1);
    expect(validateSave(m.state)).toBe(true);
    const restored = new GameModel(structuredClone(m.state), m.clock);
    const job = restored.guardianProgress('smasher');
    expect(job.paid).toBe(18_000_000);
    restored.state.elixir = 0;
    expect(restored.cancelGuardian('smasher', job.revision!)).toBe(true);
    expect(restored.state.elixir).toBe(Math.min(9_000_000, restored.resourceCap('elixir')));
    expect(job.paid).toBeUndefined();
    expect(restored.busy).toBe(1);
    expect(restored.cancelGuardian('smasher', job.revision!)).toBe(false);
    expect(restored.upgradeGuardian('smasher', original.key)).toBe(false);
    restored.addMagicItem('book-of-fighting');
    expect(restored.useBook('book-of-fighting', { guardian: 'longshot' })).toBe(true);
    expect(restored.guardianProgress('longshot').level).toBe(4);
    expect(restored.townhall!.guardianLevel).toBe(1);
    expect(restored.selectGuardian('longshot')).toBe(true);
    expect(restored.townhall!.guardianLevel).toBe(4);
    expect(restored.busy).toBe(0);
    expect(validateSave(restored.state)).toBe(true);
  });

  it('preserves the paid timer of a village saved before Guardians had individual jobs', () => {
    const m = new GameModel();
    m.skipTutorial();
    Object.assign(m.townhall!, { level: 18, guardian: 'smasher', guardianLevel: 2,
      improving: 'guardian', upgradeStart: m.clock, upgradeEnd: m.clock + 600_000, producerJobRevision: 4 });
    expect(validateSave(m.state)).toBe(true);
    const restored = new GameModel(structuredClone(m.state), m.clock);
    expect(restored.busy).toBe(1);
    expect(restored.selectGuardian('longshot')).toBe(true);
    restored.tick(m.clock + 600_001);
    expect(restored.guardianProgress('smasher').level).toBe(3);
    expect(restored.townhall!.guardianLevel).toBe(1);
    expect(restored.busy).toBe(0);
    expect(validateSave(restored.state)).toBe(true);
  });

  it('inspects only the available Home defender and drops the patrol on a change of selection', () => {
    const m = new GameModel();
    m.skipTutorial();
    expect(m.inspectGuardianPatrol()).toBe(false);
    m.townhall!.level = 18;
    for (const kind of ['longshot','smasher','logger'] as const) {
      for (let level = 1; level <= 5; level++) expect(guardianPatrolRadius(kind, level)).toBe(3.5);
      expect(m.selectGuardian(kind)).toBe(true);
      expect(m.guardianPatrol).toBeNull();
      expect(m.inspectGuardianPatrol()).toBe(true);
      expect(m.guardianPatrol).toBe(kind);
      expect(m.selected).toBeNull();
    }
    expect(new GameModel(structuredClone(m.state)).guardianPatrol).toBeNull();
    m.selected = m.townhall!.id;
    expect(m.guardianPatrol).toBeNull();
    m.inspectGuardianPatrol();
    m.beginEdit();
    expect(m.guardianPatrol).toBeNull();
    expect(m.inspectGuardianPatrol()).toBe(false);
    m.endEdit();
    m.inspectGuardianPatrol();
    m.state.elixir = 18_000_000;
    expect(m.upgradeGuardian('logger')).toBe(true);
    expect(m.guardianPatrol).toBeNull();
    expect(m.inspectGuardianPatrol()).toBe(false);
    m.selectGuardian('longshot');
    m.inspectGuardianPatrol();
    m.startBattle(0, true);
    expect(m.guardianPatrol).toBeNull();
    expect(m.inspectGuardianPatrol()).toBe(false);
  });

  it('saves the selected defender’s availability in a practice replay', () => {
    const m = new GameModel();
    m.skipTutorial();
    m.townhall!.level = 18;
    m.state.army.golem = 1;
    m.state.elixir = 18_000_000;
    expect(m.upgradeGuardian('longshot')).toBe(true);
    m.startBattle(0, true);
    m.activeTroop = 'golem';
    expect(m.deploy(1, 1)).toBe(true);
    m.step(.1);
    expect(m.battle!.defenders?.some(d => d.kind === 'guardian') ?? false).toBe(false);
    m.finishBattle();
    const record = parseReplayFile(JSON.stringify(makeReplayFile(m.state.raidLog![0].replay!)));
    expect(record.initial.buildings.find(b => b.kind === 'townhall')?.guardianUnavailable).toBe(true);
    const viewer = new GameModel();
    expect(viewer.openReplay(record)).toBe(true);
    viewer.step(.1);
    expect(viewer.battle!.defenders?.some(d => d.kind === 'guardian') ?? false).toBe(false);
    expect(m.townhall!.guardianUnavailable).toBeUndefined();
  });

});
