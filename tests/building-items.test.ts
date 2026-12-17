import { expect, test } from 'vitest';
import { GameModel, makeBuilding } from '../src/game/model';
import { buildingItemActions, selectedItemBuilding } from '../src/ui/building-items';
import { reviewItem, useReviewedItem } from '../src/ui/inventory-review';
import { potionCurrent, reviewPotion } from '../src/ui/work-potions';

for (const [kind, resource, item] of [
  ['goldstorage', 'gold', 'rune-of-gold'],
  ['elixirstorage', 'elixir', 'rune-of-elixir'],
  ['darkstorage', 'dark', 'rune-of-dark-elixir'],
] as const) {
  test(`${kind} offers only its own Rune and rejects a replaced storage`, () => {
    const m = new GameModel();
    const b = makeBuilding(2, kind, 5, 5);
    m.state.buildings = [makeBuilding(1, 'townhall', 20, 20, 10), b];
    m.selected = b.id;
    const draw = () => buildingItemActions(m, b, true);
    expect(draw()).not.toContain('item-rune');
    for (const rune of ['rune-of-gold', 'rune-of-elixir', 'rune-of-dark-elixir'])
      m.addMagicItem(rune);
    const cap = m.resourceCap(resource);
    m.state[resource] = cap;
    expect(draw()).toContain('disabled');
    expect(draw()).toContain('Storage is already full.');
    m.state[resource] -= 100;
    expect(draw().match(/data-action="item-rune:[^"]+"/g)).toEqual([
      `data-action="item-rune:${item}"`,
    ]);
    const review = reviewItem(m, item, `item-rune:${item}`)!;
    review.building = selectedItemBuilding(m, item, b.id);
    expect(review.building).toBe(b);
    m.state.buildings[1] = { ...b };
    expect(useReviewedItem(m, review)).toBe(false);
    expect(m.magicItemCount(item)).toBe(1);
    m.state.buildings[1] = b;
    expect(useReviewedItem(m, review)).toBe(true);
    expect(m.state[resource]).toBe(cap);
    expect(draw()).not.toContain('item-rune');
  });
}

test('a running producer switches from Resource Potion to Builder Potion and invalidates stale reviews', () => {
  const m = new GameModel();
  const b = m.state.buildings.find((b) => b.kind === 'goldmine')!;
  m.selected = b.id;
  m.addMagicItem('builder-potion');
  m.addMagicItem('resource-potion');
  const resource = reviewItem(m, 'resource-potion', 'item-potion:resource-potion')!;
  resource.building = b;
  b.upgradeEnd = m.clock + 60000;
  expect(useReviewedItem(m, resource)).toBe(false);
  expect(buildingItemActions(m, b, false)).not.toContain('resource-potion');
  const work = reviewPotion(m, 'builders')!;
  work.building = b;
  expect(potionCurrent(m, work)).toBe(true);
  m.selected = null;
  expect(potionCurrent(m, work)).toBe(false);
});
