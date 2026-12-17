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

/** Undiscounted Home Village army facilities. Sources: docs/FACILITY-PROGRESSION.md. */
export const FACILITY_LEVELS = {
  barracks: rows('Barracks'),
  laboratory: [
    ...rows('Laboratory'),
    {
      hp: homeLevels.laboratory.hp,
      cost: upgradeCost('laboratory', homeLevels.laboratory.level - 1),
      seconds: upgradeSeconds('laboratory', homeLevels.laboratory.level - 1),
    },
  ],
  spellfactory: housed('Spell Factory'),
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
  native.buildings.spellfactory.levels[level - 1]?.capacity ?? 0;
