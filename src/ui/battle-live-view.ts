import { campaignStage } from '../game/campaign-catalog';
import { campaignAmount, campaignResourceKeys, hasRaidLoot } from '../game/campaign-loot';
import { TROOPS, SPELLS, TROOP_KEYS, SPELL_KEYS, type SpellKind, type TroopKind } from '../game/data';
import { SPLIT_HOG_KINDS, isSplitHog, type DeployTroopKind } from '../game/recalled-split-troops';
import { SQUADS, hasSquads, type SquadKind } from '../game/squads';
import { isSiege } from '../game/special-troops';
import { timedBattle, type Battle, type GameModel, type Unit } from '../game/model';
import { HERO_SOURCE, type HeroKind } from '../game/native-hero-data';
import { heroAbilityReady, heroStatsFor, type NativeBattleHero } from '../game/native-heroes';
import { pendingHeroRevive } from '../game/revive-targets';
import { phoenixLifeFraction } from '../game/native-status';
import { eternalTomeRemaining } from './eternal-tome-feedback';
import { rageVialRemaining } from './rage-vial-feedback';
import { battleModeInfo } from './battle-scout-view';
import { deploymentCardState } from './hud-state';

export function allForcesSpent(b: Battle) {
  if (!b.started || b.hero?.unitId === null || b.nativeHeroes?.some(h => h.unitId === null))
    return false;
  for (const k of TROOP_KEYS)
    if (b.remaining[k] > 0 && !(b.siegeDeployed && isSiege(k))) return false;
  for (const k of SPELL_KEYS) if (b.spells[k] > 0) return false;
  for (const k of SPLIT_HOG_KINDS) if (b.recalledSplits?.[k]?.length) return false;
  return !hasSquads(b.remaining);
}

export function battleLiveView(model: GameModel) {
  const b = model.battle;
  if (!b?.started || b.finished || model.replay) return null;
  const mode = battleModeInfo(b);
  const caps = model.battleLootCaps();
  const settlement = model.battleSettlementQuote(caps)!;
  const available = b.availableLoot ?? campaignStage(b.index, b.catalog);
  const loot =
    !hasRaidLoot(b)
      ? []
      : campaignResourceKeys(available).map((kind) => {
          const total = campaignAmount(available, kind);
          const taken = campaignAmount(b.lootTaken ?? b.loot, kind);
          const keep = campaignAmount(settlement, kind);
          return {
            kind,
            total,
            taken,
            remaining: Math.max(0, total - taken),
            keep,
            lost: campaignAmount(settlement.lostLoot ?? { gold: 0, elixir: 0 }, kind),
          };
        });
  const ladderDelta = b.ladder && !b.ladder.casual ? settlement.trophies : undefined;
  return {
    ...mode,
    settlement,
    caps,
    loot,
    ladderDelta,
    elapsed: b.elapsed,
    timed: timedBattle(b),
    lost: loot.some((r) => r.lost > 0),
  };
}

export function battleSquadView(model: GameModel, kind: SquadKind) {
  const b = model.battle;
  const count = b?.remaining[kind] ?? 0;
  const selected =
    model.activeSquad === kind && !model.activeSpell && !model.activeHero && !model.activeHeroKind;
  return {
    count,
    selected,
    canSelect: !!b && !b.finished && !model.replay && count > 0,
    state: deploymentCardState(count, false, selected),
    level: model.squadLevel(kind),
    reason: count ? `Select ${SQUADS[kind].name} to deploy` : 'All deployed',
    label: `${SQUADS[kind].name}, ${count} available`,
  };
}

export function battleTroopView(model: GameModel, kind: DeployTroopKind) {
  const b = model.battle;
  const count = model.troopRemaining(kind);
  const restricted = !!b?.siegeDeployed && isSiege(kind);
  const selected =
    model.troopSelected &&
    !model.activeHero &&
    !model.activeHeroKind &&
    !model.activeSpell &&
    model.activeTroop === kind;
  const canSelect = !!b && !b.finished && !model.replay && count > 0 && !restricted;
  return {
    kind,
    count,
    restricted,
    selected,
    canSelect,
    state: deploymentCardState(count, restricted, selected),
    level: model.troopDisplayLevel(kind),
    reason: restricted
      ? 'Only one siege machine per attack'
      : count <= 0
        ? 'All deployed'
        : `Select ${TROOPS[kind].name} to deploy`,
  };
}
// The APK's SpellRecall preview uses its second spell marker for a returned
// Electro Dragon. Offer that shortcut only when there is one clear troop
// choice. Keep the original cards and their FIFO queues as the authority.
export function recallDeployment(model: GameModel) {
  const b = model.battle;
  if (!b?.carried.recall || b.spells.recall || b.finished || model.replay) return;
  let kind: DeployTroopKind | undefined;
  let count = 0;
  // Only count the contiguous spell returns. A Portal Pendant return in
  // either queue must be deployed with its own healing and haste.
  for (const queues of [b.recalledHp, b.recalledSplits]) {
    for (const key in queues) {
      const queue = isSplitHog(key) ? b.recalledSplits?.[key] : b.recalledHp?.[key as TroopKind];
      if (!queue?.length) continue;
      let available = 0;
      for (const stock of queue) {
        if (typeof stock !== 'number' && stock.portalTier !== undefined) break;
        available++;
      }
      if (!available) continue;
      if (kind) return;
      kind = key as DeployTroopKind;
      count = available;
    }
  }
  if (!kind) return;
  const view = battleTroopView(model, kind);
  if (!view.canSelect) return;
  return {
    ...view,
    // This action jumps to the troop. Keep one selected card for paging and keyboard navigation.
    selected: false,
    state: 'ready' as const,
    count,
    label: `${SPELLS.recall.name}, ${TROOPS[kind].name}, ${count} recalled`,
    reason: `Select ${TROOPS[kind].name} to redeploy`,
  };
}

export function battleSpellView(model: GameModel, kind: SpellKind) {
  const b = model.battle;
  const count = b?.spells[kind] ?? 0,
    selected = model.activeSpell === kind;
  return {
    kind,
    count,
    selected,
    canSelect: !!b && !b.finished && !model.replay && count > 0,
    state: deploymentCardState(count, false, selected),
    level: model.spellLevel(kind),
    reason: count <= 0 ? 'All spells cast' : `Select ${SPELLS[kind].name} to cast`,
  };
}
export function heroRevivalPending(battle: Battle, hero: NativeBattleHero, unit?: Unit) {
  return !!hero.phoenix?.pending || (!!unit && unit.hp <= 0 && pendingHeroRevive(battle, unit.id));
}
export function shortHeroName(kind: HeroKind) {
  return HERO_SOURCE[kind].replace(/^(Barbarian|Archer|Grand|Royal|Minion|Dragon) /, '');
}
export function portalFeedback(hero: NativeBattleHero, unit: Unit | undefined, now: number) {
  if (hero.recalledPortalTier !== undefined)
    return { hint: 'Redeploy outside the red boundary to gain Haste' };
  if (!unit || unit.hp <= 0) return;
  const fx = unit.native?.effects;
  if (fx?.portal) return { label: 'Recalling', hint: 'Portal Pendant · Recalling nearby allies' };
  const haste = Math.ceil((fx?.boost?.sources?.portal?.until ?? 0) - now - 1e-9);
  if (haste > 0) return { label: `Haste ${haste}s`, hint: `Portal Pendant · Haste ${haste}s` };
}

export function axeFeedback(hero: NativeBattleHero, now: number) {
  if (!hero.repeat) return;
  const { remaining, until, readyAt } = hero.repeat;
  const seconds = (end: number) => Math.ceil(end - now - 1e-9);
  if (seconds(until) > 0) {
    return { label: `Blizzard ${seconds(until)}s`, hint: `Blizzard active · ${seconds(until)}s` };
  }
  if (remaining === 0) return;
  const cooldown = seconds(readyAt);
  return {
    label: cooldown > 0 ? `Cooldown ${cooldown}s` : `Axe ×${remaining}`,
    hint: `${remaining} axe ${remaining === 1 ? 'use' : 'uses'} left · ${cooldown > 0 ? cooldown + 's cooldown' : 'Tap to activate'}`,
  };
}

export function battleHeroView(model: GameModel, kind: HeroKind) {
  const b = model.battle,
    hero = b?.nativeHeroes?.find((h) => h.kind === kind);
  if (!b || !hero) return null;
  const unit = b.units.find((u) => u.id === hero.unitId),
    pending = heroRevivalPending(b, hero, unit);
  const phoenixLife = unit
    ? phoenixLifeFraction(unit, b.elapsed)
    : hero.phoenix?.pausedRevive
      ? hero.phoenix.pausedRevive / hero.phoenix.reviveDuration!
      : undefined;
  const defeated = !!unit && unit.hp <= 0 && !pending,
    ready = hero.unitId === null,
    recalled = ready && hero.recalledHp !== undefined;
  const health = unit
    ? unit.hp / unit.maxHp
    : recalled
      ? hero.recalledHp! /
        heroStatsFor(hero, b.townhall ?? model.townhallLevel, true, b.equipmentVersion).hp
      : 1;
  const fraction = Math.max(0, Math.min(1, phoenixLife ?? health));
  const revive =
    model.activeSpell === 'revive' && b.nativeReviveTargets
      ? model.canReviveHero(kind)
        ? 'eligible'
        : 'ineligible'
      : 'off';
  const available = heroAbilityReady(hero, b.elapsed);
  const guideIssue = !ready && available ? model.guideAbilityIssue({ hero: kind }) : null;
  const tome = eternalTomeRemaining(b, hero, unit),
    vial = rageVialRemaining(b, unit);
  const vialActive = !!vial && revive === 'off' && phoenixLife === undefined;
  const selected = model.activeHeroKind === kind,
    name = HERO_SOURCE[kind],
    short = shortHeroName(kind);
  const state =
    revive === 'eligible'
      ? 'revive-eligible'
      : pending
        ? 'reviving'
        : revive === 'ineligible'
          ? 'revive-ineligible'
          : ready
            ? recalled
              ? 'recalled'
              : 'ready'
            : defeated
              ? 'defeated'
              : !unit || unit.spent
                ? 'unavailable'
                : !available
                  ? phoenixLife !== undefined
                    ? 'phoenix'
                    : tome
                      ? 'tome'
                      : vial
                        ? 'vial'
                        : 'ability-used'
                  : guideIssue
                    ? 'guide-locked'
                    : 'ability-ready';
  const barrier = state === 'ability-used' ? unit?.native?.effects?.brooch : undefined;
  const portal = portalFeedback(hero, unit, b.elapsed);
  const axe = state === 'ability-used' || state === 'ability-ready' ? axeFeedback(hero, b.elapsed) : undefined;
  const label = axe?.label ?? (barrier
    ? barrier.remaining
      ? `Shield ${Math.ceil((100 * barrier.remaining) / barrier.capacity)}%`
      : 'Burst'
    : state === 'revive-eligible'
      ? `Revive ${short}`
      : state === 'reviving'
        ? 'Reviving'
        : state === 'revive-ineligible'
          ? 'Cannot revive'
          : state === 'ready'
            ? `Deploy ${short}`
            : state === 'recalled'
              ? `Redeploy ${short}`
              : state === 'defeated'
                ? 'Defeated'
                : state === 'unavailable'
                  ? 'Unavailable'
                  : state === 'phoenix'
                    ? 'Phoenix revival'
                    : state === 'tome'
                      ? `Tome ${tome}s`
                      : state === 'vial'
                        ? `Vial ${vial}s`
                        : state === 'ability-used'
                          ? (portal?.label ?? 'Ability used')
                          : state === 'guide-locked'
                            ? 'Follow guide'
                            : 'Activate ability');
  const intent =
    state === 'revive-eligible'
      ? 'revive'
      : state === 'ready' || state === 'recalled'
        ? 'deploy'
        : state === 'ability-ready'
          ? 'ability'
          : 'none';
  const enabled = intent !== 'none' && !b.finished && !model.replay;
  const accessibleLabel =
    portal && (state === 'recalled' || state === 'ability-used' || state === 'ability-ready')
      ? state === 'ability-used'
        ? portal.hint
        : `${label}, ${portal.hint}`
      : barrier
        ? `Shield Brooch, ${Math.ceil(barrier.remaining)} of ${barrier.capacity} protection remaining`
        : tome && revive === 'off'
          ? `Eternal Tome active, ${tome} seconds remaining`
          : vialActive
            ? `Rage Vial active, ${vial} seconds remaining`
            : label;
  return {
    kind,
    name,
    short,
    level: hero.level,
    fraction,
    phoenix: phoenixLife !== undefined,
    portal,
    axe,
    barrier,
    abilityUsed: hero.abilityUsed,
    tome,
    vialActive,
    selected,
    state,
    label,
    accessibleLabel,
    intent,
    enabled,
    reason: guideIssue ?? label,
  };
}
export function battleHeroViews(model: GameModel) {
  return (model.battle?.nativeHeroes ?? []).map((h) => battleHeroView(model, h.kind)!);
}

/** The badge and H dispatch both resolve the actual next actionable hero. */
export function battleHeroHotkey(
  model: GameModel,
  roster = battleHeroViews(model),
): HeroKind | null {
  const views = roster.filter((v) => v.enabled);
  if (!views.length) return null;
  if (model.activeSpell === 'revive' && model.battle?.nativeReviveTargets)
    return views.find((v) => v.intent === 'revive')?.kind ?? null;
  const at = views.findIndex((v) => v.kind === model.activeHeroKind);
  if (at >= 0 && views[at].intent === 'ability') return views[at].kind;
  return views[(at + 1) % views.length].kind;
}
export function battleLegacyHeroView(model: GameModel) {
  const b = model.battle,
    h = b?.hero;
  if (!b || !h) return null;
  const unit = b.units.find((u) => u.id === h.unitId),
    ready = h.unitId === null,
    defeated = !!unit && unit.hp <= 0;
  const state = ready
    ? 'ready'
    : defeated
      ? 'defeated'
      : !unit || unit.spent
        ? 'unavailable'
        : h.abilityUsed
          ? 'ability-used'
          : 'ability-ready';
  const label =
    state === 'ready'
      ? 'Deploy King'
      : state === 'defeated'
        ? 'Defeated'
        : state === 'unavailable'
          ? 'Unavailable'
          : state === 'ability-used'
            ? 'Ability used'
            : 'Activate ability';
  const intent = state === 'ready' ? 'deploy' : state === 'ability-ready' ? 'ability' : 'none';
  return {
    kind: 'king' as const,
    name: 'Barbarian King',
    short: 'King',
    level: h.level,
    selected: model.activeHero,
    state,
    label,
    accessibleLabel: label,
    intent,
    enabled: intent !== 'none' && !model.replay && !b.finished,
    fraction: Math.max(0, Math.min(1, unit ? unit.hp / unit.maxHp : 1)),
    phoenix: false,
    tome: 0,
    vialActive: false,
    reason: label,
  };
}
