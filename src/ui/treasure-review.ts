import { GEM_TEXTS, TREASURE_PACKS, type GemResource, type TreasurePack } from '../game/gem-costs';
import type { GameModel } from '../game/model';

export interface TreasureReview {
  resource: GemResource;
  share: TreasurePack['share'];
  reviewed: { amount: number; gems: number; fillInstead: boolean };
}

export function reviewTreasure(
  m: GameModel,
  resource: GemResource,
  share: TreasurePack['share'],
): TreasureReview {
  const { quote, fillInstead } = m.treasureOffer(resource, share);
  return { resource, share, reviewed: { amount: quote.amount, gems: quote.gems, fillInstead } };
}

/** Retained quote identity and the model's actual current price, storage room and wallet. */
export function treasureReviewView(m: GameModel, review: TreasureReview, limit?: number) {
  const { resource, share, reviewed } = review;
  const pack = TREASURE_PACKS.find((p) => p.resource === resource && p.share === share)!;
  const name = GEM_TEXTS[resource];
  const { quote, capacity, fillInstead } = m.treasureOffer(resource, share, limit),
    stored = m.state[resource],
    room = Math.max(0, Math.floor(capacity - stored));
  const wanted = share === 100 ? room : Math.floor((capacity * share) / 100);
  const changed =
    fillInstead !== reviewed.fillInstead ||
    quote.amount !== reviewed.amount ||
    quote.gems !== reviewed.gems;
  const state = m.battle
    ? 'battle'
    : !quote.amount
      ? 'storage'
      : quote.issue
        ? 'gems'
        : changed
          ? 'changed'
          : 'ready';
  return {
    pack,
    resource,
    share,
    name,
    quote,
    fillInstead,
    reviewed,
    changed,
    state,
    stored,
    capacity,
    room,
    wanted,
    missingRoom: Math.max(0, Math.ceil(stored + wanted - capacity)),
    wallet: m.state.gems,
    missingGems: Math.max(0, quote.gems - m.state.gems),
    afterStored: stored + quote.amount,
    afterGems: m.state.gems - quote.gems,
    canBuy: state === 'ready',
    canReview: !m.battle && quote.amount > 0 && changed,
  };
}
