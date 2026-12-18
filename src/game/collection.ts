import rules from '../../reference/hud/collection-19.json' with { type: 'json' };
import { producedResource, type Resource } from './data';
import type { Building, GameModel } from './model';

/** Only whole units that fit in the wallet can leave a reservoir. */
export function collectionAmounts(
  stored: Record<Resource, number>,
  balances: Record<Resource, number>,
  capacities: Record<Resource, number>,
) {
  const amounts = { gold: 0, elixir: 0, dark: 0 };
  let blocked = false;
  for (const kind of ['gold', 'elixir', 'dark'] as const) {
    // The collection command skips an upgrading producer and never collects
    // more than the storage can hold; callers aggregate eligible producers.
    amounts[kind] = Math.max(
      0,
      Math.min(stored[kind], Math.floor(capacities[kind] - balances[kind])),
    );
    blocked ||= stored[kind] > amounts[kind];
  }
  return {
    amounts,
    blocked,
    state:
      amounts.gold + amounts.elixir + amounts.dark > 0 ? 'ready' : blocked ? 'blocked' : 'waiting',
  } as const;
}

// A building tap chooses the resource. The separate village shortcut can
// request every currency. Never let a stale building ID widen the scope.
export function collectionQuote(
  model: GameModel,
  source?: Building,
  only?: Resource,
  // A HUD update can share its meter snapshot. Transfers always take a fresh reading.
  limits?: Record<Resource, number>,
) {
  const stored = { gold: 0, elixir: 0, dark: 0 };
  const producers: Building[] = [];
  let unfinished = false;
  const resource = source ? producedResource(source.kind) : only;
  for (const b of model.state.buildings) {
    if (b.stored < 1 || (source && !rules.collectAll && source !== b)) continue;
    const kind = producedResource(b.kind);
    if (!kind || (resource !== undefined && kind !== resource)) continue;
    if (b.upgradeEnd || b.constructing) {
      unfinished = true;
      continue;
    }
    producers.push(b);
    stored[kind] += Math.floor(b.stored);
  }
  // The village shortcut can pay all three currencies. Read storage in one pass.
  if (
    !limits &&
    ((stored.gold && stored.elixir) || (stored.dark && (stored.gold || stored.elixir)))
  )
    limits = model.resourceCaps();
  const caps = {
    gold: stored.gold ? (limits?.gold ?? model.resourceCap('gold')) : 0,
    elixir: stored.elixir ? (limits?.elixir ?? model.resourceCap('elixir')) : 0,
    dark: stored.dark ? (limits?.dark ?? model.resourceCap('dark')) : 0,
  };
  return { stored, producers, unfinished, caps, ...collectionAmounts(stored, model.state, caps) };
}

export const storageFullMessage = (name: string) => rules.storageFull.replace('<res>', name);
