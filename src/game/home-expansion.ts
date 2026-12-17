import additions from '../../reference/full-client/home-19.json' with { type: 'json' };

export const homeLevels = additions.levels;
export const expandedTreasury = additions.treasury;

export const expandedPortrait = (kind: string, level: number) =>
  expandedLevel(kind, level) ? `/assets/home-19/${kind}/portrait.png` : undefined;

// A family can have older levels in the archived art and combat tables.
// Only the exact added row uses this level's portrait, scene and stats.
export function expandedLevel(kind: string, level: number) {
  const row = homeLevels[kind as keyof typeof homeLevels];
  return row?.level === level ? row : undefined;
}
