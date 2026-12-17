import rules from '../../reference/shop/sparky-stones-19.json' with { type: 'json' };
import type { Save } from './model';

export const SPARKY = rules;

/** Older saves counted completions before the village had a stone balance. */
export function previousStones(state: Save) {
  const counts = state.achievements?.counts;
  return Math.min(
    rules.limit,
    (counts?.mini_level ?? 0) * rules.supercharge + (counts?.seasonal_defense ?? 0) * rules.module,
  );
}

export function awardStones(state: Save, job: 'module' | 'supercharge') {
  const before = state.sparkyStones ?? 0;
  state.sparkyStones = Math.min(rules.limit, before + rules[job]);
  return state.sparkyStones - before;
}
