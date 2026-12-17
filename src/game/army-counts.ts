import type { CastlePlan } from './army';
import { TROOP_KEYS, SPELL_KEYS } from './data';

export function counts<K extends string>(value: unknown, keys: readonly K[]) {
  if (!Array.isArray(value) || value.length > keys.length) return null;
  const seen = new Set<string>(),
    result: [K, number][] = [];
  for (const entry of value) {
    if (!Array.isArray(entry) || entry.length !== 2) return null;
    const [key, count] = entry;
    const kind = keys.find((k) => k === key);
    if (
      kind === undefined ||
      seen.has(kind) ||
      !Number.isInteger(count) ||
      count < 1 ||
      count > 1000
    )
      return null;
    seen.add(kind);
    result.push([kind, count]);
  }
  return result;
}

/** The same sparse lists cross the URL and village save boundaries. */
export function readCastlePlan(value: unknown): CastlePlan | null {
  if (
    !value ||
    typeof value !== 'object' ||
    Array.isArray(value) ||
    !('troops' in value) ||
    !('spells' in value)
  )
    return null;
  const troops = counts(value.troops, TROOP_KEYS);
  const spells = counts(value.spells, SPELL_KEYS);
  return troops && spells ? { troops, spells } : null;
}
