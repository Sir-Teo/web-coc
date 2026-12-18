import { itemRarity } from '../game/native-hero-data';
import { heroPortrait, nativeItemImage } from './equipment-art';
import { petRosterIcon } from './roster-art';
import { castlePlanRow, castlePlanView } from './recipe-castle';
import { isSpellKind, type ResearchKind } from '../game/data';
import { isSquad, type SquadKind } from '../game/squads';
import army from '../../reference/hud/army-19.json';
import type { GameModel } from '../game/model';
import type { ArmyPreset, PresetHero } from '../game/army';
import { button, html } from './menu-controls';
import { quickArmyCapacity, quickArmySlot, quickArmyNameNote } from './quick-armies';
import { recipeDestinations, recipeHandle } from './recipe-order';

const { labels } = army.recipe;

export function recipeCapacity(values: ReturnType<typeof quickArmyCapacity>, castle = '') {
  return `<div class="recipe-counts">${values
    .map((v) => {
      const text = `${v.label} ${v.amount} / ${v.limit}`;
      return `<span data-quick-capacity="${v.kind}" data-capacity-state="${v.state}" data-amount="${v.amount}" data-limit="${v.limit}" title="${text}">
      <img src="/${army.assets[v.kind].path}" alt="${v.label}"><b>${v.amount}/${v.limit}</b></span>`;
    })
    .join('')}${castle}</div>`;
}

// Share the amount, level and portrait slots of army_preset_troop/spell
// between a saved stack and its live editor. Levels belong to the village.
export function presetUnitFace(
  model: GameModel,
  kind: ResearchKind | SquadKind,
  image: string,
  count: number,
  editable = false,
) {
  const spell = isSpellKind(kind);
  const level = isSquad(kind)
    ? model.squadLevel(kind)
    : spell
      ? model.armySpellLevel(kind)
      : model.troopDisplayLevel(kind) + model.armyLevel(kind) - model.troopLevel(kind);
  const amount = editable ? 'output' : 'span';
  return `<span class="preset-unit-face ${spell ? 'spell' : 'troop'}">
    <img src="${image}" draggable="false" alt="">
    <${amount} class="preset-amount"${editable ? ` id="recipe-count-${kind}"` : ''}>${count}</${amount}>
    <span class="preset-level"${editable ? ` id="recipe-level-${kind}"` : ''} aria-label="Level ${level}">${level}</span>
  </span>`;
}

export function recipeHeroTile(hero: PresetHero) {
  const gear = [0, 1].map((i) => {
    const slug = hero.items[i];
    const tier = slug ? itemRarity(slug).toLowerCase() : 'empty';
    return `<span data-recipe-gear="${tier}">${slug ? nativeItemImage(slug) : ''}</span>`;
  });
  const pet = hero.pet ? `<img class="recipe-pet" src="${petRosterIcon(hero.pet)}" alt="">` : '';
  return `<div aria-hidden="true" data-recipe-hero="${hero.kind}"><img class="recipe-portrait" src="${heroPortrait(hero.kind, hero.wardenMode)}" alt="">${gear.join('')}${pet}</div>`;
}

/** Keep the full names and substitution notes below the artwork. */
export function heroTiles(p: ArmyPreset, key?: string) {
  const tiles = p.heroes?.map(recipeHeroTile);
  return `<div class="recipe-lineup"${key ? ` id="heroes-${html(key)}"` : ''} aria-hidden="true">${tiles?.join('') ?? ''}</div>`;
}

export function recipeCard(
  model: GameModel,
  slot: number,
  names: Map<number, { name: string; preset: ArmyPreset | null }>,
  composition: (preset: ArmyPreset) => string,
  heroes: (preset: ArmyPreset) => string,
  image: (kind: ResearchKind) => string,
) {
  const view = quickArmySlot(model, slot);
  const p = view.preset;
  if (names.get(slot)?.preset !== p) names.delete(slot);
  const name = names.get(slot)?.name ?? p?.name ?? `Army ${slot + 1}`;
  const canSave = model.canSaveArmyPreset;
  const saveReason = canSave
    ? p
      ? 'Replace this recipe with your current army'
      : 'Save the current army in this slot'
    : 'Add troops or a Siege Machine first';
  const save = button(
    `preset-save:${slot}`,
    `<span>${labels.saveArmy}</span>`,
    p ? 'recipe-replace' : 'recipe-store',
    `${canSave ? '' : 'disabled'} title="${saveReason}" aria-description="${saveReason}"`,
  );
  const undo = view.undo
    ? button(`preset-undo:${slot}`, p ? 'Undo save' : 'Undo delete', 'recipe-undo')
    : '';
  const actions = p
    ? [
        button(
          `preset-load:${slot}`,
          labels.use,
          'recipe-action',
          `${view.issue ? 'disabled' : ''} aria-description="${html(view.issue ?? 'Prepare this army and apply its saved heroes')}"`,
        ),
        button(`recipe-edit:${slot}`, labels.edit, 'recipe-action'),
        button(`army-share:${slot}`, labels.share, 'recipe-action', view.share ? '' : 'disabled'),
      ]
    : [button(`recipe-edit:${slot}`, `<span>${labels.create}</span>`, 'recipe-create'), save];
  const title = `Slot ${slot + 1} · ${p ? view.label : 'Empty'}`;
  return `<article class="preset-card quick-preset-card" data-preset-slot="${slot}" data-recipe-position="${slot}" data-preset-state="${view.state}" aria-labelledby="quick-slot-heading-${slot}">
    <div class="recipe-top">
      <div class="preset-title">${p ? recipeHandle(slot) : `<span class="preset-number">${slot + 1}</span>`}
        <input id="preset-name-${slot}" aria-label="Army name for slot ${slot + 1}" maxlength="32" autocomplete="off" aria-describedby="preset-name-note-${slot}" value="${html(name)}">
      </div>
      ${p ? recipeCapacity(quickArmyCapacity(model, p.army, p.spells), castlePlanView(model, p.castle).badge) + button(`recipe-delete:${slot}`, `<img src="/${army.assets.clear.path}" alt="">`, 'recipe-trash', `aria-label="Delete recipe in slot ${slot + 1}"`) : ''}
    </div>
    <div class="recipe-content">
      <h3 class="quick-slot-heading" id="quick-slot-heading-${slot}" tabindex="-1" data-quick-heading>${html(title)}</h3>
      ${p ? recipeDestinations(slot) : ''}
      ${view.issue ? `<p class="quick-status-message bad">${html(view.issue)}</p>` : ''}
      ${p ? `<div class="recipe-lane">${composition(p)}</div>` : ''}
      ${
        p && (p.heroes?.length || p.castle)
          ? `<div class="recipe-support">
        ${p.heroes?.length ? `<div class="recipe-lane recipe-heroes">${heroTiles(p)}${heroes(p)}</div>` : ''}
        ${castlePlanRow(model, slot, image)}
      </div>`
          : ''
      }
      <div class="recipe-notes">
        <p id="preset-name-note-${slot}" data-preset-name-note>${html(quickArmyNameNote(slot, p, name))}</p>
        ${p ? save : ''}${undo}
      </div>
    </div>
    <div class="quick-slot-actions">${actions.join('')}</div>
  </article>`;
}
