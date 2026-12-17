import profile from '../../reference/shop/construction-19.json' with { type: 'json' };
import { homeLevels } from './home-expansion';
import { BUILDINGS, buildingHp, type BuildingKind } from './data';
import { craftedStats, type CraftedKind, type ModuleLevels } from './crafted-defenses';
import {
  durationSeconds,
  list,
  nativeSupercharges,
  num,
  text,
  type NativeRow,
} from './native-data';

// Only buildings linked to mini_levels in the supplied release can start a job.
const offers: Partial<Record<BuildingKind, readonly NativeRow[]>> = profile.supercharges;

// Existing saves and battle recordings may carry completed or running charges
// that the current client no longer sells. Preserve their original bonuses.
const retained: Partial<Record<BuildingKind, readonly NativeRow[]>> = {
  goldmine: nativeSupercharges('Gold Mine'),
  collector: nativeSupercharges('Elixir Collector'),
  darkdrill: nativeSupercharges('Dark Elixir Drill'),
  airdefense: nativeSupercharges('Air Defense'),
  tesla: nativeSupercharges('Hidden Tesla'),
  xbow: nativeSupercharges('X-Bow'),
  scattershot: nativeSupercharges('Scattershot'),
  multiarchertower: nativeSupercharges('Multi Archer Tower'),
  ricochetcannon: nativeSupercharges('Ricochet Cannon'),
  multigeartower: nativeSupercharges('Multi Gear Tower'),
};
// A retired charge belongs to the last level that offered it. A newer
// destination must not invalidate that village or its recorded battles.
export const superchargeLevel = (kind: BuildingKind) => {
  const expansion = homeLevels[kind as keyof typeof homeLevels];
  if (expansion && retained[kind] && !offers[kind]) return expansion.level - 1;
  return BUILDINGS[kind].maxLevel;
};

const rows = (kind: BuildingKind) => offers[kind] ?? retained[kind] ?? [];
export const superchargeCount = (kind: BuildingKind) => rows(kind).length;

export interface SuperchargeBonus {
  dps: number;
  dpsLv2: number;
  dpsLv3: number;
  hp: number;
  /** Extra production per hour and storage for collectors. */
  production: number;
  capacity: number;
  /** Level offsets for each special ability in declaration order. */
  abilityLevels: number[];
}
const NONE: SuperchargeBonus = Object.freeze({
  dps: 0,
  dpsLv2: 0,
  dpsLv3: 0,
  hp: 0,
  production: 0,
  capacity: 0,
  abilityLevels: [],
}) as SuperchargeBonus;
const bonusCache = new Map<BuildingKind, Map<number, SuperchargeBonus>>();
export function superchargeBonus(kind: BuildingKind, charges = 0): SuperchargeBonus {
  if (!charges) return NONE;
  const listRows = rows(kind);
  if (!listRows.length) return NONE;
  const clamped = Math.min(charges, listRows.length);
  let byCharge = bonusCache.get(kind);
  if (!byCharge) bonusCache.set(kind, (byCharge = new Map()));
  let cached = byCharge.get(clamped);
  if (!cached) {
    const row = listRows[clamped - 1];
    if (!row) return NONE;
    cached = Object.freeze({
      dps: num(row, 'DPS'),
      dpsLv2: num(row, 'DPSLv2'),
      dpsLv3: num(row, 'DPSLv3'),
      hp: num(row, 'Hitpoints'),
      production: num(row, 'ResourcePer100Hours') / 100,
      capacity: num(row, 'ResourceMax'),
      abilityLevels: list(row, 'SpecialAbilityLevelBuff').map(Number),
    }) as SuperchargeBonus;
    byCharge.set(clamped, cached);
  }
  return cached;
}
/** Price, time and Town Hall requirement of the next charge, or null when fully charged. */
export function superchargeQuote(kind: BuildingKind, charges = 0) {
  const row = offers[kind]?.[charges];
  if (!row) return null;
  return {
    charge: charges + 1,
    cost: num(row, 'BuildCost'),
    seconds: durationSeconds(row, 'BuildTime'),
    resource: ({ Gold: 'gold', Elixir: 'elixir', DarkElixir: 'dark' } as const)[
      text(row, 'BuildResource') as 'Gold'
    ],
    townhall: num(row, 'RequiredTownHallLevel'),
  };
}

/** Stored maximum hitpoints: the level's value plus supercharge hitpoints. */
export const buildingMaxHp = (b: {
  kind: BuildingKind;
  level: number;
  supercharge?: number;
  crafted?: CraftedKind;
  craftedModules?: Partial<Record<CraftedKind, ModuleLevels>>;
}) =>
  // A Crafting Station takes its chosen defense's hitpoints module.
  b.kind === 'craftingstation' && b.crafted
    ? craftedStats(b.crafted, b.craftedModules?.[b.crafted] ?? [1, 1, 1]).hp
    : buildingHp(b.kind, b.level) + superchargeBonus(b.kind, b.supercharge).hp;
