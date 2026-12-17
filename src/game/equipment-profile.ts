import { addedEquipment } from './equipment-additions';
import profile from '../../reference/equipment/profile-19.json' with { type: 'json' };
import { nativeLevels, nativeRow, type NativeRow } from './native-data';

/** Old replay inputs identify items by name and level, so their original rows must remain available. */
export type EquipmentVersion = '18.400.21' | '19.32.20';

function profiledRows(
  table: 'items' | 'abilities',
  columns: Record<string, Record<string, number[]>>,
) {
  const changed = new Map<string, readonly NativeRow[]>();
  for (const [name, fields] of Object.entries(columns)) {
    const rows = nativeLevels(table, name).map((source, index) => {
      const row = { ...source };
      for (const [key, values] of Object.entries(fields)) row[key] = String(values[index]);
      return Object.freeze(row);
    });
    changed.set(name, rows);
  }
  return (name: string, level: number, version?: EquipmentVersion): NativeRow => {
    const rows = version !== '18.400.21' && changed.get(name);
    return rows
      ? rows[Math.max(1, Math.min(rows.length, Math.floor(level) || 1)) - 1]
      : nativeRow(table, name, level);
  };
}

export const equipmentItemRow = profiledRows('items', profile.items);
export const equipmentAbilityRow = profiledRows('abilities', profile.abilities);
export const equipmentStatBars: Readonly<Record<string, readonly string[]>> = {
  ...profile.statBars,
  ...Object.fromEntries(addedEquipment.map((e) => [e.name, e.statBars])),
};
