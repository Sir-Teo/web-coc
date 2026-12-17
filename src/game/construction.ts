import profile from '../../reference/shop/construction-19.json' with { type: 'json' };
import type { BuildingKind, Resource } from './data';

/** Each pair is [cost, seconds] for the destination level, in level order. */
export function construction(kind: BuildingKind) {
  const { quotes, resource } = profile.buildings[kind];
  const [cost, build] = quotes[0];
  // Builder's Huts use gold for upgrades. buildPrice handles the worker purchase.
  return { cost, build, resource: resource as Resource };
}

/** A current level of one selects index one, the quote for level two. */
export const upgradeCost = (kind: BuildingKind, level: number) =>
  profile.buildings[kind].quotes[level]?.[0] ?? 0;

export const upgradeSeconds = (kind: BuildingKind, level: number) =>
  profile.buildings[kind].quotes[level]?.[1] ?? 0;

export const WORKER_GEMS: readonly number[] = profile.workers;
export const STARTING_GRANT = profile.starting;

// Match the free weapon attached to a Hall with an existing replay combat row.
const hallWeapons: Readonly<
  Partial<Record<number, { name: string; dps: number; combatLevel: number }>>
> = profile.townHallWeapons;
export const townHallWeapon = (tier: number) => hallWeapons[tier];
