import { expect, it } from 'vitest';
import source from '../reference/hud/super-boost-19.json';
import { TROOPS, type TroopKind } from '../src/game/data';
import { GameModel, makeBuilding } from '../src/game/model';
import { superLicence } from '../src/game/special-troops';
import {
  boostInventory,
  boostOptions,
  boostDialog,
  sameBoost,
  stopReview,
} from '../src/ui/super-boost';

const kind = 'superbarbarian';
function setup() {
  const m = new GameModel();
  m.state.buildings = [makeBuilding(1, 'townhall', 24, 24, 18)];
  m.state.troopLevels = { ...m.state.troopLevels, swordsman: 8 };
  m.state.dark = 25000;
  return m;
}

it('matches every purchase term in the supplied Super Troop licences', () => {
  const m = setup();
  const terms: Record<string, unknown> = {};
  for (const troop of Object.keys(TROOPS) as TroopKind[]) {
    const offer = m.superBoostOffer(troop);
    if (!offer) continue;
    const row = superLicence(troop)!;
    terms[row.Name] = { hours: offer.hours, price: offer.cost, resource: row.Resource };
  }
  expect(terms).toEqual(source.terms);
});

it('rechecks the available payment methods, shortage and eligibility', () => {
  const m = setup();
  const dark = boostOptions(m, kind)!;
  expect(dark).toMatchObject({ dark: true, potion: false, short: false });
  expect(boostDialog(m, dark)).toContain('data-offer="dark"');
  m.addMagicItem('super-potion', 1);
  const both = boostOptions(m, kind)!;
  expect(sameBoost(dark, both)).toBe(false);
  expect(boostDialog(m, both)).toContain('data-offer="both"');
  m.state.dark--;
  const short = boostOptions(m, kind, { ...boostInventory(m), darkCapacity: 25000 })!;
  expect(short).toMatchObject({ dark: true, potion: true, short: true });
  expect(sameBoost(both, short)).toBe(false);
  const potion = boostOptions(m, kind, { ...boostInventory(m), darkCapacity: 24999 })!;
  expect(potion).toMatchObject({ dark: false, potion: true, storage: true });
  expect(boostDialog(m, potion)).toContain('data-offer="potion"');
  expect(boostDialog(m, potion)).not.toContain('super-buy:');
  m.state.troopLevels!.swordsman = 7;
  expect(boostOptions(m, kind)).toMatchObject({ dark: false, potion: false, eligible: false });
  expect(sameBoost(potion, boostOptions(m, kind))).toBe(false);
});

it('quotes only active boosts and includes prepared and pending troops in the loss', () => {
  const m = setup();
  expect(stopReview(m, kind)).toBeUndefined();
  m.boostSuperTroop(kind);
  const end = m.state.superBoosts![kind]!;
  m.state.army[kind] = 2;
  m.state.queue.push({ kind, end: m.clock + 1000 });
  expect(stopReview(m, kind)).toEqual({ kind, end, count: 3 });
  expect(m.cancelSuperBoost(kind, end - 1)).toBe(false);
  expect(m.cancelSuperBoost(kind, end)).toBe(true);
  expect(stopReview(m, kind)).toBeUndefined();
  expect(m.state.army[kind]).toBe(0);
  expect(m.state.queue.some((item) => item.kind === kind)).toBe(false);
  expect(m.state.dark).toBe(0);
});

it('a render can share a slot count without letting that snapshot authorize a purchase', () => {
  const m = setup();
  const inventory = boostInventory(m);
  const review = boostOptions(m, kind, inventory)!;
  expect(review.dark).toBe(true);
  m.state.superBoosts = { supergiant: m.clock + 60000, superminion: m.clock + 60000 };
  expect(sameBoost(review, boostOptions(m, kind))).toBe(false);
  m.boostSuperTroop(kind);
  expect(m.state.dark).toBe(25000);
  expect(m.state.superBoosts[kind]).toBeUndefined();
});
