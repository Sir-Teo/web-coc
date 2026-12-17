import { expect, it } from 'vitest';
import catalog from '../reference/troops/catalog.json';
import research from '../reference/troops/research-19.json';
import { GameModel, makeBuilding } from '../src/game/model';
import { SPELL_NAMES, TROOP_NAMES } from '../src/game/troop-progression';
import { SPELL_KEYS, TROOP_KEYS, isSpellKind } from '../src/game/data';
import { researchQueue, researchQuote } from '../src/ui/research-queue';
import { maxSpellLevelFor } from '../src/game/spell-progression';
import { maxTroopLevel } from '../src/game/data';
import { existsSync } from 'node:fs';
import { benefitRows, researchBenefits } from '../src/ui/research-benefits';
import { developedSave } from './fixtures/developed-village';
import { defaultSpellLevels, emptyArmy } from '../src/game/army';

function village() {
  const state = developedSave();
  state.troopLevels = emptyArmy();
  for (const kind of TROOP_KEYS) state.troopLevels[kind] = 1;
  state.spellLevels = defaultSpellLevels();
  return state;
}

it('charges the package price and schedules the package duration for each mapped revision', () => {
  const m = new GameModel(village());
  m.townhall!.level = 18;
  for (const kind of ['darkspellfactory', 'darkbarracks', 'workshop'] as const)
    m.state.buildings.push(makeBuilding(m.state.nextId++, kind, 32, 32, 1));
  for (const building of m.state.buildings) building.level = m.maxLevel(building.kind);
  let checked = 0;
  for (const kind of [...TROOP_KEYS, ...SPELL_KEYS]) {
    const spell = isSpellKind(kind);
    const name = spell ? SPELL_NAMES[kind] : TROOP_NAMES[kind];
    const group = spell ? 'spellRoster' : 'roster';
    const delta: Record<string, Record<string, { cost: number; seconds: number }>> = research[
      group
    ];
    const source: Record<string, { levels: { resource: string }[] }> = catalog[group];
    for (const [level, price] of Object.entries(delta[name] ?? {})) {
      if (spell) m.state.spellLevels![kind] = Number(level) - 1;
      else m.state.troopLevels![kind] = Number(level) - 1;
      m.state.elixir = m.state.dark = 40000000;
      const currency = m.researchResource(kind);
      expect(currency).toBe(source[name].levels[Number(level) - 1].resource);
      m.research(kind);
      expect(m.state.research, name + ' ' + level).toEqual({
        kind,
        end: m.clock + price.seconds * 1000,
      });
      expect(m.state[currency]).toBe(40000000 - price.cost);
      expect(m.state[currency === 'dark' ? 'elixir' : 'dark']).toBe(40000000);
      delete m.state.research;
      checked++;
    }
  }
  expect(checked).toBe(184);
});

it('keeps a running project’s saved deadline even when the new price table is shorter', () => {
  const state = village();
  state.troopLevels!.swordsman = 10;
  const end = state.lastTick + 261000000;
  state.research = { kind: 'swordsman', end };
  const m = new GameModel(state);
  expect(m.researchSeconds('swordsman')).toBe(217800);
  m.tick(end - 1);
  expect(m.state.research?.end).toBe(end);
  m.tick(end);
  expect(m.troopLevel('swordsman')).toBe(11);
});

it('distinguishes a completed roster from missing unlocks', () => {
  const m = new GameModel(village());
  for (const kind of TROOP_KEYS)
    m.state.troopLevels![kind] =
      catalog.roster[TROOP_NAMES[kind] as keyof typeof catalog.roster].levels.length;
  for (const kind of SPELL_KEYS)
    m.state.spellLevels![kind] =
      catalog.spellRoster[SPELL_NAMES[kind] as keyof typeof catalog.spellRoster].levels.length;
  expect(researchQueue(m)).toContain('All Upgrades Complete');
  m.state.troopLevels!.swordsman = 2;
  expect(researchQueue(m)).toContain('Upgrade the Laboratory');
});

it('reuses level comparisons across wallet updates and refreshes them on upgrades and save changes', () => {
  const m = new GameModel(village());
  const barbarian = () => {
    const q = researchQuote(m, 'swordsman');
    return { q, benefits: researchBenefits('swordsman', q.level, q.nextLevel) };
  };
  const before = barbarian();
  expect(before.q.state).toBe('ready');
  expect(before.benefits.summary).toContain('Health 45 → 54');
  m.state.elixir = 0;
  const short = barbarian();
  expect(short.q.short).toBe(true);
  expect(short.benefits).toBe(before.benefits);
  m.state.elixir = 10000;
  m.research('swordsman');
  m.tick(m.state.research!.end);
  expect(barbarian().benefits.summary).toContain('Health 54 → 65');
  m.state = village();
  expect(barbarian().benefits.summary).toBe(before.benefits.summary);
});

it('renders finite comparisons with packaged icons for every playable level', () => {
  const images = new Set<string>();
  for (const kind of [...TROOP_KEYS, ...SPELL_KEYS]) {
    const max = isSpellKind(kind) ? maxSpellLevelFor(kind) : maxTroopLevel(kind);
    for (let level = 1; level <= max; level++) {
      const { rows, summary } = researchBenefits(kind, level, Math.min(level + 1, max));
      const markup = benefitRows(kind, rows);
      expect(summary + markup, kind + ' ' + level).not.toMatch(/NaN|undefined|Infinity/);
      if (level === max) expect(markup).not.toContain('stat-gain');
      for (const [, path] of markup.matchAll(/src="([^"]+)"/g)) images.add(path);
    }
  }
  expect(images).toContain('/assets/hud-native/v19/unit-hp.png');
  expect(images).toContain('/assets/hud-native/v19/unit-damage.png');
  for (const path of images) expect(existsSync('public' + path), path).toBe(true);
});
