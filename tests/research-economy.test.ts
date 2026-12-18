import { expect, it, vi } from 'vitest';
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
    m.state.troopLevels![kind] = maxTroopLevel(kind);
  for (const kind of SPELL_KEYS)
    m.state.spellLevels![kind] = maxSpellLevelFor(kind);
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


it('shares facility and storage reads across the queue but refreshes them on the next opening', () => {
  const m = new GameModel(village());
  m.state.dark = m.state.elixir = 0;
  const lab = m.laboratory!;
  const level = vi.spyOn(m, 'laboratory', 'get');
  const storage = vi.spyOn(m, 'resourceCap');
  expect(researchQueue(m)).toContain('Laboratory level 1');
  expect(level).toHaveBeenCalledTimes(1);
  expect(storage.mock.calls.map(([key])=>key).sort()).toEqual(['dark','elixir']);
  lab.level = 2;
  expect(researchQueue(m)).toContain('Laboratory level 2');
  expect(level).toHaveBeenCalledTimes(2);
  expect(storage).toHaveBeenCalledTimes(4);
});

it('gives every spell upgrade a visible gain and keeps its final stats at maximum level', () => {
  for (const kind of SPELL_KEYS) {
    const max = maxSpellLevelFor(kind);
    const final = researchBenefits(kind, max, max).rows;
    const labels = final.map(([label]) => label).sort();
    expect(labels.length, kind).toBeGreaterThan(0);
    for (let level = 1; level <= max; level++) {
      const { rows } = researchBenefits(kind, level, Math.min(level + 1, max));
      const markup = benefitRows(kind, rows);
      const id = kind + ' ' + level;
      expect(rows.map(([label]) => label).sort(), id).toEqual(labels);
      expect(markup.match(/class="stat-bar"/g), id).toHaveLength(rows.length);
      expect(markup.match(/<img /g), id).toHaveLength(rows.length);
      const gains = rows.filter(([, now, next]) => now !== next);
      expect(markup.match(/class="stat-gain"/g) ?? [], id).toHaveLength(gains.length);
      if (level < max) expect(rows[0][1], id).not.toBe(rows[0][2]);
      else expect(gains, id).toHaveLength(0);
    }
  }
});

it('shows radius-only Haste research and Earthquake gaining its first defender damage', () => {
  const haste = researchBenefits('haste', 6, 7).rows;
  expect(haste[0]).toEqual(['Radius', '4 tiles', '5 tiles']);
  expect(benefitRows('haste', haste)).toContain('left:80.0%;width:20.0%');
  expect(researchBenefits('earthquake', 1, 2).rows).toContainEqual(['Radius', '3.5 tiles', '3.8 tiles']);
  const quake = researchBenefits('earthquake', 5, 6).rows;
  expect(quake[0]).toEqual(['Ground defender damage per cast', '0%', '5%']);
  expect(benefitRows('earthquake', quake)).toContain('left:0.0%;width:34.5%');
});

it('matches the combat rate, healing and destruction damage for every Laboratory troop tier', async () => {
  const { combatUnitStats } = await import('../src/game/native-units');
  const { superOriginal } = await import('../src/game/special-troops');
  const { damageNumber } = await import('../src/ui/menu-controls');
  const { flameFlingerBurstStats } = await import('../src/game/native-flame-flinger');
  for (const kind of TROOP_KEYS.filter((k) => !superOriginal(k))) {
    const max = maxTroopLevel(kind);
    for (let level = 1; level <= max; level++) {
      const id = kind + ' ' + level;
      const { rows } = researchBenefits(kind, level, Math.min(level + 1, max));
      const markup = benefitRows(kind, rows);
      expect(markup.match(/<img /g), id).toHaveLength(rows.length);
      expect(markup.includes('stat-gain'), id).toBe(level < max);
      expect(new Set(rows.map(([label]) => label)).size, id).toBe(rows.length);
      for (const column of [1, 2]) {
        const actual = new Map(rows.map((row) => [row[0], row[column]]));
        const tier = Math.min(max, level + column - 1);
        const stats = combatUnitStats(kind, tier);
        expect(actual.get('Health'), id).toBe(String(stats.hp));
        if (stats.bunker || stats.consumeDebris) {
          expect(actual.get('Direct attack'), id).toBe('None');
          expect(actual.has('Damage per second'), id).toBe(false);
        } else if (stats.heal) {
          expect(actual.get('Healing per second'), id).toBe(damageNumber(stats.heal / stats.rate));
          if (stats.heroMultiplier !== 1)
            expect(actual.get('Hero healing per second'), id).toBe(
              damageNumber((stats.heal / stats.rate) * stats.heroMultiplier),
            );
        } else {
          expect(rows[1][column], id).toBe(damageNumber(stats.dps));
          if (kind === 'flameflinger')
            expect(actual.get('Damage per projectile'), id).toBe(
              damageNumber(flameFlingerBurstStats(tier).damage),
            );
          else if (stats.rate !== 1) expect(rows[2][column], id).toBe(damageNumber(stats.damage));
        }
        if (stats.deathDamage)
          expect(actual.get('Damage on destruction'), id).toBe(damageNumber(stats.deathDamage));
        if (kind === 'wallbreaker')
          expect(actual.get('Death damage vs walls'), id).toBe(
            damageNumber(stats.deathDamage * stats.preferredMultiplier),
          );
      }
    }
  }
});
