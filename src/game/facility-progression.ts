import native from '../../reference/full-client/progression.json' with { type: 'json' };
import type { BuildingKind } from './data';
import { homeLevels } from './home-expansion';
import { upgradeCost, upgradeSeconds } from './construction';
import { namedLevels } from './townhall-catalog';

const rows = (name: string) =>
  namedLevels(name).map((row) => ({ hp: row.hp!, cost: row.cost, seconds: row.seconds }));
const housed = (name: string) =>
  namedLevels(name).map((row) => ({
    hp: row.hp!,
    cost: row.cost,
    seconds: row.seconds,
    capacity: row.production!,
  }));

function addedFacility(kind: 'laboratory' | 'spellfactory') {
  const { hp, level } = homeLevels[kind];
  return { hp, cost: upgradeCost(kind, level - 1), seconds: upgradeSeconds(kind, level - 1) };
}

/** Undiscounted Home Village army facilities. Sources: docs/FACILITY-PROGRESSION.md. */
export const FACILITY_LEVELS = {
  barracks: rows('Barracks'),
  laboratory: [...rows('Laboratory'), addedFacility('laboratory')],
  spellfactory: [
    ...housed('Spell Factory'),
    { ...addedFacility('spellfactory'), capacity: homeLevels.spellfactory.capacity },
  ],
  darkbarracks: native.buildings.darkbarracks.levels,
  darkspellfactory: native.buildings.darkspellfactory.levels,
};

export function facilityProgression(kind: BuildingKind, level: number) {
  return kind === 'barracks' ||
    kind === 'laboratory' ||
    kind === 'spellfactory' ||
    kind === 'darkbarracks' ||
    kind === 'darkspellfactory'
    ? FACILITY_LEVELS[kind][level - 1]
    : undefined;
}

/** No completed factory means no housing; imported extra factories do not stack. */
export const spellFactoryCapacity = (level: number) =>
  FACILITY_LEVELS.spellfactory[level - 1]?.capacity ?? 0;
