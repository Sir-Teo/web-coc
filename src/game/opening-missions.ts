import profile from '../../reference/campaign/opening-raid-19.json' with { type: 'json' };
import type { BuildingKind } from './data';
import type { GameModel } from './model';

interface Mission {
  name: string;
  building?: BuildingKind;
  count?: number;
  level?: number;
  attack?: number;
  train?: number;
  resource?: 'gold' | 'elixir';
  amount?: number;
}

export const openingRoute = profile.missions as readonly Mission[];

function complete(m: GameModel, step: Mission) {
  if (step.building) {
    let found = 0;
    for (const b of m.state.buildings)
      if (b.kind === step.building && !b.constructing && b.level >= step.level! && ++found >= step.count!)
        return true;
    return false;
  }
  if (step.attack !== undefined) return !!m.state.nativeCampaign?.stars[step.attack];
  if (step.train) return (m.state.stats.trained ?? 0) >= step.train;
  if (step.name === 'step2 defend') return !!m.state.goblinRaidSeen;
  return !!m.state.firstName || !!m.state.chief;
}

/** Keep any part of a mission grant that does not fit yet. In particular a
 * perfect second raid fills the Hall before the 400 Elixir naming reward. */
function deposit(m: GameModel, kind: 'gold' | 'elixir', amount: number, grant = false) {
  const s = m.state;
  const paid = Math.min(amount, Math.max(0, m.resourceCap(kind) - s[kind]));
  const held = amount - paid;
  s[kind] += paid;
  if (held) (s.openingCredit ??= {})[kind] = held;
  else if (s.openingCredit) {
    delete s.openingCredit[kind];
    if (!s.openingCredit.gold && !s.openingCredit.elixir) delete s.openingCredit;
  }
  if (grant || paid) {
    const label = kind === 'gold' ? 'Gold' : 'Elixir';
    m.notify(held ? `${held} ${label} saved until storage has room.` : `+${paid.toLocaleString('en-US')} ${label}`);
  }
}

/** Advance only on home state changes. The cursor and the grant are one save operation. */
export function advanceOpening(m: GameModel) {
  const s = m.state;
  if (m.battle || m.editing) return;
  if (s.openingCredit?.gold) deposit(m, 'gold', s.openingCredit.gold);
  if (s.openingCredit?.elixir) deposit(m, 'elixir', s.openingCredit.elixir);
  if (!s.openingStep || s.tutorial) return;
  while (s.openingStep <= openingRoute.length) {
    const step = openingRoute[s.openingStep - 1];
    if (!complete(m, step)) return;
    s.openingStep++;
    if (step.resource && step.amount)
      deposit(m, step.resource, step.amount + (s.openingCredit?.[step.resource] ?? 0), true);
  }
  delete s.openingStep;
  delete s.openingMissions;
  s.tutorial = true;
  if (m.starterActive) s.starterHint = 'launcher';
  if (m.townhallLevel < profile.builderHint.belowTownHall) s.builderHint = true;
}
