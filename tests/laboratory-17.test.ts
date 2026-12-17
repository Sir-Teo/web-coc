import { expect, it } from 'vitest';
import laboratory from '../reference/troops/laboratory-17.json';
import { defaultSpellLevels, emptyArmy } from '../src/game/army';
import { isSpellKind, SPELL_KEYS, TROOP_KEYS, maxTroopLevel } from '../src/game/data';
import { FIELD_SPELL_PROFILES, fieldSpellHistoryUntil } from '../src/game/field-spell-effects';
import { GameModel, makeBuilding } from '../src/game/model';
import { nativeRow } from '../src/game/native-data';
import { combatUnitStats } from '../src/game/native-units';
import { REPLAY_VERSION, validateReplay } from '../src/game/replay';
import { validateSave } from '../src/game/save';
import { superOriginal } from '../src/game/special-troops';
import {
  SPELL_NAMES,
  TROOP_NAMES,
  archivedTroopLimit,
  archivedSpellLimit,
} from '../src/game/troop-progression';
import { researchBenefits } from '../src/ui/research-benefits';
import { researchQuote } from '../src/ui/research-queue';
import { attackingSpellBatBattle } from './fixtures/attacking-spell-bat';
import { towerVillage } from './fixtures/towers19';

function village() {
  const save = towerVillage();
  const m = new GameModel(save);
  for (const [kind, x, y] of [
    ['laboratory', 14, 17],
    ['barracks', 8, 8],
    ['darkbarracks', 12, 8],
    ['workshop', 16, 8],
    ['spellfactory', 22, 8],
    ['darkspellfactory', 26, 8],
  ] as const)
    m.state.buildings.push(makeBuilding(m.state.nextId++, kind, x, y, kind === 'spellfactory' ? 9 : m.maxLevel(kind)));
  m.state.troopLevels = emptyArmy();
  for (const kind of TROOP_KEYS) m.state.troopLevels[kind] = archivedTroopLimit(kind);
  m.state.spellLevels = defaultSpellLevels();
  for (const kind of SPELL_KEYS) m.state.spellLevels[kind] = archivedSpellLimit(kind) || 1;
  return m;
}

it('locks each paid destination at Lab 16, then pays once, reloads and completes at Lab 17', () => {
  let m = village();
  let paid = 0;
  for (const kind of [...TROOP_KEYS, ...SPELL_KEYS]) {
    const spell = isSpellKind(kind);
    if (!spell && superOriginal(kind)) continue;
    const name = spell ? SPELL_NAMES[kind] : TROOP_NAMES[kind];
    const prices = spell ? laboratory.spellRoster : laboratory.roster;
    if (!Object.hasOwn(prices, name)) continue;
    const row = (
      prices as Record<string, { level: number; cost: number; seconds: number; resource: string }>
    )[name];
    m.state.dark = m.state.elixir = 40_000_000;
    m.laboratory!.level = 16;
    expect(researchQuote(m, kind), kind).toMatchObject({ state: 'locked', requiredLab: 17 });
    m.research(kind);
    expect(m.state.research).toBeUndefined();
    m.laboratory!.level = 17;
    expect(researchQuote(m, kind), kind).toMatchObject({
      state: 'ready',
      cost: row.cost,
      researchResource: row.resource,
      nextLevel: row.level,
    });
    const wallet = m.researchResource(kind);
    const end = m.clock + row.seconds * 1000;
    m.research(kind);
    expect(m.state.research, kind).toEqual({ kind, end });
    expect(m.state[wallet]).toBe(40_000_000 - row.cost);
    expect(validateSave(m.state), kind).toBe(true);
    const restored = new GameModel(structuredClone(m.state));
    restored.tick(end - 1);
    expect(restored.researchLevel(kind), kind).toBe(row.level - 1);
    restored.tick(end);
    expect(restored.researchLevel(kind), kind).toBe(row.level);
    expect(researchQuote(restored, kind).state).toBe('max');
    expect(validateSave(restored.state), kind).toBe(true);
    m = restored;
    paid++;
  }
  expect(paid).toBe(36);
  let derived = 0;
  for (const kind of TROOP_KEYS) {
    const original = superOriginal(kind);
    if (!original) continue;
    expect(m.troopDisplayLevel(kind), kind).toBe(m.troopLevel(original));
    expect(m.troopLevel(kind), kind).toBe(maxTroopLevel(kind));
    m.research(kind);
    expect(m.state.research).toBeUndefined();
    derived++;
  }
  expect(derived).toBe(17);
});

it('links display levels and upgraded combat stats to the same character rows', () => {
  const m = village();
  for (const kind of TROOP_KEYS) {
    const name = TROOP_NAMES[kind];
    const row = laboratory.roster[name as keyof typeof laboratory.roster];
    if (!row) continue;
    const level = maxTroopLevel(kind);
    expect(combatUnitStats(kind, level).hp, name).toBe(row.hp);
    expect(m.troopStats(kind, level).hp, name).toBe(row.hp);
    expect(nativeRow('characters', name, level).Hitpoints, name).toBe(String(row.hp));
  }
  expect(researchBenefits('lightning', 13, 14).summary).toContain('760');
  expect(researchBenefits('heal', 12, 13).summary).toContain('3,485');
  expect(researchBenefits('poison', 12, 13).summary).toContain('400');
  expect(researchBenefits('totem', 4, 5).summary).toContain('14,000');
  expect(nativeRow('projectiles', 'FireCatapultProjectile6').HitSpellLevel).toBe('6');
  expect(nativeRow('spells', 'FireSpiritExplosion', 6).PoisonDPS).toBe('145');
});

it('retains field effects for all six spells and releases the level two swarm', () => {
  for (const [name, row] of Object.entries(laboratory.spellRoster)) {
    const levels = FIELD_SPELL_PROFILES[name as keyof typeof laboratory.spellRoster].levels;
    expect(levels.at(-1)).toEqual({ ...levels.at(-2), level: row.level });
  }
  expect(fieldSpellHistoryUntil({ name: 'Bat Spell', level: 9, castAt: 0 })).toBeGreaterThan(17.6);
  const r = attackingSpellBatBattle(9);
  expect(r.unit).toMatchObject({ level: 2, maxHp: 50 });
  r.until(18);
  expect(r.battle.units.filter((u) => u.kind === 'spellbat')).toHaveLength(29);
});

it('plays new attacks while retaining earlier troop and spell ceilings on old replays', () => {
  const m = village();
  m.state.army = { ...emptyArmy(), swordsman: 1 };
  m.state.troopLevels!.swordsman = 14;
  m.startBattle(0, true);
  m.activeTroop = 'swordsman';
  expect(m.deploy(1, 45)).toBe(true);
  expect(m.battle!.units[0].maxHp).toBe(330);
  m.finishBattle();
  const replay = m.state.raidLog![0].replay!;
  expect(replay.version).toBe(REPLAY_VERSION);
  expect(validateReplay(replay)).toBe(true);
  const old = { ...structuredClone(replay), version: 320 };
  expect(validateReplay(old)).toBe(false);
  old.initial.troopLevels.swordsman = 13;
  old.initial.troopLevels.superbarbarian = archivedTroopLimit('superbarbarian');
  expect(validateReplay(old)).toBe(true);
  old.initial.spellLevels!.lightning = 14;
  expect(validateReplay(old)).toBe(false);
  expect(validateReplay({ ...old, version: REPLAY_VERSION })).toBe(true);
});
