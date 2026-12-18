import { applyRecord, type PackedRecord, type RecordDictionary } from './packed-records';
import heroic from '../../reference/troops/heroic-19.json' with { type: 'json' };
import { addedRows } from './equipment-additions';
import construction from '../../reference/shop/construction-19.json' with { type: 'json' };
import { homeCombat } from './home-expansion';
import laboratory from '../../reference/troops/laboratory-17.json' with { type: 'json' };
import research from '../../reference/troops/research-gaps-19.json' with { type: 'json' };
import wagon from '../../reference/full-client/sky-wagon-19.json' with { type: 'json' };
import shrine from '../../reference/hud/guardians-19.json' with { type: 'json' };
import heroChanges from '../../reference/full-client/hero-upgrades-19.json' with { type: 'json' };
import petChanges from '../../reference/full-client/pets-19.json' with { type: 'json' };
import source from '../../reference/full-client/combat.json' with { type: 'json' };

/**
 * Pinned client 18.400.21 Home Village combat tables (scripts/import-native-combat.py).
 * Each record lists level rows; later rows carry only changed columns and inherit the rest.
 * Absent numeric columns read as zero and absent flags as false, exactly like the client.
 */
export type NativeTable =
  | 'characters'
  | 'heroes'
  | 'pets'
  | 'items'
  | 'spells'
  | 'abilities'
  | 'buildings'
  | 'traps'
  | 'weapons'
  | 'projectiles'
  | 'guardians'
  | 'upgrades';
export type NativeRow = Readonly<Record<string, string>>;
interface CombatTables {
  rowDictionary?: RecordDictionary;
  clientVersion: string;
  roster: Record<
    'troops' | 'super' | 'siege' | 'heroes' | 'pets' | 'spells' | 'buildings' | 'traps',
    string[]
  >;
  townhall: Record<string, string>[];
  globals: Record<string, Record<string, string>[]>;
  superLicences: Record<string, Record<string, string>[]>;
  superchargeRows: Record<string, Record<string, string>[]>;
}
// Clone the tables extended by the supplied release. Keep archived data intact.
const combat = {
  ...source,
  buildings: { ...source.buildings, ...homeCombat.families },
  traps: { ...source.traps },
  guardians: { ...source.guardians },
  characters: { ...source.characters, ...wagon.characters },
  projectiles: { ...source.projectiles, ...wagon.projectiles, ...homeCombat.projectiles, ...laboratory.combat.projectiles },
  items: { ...source.items, ...addedRows('items') },
  abilities: { ...source.abilities, ...wagon.abilities, ...addedRows('abilities') },
  spells: { ...source.spells, ...heroic.spells, ...wagon.spells, ...homeCombat.spells, ...addedRows('spells') },
} as unknown as CombatTables &
  Record<NativeTable, Record<string, (NativeRow | PackedRecord<string>)[]>>;

// The extra destination is the only row that changes. Preserve every earlier recording.
for (const table of ['buildings', 'traps', 'characters'] as const) {
  for (const [name, row] of Object.entries(homeCombat[table]))
    combat[table][name] = [...combat[table][name], row];
}

// The appended Air Defense table is a copy. Keep archived combat rows intact.
for (const [level, hp] of Object.entries(construction.hpChanges.airdefense)) {
  const rows = combat.buildings['Air Defense'];
  const index = Number(level) - 1;
  rows[index] = { ...applyRecord({}, rows[index], combat.rowDictionary), Hitpoints: String(hp) };
}

for (const table of ['guardians', 'characters', 'spells', 'abilities'] as const) {
  for (const [name, rows] of Object.entries(shrine.combat[table]))
    combat[table][name] = [...combat[table][name], ...rows];
}

for (const table of ['characters', 'spells', 'abilities'] as const) {
  for (const [name, row] of Object.entries(laboratory.combat[table]))
    combat[table][name] = [...combat[table][name], row];
}

for (const [name, row] of Object.entries(heroChanges.abilities))
  combat.abilities[name] = [...combat.abilities[name], row];

// Sparse changes relative to the declared combat rows, including additional levels.
const updates: Partial<Record<NativeTable, Record<string, NativeRow[]>>> = {
  heroes: heroChanges.heroes as unknown as Record<string, NativeRow[]>,
  pets: petChanges.pets as unknown as Record<string, NativeRow[]>,
  abilities: petChanges.abilities as unknown as Record<string, NativeRow[]>,
};
const cache: Partial<Record<NativeTable, Map<string, readonly NativeRow[]>>> = {};
export const hasNative = (table: NativeTable, name: string) => Object.hasOwn(combat[table], name);
export function nativeLevels(table: NativeTable, name: string): readonly NativeRow[] {
  const tableCache = (cache[table] ??= new Map<string, readonly NativeRow[]>());
  let rows = tableCache.get(name);
  if (!rows) {
    const declared = combat[table][name];
    if (!declared) throw Error(`Missing native ${table} record: ${name}`);
    let inherited: Record<string, string> = {};
    const changes = updates[table]?.[name];
    rows = Object.freeze(
      (changes ?? declared).map((_, i) => {
        inherited = applyRecord({ ...inherited }, declared[i], combat.rowDictionary);
        if (changes?.[i]) Object.assign(inherited, changes[i]);
        return Object.freeze(inherited);
      }),
    );
    tableCache.set(name, rows);
  }
  return rows;
}
/** Level rows are ordered from level one. Clamp to the declared table. */
function rowAt(rows: readonly NativeRow[], level: number): NativeRow {
  return rows[Math.max(1, Math.min(rows.length, Math.floor(level) || 1)) - 1];
}
export function nativeRow(table: NativeTable, name: string, level = 1): NativeRow {
  return rowAt(nativeLevels(table, name), level);
}

// The importer verifies that every tier shares the newest tier's threshold.
// Read the archived per-level value for recordings through version 333.
const miteAbilities = laboratory.combat.abilities;
export function damagePerSpawn(
  row: NativeRow,
  fallback: number,
  battle?: { nativeMiteDamage19?: true } | null,
) {
  if (!battle || battle.nativeMiteDamage19) {
    if (row.Name === 'YetiSpawnYetiMites' || row.Name === 'SuperYetiSpawnYetiMites')
      return Number(miteAbilities[row.Name].SpawnnedTroopsPerDamage);
  }
  return num(row, 'SpawnnedTroopsPerDamage') || fallback;
}

export type SpellRules = { nativeBatSwarm19?: true };
const batCounts: Record<number, { UnitsToSpawn: number[] }> = research.spellChanges['Bat Spell'];
let batRows: NativeRow[] | undefined;

/** Use the same cast size for release timing, end-of-battle checks and previews. */
export function spellRow(name: string, level: number, battle?: SpellRules | null): NativeRow {
  if (name !== 'Bat Spell' || (battle && !battle.nativeBatSwarm19))
    return nativeRow('spells', name, level);
  batRows ??= nativeLevels('spells', name).map((row, i) => {
    const delta = batCounts[i + 1];
    return delta ? Object.freeze({ ...row, UnitsToSpawn: String(delta.UnitsToSpawn[1]) }) : row;
  });
  return rowAt(batRows, level);
}
export const nativeLevelCount = (table: NativeTable, name: string) =>
  nativeLevels(table, name).length;
export function num(row: NativeRow | undefined, key: string, fallback = 0) {
  const value = row?.[key];
  if (value === undefined || value === '') return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}
export const flag = (row: NativeRow | undefined, key: string) => row?.[key] === 'TRUE';
export const text = (row: NativeRow | undefined, key: string) => row?.[key] ?? '';
export const list = (row: NativeRow | undefined, key: string) =>
  (row?.[key] ?? '')
    .split(';')
    .map((part) => part.trim())
    .filter(Boolean);
export const numbers = (row: NativeRow | undefined, key: string) => list(row, key).map(Number);
/** Client distances are hundredths of a tile. */
export const tiles = (row: NativeRow | undefined, key: string) => num(row, key) / 100;
/** Client times are milliseconds unless a column names another unit. */
export const seconds = (row: NativeRow | undefined, key: string) => num(row, key) / 1000;
export const durationSeconds = (row: NativeRow | undefined, prefix: string) =>
  num(row, `${prefix}D`) * 86400 +
  num(row, `${prefix}H`) * 3600 +
  num(row, `${prefix}M`) * 60 +
  num(row, `${prefix}S`);
const globalCache = new Map<string, number>();
export function nativeGlobal(name: string, fallback = 0) {
  const row = combat.globals[name]?.[0];
  if (!row) return fallback;
  let cached = globalCache.get(name);
  if (cached === undefined) {
    if (row.BooleanValue !== undefined) cached = row.BooleanValue === 'TRUE' ? 1 : 0;
    else {
      const parsed = num(row, 'NumberValue', num(row, 'NumberArray', NaN));
      if (Number.isNaN(parsed)) return fallback;
      cached = parsed;
    }
    globalCache.set(name, cached);
  }
  return cached;
}
export const nativeGlobalArray = (name: string, column = 'NumberArray') =>
  (combat.globals[name] ?? []).map((row) => num(row, column));
/** Town Hall level table rows (1..18) including per-building count columns. */
export const nativeTownHall = (level: number): NativeRow =>
  combat.townhall[Math.max(1, Math.min(combat.townhall.length, Math.floor(level) || 1)) - 1];
export const nativeSuperLicence = (name: string): NativeRow | undefined =>
  combat.superLicences[name]?.[0];
export const nativeSuperLicences = () => Object.keys(combat.superLicences);
export const nativeNames = (table: NativeTable) => Object.keys(combat[table]);
const superchargeCache = new Map<string, readonly NativeRow[]>();
const EMPTY_ROWS: readonly NativeRow[] = Object.freeze([]);
/** Supercharge rows linked from a building (mini_levels.csv), inherited like level rows. */
export function nativeSupercharges(building: string): readonly NativeRow[] {
  let rows = superchargeCache.get(building);
  if (!rows) {
    const declared = combat.superchargeRows[building];
    if (!declared) return EMPTY_ROWS;
    let inherited: Record<string, string> = {};
    rows = Object.freeze(
      declared.map((row) => Object.freeze((inherited = { ...inherited, ...row }))),
    );
    superchargeCache.set(building, rows);
  }
  return rows;
}
