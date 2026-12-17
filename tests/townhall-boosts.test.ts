import { expect, it } from 'vitest';
import profile from '../reference/leagues/townhall-boosts-19.json';
import { productionSeconds, resourcePotionMultiplier } from '../src/game/collector-production';
import { GameModel, makeBuilding } from '../src/game/model';
import { validateSave } from '../src/game/save';

import { troopInfo, spellInfo } from '../src/ui/unit-info';
import { villageCard } from '../src/ui/deployment-card';
import { levelBoost } from '../src/ui/level-boost';

const HOUR = 3600_000;
function upgrading(to: number, reverse = false) {
  const m = new GameModel();
  m.state.obstacles = [];
  const hall = makeBuilding(1, 'townhall', 20, 20, to - 1);
  m.state.buildings = [
    hall,
    makeBuilding(2, 'builder', 30, 30),
    makeBuilding(3, 'goldmine', 14, 10, 12),
  ];
  m.state.nextId = 4;
  if (reverse) m.state.buildings.reverse();
  hall.upgradeStart = m.clock;
  hall.upgradeEnd = m.clock + 2 * HOUR;
  return m;
}

it('applies only enabled effects at every duration boundary without consuming potions', () => {
  expect(profile.production).toBe(resourcePotionMultiplier);
  for (const [to, hours, heroes] of [
    [3, 0, 0],
    [4, 72, 0],
    [7, 96, 0],
    [8, 96, 96],
    [10, 120, 120],
    [18, 120, 120],
  ]) {
    const m = upgrading(to);
    const end = m.townhall!.upgradeEnd!;
    m.tick(end);
    expect(m.townHallBoostEnd('army')).toBe(hours ? end + hours * HOUR : 0);
    expect(m.townHallBoostEnd('heroes')).toBe(heroes ? end + heroes * HOUR : 0);
    expect(m.productionPerHour('gold')).toBe(hours ? 8400 : 4200);
    expect(m.state.boosts?.army).toBeUndefined();
    expect(m.state.boosts?.resources).toBeUndefined();
    expect(m.state.boosts?.heroes).toBeUndefined();
    m.tick(end + hours * HOUR);
    expect(m.townHallBoostEnd('army')).toBe(0);
    expect(m.starBonusBoosted).toBe(false);
    expect(m.townHallBoostEnd('heroes')).toBe(0);
    expect(m.armyLevel('archer')).toBe(m.troopLevel('archer'));
  }
});

it('snapshots boosted levels in a raid without rewriting research or Hero Hall levels', () => {
  const m = upgrading(10);
  m.state.buildings.push(
    makeBuilding(4, 'herohall', 4, 30, 2),
    makeBuilding(5, 'spellfactory', 30, 4, 5),
    makeBuilding(6, 'barracks', 26, 16, 10),
    makeBuilding(7, 'laboratory', 10, 26, 7),
  );
  m.state.nextId = 8;
  m.state.king = { level: 5 };
  m.state.army.archer = 10;
  m.tick(m.townhall!.upgradeEnd!);
  expect(validateSave(JSON.parse(JSON.stringify(m.state)))).toBe(true);
  const restored = new GameModel(structuredClone(m.state), m.clock + HOUR);
  for (const potion of ['power-potion', 'hero-potion', 'resource-potion'] as const) {
    restored.addMagicItem(potion);
    expect(restored.usePotion(potion)).toBe(false);
    expect(restored.magicItemCount(potion)).toBe(1);
  }
  const cap = restored.townHallTroopLevel('archer');
  expect(cap).toBeGreaterThan(1);
  restored.startLadder();
  expect(restored.battle!.troopLevels!.archer).toBe(cap);
  expect(restored.battle!.spellLevels!.lightning).toBe(restored.townHallSpellLevel('lightning'));
  expect(restored.battle!.nativeHeroes?.find((h) => h.kind === 'king')?.level).toBe(
    restored.townHallHeroLevel('king'),
  );
  restored.tick(restored.starBonus.boostUntil!);
  expect(restored.battle!.troopLevels!.archer).toBe(cap);
  expect(restored.troopLevel('archer')).toBe(cap);
  expect(restored.state.troopLevels?.archer ?? 1).toBe(1);
  expect(new GameModel(structuredClone(restored.state), restored.clock).armyLevel('archer')).toBe(
    1,
  );
  expect(restored.state.king!.level).toBe(5);
});

it.each([false, true])(
  'integrates the actual finish instant independent of save order (reverse %s)',
  (reverse) => {
    const m = upgrading(10, reverse);
    const start = m.clock;
    m.state.starBonus = { stars: 0, readyAt: 0, boostUntil: start + HOUR };
    const hourly = new GameModel(structuredClone(m.state), start);
    for (let i = 1; i <= 4; i++) hourly.tick(start + i * HOUR);
    const offline = new GameModel(structuredClone(m.state), start + 4 * HOUR);
    for (const v of [hourly, offline]) {
      expect(v.state.buildings.find((b) => b.kind === 'goldmine')!.stored).toBe(7 * 4200);
      expect(v.townHallBoostEnd('resources')).toBe(start + 122 * HOUR);
    }
  },
);

it('counts overlapping potions, previous boosts, collector downtime and long absences once', () => {
  const potion = { start: 1000, end: 9000, applied: 1000 };
  const upgrade = { start: 4000, end: 8000 };
  expect(productionSeconds(0, 10000, 2000, upgrade, potion)).toBe(19);
  expect(productionSeconds(0, 10000, 2000, upgrade, potion, 5000)).toBe(17);
  expect(productionSeconds(6000, 10000, 2000, upgrade, potion)).toBe(7);
  expect(productionSeconds(0, 10000, 6000, upgrade)).toBe(18);
  expect(productionSeconds(9000, 10000, 2000, upgrade, potion)).toBe(1);
  expect(productionSeconds(0, 10000, 0, { start: 1000, end: 3000 }, potion)).toBe(18);
});

it('keeps boost names and remaining time consistent without a potion timer', () => {
  const m = upgrading(10);
  m.tick(m.townhall!.upgradeEnd!);
  expect(levelBoost(m, 'heroes')?.name).toBe('Hero Boost');
  expect(villageCard(m, 'archer', 1, '')).toContain('with Power Boost');
  for (const markup of [troopInfo(m, 'archer'), spellInfo(m, 'lightning')]) {
    expect(markup).toContain('Power Boost · Researched level 1');
    expect(markup).toContain('data-boost-end="' + m.starBonus.boostUntil + '"');
  }
  m.tick(m.starBonus.boostUntil!);
  m.state.snacks = { 'power-pancakes': { autoAt: [], uses: 2 } };
  expect(levelBoost(m, 'army')).toEqual({ name: 'Power Pancakes', left: '2 battles left' });
  expect(troopInfo(m, 'archer')).toContain('2 battles left');
});
