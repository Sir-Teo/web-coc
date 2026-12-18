import { ORES } from '../game/equipment';
import { MAGIC_ITEMS } from '../game/magic-items';
import type { GameModel } from '../game/model';
import { traderWeek, traderWeekEnds, type TraderOffer } from '../game/trader';

export type WeeklyDealState =
  'ready' | 'arrival' | 'unlock' | 'sold' | 'storage' | 'gems' | 'blocked';

/** A purchase quote for one complete bundle, using the real model's blocker ordering. */
export function traderDealView(m: GameModel, deal: TraderOffer) {
  const item = 'item' in deal.good ? deal.good.item : null;
  const ore = 'ore' in deal.good ? deal.good.ore : null;
  const name = item ? MAGIC_ITEMS[item].name : ORES[ore!].name;
  const held = item ? m.magicItemCount(item) : m.ores[ore!];
  const capacity = item ? MAGIC_ITEMS[item].max : m.oreCapacity[ore!];
  const room = Math.max(0, capacity - held);
  const bought = m.traderBought(deal.id);
  const left = Math.max(0, deal.quantity - bought);
  const issue = m.traderIssue(deal);
  const state: WeeklyDealState = !issue
    ? 'ready'
    : issue === 'Out of stock'
      ? 'sold'
      : issue === 'Storage Full'
        ? 'storage'
        : issue === 'Not enough gems'
          ? 'gems'
          : issue.startsWith('Trader arrives')
            ? 'arrival'
            : issue.startsWith('Gem Offers unlock')
              ? 'unlock'
              : 'blocked';
  return {
    deal,
    name,
    item,
    ore,
    held,
    capacity,
    room,
    bought,
    left,
    issue,
    state,
    missingRoom: Math.max(0, held + deal.amount - capacity),
    gems: m.state.gems,
    missingGems: Math.max(0, deal.gems - m.state.gems),
    afterHeld: held + deal.amount,
    afterGems: m.state.gems - deal.gems,
  };
}

export function weeklyDealsView(m: GameModel) {
  const deals = m.traderDeals.map((deal) => traderDealView(m, deal));
  return {
    townHall: m.townhallLevel,
    week: traderWeek(m.clock),
    reset: traderWeekEnds(m.clock),
    deals,
    ready: deals.filter((d) => d.state === 'ready').length,
    left: deals.reduce((n, d) => n + d.left, 0),
    total: deals.reduce((n, d) => n + d.deal.quantity, 0),
    gems: m.state.gems,
  };
}

/** Compare only the live inputs to these offers. The rotation, bundle sizes,
 * prices, and item limits are fixed within the displayed week. */
export function weeklyDealsUnchanged(m: GameModel, previous: ReturnType<typeof weeklyDealsView>) {
  if (previous.week !== traderWeek(m.clock) || previous.townHall !== m.townhallLevel ||
      previous.gems !== m.state.gems) return false;
  const capacity = m.oreCapacity;
  const ores = m.ores;
  for (const view of previous.deals) {
    if (m.traderBought(view.deal.id) !== view.bought) return false;
    if (view.item && m.magicItemCount(view.item) !== view.held) return false;
    if (view.ore && (ores[view.ore] !== view.held || capacity[view.ore] !== view.capacity)) return false;
  }
  return true;
}

/** Countdown at the weekly boundary never rounds an expiring offer into the next week. */
export function weeklyCountdown(now: number) {
  const seconds = Math.max(0, Math.ceil((traderWeekEnds(now) - now) / 1000));
  const days = Math.floor(seconds / 86400),
    hours = Math.floor((seconds % 86400) / 3600),
    minutes = Math.floor((seconds % 3600) / 60),
    s = seconds % 60;
  if (days) return `${days}d${hours ? ` ${hours}h` : ''}${minutes ? ` ${minutes}m` : ''}`;
  if (hours) return `${hours}h${minutes ? ` ${minutes}m` : ''}${s ? ` ${s}s` : ''}`;
  if (minutes) return `${minutes}m${s ? ` ${s}s` : ''}`;
  return `${s}s`;
}

/** Stable UTC date, independent of the browser's locale/time zone. */
export const weeklyResetDate = (reset: number) =>
  `${new Date(reset).toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'UTC' })} UTC`;

/** Snapshot the displayed terms so an open confirmation cannot follow a rotation or a balance change. */
export function paidDealReview(m: GameModel, id: string, week: number) {
  if (m.battle || week !== traderWeek(m.clock)) return;
  const offer = m.traderDeals.find((d) => d.id === id);
  if (!offer?.gems) return;
  const view = traderDealView(m, offer);
  if (view.issue) return;
  return { ...view, week, deal: { ...offer, good: { ...offer.good } } };
}

export function currentPaidDeal(m: GameModel, review: NonNullable<ReturnType<typeof paidDealReview>>) {
  const next = paidDealReview(m, review.deal.id, review.week);
  return !!next && next.item === review.item && next.ore === review.ore &&
    next.deal.amount === review.deal.amount && next.deal.gems === review.deal.gems &&
    next.left === review.left && next.bought === review.bought && next.gems === review.gems &&
    next.capacity === review.capacity && next.held === review.held;
}
