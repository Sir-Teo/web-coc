import additions from '../../reference/full-client/home-19.json' with { type: 'json' };

export const homeCombat = additions.combat;
export const homeProjectiles: Readonly<Record<string, string>> = additions.projectiles;
export const homeLevels = additions.levels;
export const expandedTreasury = additions.treasury;

export function expandedPortrait(kind: string, level: number, mode?: string) {
  if (!expandedLevel(kind, level)) return undefined;
  if (kind === 'skeletontrap' && mode === 'air') return '/assets/home-19/skeletontrap/air.png';
  return `/assets/home-19/${kind}/portrait.png`;
}

export const expandedDefense = (kind: string, level: number) => {
  const row = expandedLevel(kind, level);
  return (
    !!row &&
    (Object.hasOwn(homeCombat.traps, row.name) || Object.hasOwn(homeCombat.buildings, row.name))
  );
};

// A family can have older levels in the archived art and combat tables.
// Only the exact added row uses this level's portrait, scene and stats.
export function expandedLevel(kind: string, level: number) {
  const row = homeLevels[kind as keyof typeof homeLevels];
  return row?.level === level ? row : undefined;
}
