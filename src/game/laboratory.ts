import { isSpellKind, maxTroopLevel, SPELLS, TROOPS, type LabKind } from './data';
import { maxSpellLevelFor } from './spell-progression';
import { isSquad, SQUADS } from './squads';

export function researchName(kind: LabKind) {
  if (isSquad(kind)) return SQUADS[kind].name;
  return isSpellKind(kind) ? SPELLS[kind].name : TROOPS[kind].name;
}

export function researchMaximum(kind: LabKind) {
  if (isSquad(kind)) return SQUADS[kind].housing.length;
  return isSpellKind(kind) ? maxSpellLevelFor(kind) : maxTroopLevel(kind);
}
