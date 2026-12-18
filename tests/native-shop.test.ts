import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import shop from '../reference/shop/v19.json';
import { defaultBuildFilter } from '../src/ui/build-catalog';
import { shopCards } from '../src/ui/shop-cards';
import { GameModel } from '../src/game/model';
import { MERGED_KINDS, mergeInputs } from '../src/game/native-merges';

// Lucide creates SVG DOM nodes. The recipe test only needs the image descriptors.
vi.mock('../src/ui/icons', () => ({ icon: () => '' }));

it('keeps the supplied Shop artwork tied to the source frames', () => {
  const { shop2_item: card, shop2_item_merge: merge } = shop.controls;
  const { bounds, TID_SHOP_PRESTIGE_TAB_DESCRIPTION: rules } = shop.controls.sapphire;
  expect(shop.images['heading-sapphire'].bounds).toEqual(
    bounds.bounds.map((v) => Math.round(v * 0.6)),
  );
  expect(rules.bounds[1]).toBeGreaterThan(bounds.bounds[3] / 2);
  expect(rules.bounds[3]).toBeLessThanOrEqual(bounds.bounds[3]);
  const effect = shop.controls.shop_item_deco_vfx_prestige;
  expect(effect.title.y).toBeLessThan(effect.deco_container_1.y);
  expect(effect.deco_container_1.x).toBeLessThan(effect.deco_container_2.x);
  expect(effect.deco_container_2.x).toBeLessThan(effect.deco_container_3.x);
  expect(effect.price.y).toBeGreaterThan(effect.deco_container_3.y);
  expect(card.title.bounds[1]).toBeLessThan(card.icon.bounds[1]);
  expect(card.price.y).toBeGreaterThan(card.time_box.y);
  expect(card.price_currencyIcon.x).toBeGreaterThan(card.price.x);
  expect(merge.building_02.x).toBeGreaterThan(merge.building_01.x);
  expect(merge.icon.x).toBeGreaterThan(merge.building_02.x);
  for (const {
    path,
    sha256,
    bounds: [left, top, right, bottom],
  } of Object.values(shop.images)) {
    const png = readFileSync('public/' + path);
    expect(createHash('sha256').update(png).digest('hex'), path).toBe(sha256);
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([right - left, bottom - top]);
  }
});

it('shows both recipe inputs at the required levels without arming a purchase', () => {
  const m = new GameModel();
  const cards = shopCards(m, 'Defenses', defaultBuildFilter, (kind, level) => kind + '-' + level);
  for (const kind of MERGED_KINDS) {
    const card = cards.find((c) => c.includes('merge-details:' + kind))!;
    expect(card).not.toContain('data-drag');
    expect(
      [...card.matchAll(/class="merge-source" src="([^"]+)"/g)].map((match) => match[1]),
    ).toEqual(mergeInputs(kind).map((input) => input.kind + '-' + input.level));
  }
});

it('quotes all nine Treasure offers with one fresh storage pass', () => {
  const m = new GameModel();
  m.townhall!.level = 18;
  m.state.gold = m.resourceCap('gold') - 20;
  m.state.gems = 1000;
  const all = vi.spyOn(m, 'resourceCaps');
  const one = vi.spyOn(m, 'resourceCap');
  const render = () => shopCards(m, 'Treasure', defaultBuildFilter, () => '');
  const first = render();
  expect(first).toHaveLength(9);
  expect(first.filter(card => card.includes('Fill instead'))).toHaveLength(2);
  expect(all).toHaveBeenCalledOnce();
  expect(one).not.toHaveBeenCalled();
  m.state.gold = 0;
  expect(render().some(card => card.includes('Fill instead'))).toBe(false);
  expect(all).toHaveBeenCalledTimes(2);
});
