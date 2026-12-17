import wagon from '../../reference/full-client/sky-wagon-19.json' with { type: 'json' };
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
// Only add the new Workshop tables. Keep the original roster and saved army keys intact.
const combat = {
  ...source,
  characters: { ...source.characters, ...wagon.characters },
  projectiles: { ...source.projectiles, ...wagon.projectiles },
  abilities: { ...source.abilities, ...wagon.abilities },
  spells: { ...source.spells, ...wagon.spells },
} as unknown as CombatTables &
  Record<NativeTable, Record<string, Record<string, string>[]>>;

// Sparse changes relative to the declared combat rows, including additional pet levels.
const updates: Partial<Record<NativeTable, Record<string, NativeRow[]>>> = {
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
      (changes ?? declared).map((_, i) =>
        Object.freeze((inherited = { ...inherited, ...declared[i], ...changes?.[i] })),
      ),
    );
    tableCache.set(name, rows);
  }
  return rows;
}
/** Level rows are ordered from level one; out-of-range requests clamp to the declared table. */
export function nativeRow(table: NativeTable, name: string, level = 1): NativeRow {
  const rows = nativeLevels(table, name);
  const index = Math.max(1, Math.min(rows.length, Math.floor(level) || 1)) - 1;
  return rows[index];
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
export function nativeGlobal(name: string, fallback = 0) {
  const row = combat.globals[name]?.[0];
  if (!row) return fallback;
  if (row.BooleanValue !== undefined) return row.BooleanValue === 'TRUE' ? 1 : 0;
  return num(row, 'NumberValue', num(row, 'NumberArray', fallback));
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
/** Supercharge rows linked from a building (mini_levels.csv), inherited like level rows. */
export function nativeSupercharges(building: string): readonly NativeRow[] {
  const declared = combat.superchargeRows[building];
  if (!declared) return [];
  let inherited: Record<string, string> = {};
  return declared.map((row) => Object.freeze((inherited = { ...inherited, ...row })));
}
