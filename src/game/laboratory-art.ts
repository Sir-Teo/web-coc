import manifest from '../../reference/troops/laboratory-art-17.json' with { type: 'json' };

// Simulation levels are ordinal, including Super Troops whose displayed level differs.
const tiers: Record<string, { level: number; shared: boolean }> = manifest.units;
export function troopArtKey(kind: string, level: number) {
  const tier = tiers[kind];
  return tier?.level === level && !tier.shared ? kind + '/lab17' : kind;
}
export function troopArtLevel(kind: string, level: number) {
  const tier = tiers[kind];
  return tier?.level === level && tier.shared ? level - 1 : level;
}
