import {
  STARTER_CHALLENGES,
  STARTER_FIRST_TOWN_HALL,
  STARTER_END_TOWN_HALL,
  STARTER_MAX_POINTS,
  challengeUnavailable,
  type StarterGrant,
  type StarterChallenge,
} from '../game/starter-challenges';
import { MAGIC_ITEM_KINDS } from '../game/magic-items';
import type { GameModel } from '../game/model';

export const starterRewardName = (grant: StarterGrant) =>
  grant.reward.kind === 'item'
    ? (grant.reward.item ?? 'Magic item')
    : ({ gold: 'Gold', elixir: 'Elixir', gems: 'Gems' } as const)[grant.reward.kind];
const availablePoints = STARTER_CHALLENGES.reduce(
  (sum, c) => sum + (challengeUnavailable(c) ? 0 : c.score),
  0,
);

// Construction, achievements, battles and claims publish structural changes.
// Wallet, inventory and counted progress may also change during a live review.
export function watchStarterPass(m: GameModel) {
  const state = m.state;
  const revision = m.structuralRevision;
  const hall = m.townhall;
  const level = hall?.level;
  const { gold, elixir, gems, starter } = state;
  const claimed = starter?.claimed.length;
  const ended = starter?.ended;
  const counts = STARTER_CHALLENGES.map(c => starter?.counts[c.id]);
  const items = MAGIC_ITEM_KINDS.map(k => m.magicItemCount(k));
  return () => {
    if (state !== m.state || revision !== m.structuralRevision || level !== hall?.level ||
        gold !== state.gold || elixir !== state.elixir || gems !== state.gems ||
        starter !== state.starter || claimed !== starter?.claimed.length || ended !== starter?.ended)
      return false;
    for (let i = 0; i < items.length; i++)
      if (items[i] !== m.magicItemCount(MAGIC_ITEM_KINDS[i])) return false;
    for (let i = 0; i < counts.length; i++)
      if (counts[i] !== starter?.counts[STARTER_CHALLENGES[i].id]) return false;
    return true;
  };
}

/** A single read of the model's revealed challenge progress and exact current reward outcomes. */
export function starterPassView(model: GameModel) {
  const townhall = model.townhallLevel;
  const { challenges, points, rewards, active: eligible } = model.starterPassPreview;
  const active = eligible && !model.battle;
  const state = model.state.starter?.ended
    ? 'ended'
    : townhall < STARTER_FIRST_TOWN_HALL
      ? 'locked'
      : townhall >= STARTER_END_TOWN_HALL
        ? 'past'
        : model.battle
          ? 'battle'
          : 'active';
  const claimed = new Set(model.state.starter?.claimed ?? []);
  const tiers = rewards.map(({ tier, index, grant, issue }) => {
    const status = claimed.has(index)
      ? 'claimed'
      : !active
        ? 'inactive'
        : issue === null
          ? 'ready'
          : issue === 'Storage Full'
            ? 'storage'
            : 'points';
    return {
      tier,
      index,
      grant,
      issue,
      status,
      needed: Math.max(0, tier.score - points),
      missingRoom: grant.reward.kind === 'gold' || grant.reward.kind === 'elixir' ? grant.lost : 0,
    };
  });
  const groups = new Map<number, typeof challenges>();
  for (const c of challenges) {
    const group = groups.get(c.def.townhall);
    if (group) group.push(c);
    else groups.set(c.def.townhall, [c]);
  }
  const rows = [...groups.entries()]
    .sort(([a], [b]) => b - a)
    .map(([th, list]) => ({
      th,
      done: list.filter((c) => c.done).length,
      total: list.length,
      rows: list.sort(
        (a, b) =>
          Number(a.done) - Number(b.done) || Number(!!a.unavailable) - Number(!!b.unavailable),
      ),
    }));
  const next = tiers.find((t) => t.needed > 0 && t.status !== 'claimed');
  return {
    state,
    active,
    townhall,
    points,
    progress: Math.min(points, STARTER_MAX_POINTS),
    target: STARTER_MAX_POINTS,
    tiers,
    challenges,
    groups: rows,
    claimed: claimed.size,
    ready: tiers.filter((t) => t.status === 'ready').length,
    blocked: tiers.filter((t) => t.status === 'storage').length,
    next,
    completed: challenges.filter((c) => c.done).length,
    revealed: challenges.length,
    unrevealed: STARTER_CHALLENGES.length - challenges.length,
    availablePoints,
    unavailable: challenges.filter((c) => c.unavailable).length,
  };
}

/** Local interpretations of source challenges that mention systems outside this village. */
export function starterChallengeScope(challenge: StarterChallenge): string {
  switch (challenge.type) {
    case 'ClearObstacles':
      return 'Home village obstacles only.';
    case 'LootResources':
      return 'Campaign loot counts alongside regular battle loot before storage limits.';
    case 'GetTotalSinglePlayerStars':
      return 'Goblin map stars only.';
    case 'GetTotalPracticeStars':
      return 'Best stars on each Practice level.';
    case 'GetHomeStarsUnderTimeLimit':
      return 'Battle and Ladder stars earned before the combat time limit.';
    case 'GetHomeBattleStars':
    case 'DestroyHomeBuildings':
    case 'DestroyBuilding':
    case 'DeployTroopHousingSpace':
    case 'DeploySpellHousingSpace':
    case 'WinStarsUsingTroop':
      return 'Battle and Ladder matches count.';
    case 'CollectResources':
      return 'Only resources moved into village storages.';
    default:
      return '';
  }
}
