import type { GameModel, Building } from '../game/model';
import { heroMaxLevel, heroRow, heroUpgradeQuote, type HeroKind } from '../game/native-hero-data';
import { num } from '../game/native-data';
import { heroFinishAt } from '../game/work-forecast';
import { resourceGems } from '../game/gem-costs';

// Stored level and items, before temporary potion or snack boosts.
export function heroDisplaySetup(model: GameModel, kind: HeroKind) {
  const progress = model.heroProgress(kind);
  const gear = progress && model.gear;
  const items = gear
    ? (gear.loadouts[kind] ?? [])
        .filter((slug) => gear.levels[slug] !== undefined)
        .slice(0, 2)
        .map((slug) => ({ slug, level: gear.levels[slug] }))
    : [];
  return {
    kind,
    level: progress?.level ?? 1,
    items,
    ...(kind === 'warden' && model.wardenMode === 'air' ? { wardenAir: true as const } : {}),
  };
}

export function heroHallState(model: GameModel) {
  const hall = model.heroHall;
  const building = model.state.buildings.find((b) => b.kind === 'herohall');
  return {
    hall,
    building,
    state: hall
      ? 'ready'
      : building?.constructing
        ? 'building'
        : model.townhallLevel < 4
          ? 'locked'
          : 'missing',
  };
}

/** Exact next level's prerequisites and payment availability, not just the current Hall cap. */
export function heroHallUpgradeView(model: GameModel, kind: HeroKind) {
  const hero = model.heroProgress(kind);
  if (!hero) return null;
  const max = model.heroLevelMax(kind);
  const capped = hero.level >= max;
  const next = hero.level < heroMaxLevel(kind) ? heroRow(kind, hero.level + 1) : undefined;
  const requirement = next
    ? { townhall: num(next, 'RequiredTownHallLevel'), hall: num(next, 'RequiredHeroTavernLevel') }
    : undefined;
  const missingGates = requirement
    ? [
        ...(requirement.townhall > model.townhallLevel
          ? [`Town Hall ${requirement.townhall}`]
          : []),
        ...(requirement.hall > model.heroHallLevel ? [`Hero Hall ${requirement.hall}`] : []),
      ]
    : [];
  const quote = heroUpgradeQuote(kind, hero.level);
  const currency =
    quote?.resource === 'elixir' ? 'Elixir' : quote?.resource === 'gold' ? 'Gold' : 'Dark elixir';
  const balance = quote ? model.state[quote.resource] : 0,
    capacity = quote ? model.resourceCap(quote.resource) : 0,
    missing = quote ? Math.max(0, quote.cost - balance) : 0;
  const freeBuilders = Math.max(0, model.builders - model.busy);
  const finishCost = hero.upgradeEnd
    ? model.finishCost({ upgradeEnd: hero.upgradeEnd } as Building)
    : 0;
  const state = hero.upgradeEnd
    ? 'working'
    : capped
      ? requirement
        ? 'capped'
        : 'maximum'
      : !quote
        ? 'maximum'
        : !freeBuilders
          ? 'busy'
          : missing
            ? quote.cost > capacity
              ? 'storage'
              : 'offer'
            : 'ready';
  return {
    hero,
    max,
    capped,
    quote,
    currency,
    balance,
    capacity,
    missing,
    freeBuilders,
    missingGates,
    requirement,
    state,
    canUpgrade: !model.battle && (state === 'ready' || state === 'offer'),
    finishAt: hero.upgradeEnd ? heroFinishAt(model, kind, hero.upgradeEnd) : 0,
    finishCost,
    canFinish: !model.battle && !!hero.upgradeEnd && model.state.gems >= finishCost,
    gems: quote ? resourceGems(quote.resource, missing) : 0,
    books: model.booksFor({ hero: kind }),
    hammer: !!model.magicItemCount('hammer-of-heroes') && !capped && !hero.upgradeEnd,
    canHammer: !model.battle && !!freeBuilders && !capped && !hero.upgradeEnd,
  };
}
