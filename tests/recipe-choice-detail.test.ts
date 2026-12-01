import { expect, it } from 'vitest';
import { emptyArmy, emptySpells } from '../src/game/army';
import { GameModel } from '../src/game/model';
import { HERO_KINDS, PET_KINDS, ITEM_NAMES, itemSlug } from '../src/game/native-hero-data';
import { recipeChoiceDetail } from '../src/ui/recipe-choice-detail';

it('renders the original descriptions for every playable hero, pet and equipment choice', () => {
  const m = new GameModel();
  const draft = { name: 'Empty', army: emptyArmy(), spells: emptySpells() };
  for (const [field, choices] of [['hero', HERO_KINDS], ['pet', PET_KINDS], ['gear2', ITEM_NAMES.map(itemSlug)]] as const)
    for (const choice of choices) {
      const detail = recipeChoiceDetail(m, draft, field, choice, 'details');
      expect(detail).toMatch(/class="choice-description">[^<]+</);
      expect(detail).not.toMatch(/undefined|&lt;num|NaN/);
    }
  expect(recipeChoiceDetail(m, draft, 'gear2', 'monolith-arrow', 'details')).toContain('180 and 250 housing spaces');
  expect(recipeChoiceDetail(m, draft, 'gear2', 'electroattack', 'details')).toContain('20% with each chain');
  expect(recipeChoiceDetail(m, draft, 'gear1', 'invisibility-vial', 'stats')).toContain('4.2s');
  expect(recipeChoiceDetail(m, draft, 'pet', 'unicorn', 'stats')).toContain('Healing per second');
});
