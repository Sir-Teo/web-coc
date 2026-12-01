import { heroPortraitMarkup } from './hero-portrait-motion';
import { heroFields, type HeroField, type RecipeHeroPicker } from '../game/recipe-heroes';
import { heroRosterIcon } from './roster-art';
import type { ArmyPreset } from '../game/army';
import type { GameModel } from '../game/model';
import {
  HERO_KINDS, HERO_SOURCE, PET_DISPLAY, PET_KINDS, heroItems, itemName, itemRarity, validHero, validPet,
} from '../game/native-hero-data';

const attr = (text: string) => text.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
export const recipeChoicePortrait = (kind: string, group: HeroField) => group === 'hero' && validHero(kind)
  ? heroRosterIcon(kind) : group === 'pet'
    ? `/assets/hud-native/army-pet-${kind}.webp` : `/assets/catalog-native/roster/equipment-${kind}.png`;
const fieldName = { hero: 'Hero', pet: 'Pet', gear1: 'Equipment 1', gear2: 'Equipment 2' };

export function recipeHeroPickerMarkup(m: GameModel, draft: ArmyPreset, picker: RecipeHeroPicker) {
  const { slot, field } = picker;
  const hero = draft.heroes?.[slot];
  const current = { hero: hero?.kind, pet: hero?.pet, gear1: hero?.items[0], gear2: hero?.items[1] };
  const name = (value: string, part: HeroField) => part === 'hero' && validHero(value) ? HERO_SOURCE[value]
    : part === 'pet' && validPet(value) ? PET_DISPLAY[value] : itemName(value);
  const image = (value: string, part: HeroField) => `<img src="${recipeChoicePortrait(value, part)}" alt="" draggable="false">`;
  const fields = heroFields.filter(part => part !== 'pet' || !!m.petHouse);
  const variant = m.petHouse ? 'pets' : 'no-pets';
  const title = field === 'hero' ? 'Select Hero' : field === 'pet' ? 'Select Pet' : 'Select Equipment';
  const gear = m.gear;
  const partLevel = (value: string, part: HeroField) => part === 'hero' && validHero(value) ? m.heroProgress(value)?.level
    : part === 'pet' && validPet(value) ? m.petProgress.levels[value] : gear.levels[value];
  const slots = fields.map(part => {
    const value = current[part];
    const disabled = part !== 'hero' && (!hero || (part !== 'pet' && !m.blacksmith));
    const label = value ? `${fieldName[part]}, ${name(value, part)}` : `${fieldName[part]}, empty`;
    const level = value && partLevel(value, part);
    const gearFace = part.startsWith('gear') ? ' face-' + (value ? itemRarity(value).toLowerCase() : 'empty') : '';
    return `<button class="loadout-slot field-${part}${gearFace}" style="inset:var(--army-loadout-${variant}-${part})" data-action="draft-hero-field:${part}" aria-label="${attr(label)}" title="${attr(label)}" aria-pressed="${field === part}" ${disabled ? 'disabled' : ''}>${value ? image(value, part) : '<span aria-hidden="true">+</span>'}${level ? `<b>${level}</b>` : ''}</button>`;
  }).join('');
  const choice = (value: string, label: string, enabled: boolean, level?: number) => {
    const selected = value === (current[field] ?? 'none');
    const key = value === 'none' ? 'empty' : field.startsWith('gear') ? itemRarity(value).toLowerCase() : field;
    const info = value === 'none' ? '' : `<button class="loadout-info" data-action="draft-hero-info:${value}" aria-label="About ${attr(label)}" title="About ${attr(label)}"></button>`;
    return `<span class="loadout-card ${field.startsWith('gear') ? 'gear-card' : 'unit-card'}"><button class="loadout-choice face-${key}" data-action="draft-hero-choose:${value}" aria-label="${attr(label)}" title="${attr(label)}" aria-pressed="${selected}" ${enabled ? '' : 'disabled'}>
      ${value === 'none' ? '<span aria-hidden="true">−</span>' : image(value, field)}${level ? `<b>${level}</b>` : ''}</button>${info}</span>`;
  };
  let choices = current[field] ? choice('none', 'Remove ' + fieldName[field].toLowerCase(), true) : '';
  if (field === 'hero') {
    for (const kind of HERO_KINDS) choices += choice(kind, HERO_SOURCE[kind],
      !!m.heroProgress(kind) && (!!hero || !draft.heroes?.some(h => h.kind === kind)), m.heroProgress(kind)?.level);
  } else if (field === 'pet') {
    for (const pet of PET_KINDS) choices += choice(pet, PET_DISPLAY[pet], !!m.petProgress.levels[pet], m.petProgress.levels[pet]);
  } else if (hero) {
    for (const slug of heroItems(hero.kind)) choices += choice(slug, itemName(slug), !!gear.levels[slug], gear.levels[slug]);
  }
  return `<div class="army-picker-cover"><section class="army-picker loadout-picker" role="dialog" aria-modal="true" aria-labelledby="army-picker-title">
    <h3 id="army-picker-title" tabindex="-1">${title}</h3><button class="picker-close loadout-dismiss" data-action="army-picker-close" aria-label="Close picker"></button>
    <div class="loadout-fields" style="--active-slot:var(--army-loadout-${variant}-active-${field})">${slots}</div>
    <div class="loadout-trough"></div><div class="loadout-choices" role="group" aria-label="${fieldName[field]} choices">${choices}</div>
    <button class="loadout-arrow previous" data-action="draft-hero-scroll:previous" aria-label="Previous choices"></button>
    <button class="loadout-arrow next" data-action="draft-hero-scroll:next" aria-label="More choices"></button>
  </section></div>`;
}

export function recipeHeroRoster(m: GameModel, draft: ArmyPreset) {
  const heroes = draft.heroes ?? [];
  const cards = heroes.map((hero, slot) => {
    const open = (part: HeroField, label: string, content: string, cls: string, disabled = false) =>
      `<button class="${cls}" data-action="draft-hero-open:${slot},${part}" aria-label="${attr(label)}" ${disabled ? 'disabled' : ''}>${content}</button>`;
    const level = m.heroProgress(hero.kind) ? m.battleHeroLevel(hero.kind) : undefined;
    const face = open('hero', 'Change ' + HERO_SOURCE[hero.kind],
      `${heroPortraitMarkup('army', hero.kind, m.reducedMotion)}${level ? `<b class="army-hero-level">${level}</b>` : ''}`, 'army-hero-inspect');
    const pet = m.petHouse || hero.pet ? open('pet', 'Choose pet for ' + HERO_SOURCE[hero.kind],
      hero.pet ? `<img class="army-hero-pet" src="${recipeChoicePortrait(hero.pet,'pet')}" alt="${attr(PET_DISPLAY[hero.pet])}">` : '+', 'army-pet-open', !m.petHouse) : '';
    const gear = ['gear1', 'gear2'].map((part, index) => {
      const slug = hero.items[index];
      return open(part as HeroField, `Choose equipment ${index + 1} for ${HERO_SOURCE[hero.kind]}`,
        slug ? `<img src="${recipeChoicePortrait(slug,'gear1')}" alt="${attr(itemName(slug))}">` : '+',
        'army-equipped' + (slug ? ' rarity-' + itemRarity(slug).toLowerCase() : ''), !m.blacksmith);
    }).join('');
    return `<span class="army-hero" role="group" aria-label="${HERO_SOURCE[hero.kind]}">${face}${pet}<span class="army-equipment">${gear}</span></span>`;
  });
  if (heroes.length < m.heroSlotCount) cards.push(
    `<button class="army-hero empty-hero-slot" data-action="draft-hero-open:${heroes.length},hero" aria-label="Add hero to recipe">+</button>`);
  return cards.join('');
}

/** Scroll the choices only. The village and the editor stay under the original touch point. */
export function syncRecipeHeroScroll(picker: HTMLElement, revealSelection = false) {
  const strip = picker.querySelector<HTMLElement>('.loadout-choices');
  if (!strip) return;
  const selected = revealSelection && strip.querySelector<HTMLElement>('[aria-pressed="true"]');
  if (selected) {
    const card = selected.closest('.loadout-card')!.getBoundingClientRect(), view = strip.getBoundingClientRect();
    if (card.left < view.left) strip.scrollLeft += card.left - view.left;
    else if (card.right > view.right) strip.scrollLeft += card.right - view.right;
  }
  picker.querySelector<HTMLButtonElement>('.previous')!.disabled = strip.scrollLeft <= 1;
  picker.querySelector<HTMLButtonElement>('.next')!.disabled = strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 1;
}
