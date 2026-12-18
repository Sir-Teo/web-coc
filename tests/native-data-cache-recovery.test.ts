import { expect, it } from 'vitest';
import laboratory from '../reference/troops/laboratory-17.json' with { type: 'json' };
import shrine from '../reference/hud/guardians-19.json' with { type: 'json' };
import heroes from '../reference/full-client/hero-upgrades-19.json' with { type: 'json' };
import home from '../reference/full-client/home-19.json' with { type: 'json' };
import pets from '../reference/full-client/pets-19.json' with { type: 'json' };
import wagon from '../reference/full-client/sky-wagon-19.json' with { type: 'json' };
import source from '../reference/full-client/combat.json' with { type: 'json' };
import { nativeLevels, nativeRow, type NativeTable } from '../src/game/native-data';

const tables: NativeTable[] = [
  'characters',
  'heroes',
  'pets',
  'items',
  'spells',
  'abilities',
  'buildings',
  'traps',
  'weapons',
  'projectiles',
  'guardians',
  'upgrades',
];

it('preserves every pinned inherited row, frozen identity and level clamp across table caches', () => {
  let records = 0;
  for (const table of tables) {
    type Entries = Record<string, Record<string, string>[]>;
    const entries: Entries = { ...source[table] };
    if (
      table === 'characters' ||
      table === 'abilities' ||
      table === 'spells' ||
      table === 'projectiles'
    )
      Object.assign(entries, wagon[table]);
    if (table === 'buildings') Object.assign(entries, home.combat.families);
    if (table === 'spells' || table === 'projectiles') Object.assign(entries, home.combat[table]);
    if (table === 'abilities' || table === 'characters' || table === 'buildings' || table === 'traps') {
      const additions = table === 'abilities' ? heroes.abilities : home.combat[table];
      for (const [name, extra] of Object.entries(additions)) entries[name] = [...entries[name], extra];
    }
    if (table === 'abilities' || table === 'characters' || table === 'spells' || table === 'guardians') {
      for (const [name, rows] of Object.entries(shrine.combat[table]))
        entries[name] = [...entries[name], ...rows];
    }
    if (table === 'projectiles') Object.assign(entries, laboratory.combat.projectiles);
    if (table === 'characters' || table === 'spells' || table === 'abilities')
      for (const [name, row] of Object.entries(laboratory.combat[table]))
        entries[name] = [...entries[name], row];
    const overrides: Entries = table === 'heroes' ? heroes.heroes
      : table === 'pets' || table === 'abilities' ? pets[table] : {};
    for (const [name, declared] of Object.entries(entries)) {
      const inherited: Record<string, string> = {};
      const changes = overrides[name];
      const expected = Array.from({ length: changes?.length ?? declared.length }, (_, i) => {
        Object.assign(inherited, declared[i], changes?.[i]);
        return { ...inherited };
      });
      if (table === 'buildings' && name === 'Air Defense') {
        // The v19 rebalance must leave the archived combat source untouched.
        expect(source.buildings['Air Defense'][15].Hitpoints).toBe('2000');
        expected[15].Hitpoints = '2050';
      }
      const actual = nativeLevels(table, name);
      expect(actual, `${table}/${name}`).toEqual(expected);
      expect(Object.isFrozen(actual)).toBe(true);
      expect(actual.every(Object.isFrozen)).toBe(true);
      expect(nativeLevels(table, name)).toBe(actual);
      for (const [index, row] of actual.entries()) {
        expect(nativeRow(table, name, index + 1)).toBe(row);
      }
      expect(nativeRow(table, name, 0)).toBe(actual[0]);
      expect(nativeRow(table, name, Number.NaN)).toBe(actual[0]);
      expect(nativeRow(table, name, Number.POSITIVE_INFINITY)).toBe(actual.at(-1));
      records++;
    }
  }
  expect(records).toBeGreaterThan(100);
});

it('does not alias records with the same name in different source tables', () => {
  const seen = new Map<string, NativeTable>();
  let sharedNames = 0;
  for (const table of tables) {
    for (const name of Object.keys(source[table])) {
      const prior = seen.get(name);
      if (prior) {
        expect(nativeLevels(table, name)).not.toBe(nativeLevels(prior, name));
        sharedNames++;
      } else seen.set(name, table);
    }
  }
  expect(sharedNames).toBeGreaterThan(0);
});

it('retains the missing-record error without caching a false result', () => {
  for (let attempt = 0; attempt < 2; attempt++) {
    expect(() => nativeLevels('characters', '__recovery_missing_record__')).toThrow(
      'Missing native characters record: __recovery_missing_record__',
    );
  }
});
