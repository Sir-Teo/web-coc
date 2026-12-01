import type { GameModel } from './model';
import type { ArmyPreset } from './army';
import { itemHero, validHero, validItem, validPet } from './native-hero-data';

export const heroFields = ['hero', 'pet', 'gear1', 'gear2'] as const;
export type HeroField = (typeof heroFields)[number];
export interface RecipeHeroPicker {
  slot: number;
  field: HeroField;
}

/** All changes are made on the editor's clone. The village is consulted only for availability. */
export function chooseRecipeHeroPart(m: GameModel, draft: ArmyPreset, picker: RecipeHeroPicker, value: string) {
  const { slot, field } = picker;
  const heroes = draft.heroes ?? [];
  const hero = heroes[slot];
  if (!Number.isInteger(slot) || slot < 0 || slot > heroes.length || (!hero && slot >= m.heroSlotCount)) return false;
  if (field === 'hero') {
    if (value === 'none') {
      if (!hero) return false;
      heroes.splice(slot, 1);
    } else {
      if (!validHero(value) || !m.heroProgress(value)) return false;
      const other = heroes.findIndex(h => h.kind === value);
      if (other === slot) return false;
      if (other >= 0) {
        if (!hero) return false;
        [heroes[slot], heroes[other]] = [heroes[other], hero];
      } else {
        const replacement = m.currentPresetHero(value);
        if (replacement.pet && heroes.some((h, i) => i !== slot && h.pet === replacement.pet)) delete replacement.pet;
        heroes[slot] = replacement;
      }
    }
  } else if (!hero) return false;
  else if (field === 'pet') {
    if (!m.petHouse) return false;
    if (value === 'none') delete hero.pet;
    else {
      if (!validPet(value) || !m.petProgress.levels[value]) return false;
      for (const h of heroes) if (h.pet === value) delete h.pet;
      hero.pet = value;
    }
  } else {
    if (!m.blacksmith) return false;
    const index = field === 'gear1' ? 0 : 1;
    if (value === 'none') hero.items.splice(index, 1);
    else {
      if (!validItem(value) || itemHero(value) !== hero.kind || !m.gear.levels[value]) return false;
      const other = hero.items.indexOf(value);
      if (other === index) return false;
      const items = [...hero.items];
      if (other >= 0) items[other] = items[index];
      items[index] = value;
      hero.items = items.filter(Boolean);
    }
  }
  draft.heroes = heroes;
  draft.exactHeroLineup = true;
  return true;
}
