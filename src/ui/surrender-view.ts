import { ARMY_KEYS } from '../game/army';
import type { GameModel } from '../game/model';
import { TROOP_KEYS, SPELL_KEYS } from '../game/data';
import { isSiege } from '../game/special-troops';
import { battleLiveView } from './battle-live-view';

const troops = ARMY_KEYS.filter((k) => !isSiege(k));
const siege = TROOP_KEYS.filter(isSiege);

/** Consequences are a live, non-mutating quote of the current attack, never a promise of future damage. */
export function surrenderView(model: GameModel, live = battleLiveView(model)) {
  const battle = model.battle;
  if (!battle || !live) return null;
  const homeUnchanged = battle.practice || !!battle.fixedArmy;
  const groups = [
    {
      kind: 'troops',
      label: 'Troops',
      carried: troops.reduce((n, k) => n + (battle.carriedArmy[k] ?? 0), 0),
      retained: troops.reduce((n, k) => n + (battle.remaining[k] ?? 0), 0),
      home: troops.reduce((n, k) => n + (model.state.army[k] ?? 0), 0),
    },
    {
      kind: 'siege',
      label: 'Siege machines',
      carried: siege.reduce((n, k) => n + (battle.carriedArmy[k] ?? 0), 0),
      retained: siege.reduce((n, k) => n + (battle.remaining[k] ?? 0), 0),
      home: model.siegeCount,
    },
    {
      kind: 'spells',
      label: 'Spells',
      carried: SPELL_KEYS.reduce((n, k) => n + battle.carried[k], 0),
      retained: SPELL_KEYS.reduce((n, k) => n + battle.spells[k], 0),
      home: SPELL_KEYS.reduce((n, k) => n + model.state.spells[k], 0),
    },
  ] as const;
  const best =
    !battle.trial && !battle.practice && !battle.ladder
      ? battle.catalog === 'goblin-v1'
        ? (model.state.nativeCampaign?.stars[battle.index] ?? 0)
        : (model.state.stars[battle.index] ?? 0)
      : null;
  const bonus = model.battleStarBonus;
  const armyNote = battle.trial
    ? 'Playground troops and spells are free. Your army, boosts and campaign progress stay unchanged.'
    : battle.practice
      ? 'Practice does not spend your home army or resources.'
      : battle.fixedArmy
        ? 'This lesson supplies its own army. Your home troops and spells are unchanged.'
        : 'Deployment and spell casts have already changed your home army. Ending adds no further army cost; unused and normally recalled troops remain.';
  return {
    ...live,
    homeUnchanged,
    groups,
    splitRetained: Object.values(battle.recalledSplits ?? {}).reduce(
      (n, stock) => n + stock.length,
      0,
    ),
    armyNote,
    guideActive: !!model.practiceGuide,
    outcome: battle.practice
      ? 'Practice result'
      : live.settlement.stars
        ? 'Victory so far'
        : 'Defeat so far',
    best: best === null ? null : { before: best, after: Math.max(best, battle.stars) },
    bonus,
    casual: battle.ladder?.casual,
    leagueReward: model.quoteLeagueReward(live.settlement, live.caps),
    trophiesBefore: model.state.trophies,
    trophiesAfter: model.state.trophies + live.settlement.trophies,
  };
}
