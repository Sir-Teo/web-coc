import { counts } from './army-counts';
import { facilityLevel, troopFacility, TROOP_UNLOCK } from './army-unlocks';
import { castleStats } from './castle-art';
import { TROOPS, TROOP_KEYS, type TroopKind } from './data';
import { GARRISON_KINDS, isGarrisonKind, isSpawnedGarrisonKind } from './garrison-kinds';
import type { GarrisonSetup } from './garrison-release';
import type { Save } from './model';
import { superOriginal } from './special-troops';

export interface PracticeDefense {
  mode: GarrisonSetup['mode'];
  troops: [TroopKind, number][];
}

// Permanent village research only. Campaign bosses, summons and temporary boosts
// cannot become permanent reinforcements. A replay freezes the resolved levels.
function options(s: Save) {
  return TROOP_KEYS.flatMap((kind) => {
    if (
      !isGarrisonKind(kind) ||
      isSpawnedGarrisonKind(kind) ||
      superOriginal(kind) ||
      facilityLevel(s.buildings, troopFacility(kind)) < TROOP_UNLOCK[kind]
    )
      return [];
    const researched = s.troopLevels?.[kind] ?? 1;
    const levels = Object.keys(GARRISON_KINDS[kind].levels).map(Number);
    const level = Math.max(0, ...levels.filter((n) => n <= researched));
    return level ? [{ kind, level, space: TROOPS[kind].space }] : [];
  });
}

/** One validation path for loading, editing and recording local practice. */
export function practiceDefense(
  s: Save,
  plan: PracticeDefense = s.practiceDefense === undefined
    ? { mode: 'guard', troops: [] }
    : s.practiceDefense,
) {
  const castle = s.buildings.find((b) => b.kind === 'clancastle' && !b.npc && !b.constructing);
  const capacity = castleStats(castle?.level ?? 0)?.housing;
  if (!castle || !capacity || !plan || (plan.mode !== 'guard' && plan.mode !== 'sleep')) return;
  const selected = counts(plan.troops, TROOP_KEYS);
  if (!selected) return;
  const amounts = new Map(selected);
  const rows = options(s).map((row) => ({ ...row, count: amounts.get(row.kind) ?? 0 }));
  const troops = rows
    .filter((row) => row.count)
    .map(({ kind, level, count }) => ({ kind, level, count }));
  const used = rows.reduce((sum, r) => sum + r.count * r.space, 0);
  if (used > capacity || troops.length !== selected.length) return;
  const setup: GarrisonSetup = { castleId: castle.id, mode: plan.mode, troops };
  return { rows, used, capacity, setup };
}

export function practiceGarrisons(s: Save) {
  if (!s.practiceDefense?.troops.length) return;
  const defense = practiceDefense(s);
  if (defense) return [defense.setup];
}

export function editPracticeDefense(
  s: Save,
  action: 'guard' | 'sleep' | 'add' | 'remove',
  unit?: string,
) {
  const current = s.practiceDefense ?? { mode: 'guard', troops: [] };
  const plan: PracticeDefense = { ...current };
  if (action === 'guard' || action === 'sleep') plan.mode = action;
  else {
    const kind = TROOP_KEYS.find((k) => k === unit);
    if (!kind) return false;
    const troops = new Map(current.troops);
    const count = (troops.get(kind) ?? 0) + (action === 'add' ? 1 : -1);
    if (count < 0) return false;
    if (count) troops.set(kind, count);
    else troops.delete(kind);
    plan.troops = [...troops];
  }
  if (!practiceDefense(s, plan)) return false;
  s.practiceDefense = plan;
  return true;
}
