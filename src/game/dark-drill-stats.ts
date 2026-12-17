import catalog from '../../reference/dark-drill/catalog.json' with { type: 'json' };

// The campaign and the original animated drill graph end at level 11.
// Higher village levels use the versioned scene pack and its own resource frames.
export const MAX_DARK_DRILL_LEVEL = Math.max(...catalog.levels.map((row) => row.level));

export const usesDrillBody = (b: { kind: string; level: number }) =>
  b.kind === 'darkdrill' && b.level <= MAX_DARK_DRILL_LEVEL;

/** Original base levels; mini-level bonuses remain separate and uninterpreted. */
export function darkDrillStats(level: number) {
  const row = catalog.levels.find((row) => row.level === level);
  if (!row) throw new Error(`Unsupported Dark Elixir Drill level: ${level}`);
  return row;
}
