import { GameModel } from '../src/game/model';
import { makeReplayFile, parseReplayFile } from '../src/game/replay-file';
import { expect, it } from 'vitest';
import banners from '../reference/hud/hero-banners-19.json';
import { defendingHero, stepDefendingHeroes } from '../src/game/defending-heroes';
import {
  HERO_KINDS,
  HERO_UNIT,
  heroMaxLevel,
  heroRow,
  type HeroKind,
} from '../src/game/native-hero-data';
import { nativeUnitStats } from '../src/game/native-units';
import { heroDefenderBattle } from './fixtures/hero-defender-attacks';
import { attacker } from './fixtures/late-defense-battle';

function arena(kind: HeroKind, version?: number) {
  const { battle } = heroDefenderBattle(kind, 1, [], version);
  const defender = defendingHero({ kind, level: 1, x: 18, y: 18 }, 0);
  battle.defenders = [defender];
  const unit = attacker(100, 'giant', 18.5, 18);
  const hits: number[] = [];
  const step = (dt = 0.05) => {
    battle.elapsed += dt;
    stepDefendingHeroes(battle, dt, () => hits.push(Math.round(battle.elapsed * 1000)));
  };
  return { battle, defender, unit, step, hits };
}

it.each(HERO_KINDS)('matches the APK guard fields throughout the %s upgrade table', (kind) => {
  const source = banners.heroes[kind].guard;
  for (let level = 1; level <= heroMaxLevel(kind); level++) {
    const stats = nativeUnitStats(HERO_UNIT[kind], level);
    const row = heroRow(kind, level);
    expect({
      AttackRange: stats.range * 100,
      AttackSpeed: stats.rate * 1000,
      NewTargetAttackDelay: stats.newTargetDelay * 1000,
      AlertRadius: Number(row.AlertRadius),
      MaxSearchRadiusForDefender: Number(row.MaxSearchRadiusForDefender),
    }).toEqual(source);
  }
});

it.each(HERO_KINDS)('never banks idle attacks and respects first contact for %s', (kind) => {
  const { battle, defender, step, unit, hits } = arena(kind);
  const { AttackSpeed, NewTargetAttackDelay } = banners.heroes[kind].guard;
  expect(battle.nativeHeroGuard).toBe(true);
  for (let i = 0; i < 200; i++) step();
  expect(defender.cooldown).toBe(0);
  battle.units.push(unit);
  for (let i = 0; i < 100; i++) step();
  const expected = [];
  for (let t = 10000 + Math.max(50, NewTargetAttackDelay); t <= 15000; t += AttackSpeed)
    expected.push(t);
  expect(hits).toEqual(expected);
});

it('keeps a lock in the outer alert ring, then turns home immediately and settles at the banner', () => {
  const { battle, defender, unit, step } = arena('king');
  unit.x = 29;
  battle.units.push(unit);
  for (let i = 0; i < 24; i++) {
    step();
    expect(defender.target).toBe(unit.id);
  }
  expect(defender.x).toBeGreaterThan(18);
  const x = defender.x;
  unit.x = 31;
  step();
  expect(defender.target).toBeNull();
  expect(defender.x).toBeLessThan(x);
  for (let i = 0; i < 50; i++) step();
  expect(defender.x).toBeCloseTo(18, 6);
  expect(defender.y).toBeCloseTo(18, 6);
  expect(defender.path).toEqual([]);
});

it('restarts the Prince delay after a target vanishes and counts only thawed time', () => {
  const { battle, defender, unit, step, hits } = arena('prince');
  battle.units.push(unit);
  step(0.3);
  unit.hp = 0;
  battle.units.push(attacker(101, 'giant', 18, 18.5));
  defender.stunnedUntil = 0.5;
  step(0.3);
  expect(defender.cooldown).toBeCloseTo(0.35, 9);
  step(0.34);
  expect(hits).toEqual([]);
  step(0.01);
  expect(hits).toEqual([950]);
});

it('retains the historical idle burst and immediate hit in version 336', () => {
  const { battle, step, unit, hits } = arena('prince', 336);
  expect(battle.nativeHeroGuard).toBeUndefined();
  step(3);
  battle.units.push(unit);
  step();
  step();
  expect(hits).toEqual([3050, 3100]);
});

it.each([336, 337])(
  'reconstructs the defending Prince first strike after export and rewind in version %i',
  (version) => {
    const { model, battle } = heroDefenderBattle('king', 1, [], version, true);
    const defender = battle.defenders!.find((d) => d.kind === 'hero')!;
    const hits: number[] = [];
    model.onEffect = (fx) => {
      if (fx.type === 'hit' && fx.sourceId === defender.id) hits.push(battle.elapsed);
    };
    expect(model.deployNativeHero('king', 9.5, 6.5)).toBe(true);
    const snapshots = [];
    for (let i = 1; i <= 15; i++) {
      model.step(0.05);
      if (i === 2 || i === 9 || i === 14)
        snapshots.push({ at: battle.elapsed, state: JSON.parse(JSON.stringify(battle)) });
    }
    expect(hits[0]).toBeCloseTo(version === 336 ? 0.05 : 0.45, 8);
    model.finishBattle();
    const data = model.state.raidLog![0].replay!;
    expect(data.version).toBe(version);
    const viewer = new GameModel();
    expect(viewer.openReplay(parseReplayFile(JSON.stringify(makeReplayFile(data))))).toBe(true);
    for (const snapshot of snapshots.reverse()) {
      viewer.seekReplay(snapshot.at);
      while (viewer.replay!.seeking) viewer.step(0.05);
      expect(JSON.parse(JSON.stringify(viewer.battle))).toEqual(snapshot.state);
    }
  },
);

it('uses the ten-tile search ring when a moving King loses his current target', () => {
  const { battle, defender, unit, step } = arena('king');
  unit.x = 27;
  battle.units.push(unit);
  for (let i = 0; i < 25; i++) step();
  expect(defender.path.length).toBeGreaterThan(0);
  unit.hp = 0;
  const outside = attacker(102, 'giant', 28.25, 18);
  const inside = attacker(103, 'giant', 8, 18);
  battle.units.push(outside, inside);
  const before = defender.x;
  step();
  expect(defender.target).toBe(inside.id);
  expect(defender.x).toBeLessThan(before);
  expect(defender.path.at(-1)!.x).toBeLessThan(defender.home.x);
});

it('keeps the longer outstanding cooldown when the Champion switches to another unit', () => {
  const { battle, defender, unit, step, hits } = arena('champion');
  battle.units.push(unit);
  step(0.4);
  expect(hits).toEqual([400]);
  unit.hp = 0;
  battle.units.push(attacker(101, 'giant', 18, 19));
  step(0.4);
  expect(defender.cooldown).toBeCloseTo(0.8, 9);
  expect(hits).toEqual([400]);
  step(0.8);
  expect(hits).toEqual([400, 1600]);
});
