import catalog from '../../reference/hud/snacks-19.json' with { type: 'json' };
import { emptyStarBonus, type StarBonus, type Treasury } from './leagues';

export const SNACKS = catalog.items;
export type Snack = keyof typeof SNACKS;
export type Pack = keyof typeof catalog.packs;
export type SnackDrop = { pack: Pack; kind: Snack };
export const PACKS = catalog.packs;
export const BAKES = ['battle-bake-4', 'battle-bake-3', 'battle-bake-2'] as const;
export const isSnack = (kind: string): kind is Snack => Object.hasOwn(SNACKS, kind);

export type SnackTimers = { autoAt: number[]; uses?: number; start?: number; end?: number };
export type SnackState = Partial<Record<Snack, SnackTimers>>;

export function validSnacks(value: unknown, held: Partial<Record<string, number>>): boolean {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  return Object.entries(value).every(([kind, entry]) => {
    if (!isSnack(kind) || kind === 'mighty-morsel' || !entry || typeof entry !== 'object')
      return false;
    const { autoAt, uses, start, end } = entry as SnackTimers;
    const rules = SNACKS[kind];
    if (
      !Array.isArray(autoAt) ||
      autoAt.length > (held[kind] ?? 0) ||
      autoAt.some((t, i) => !Number.isFinite(t) || t < 0 || (i && t < autoAt[i - 1]))
    )
      return false;
    if (
      uses !== undefined &&
      (!Number.isSafeInteger(uses) || uses < 1 || uses > 9999 || !(rules.battles || rules.defenses))
    )
      return false;
    return (
      (start === undefined && end === undefined) ||
      (!!rules.duration &&
        Number.isFinite(start) &&
        Number.isFinite(end) &&
        start! >= 0 &&
        end! > start!)
    );
  });
}

/** Roll once at settlement. Exclude locked and full entries before normalizing the package weights. */
export function rollSnack(
  pack: Pack,
  level: number,
  available: (kind: Snack) => boolean,
  roll: number,
): Snack | undefined {
  const eligible = PACKS[pack].choices.filter(
    (row) => level >= row.th && isSnack(row.id) && available(row.id),
  );
  let point = eligible.reduce((sum, row) => sum + row.weight, 0) * roll;
  for (const row of eligible) {
    if (point < row.weight) return row.id as Snack;
    point -= row.weight;
  }
}

/** Queue duplicate automatic activations. Work boosts retain their original offline start time. */
export function activateSnack(
  kind: Snack,
  timer: SnackTimers,
  when: number,
  state: { starBonus?: StarBonus },
) {
  const rule = SNACKS[kind];
  timer.autoAt.shift();
  if (rule.extra) {
    const bonus = (state.starBonus ??= emptyStarBonus());
    if (bonus.readyAt > when) bonus.readyAt = when;
    else bonus.extra = true;
  } else if (rule.duration) {
    if (!timer.end || timer.end < when) timer.start = when;
    timer.end = Math.max(when, timer.end ?? 0) + rule.duration * 1000;
  } else {
    timer.uses = (timer.uses ?? 0) + (rule.battles || rule.defenses);
  }
}

// Local Ladder has no ranked enrollment. Use the Unranked row for this Town Hall.
// Interpolate between the two destruction/reward pairs in LEAGUE_BONUS_PERCENTAGES.
export function winBonus(
  level: number,
  destruction: number,
  bake: Snack | undefined,
  balance: Treasury,
  capacity: Treasury,
) {
  const [[x1, y1], [x2, y2]] = catalog.curve;
  const percent = Math.floor(
    destruction <= x1
      ? (destruction * y1) / x1
      : destruction < x2
        ? y1 + ((destruction - x1) * (y2 - y1)) / (x2 - x1)
        : y2,
  );
  const maximum = catalog.unranked[level - 1];
  const multiplier = bake ? 1 + SNACKS[bake].loot / 100 : 1;
  const rows = (['gold', 'elixir', 'dark'] as const).map((kind) => {
    const gross = Math.floor((maximum[kind] * percent) / 100) * multiplier;
    const received = Math.min(gross, Math.max(0, Math.floor(capacity[kind] - balance[kind])));
    return { kind, gross, received, lost: gross - received };
  });
  return { percent, multiplier, rows };
}
