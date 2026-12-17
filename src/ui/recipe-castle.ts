import type { CastlePlan } from '../game/army';
import { castleStats } from '../game/castle-art';
import { isSpellKind, TROOPS, SPELLS, type ResearchKind } from '../game/data';
import type { GameModel } from '../game/model';
import { isSiege } from '../game/special-troops';
import army from '../../reference/hud/army-19.json';
import { button, html } from './menu-controls';
import { recipeCargo } from './practice-cargo-view';

export function castlePlanView(m: GameModel, plan?: CastlePlan) {
  const level = m.clanCastle?.level ?? 0;
  const limits = castleStats(level);
  let housing = 0,
    siege = 0,
    spells = 0;
  for (const [k, count] of plan?.troops ?? []) {
    if (isSiege(k)) siege += count;
    else housing += TROOPS[k].space * count;
  }
  for (const [k, count] of plan?.spells ?? []) spells += SPELLS[k].space * count;
  const capacity = limits?.housing ?? 0;
  const troopText = `${housing}/${capacity}`;
  const description = `Troops ${troopText} · Spells ${spells}/${limits?.spellHousing ?? 0} · Siege ${siege}/${limits?.siegeHousing ?? 0}`;
  const badge = `<span data-castle-capacity data-amount="${housing}" data-limit="${capacity}" title="${description}" data-capacity-state="${housing > capacity ? 'over-capacity' : 'available'}"><img src="/${army.assets.castle.path}" alt="Clan Castle troops"><b>${troopText}</b></span>`;
  return { badge, description, housing, capacity };
}

export function castlePlanRow(m: GameModel, slot: number, image: (k: ResearchKind) => string) {
  const plan = m.state.armyPresets?.[slot]?.castle;
  if (!plan || (!plan.troops.length && !plan.spells.length)) return '';
  const { description } = castlePlanView(m, plan);
  const { reason } = recipeCargo(m, slot);
  const stacks = [...plan.troops, ...plan.spells].map(([k, count]) => {
    const name = html(isSpellKind(k) ? SPELLS[k].name : TROOPS[k].name);
    return `<span role="listitem" data-castle-unit="${k}" title="${name}" aria-label="${count} ${name}"><img src="${image(k)}" alt=""><b>×${count}</b><small>${name}</small></span>`;
  });
  return `<section class="recipe-lane castle-plan" aria-label="Clan Castle plan">
    <h4>Clan Castle · Plan only</h4>
    <p>${description}</p>
    <div class="quick-composition-strip" role="list" aria-label="Requested reinforcements">${stacks.join('')}</div>
    <div class="castle-practice">
      ${reason ? '' : button(`recipe-cargo:${slot}`, 'Review cargo', 'recipe-action')}
      <small>${html(reason || 'Practice uses only these troops with your prepared siege.')}</small>
    </div>
  </section>`;
}

export function saveSharedControls(m: GameModel) {
  if (m.freeRecipeSlot >= 0)
    return button('save-shared-recipe', 'Save to recipes', 'game-btn stone');
  return `<div class="shared-replace"><span>Save over slot</span>${[0, 1, 2].map((i) => button(`save-shared-recipe:${i}`, String(i + 1), 'game-btn stone', `aria-label="Replace recipe in slot ${i + 1}"`)).join('')}</div>`;
}
