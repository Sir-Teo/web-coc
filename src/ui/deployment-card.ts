import { assets } from '../../reference/hud/deployment-19.json';
import { levelBoost } from './level-boost';
import {
  TROOPS,
  SPELLS,
  SPELL_HOTKEYS,
  TROOP_HOTKEYS,
  isSpellKind,
  maxTroopLevel,
  type SpellKind,
  type TroopKind,
} from '../game/data';
import { maxSpellLevelFor } from '../game/troop-progression';
import { heroMaxLevel, PET_DISPLAY, type HeroKind, type PetKind } from '../game/native-hero-data';
import { isSplitHog, type DeployTroopKind } from '../game/recalled-split-troops';
import { isSiege, superLevelOffset, superOriginal } from '../game/special-troops';
import type { GameModel } from '../game/model';
import { TROOP_ORDER, SPELL_ORDER } from './army-roster';
import { battleTroopView, battleSpellView, recallDeployment } from './battle-live-view';
import { html } from './menu-controls';
import { rosterIcon, petRosterIcon } from './roster-art';

export const RECALL_CARD_ART = {
  superhog: 'assets/recall-cards/superhog.png',
  superrider: 'assets/recall-cards/superrider.png',
} as const;

type Kind = DeployTroopKind | SpellKind;

/** Animate a change of selection, never a rebuild of the same tray. */
export function patchDeploymentSelection(card: HTMLElement, selected: boolean) {
  if (card.classList.contains('selected') === selected) return;
  card.toggleAttribute('data-selection-changed', true);
  card.classList.toggle('selected', selected);
}

export function deploymentLevel(level: number, maxed = false, boosted = false) {
  return `<span class="troop-level${boosted ? ' boosted' : maxed ? ' maxed' : ''}"><span class="visually-hidden">★ </span><span class="slot-rank">${level}</span></span>`;
}

export function heroBadges(kind: HeroKind, level: number, pet?: PetKind) {
  const companion = pet
    ? `<span class="slot-pet" title="${html(PET_DISPLAY[pet])}" style="--pet:url('${petRosterIcon(pet)}')"></span>`
    : '';
  return companion + deploymentLevel(level, level >= heroMaxLevel(kind));
}

// No interactive controls in the preview. Use the same slot geometry and art as in combat.
function face(
  kind: Kind,
  image: string,
  count: number,
  level: number,
  hotkey?: string,
  boosted = false,
) {
  const spell = isSpellKind(kind);
  const slot = spell ? 'spell' : isSiege(kind) ? 'siege' : 'unit';
  const maxed = spell
    ? level >= maxSpellLevelFor(kind)
    : !isSplitHog(kind) &&
      level >= maxTroopLevel(kind) + (superOriginal(kind) ? superLevelOffset(kind) : 0);
  const air = !spell && TROOPS[kind].flying;
  return `<span class="deployment-face" data-slot="${slot}">
    <img src="${image}" alt="" draggable="false">
    <span class="troop-count">x${count}</span>
    ${air ? '<span class="air-tag">AIR</span>' : ''}
    ${deploymentLevel(level, maxed, boosted)}
    ${hotkey ? `<kbd class="troop-key">${hotkey}</kbd>` : ''}
  </span>`;
}

export function sampleCard(kind: TroopKind | SpellKind) {
  return `<span class="sample-card">${face(kind, rosterIcon(kind)!, 1, 1)}</span>`;
}

export function deploymentLabel(kind: Kind, count: number, level: number, restricted: boolean) {
  if (isSpellKind(kind)) return `${SPELLS[kind].name}, ${count} available`;
  if (isSplitHog(kind))
    return `${TROOPS[kind].name}, level ${level}, ${count} recalled for this attack`;
  return `${TROOPS[kind].name}, ${count} ${restricted && count > 0 ? 'in reserve, siege machine already deployed' : 'available'}`;
}

type ReturnView = NonNullable<ReturnType<typeof recallDeployment>>;
const recallKey = SPELL_HOTKEYS[SPELL_ORDER.indexOf('recall')];

function recallFace({ kind, count }: ReturnView, enter = false) {
  const icon = isSplitHog(kind) ? RECALL_CARD_ART[kind] : rosterIcon(kind)!;
  return `<span class="deployment-face${enter ? ' recall-enter' : ''}" data-slot="recall">
    <img src="/${assets['recall-used'].path}" alt="" draggable="false">
    <span class="recall-badge"></span>
    <span class="recall-portrait" style="background-image:url('${icon}')"></span>
    <span class="troop-count">x${count}</span>
    <span class="recall-arrow"></span><span class="recall-glow"></span>
    ${recallKey ? `<kbd class="troop-key">${recallKey}</kbd>` : ''}
  </span>`;
}

/** Keep the button, focus and pointer capture through both transitions. */
export function patchRecallFace(el: HTMLElement, next: ReturnView | undefined, model: GameModel) {
  if (next) el.dataset.returnKind = next.kind;
  else delete el.dataset.returnKind;
  el.title = next?.reason ?? SPELLS.recall.name;
  const level = model.spellLevel('recall');
  el.querySelector('.deployment-face')!.outerHTML = next
    ? recallFace(next, true)
    : face(
        'recall',
        rosterIcon('recall')!,
        0,
        level,
        recallKey,
        spellBoosted(model, 'recall', level),
      );
}

function spellBoosted(model: GameModel, kind: SpellKind, level: number) {
  return !model.battle?.fixedArmy && level > (model.state.spellLevels?.[kind] ?? 1);
}

export function deploymentCard(model: GameModel, kind: Kind, image: string) {
  const spell = isSpellKind(kind);
  const returning = kind === 'recall' ? recallDeployment(model) : undefined;
  const view = returning ?? (spell ? battleSpellView(model, kind) : battleTroopView(model, kind));
  const label =
    returning?.label ??
    deploymentLabel(kind, view.count, view.level, 'restricted' in view && view.restricted);
  const key = spell
    ? SPELL_HOTKEYS[SPELL_ORDER.indexOf(kind)]
    : isSplitHog(kind)
      ? undefined
      : TROOP_HOTKEYS[TROOP_ORDER.indexOf(kind)]?.toUpperCase();
  // Use the levels carried into this attack, even if the potion expires mid-battle.
  // Fixed armies have scenario levels unrelated to the player's research.
  const boosted = spell
    ? spellBoosted(model, kind, view.level)
    : !model.battle?.fixedArmy &&
      !isSplitHog(kind) &&
      view.level > (model.state.troopLevels?.[superOriginal(kind) ?? kind] ?? 1);
  const recalled = !spell && isSplitHog(kind);
  const title =
    returning?.reason ??
    (recalled ? 'Recalled unit · this attack' : spell ? SPELLS[kind].name : TROOPS[kind].name);
  return `<button class="troop-card${spell ? ' spell-card' : ''}${recalled ? ' recalled-card' : ''}${view.selected ? ' selected' : ''}${view.canSelect ? '' : ' empty'}"
    data-action="${spell ? 'spell' : 'troop'}:${kind}" data-card-state="${view.state}"${returning ? ` data-return-kind="${returning.kind}"` : ''}
    aria-pressed="${view.selected}" aria-label="${html(label)}" title="${html(title)}"
    aria-description="Level ${view.level} · ${html(view.reason)}" ${key ? `aria-keyshortcuts="${key}"` : ''} ${view.canSelect ? '' : 'disabled'}>
    ${returning ? recallFace(returning) : face(kind, image, view.count, view.level, key, boosted)}
    <span class="troop-name visually-hidden">${html(spell ? SPELLS[kind].name : TROOPS[kind].name)}</span>
  </button>`;
}

// Home cards open the army editor. They keep their own labels and power-potion state.
export function villageCard(
  model: GameModel,
  kind: TroopKind | SpellKind,
  count: number,
  image: string,
) {
  const spell = isSpellKind(kind);
  const tier = spell ? model.armySpellLevel(kind) : model.armyLevel(kind);
  const bonus = tier - (spell ? model.spellLevel(kind) : model.troopLevel(kind));
  const level = spell ? tier : model.troopDisplayLevel(kind) + bonus;
  const boosted = bonus > 0 && levelBoost(model, 'army');
  const maxed = tier >= (spell ? maxSpellLevelFor(kind) : maxTroopLevel(kind));
  const name = spell ? SPELLS[kind].name : TROOPS[kind].name;
  return `<button class="troop-card${spell ? ' spell-card' : ''}" data-action="army-unit:${kind}"
    aria-label="${html(name)}, ${count} available" ${boosted ? `aria-description="Level ${level} with ${boosted.name}"` : ''}>
    <span class="troop-count">x${count}</span><img src="${image}" alt="" draggable="false">
    ${!spell && TROOPS[kind].flying ? '<span class="air-tag">AIR</span>' : ''}
    <span class="troop-level${boosted ? ' boosted' : maxed ? ' maxed' : ''}"${boosted ? ` title="${boosted.name}"` : ''}>★ ${level}</span>
    <span class="troop-name">${html(spell ? name.replace(' Spell', '') : name)}</span>
  </button>`;
}
