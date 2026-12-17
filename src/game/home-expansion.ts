import additions from '../../reference/full-client/home-19.json' with { type: 'json' };

export const homeCombat = additions.combat;
export const homeProjectiles: Readonly<Record<string, string>> = additions.projectiles;
export const homeLevels = additions.levels;
export const homeFamilies = additions.families;
export const expandedTreasury = additions.treasury;

export function portraitMode(kind: string, skeleton?: string, xbow?: string, gear?: string) {
  return kind === 'multigeartower' ? gear : kind === 'xbow' ? xbow : skeleton;
}

export function expandedPortrait(kind: string, level: number, mode?: string) {
  const entry = expandedLevel(kind, level);
  if (!entry) return undefined;
  if ('portrait' in entry) return '/' + entry.portrait;
  if ((kind === 'multigeartower' && mode === 'fast') || (kind === 'xbow' && mode === 'both'))
    return `/assets/home-19/${kind}/alternate.png`;
  if (kind === 'skeletontrap' && mode === 'air') return '/assets/home-19/skeletontrap/air.png';
  return `/assets/home-19/${kind}/portrait.png`;
}

// The last level of each retired Supercharge line keeps its historical bonus.
export function retiredChargeLevel(kind: string) {
  const row = homeLevels[kind as keyof typeof homeLevels];
  if (row && Object.hasOwn(homeCombat.buildings, row.name)) return row.level - 1;
  return undefined;
}

// A family can have older levels in the archived art and combat tables.
// Only the exact added row uses this level's portrait, scene and stats.
export function expandedLevel(kind: string, level: number) {
  const row = homeLevels[kind as keyof typeof homeLevels];
  if (row?.level === level) return row;
  const family = homeFamilies[kind as keyof typeof homeFamilies];
  return family?.levels?.[level - 1];
}
