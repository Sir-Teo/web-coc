import profile from '../../reference/shop/construction-19.json' with { type: 'json' };
import { construction } from './construction';
import type { BuildingKind, Resource } from './data';

export interface MergeInput {
  kind: BuildingKind;
  level: number;
  geared: boolean;
}
export const MERGED_KINDS = [
  'ricochetcannon',
  'multiarchertower',
  'multigeartower',
  'superwizardtower',
  'firecrackertower',
] as const;
export type MergedKind = (typeof MERGED_KINDS)[number];
export const isMergedKind = (kind: BuildingKind): kind is MergedKind =>
  (MERGED_KINDS as readonly string[]).includes(kind);

// Compiled once from explicit MergeRequirement cells. Empty rows do not
// inherit a previous level's inputs when the Town Hall advances.
const requirements = profile.merges as Record<MergedKind, readonly MergeInput[]>;
const hallRequirements = profile.townHallMerges as Record<number, readonly MergeInput[]>;
const noInputs: readonly MergeInput[] = [];
export const mergeInputs = (result: MergedKind) => requirements[result];
export const townHallMergeInputs = (level: number) => hallRequirements[level] ?? noInputs;

// The Shop queries every family. Only scan the village for kinds that
// participate in a recipe, counting repeated inputs such as two Cannons.
const consumption = new Map<BuildingKind, Map<BuildingKind, number>>();
for (const result of MERGED_KINDS) {
  for (const { kind } of mergeInputs(result)) {
    const counts = consumption.get(kind) ?? new Map<BuildingKind, number>();
    counts.set(result, (counts.get(result) ?? 0) + 1);
    consumption.set(kind, counts);
  }
}
const hallMerges = Object.entries(hallRequirements).map(([level, inputs]) => ({
  level: Number(level),
  inputs,
}));

/** Inputs no longer available as standalone buildings because merges consumed them. */
export function consumedByMerges(
  kind: BuildingKind,
  buildings: readonly { kind: BuildingKind }[],
  townhallLevel: number,
) {
  let consumed = 0;
  const counts = consumption.get(kind);
  if (counts) {
    for (const building of buildings) consumed += counts.get(building.kind) ?? 0;
  }
  for (const { level, inputs } of hallMerges) {
    if (level > townhallLevel) continue;
    for (const input of inputs) if (input.kind === kind) consumed++;
  }
  return consumed;
}

export const GEARABLE = ['cannon', 'archertower', 'mortar'] as const;
export type GearableKind = (typeof GEARABLE)[number];
export const isGearable = (kind: BuildingKind): kind is GearableKind =>
  (GEARABLE as readonly string[]).includes(kind);

/** Gear-up time is converted from minutes to seconds during import. */
export function gearUpQuote(kind: GearableKind) {
  const quote = profile.gear[kind];
  return { ...quote, resource: quote.resource as Resource };
}

export function mergeQuote(result: MergedKind) {
  const { cost, build, resource } = construction(result);
  return { cost, seconds: build, resource, townhall: profile.buildings[result].gates[0] };
}
