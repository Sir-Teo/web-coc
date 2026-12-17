import { expandedTreasury, homeLevels } from './home-expansion';
import boosts from '../../reference/leagues/townhall-boosts-19.json' with { type: 'json' };
import catalog from '../../reference/leagues/catalog.json' with { type: 'json' };
import bonus from '../../reference/leagues/star-bonus-19.json' with { type: 'json' };
import type { OreKind } from './equipment';
import type { Resource } from './data';

/** Pinned trophy bands. Daily payouts use the separate 19.32.20 Town Hall table. See reference/leagues/README.md. */
export const LEAGUES = catalog.leagues.map(({ name, trophies, until }) => ({
  name,
  trophies,
  until,
}));
export type League = (typeof LEAGUES)[number];
export type StarBonusReward = Record<Resource | OreKind, number>;
/** The current gross reward and the whole units accepted or lost at each destination. */
export interface StarBonusDeposit {
  destination: 'treasury' | 'locked';
  reward: StarBonusReward;
  taken: StarBonusReward;
  lost: StarBonusReward;
}
export interface StarBonusReview {
  stars: number;
  readyAt: number;
  deposit: StarBonusDeposit;
}

/** Five stars buy the bonus and it returns a day later, both from the client's own globals. */
export const SMALL_PACK_STARS = bonus.smallChestStars;
export const STAR_BONUS_STARS = bonus.stars;
export const STAR_BONUS_COOLDOWN = bonus.cooldownMinutes * 60_000;

/** The league a trophy count sits in. The bands are contiguous and start at zero. */
export function leagueFor(trophies: number): League {
  const count = Math.max(0, Math.floor(trophies) || 0);
  for (const league of LEAGUES) if (count <= league.until) return league;
  return LEAGUES[LEAGUES.length - 1];
}

// StarBonusLarge supplies the five-star payout. The two-star chest has no
// resource or ore payout. Keep unreleased levels out of the in-game overview.
export const STAR_BONUS_TIERS: readonly Readonly<StarBonusReward>[] = bonus.tiers.slice(
  0,
  bonus.playable,
);
export const townHallStarBonus = (level: number): Readonly<StarBonusReward> =>
  STAR_BONUS_TIERS[Math.min(STAR_BONUS_TIERS.length, Math.max(1, Math.floor(level) || 1)) - 1];

export interface StarBonus {
  /** Paid once per cycle, independently of stars carried into the next one. */
  smallClaimed?: true;
  /** A Star Bonus Snack used while a cycle was already open. */
  extra?: true;
  /** Stars banked toward the next bonus; the original lets them overflow past five. */
  stars: number;
  /** When the bonus can next be taken. Zero until one has been taken at all. */
  readyAt: number;
  /** Shared deadline for the Town Hall upgrade effects enabled at this tier. */
  boostUntil?: number;
}
export const emptyStarBonus = (): StarBonus => ({ stars: 0, readyAt: 0 });
export const validStarBonus = (value: unknown): value is StarBonus => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const bonus = value as Record<string, unknown>;
  return (
    (bonus.smallClaimed === undefined || bonus.smallClaimed === true) &&
    (bonus.extra === undefined || bonus.extra === true) &&
    Number.isInteger(bonus.stars) &&
    (bonus.stars as number) >= 0 &&
    (bonus.stars as number) <= 10000 &&
    Number.isFinite(bonus.readyAt) &&
    (bonus.readyAt as number) >= 0 &&
    (bonus.boostUntil === undefined ||
      (Number.isFinite(bonus.boostUntil) && (bonus.boostUntil as number) >= 0))
  );
};

/**
 * A Town Hall upgrade to level 4 or higher multiplies the Star Bonus (the client's
 * TH_UPGRADE_STAR_BONUS_BOOST_MULTIPLIER) for its level's `StarBonusBoostHours`.
 */
export const TOWN_HALL_BOOST_MULTIPLIER = bonus.multiplier;
export const townHallBoosts = (townhall: number) => boosts.tiers[Math.floor(townhall) - 1];
export const townHallBoostHours = (townhall: number) => townHallBoosts(townhall)?.stars ?? 0;

/** The Clan Castle's Treasury: where the Star Bonus is banked until it is collected. */
export const TREASURY_RESOURCES = ['gold', 'elixir', 'dark'] as const;
export type TreasuryResource = (typeof TREASURY_RESOURCES)[number];
export type Treasury = Record<TreasuryResource, number>;
export const emptyTreasury = (): Treasury => ({ gold: 0, elixir: 0, dark: 0 });
/** Ore is settled separately and cannot make a full Treasury look credited. */
export function treasuryOutcome(deposit: StarBonusDeposit) {
  if (deposit.destination === 'locked') return 'locked';
  if (!TREASURY_RESOURCES.some((k) => deposit.taken[k] > 0)) return 'full';
  return TREASURY_RESOURCES.some((k) => deposit.lost[k] > 0) ? 'partial' : 'banked';
}

/** What a Town Hall's Treasury holds outside a clan (the client's `TreasuryWar*` columns). */
export function treasuryCapacity(townhall: number): Treasury {
  if (townhall >= homeLevels.townhall.level) return { ...expandedTreasury };
  const tiers = catalog.treasury,
    row = tiers[Math.min(tiers.length, Math.max(1, Math.floor(townhall) || 1)) - 1];
  return { gold: row.gold, elixir: row.elixir, dark: row.dark };
}
/** Whole-unit transfer quote. Fractional room cannot consume part of a banked resource. */
export function treasuryTransfer(held: Treasury, storage: Treasury, capacity: Treasury) {
  const room = emptyTreasury(),
    moved = emptyTreasury(),
    remaining = emptyTreasury();
  for (const k of TREASURY_RESOURCES) {
    room[k] = Math.max(0, Math.floor(capacity[k] - storage[k]));
    moved[k] = Math.min(held[k], room[k]);
    remaining[k] = held[k] - moved[k];
  }
  return { room, moved, remaining };
}
export const validTreasury = (value: unknown): value is Treasury => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const held = value as Record<string, unknown>;
  return (
    Object.keys(held).length === TREASURY_RESOURCES.length &&
    TREASURY_RESOURCES.every((k) => Number.isSafeInteger(held[k]) && (held[k] as number) >= 0)
  );
};
