import manifest from '../../reference/troops/laboratory-art-17.json' with { type: 'json' };

// Simulation levels are ordinal, including Super Troops whose displayed level differs.
const tiers: Record<string, { level: number; shared: boolean }> = manifest.units;
export function troopArtKey(kind: string, level: number) {
  const tier = tiers[kind];
  return tier?.level === level && !tier.shared ? kind + '/lab17' : kind;
}
export function troopArtKeys(demand: ReadonlyMap<string, readonly number[]>) {
  const keys = new Set<string>();
  for (const [kind, levels] of demand)
    for (const level of levels) keys.add(troopArtKey(kind, level));
  return keys;
}
export function troopArtLevel(kind: string, level: number) {
  const tier = tiers[kind];
  return tier?.level === level && tier.shared ? level - 1 : level;
}
