import { expect, it } from 'vitest';
import audit from '../reference/troops/research-gaps-19.json';
import { combatHousing, TROOP_KEYS } from '../src/game/data';
import { GameModel } from '../src/game/model';
import { combatUnitStats, TROOP_SOURCE } from '../src/game/native-units';
import { statsFor } from '../src/game/native-troops';
import { garrisonStats } from '../src/game/garrison-kinds';
import { spawnGarrisonDefender } from '../src/game/garrison-combat';
import { replayBattle, REPLAY_VERSION } from '../src/game/replay';
import { makeReplayFile, parseReplayFile } from '../src/game/replay-file';
import { researchBenefits } from '../src/ui/research-benefits';
import { attackingPekkaBattle, attackingPekkaRecording } from './fixtures/attacking-pekka';
import {
  attackingRuinKnightBattle,
  attackingRuinKnightRecording,
} from './fixtures/attacking-ruin-knight';
import { nativeDirectBattle } from './fixtures/native-direct-attacks';

it('uses the source row ordinal for each changed tier, including shifted Super Troop display levels', () => {
  const { model, data } = attackingPekkaBattle();
  const changes: Record<string, Record<number, Record<string, number[]>>> = audit.changes;
  // Switch twice to detect accidental mutation of either cache.
  for (const version of [309, 308, 309]) {
    const battle = (model.battle = replayBattle(data.initial, version));
    const index = version >= 309 ? 1 : 0;
    let checked = 0;
    for (const kind of TROOP_KEYS) {
      for (const [tier, delta] of Object.entries(changes[TROOP_SOURCE[kind]] ?? {})) {
        const level = Number(tier);
        const stats = statsFor(battle, { kind, level, id: 1 });
        const card = model.troopStats(kind, level);
        expect(card.hp).toBe(stats.hp);
        expect(card.damage).toBeCloseTo(stats.damage, 8);
        expect(card.speed).toBe(stats.speed);
        if (delta.Hitpoints) expect(stats.hp).toBe(delta.Hitpoints[index]);
        if (delta.DPS) expect(stats.dps).toBe(delta.DPS[index]);
        if (delta.Speed) expect(stats.speed).toBe(delta.Speed[index] / 100);
        if (delta.SummonLimit) expect(stats.summonLimit).toBe(delta.SummonLimit[index]);
        if (delta.SummonLifetimeLimit)
          expect(stats.summonLifetimeLimit).toBe(delta.SummonLifetimeLimit[index]);
        checked++;
      }
    }
    expect(checked).toBe(37);
  }
});

it('compares current Laboratory stats even after viewing a historical attack', () => {
  const { model } = attackingPekkaBattle(8, 308);
  expect(model.troopStats('pekka').damage).toBe(1098);
  expect(researchBenefits(model, 'pekka', 7, 8).summary).toContain('Damage 972 → 1,188');
  expect(researchBenefits(model, 'thrower', 2, 3).summary).toContain('Health 2350 → 2500');
  expect(researchBenefits(model, 'thrower', 2, 3).summary).toContain('Damage 525 → 550');
  model.battle = null;
  expect(model.troopStats('pekka', 8).damage).toBe(1188);
  expect(model.troopStats('superhogrider', 5).hp).toBe(1400);
  expect(model.troopStats('superhogrider', 4).hp).toBe(1200);
});

for (const version of [308, 309]) {
  const revised = version >= 309;
  it(`applies version ${version} to deployments, summoned health and garrison source rows`, () => {
    const { battle, unit } = nativeDirectBattle('thrower', 4, version);
    expect(unit.maxHp).toBe(revised ? 2650 : 2800);
    expect(statsFor(battle, unit).speed).toBe(revised ? 2 : 2.2);
    expect(spawnGarrisonDefender(battle, 'golemite', 8, 1, 10, 10, 0).hp).toBe(
      revised ? 1500 : 1440,
    );
    expect(garrisonStats('pekka', 8, true, battle.nativeTroopBalance19).damage).toBe(
      revised ? 1188 : 1098,
    );
    // Visual level 9 is row 6, before the first revised defensive Super Minion.
    expect(garrisonStats('superminion', 9, false, battle.nativeTroopBalance19).dps).toBe(325);
    expect(combatUnitStats('totem', 1, battle).housing).toBe(revised ? 1 : 20);
    const r = attackingRuinKnightBattle(1, version);
    expect(combatHousing(r.unit)).toBe(revised ? 18 : 20);
    expect(r.unit.maxHp).toBe(revised ? 2900 : 3100);
    r.unit.native!.effects = { frozenUntil: 100 };
    r.until(r.battle.elapsed + 2);
    expect(r.unit.maxHp - r.unit.hp).toBe(revised ? 0 : 160);
  });

  it(`preserves version ${version} siege releases and Knight attacks through portable reverse seeks`, () => {
    const viewer = new GameModel();
    const pekka = attackingPekkaRecording(version, 11.4, 8, true);
    const storage = (at: number) =>
      pekka.snapshots.find((s) => s.at === at)!.battle.buildings.find((b) => b.id === 2)!;
    expect(storage(pekka.engaged).hp - storage(pekka.first).hp).toBe(revised ? 1188 : 1098);
    for (const r of [pekka, attackingRuinKnightRecording(1, version)]) {
      expect(viewer.openReplay(parseReplayFile(JSON.stringify(makeReplayFile(r.data))))).toBe(true);
      for (const snapshot of [...r.snapshots].reverse()) {
        viewer.seekReplay(snapshot.at);
        while (viewer.replay!.seeking) viewer.step(0.05);
        expect(JSON.parse(JSON.stringify(viewer.battle))).toEqual(snapshot.battle);
      }
    }
    expect(REPLAY_VERSION).toBeGreaterThanOrEqual(309);
  });
}
