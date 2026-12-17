import { DECORATIONS } from './decorations';
import { OBSTACLES } from './obstacles';
import type { GameModel, Save } from './model';

// Positive ids identify decorations, negative ids identify obstacles. Their save
// counters are independent, so a decoration and a tree can share an id.
export function chargeTargets(m: GameModel) {
  return [
    ...m.decorations.filter((item) => Object.hasOwn(DECORATIONS, item.kind)).map((item) => ({ key: item.id, item, def: DECORATIONS[item.kind] })),
    ...m.obstacles
      .filter((o) => o.movable && !o.removeEnd)
      .map((item) => ({
        key: -item.id,
        item,
        def: OBSTACLES[item.kind],
      })),
  ];
}
export type ChargeTarget = ReturnType<typeof chargeTargets>[number];

export function availableTargets(m: GameModel) {
  return chargeTargets(m).filter((t) => t.item.chargeEffect === undefined);
}

export function hasStashedTarget(state: Save) {
  return Object.entries(state.stashedDecorations ?? {}).some(
    ([kind, count]) => (count ?? 0) > (state.stashedEffects?.[kind]?.length ?? 0),
  );
}

// Only paid copies need per-item state. A hidden effect still belongs to its
// owner. The first charged copy stashed is the first one offered for placement.
export function takeStashedEffect(state: Save, kind: string) {
  const queue = state.stashedEffects?.[kind];
  if (!queue) return;
  const visible = queue.shift();
  if (!queue.length) delete state.stashedEffects![kind];
  return visible;
}

export function validStashedEffects(state: Partial<Save>) {
  const effects = state.stashedEffects;
  return (
    effects === undefined ||
    (!!effects &&
      typeof effects === 'object' &&
      !Array.isArray(effects) &&
      Object.entries(effects).every(
        ([kind, flags]) =>
          Object.hasOwn(DECORATIONS, kind) &&
          Array.isArray(flags) &&
          flags.length > 0 &&
          flags.length <= (state.stashedDecorations?.[kind] ?? 0) &&
          flags.every((v) => typeof v === 'boolean'),
      ))
  );
}
