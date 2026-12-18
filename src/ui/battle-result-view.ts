import { ARMY_KEYS, castCount, deployedCount } from '../game/army';
import { raidHeroes, type Army, type GameModel, type SpellBook } from '../game/model';
import { TROOP_KEYS, SPELL_KEYS } from '../game/data';
import { isSiege } from '../game/special-troops';
import { campaignAmount, campaignResourceKeys, hasRaidLoot } from '../game/campaign-loot';
import {
  NATIVE_CAMPAIGN,
  goblinMap,
  nativeCampaignPending as campaignPending,
} from '../game/native-campaign';
import { compatibleReplayVersion } from '../game/replay';
import { leagueFor, STAR_BONUS_STARS, TREASURY_RESOURCES } from '../game/leagues';
import { ORE_KEYS, ORES } from '../game/equipment';
import { PRACTICE_LEVELS } from '../game/practice-mode';
import { labels } from '../../reference/hud/battle-result-19.json';
import { battleModeInfo } from './battle-scout-view';

export function nextResultScout(model: GameModel) {
  const b = model.battle;
  if (
    !b?.finished ||
    !b.result?.stars ||
    b.practice ||
    b.ladder ||
    b.catalog !== 'goblin-v1' ||
    model.replay
  )
    return;
  if (!NATIVE_CAMPAIGN[b.index] || !goblinMap(NATIVE_CAMPAIGN[b.index])) return;
  const stars = model.state.nativeCampaign?.stars ?? [];
  const next = NATIVE_CAMPAIGN.findIndex(
    (stage, index) =>
      goblinMap(stage) &&
      !stage.alwaysUnlocked &&
      stage.dependencies.includes(b.index + 1) &&
      !stars[index] &&
      model.campaignOpen(index) &&
      !campaignPending(index),
  );
  return next < 0 ? undefined : next;
}

// Follow the Practice menu order. Later lessons are interleaved with older stage IDs.
function nextPracticeLevel(model: GameModel) {
  const b = model.battle;
  if (!b?.fixedArmy || b.trial || !b.result?.stars) return;
  const current = PRACTICE_LEVELS.findIndex((level) => level.stage === b.index + 1);
  if (current < 0) return;
  const next = PRACTICE_LEVELS[current + 1];
  if (next && model.campaignOpen(next.stage - 1) && !campaignPending(next.stage - 1))
    return next.stage - 1;
}

/** The local result is a receipt, not a new calculation against possibly changed wallet state. */
export function battleResultView(model: GameModel) {
  const b = model.battle;
  if (!b?.finished || !b.result || model.replay) return null;
  const r = b.result,
    receipt = model.battleReceipt;
  const record = receipt
    ? model.state.raidLog?.find((record) => record.id === receipt.recordId)
    : undefined;
  const canReplay = !!record?.replay && compatibleReplayVersion(record.replay.version);
  const replay = canReplay
    ? { id: record!.id, reason: '' }
    : {
        id: null,
        reason: record?.replay
          ? 'This recording is from an incompatible combat version.'
          : record?.replayUnavailable === 'limit'
            ? 'This battle exceeded the recording limit.'
            : 'No recording was saved for this attack.',
      };
  const loot =
    !hasRaidLoot(b)
      ? []
      : campaignResourceKeys(r).map((kind) => ({
          kind,
          received: campaignAmount(r, kind),
          lost: campaignAmount(r.lostLoot ?? { gold: 0, elixir: 0 }, kind),
        }));
  const trophiesBefore = receipt?.trophiesBefore ?? model.state.trophies - r.trophies;
  const trophiesAfter = receipt?.trophiesAfter ?? model.state.trophies;
  const bonus = receipt?.bonus;
  const payout = bonus?.deposit;
  const bonusRows = payout
    ? [...TREASURY_RESOURCES, ...ORE_KEYS]
        .filter((k) => payout.reward[k] > 0)
        .map((kind) => ({
          kind,
          reward: payout.reward[kind],
          received: payout.taken[kind],
          lost: payout.lost[kind],
          name:
            kind === 'gold'
              ? 'Gold'
              : kind === 'elixir'
                ? 'Elixir'
                : kind === 'dark'
                  ? 'Dark Elixir'
                  : ORES[kind].name,
        }))
    : [];
  const army =
    record?.deployed ??
    (Object.fromEntries(ARMY_KEYS.map((k) => [k, Math.max(0, deployedCount(b, k))])) as Army);
  const spells =
    record?.spells ??
    (Object.fromEntries(
      SPELL_KEYS.map((k) => [k, castCount(b, k)]),
    ) as SpellBook);
  const heroes = record
    ? raidHeroes(record)
    : b.hero?.unitId != null
      ? [{ kind: 'king' as const, level: b.hero.level, abilityUsed: !!b.hero.abilityUsed }]
      : (b.nativeHeroes ?? [])
          .filter((hero) => hero.deployed)
          .map((hero) => ({ kind: hero.kind, level: hero.level, abilityUsed: !!hero.abilityUsed }));
  const usage = {
    army,
    spells,
    heroes,
    troops: ARMY_KEYS.filter((k) => !isSiege(k)).reduce((n, k) => n + (army[k] ?? 0), 0),
    siege: TROOP_KEYS.filter(isSiege).reduce((n, k) => n + (army[k] ?? 0), 0),
    spellCount: SPELL_KEYS.reduce((n, k) => n + spells[k], 0),
    note:
      b.practice || b.fixedArmy
        ? 'This attack did not spend your home army.'
        : 'Deployment and spell use are already accounted for. Unused and normally recalled troops remain at home.',
  };
  const next = nextResultScout(model);
  return {
    ...battleModeInfo(b),
    result: r,
    recordId: receipt?.recordId,
    leagueReward: receipt?.leagueReward,
    drops: receipt?.drops,
    duration: b.elapsed,
    title: b.practice ? 'Practice complete' : r.stars ? labels.VICTORY : labels.DEFEAT,
    loot,
    lost: loot.some((row) => row.lost > 0),
    campaign: receipt?.campaign,
    xp: receipt?.xp ?? 0,
    usage,
    ladder: b.ladder
      ? {
          casual: b.ladder.casual,
          delta: r.trophies,
          before: trophiesBefore,
          after: trophiesAfter,
          beforeLeague: leagueFor(trophiesBefore).name,
          afterLeague: leagueFor(trophiesAfter).name,
        }
      : undefined,
    bonus: bonus
      ? {
          ...bonus,
          required: STAR_BONUS_STARS,
          payout,
          rows: bonusRows,
          cooldownAtEnd: Math.max(0, Math.ceil((bonus.readyAt - receipt!.at) / 1000)),
        }
      : undefined,
    replay: b.trial ? { id: null, reason: '' } : replay,
    next,
    nextLesson: nextPracticeLevel(model),
    searchCost: b.ladder?.casual ? model.searchCost : undefined,
    repeatLabel: b.fixedArmy
      ? labels.BUTTON_TRY_AGAIN
      : b.practice
        ? 'Practice again'
        : b.ladder
          ? b.ladder.casual ? `Find a Match · ${model.searchCost} gold` : 'Next ladder match'
          : 'Prepare & attack again',
    rematchNote: b.trial
      ? 'Try the same troop again with a fresh army.'
      : b.fixedArmy
        ? 'This lesson supplies its army again without spending your home troops or spells.'
        : b.practice
          ? b.siegeCargo
            ? 'Repeat practice with the same local siege cargo and home loadout.'
            : 'Repeat practice with your home army; practice never consumes it.'
          : b.ladder
            ? 'Prepare your last army, then meet a new opponent. If the army cannot be restored, open the Army drawer.'
            : 'Restore your last army or open the Army drawer if it no longer fits.',
  };
}
