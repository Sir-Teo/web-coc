import { NATIVE_CAMPAIGN, nativeCampaignPending } from './native-campaign';

/**
 * Ladder matches: this project's own stand-in for multiplayer, so trophies and leagues can
 * move in a village with no server. An opponent is a
 * native Goblin or Challenge layout near the attacker's Town Hall, given a trophy count near
 * the attacker's; the offer shrinks against weaker opponents and grows against stronger
 * ones. Stars pay thirds of the win, and a zero-star attack loses the stake. Victory rewards are
 * settled separately from raid loot, leaving the campaign map unchanged.
 */
export interface LadderMatch {
  /** Regular battles share the local opponent pool but carry no trophy stake. */
  casual?: true;
  /** The opponent's invented trophy count. */
  opponent: number;
  /** Trophies for three stars. */
  win: number;
  /** Trophies lost with no stars. */
  loss: number;
}

/** Opponents sit within this many trophies of the attacker. */
export const LADDER_SPREAD = 100;
export const LADDER_MAX_WIN = 59;
export const LADDER_MAX_LOSS = 39;
/** The largest trophy count a ladder match will offer against. */
export const LADDER_MAX_TROPHIES = 100_000;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** What a match against `opponent` trophies offers an attacker holding `trophies`. */
export function ladderOffer(trophies: number, opponent: number): LadderMatch {
  const gap = opponent - trophies;
  return {
    opponent,
    win: clamp(Math.round(30 + gap / 12), 1, LADDER_MAX_WIN),
    loss: clamp(Math.round(20 - gap / 12), 1, LADDER_MAX_LOSS),
  };
}

/** The trophy change for finishing a match with `stars`. */
export const ladderTrophies = (match: LadderMatch, stars: number) =>
  match.casual ? 0 : stars > 0 ? Math.round((match.win * Math.min(3, stars)) / 3) : -match.loss;

/** A small integer hash, so the same seed always finds the same opponent. */
function mix(seed: number) {
  let h = (seed ^ 0x9e3779b9) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}

let lastPool: { townhall: number; indices: number[] } | undefined;

/** Rank metadata first. Checking playability decodes the entire board, so stop
 * once no remaining layout can qualify. Restore campaign order for seeded rolls. */
function opponentPool(townhall: number) {
  if (lastPool?.townhall === townhall) return lastPool.indices;
  const candidates = NATIVE_CAMPAIGN.flatMap((stage, index) =>
    stage.family !== 'forged' &&
    // Later Practice lessons require a larger board than ladder matches support.
    stage.stage <= 150 &&
    stage.recommendedTownHall !== null
      ? [{ index, distance: Math.abs(stage.recommendedTownHall - townhall) }]
      : [],
  ).sort((a, b) => a.distance - b.distance);
  const indices: number[] = [];
  let limit = Infinity;
  for (const { index, distance } of candidates) {
    if (distance > limit) break;
    if (nativeCampaignPending(index)) continue;
    if (!indices.length) limit = distance + 1;
    indices.push(index);
  }
  indices.sort((a, b) => a - b);
  lastPool = { townhall, indices };
  return indices;
}

export function localOpponents(townhall: number) {
  return opponentPool(townhall).slice();
}

/** The opponent for match number `seed`: its village index and the offer it carries. */
export function ladderOpponent(seed: number, townhall: number, trophies: number) {
  const pool = opponentPool(townhall);
  const roll = mix(seed);
  const index = pool[roll % pool.length];
  const spread = (Math.floor(roll / pool.length) % (2 * LADDER_SPREAD + 1)) - LADDER_SPREAD;
  const opponent = clamp(trophies + spread, 0, LADDER_MAX_TROPHIES);
  return { index, match: ladderOffer(trophies, opponent) };
}

const integer = (value: unknown, min: number, max: number): value is number =>
  Number.isInteger(value) && (value as number) >= min && (value as number) <= max;

export const validLadderMatch = (value: unknown): value is LadderMatch => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const match = value as Record<string, unknown>;
  return (
    integer(match.opponent, 0, LADDER_MAX_TROPHIES) &&
    (match.casual === true
      ? match.win === 0 && match.loss === 0
      : match.casual === undefined &&
        integer(match.win, 1, LADDER_MAX_WIN) &&
        integer(match.loss, 1, LADDER_MAX_LOSS))
  );
};
