import { expect, it, vi } from 'vitest';
import menu from '../reference/hud/building-menu-19.json';
import { GameModel } from '../src/game/model';
import { currentObject, objectDecision, reviewObject, SHOVEL } from '../src/ui/object-decision';

vi.mock('../src/ui/icons', () => ({ resource: (key: string) => key }));

function village() {
  const m = new GameModel();
  m.state.obstacles = [{ id: 7, kind: 'pine-tree', x: 4, y: 0 }];
  m.state.decorations = [{ id: 8, kind: 'torch', x: 0, y: 0 }];
  m.selected = -7;
  m.state.magicItems = {};
  return m;
}

it('uses the matching clear layer and the two distinct placements of the effect icon', () => {
  const { store, clear_gold, clear_elixir, clear_dark, deco_vfx, deco_vfx_toggle } = menu.faces;
  expect(store.export).toBe('buildingbutton_store');
  expect(clear_gold.layers).toContain(clear_gold.slots.gold.id);
  expect(clear_elixir.layers).toContain(clear_elixir.slots.elixir.id);
  expect(clear_dark.layers).toContain(clear_dark.slots.dark_elixir.id);
  expect(deco_vfx.layers.at(-1)).toBe(deco_vfx_toggle.layers.at(-1));
  expect(deco_vfx.rgbaSha256).not.toBe(deco_vfx_toggle.rgbaSha256);
});

it('rejects an old stash decision if the selection or instance changes', () => {
  const m = village();
  m.selectDecoration(8);
  const stash = reviewObject(m, 'stash', 8)!;
  expect(currentObject(m, stash)).toBe(true);
  expect(objectDecision(stash).body).toContain('Torch will be moved to the Shop');
  m.cancel();
  expect(currentObject(m, stash)).toBe(false);
  m.state.decorations = [{ ...stash.target }];
  m.selectDecoration(8);
  expect(currentObject(m, stash)).toBe(false);
});

it('rechecks inventory, selection and clearing before accepting a decision', () => {
  const m = village();
  expect(reviewObject(m, 'shovel', 7)).toBeUndefined();
  expect(reviewObject(m, 'remove', 7)).toBeUndefined();
  m.addMagicItem(SHOVEL);
  const shovel = reviewObject(m, 'shovel', 7)!;
  expect(currentObject(m, shovel)).toBe(true);
  m.state.magicItems = {};
  expect(currentObject(m, shovel)).toBe(false);
  m.addMagicItem(SHOVEL);
  expect(m.shovelObstacle(7)).toBe(true);
  expect(currentObject(m, shovel)).toBe(false);
  const clear = reviewObject(m, 'remove', 7)!;
  expect(currentObject(m, clear)).toBe(true);
  m.state.elixir = 4000;
  expect(m.removeObstacle(7)).toBe(true);
  expect(currentObject(m, clear)).toBe(false);
});

it('a gem offer for a fixed tree cannot bypass the warning after using a shovel', () => {
  const m = village();
  m.state.elixir = 0;
  m.state.gems = 500;
  m.addMagicItem(SHOVEL);
  expect(m.removeObstacle(7)).toBe(false);
  expect(m.shortfallOffer).toBeTruthy();
  expect(m.shovelObstacle(7)).toBe(true);
  expect(m.buyShortfall()).toBe(false);
  expect(m.state.gems).toBe(500);
  expect(m.obstacles[0].removeEnd).toBeUndefined();
});
