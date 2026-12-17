import {
  BUILDINGS,
  BUILDING_KEYS,
  buildPrice,
  needsBuilder,
  unlockTownHall,
  type Payment,
} from '../game/data';
import type { GameModel } from '../game/model';
import { isMergedKind } from '../game/native-merges';
import { shopOrder, shopPurchasePresentation } from './hud-state';

export type BuildFilter = {
  payment: Payment | 'any';
  ready: boolean;
  order: 'default' | 'time' | 'cost';
  descending: boolean;
};

export const defaultBuildFilter: BuildFilter = {
  payment: 'any',
  ready: false,
  order: 'default',
  descending: false,
};

export function isBuildFiltered(filter: BuildFilter) {
  return filter.payment !== 'any' || filter.ready || filter.order !== 'default';
}

/** One live quote drives both the filtered results and the actual pickup controls. */
export function buildCatalog(m: GameModel, tab: string, filter: BuildFilter) {
  const busy = m.busy >= m.builders;
  return BUILDING_KEYS.filter(
    (k) => k !== 'townhall' && (tab === 'All' || BUILDINGS[k].category === tab),
  )
    .map((k) => {
      const d = BUILDINGS[k];
      const count = m.countOf(k);
      const limit = m.maxCount(k);
      const retired = limit === 0 && (count > 0 || m.townhallLevel >= unlockTownHall(k));
      const locked = limit === 0 && !retired;
      const full = !locked && count >= limit;
      const price = buildPrice(k, count);
      const item = { k, d, count, limit, retired, locked, full, price };
      // A priced recipe opens a review. It never starts direct placement.
      if (isMergedKind(k))
        return {
          ...item,
          state: locked ? 'locked' : full ? 'limit' : 'merge',
          canPurchase: false,
          canDrag: false,
        };
      const purchase = shopPurchasePresentation({
        locked,
        full,
        busy: busy && needsBuilder(k),
        resource: price.resource,
        balance: m.state[price.resource],
        cost: price.cost,
        capacity: price.resource === 'gems' ? Infinity : m.resourceCap(price.resource),
      });
      return { ...item, ...purchase };
    })
    .filter(({ count, retired, price, state }) => {
      if (retired && !count) return false;
      return (
        (!filter.ready || state === 'ready') &&
        (filter.payment === 'any' || price.resource === filter.payment)
      );
    })
    .sort((a, b) => {
      // Keep unmet prerequisites below available projects, even in descending order.
      const group =
        shopOrder(a.limit, a.count, isMergedKind(a.k)) -
        shopOrder(b.limit, b.count, isMergedKind(b.k));
      if (group) return group;
      if (a.limit === 0) return unlockTownHall(a.k) - unlockTownHall(b.k);
      if (filter.order === 'default' || a.full) return 0;
      const diff = filter.order === 'time' ? a.d.build - b.d.build : a.price.cost - b.price.cost;
      return filter.descending ? -diff : diff;
    });
}
