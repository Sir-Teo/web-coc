import { expect, it } from 'vitest';
import { GameModel, makeBuilding } from '../src/game/model';
import { validateSave } from '../src/game/save';
import { rollSnack, winBonus, validSnacks } from '../src/game/snacks';

const HOUR = 3600000;
function village() {
  const m = new GameModel();
  m.state.obstacles = [];
  m.state.buildings = [
    makeBuilding(1, 'townhall', 20, 20, 8),
    makeBuilding(2, 'builder', 30, 30),
    makeBuilding(3, 'goldstorage', 10, 10, 6),
    makeBuilding(4, 'elixirstorage', 14, 10, 6),
    makeBuilding(5, 'clancastle', 10, 14, 2),
  ];
  m.state.nextId = 6;
  m.state.gold = m.state.elixir = m.state.dark = 0;
  m.tick(m.clock);
  return m;
}
function attack(m: GameModel) {
  m.startLadder();
  m.discardRecording();
  m.battle!.started = true;
  m.battle!.packRolls = { 'pack-2': 0.9, 'pack-5': 0.01 };
  for (const b of m.battle!.buildings) m.damage(b, b.hp);
  m.refreshBattleScore();
}
it('uses the two distinct reward tables with Town Hall and inventory exclusions', () => {
  const any = () => true;
  expect([0, 0.859, 0.86, 0.96].map((r) => rollSnack('pack-2', 18, any, r))).toEqual([
    'battle-bake-2',
    'battle-bake-2',
    'battle-bake-3',
    'battle-bake-4',
  ]);
  expect(rollSnack('pack-5', 6, (k) => k === 'mighty-morsel', 0)).toBeUndefined();
  expect(rollSnack('pack-5', 7, (k) => k === 'mighty-morsel', 0)).toBe('mighty-morsel');
  expect(rollSnack('pack-5', 3, (k) => k === 'castle-slice', 0)).toBeUndefined();
  expect(rollSnack('pack-5', 18, (k) => k !== 'builder-bite', 0)).toBe('study-soup');
});
it('settles one pack at two stars, keeps the same roll at checkpoint and pays only the large one after reload', () => {
  const m = village();
  attack(m);
  const checkpoint = m.settledState();
  expect(m.magicItemCount('battle-bake-3')).toBe(0);
  m.finishBattle();
  expect(m.battleReceipt?.drops).toEqual([{ pack: 'pack-2', kind: 'battle-bake-3' }]);
  expect(m.starBonus.smallClaimed).toBe(true);
  expect(checkpoint.magicItems).toEqual(m.state.magicItems);
  expect(validateSave(m.state)).toBe(true);
  const restored = new GameModel(structuredClone(m.state), m.clock);
  restored.state.starBonus!.stars = 4;
  attack(restored);
  restored.finishBattle();
  restored.finishBattle();
  expect(restored.battleReceipt?.drops).toEqual([{ pack: 'pack-5', kind: 'builder-bite' }]);
  expect(restored.magicItemCount('battle-bake-3')).toBe(1);
  expect(restored.magicItemCount('builder-bite')).toBe(1);
  expect(restored.starBonus.smallClaimed).toBeUndefined();
  expect(validateSave(restored.state)).toBe(true);
});
it('caps each storage independently and awards no more than the full rate above 70%', () => {
  const zero = { gold: 0, elixir: 0, dark: 0 },
    room = { gold: 100, elixir: 100000, dark: 0 };
  expect([0, 50, 60, 70, 100].map((d) => winBonus(8, d, undefined, zero, room).percent)).toEqual([
    0, 80, 90, 100, 100,
  ]);
  expect(winBonus(8, 70, 'battle-bake-3', zero, room).rows).toEqual([
    { kind: 'gold', gross: 5400, received: 100, lost: 5300 },
    { kind: 'elixir', gross: 5400, received: 5400, lost: 0 },
    { kind: 'dark', gross: 420, received: 0, lost: 420 },
  ]);
});
it('locks boosts when attacking, preserves them while scouting and settles a started raid just once', () => {
  const m = village();
  for (const k of ['battle-bake-3', 'battle-bake-2', 'power-pancakes']) m.addMagicItem(k);
  expect(m.useSnack('battle-bake-3')).toBe(true);
  expect(m.useSnack('battle-bake-2')).toBe(false);
  expect(m.useSnack('power-pancakes')).toBe(true);
  const unboosted = m.troopLevel('archer');
  m.startLadder();
  expect(m.battle!.troopLevels!.archer).toBeGreaterThan(unboosted);
  m.suspendBattle();
  expect(m.state.snacks?.['power-pancakes']?.uses).toBe(3);
  attack(m);
  expect(m.ladderReward?.multiplier).toBe(3);
  m.finishBattle();
  m.finishBattle();
  expect(m.state.gold).toBe(5400);
  expect(m.state.snacks?.['power-pancakes']?.uses).toBe(2);
  expect(m.snackActive('battle-bake-3')).toBe(false);
  expect(validateSave(m.state)).toBe(true);
});
it('credits only the active hour of offline research and building work, even with another reload', () => {
  const m = village(),
    start = m.clock;
  const building = m.state.buildings[2];
  building.upgradeStart = start;
  building.upgradeEnd = start + 40 * HOUR;
  m.state.research = { kind: 'archer', end: start + 40 * HOUR };
  m.addMagicItem('builder-bite');
  m.addMagicItem('study-soup');
  expect(m.useSnack('builder-bite')).toBe(true);
  m.tick(start + HOUR / 4);
  expect(building.upgradeEnd).toBe(start + 39.75 * HOUR);
  const r = new GameModel(structuredClone(m.state), start + 24.5 * HOUR);
  expect(r.state.buildings[2].upgradeEnd).toBe(start + 39 * HOUR);
  expect(r.state.research?.end).toBe(start + 38.5 * HOUR);
  expect(r.snackActive('study-soup')).toBe(true);
  const after = new GameModel(structuredClone(r.state), start + 26 * HOUR);
  expect(after.state.research?.end).toBe(start + 37 * HOUR);
  expect(after.state.snacks).toBeUndefined();
});
it('opens the next cycle immediately or queues an extra bonus, without skipping the small pack', () => {
  const m = village();
  m.state.starBonus = { stars: 5, readyAt: m.clock + HOUR };
  m.addMagicItem('star-snack');
  expect(m.useSnack('star-snack')).toBe(true);
  expect(m.starBonusReady).toBe(true);
  m.addMagicItem('star-snack');
  expect(m.useSnack('star-snack')).toBe(true);
  expect(m.starBonus.extra).toBe(true);
  m.collectStarBonus();
  expect(m.claimedSnacks.map((d) => d.pack)).toEqual(['pack-2', 'pack-5']);
  expect(m.starBonus.readyAt).toBe(m.clock);
  expect(m.starBonus.extra).toBeUndefined();
  expect(m.collectStarBonus()).toBe(false);
});
it('rejects invalid schedules, duplicate unique items and use counts on timed snacks', () => {
  expect(validSnacks({ 'builder-bite': { autoAt: [2, 1] } }, { 'builder-bite': 2 })).toBe(false);
  expect(validSnacks({ 'builder-bite': { autoAt: [], uses: 3 } }, {})).toBe(false);
  expect(validSnacks({ 'power-pancakes': { autoAt: [1] } }, {})).toBe(false);
  const m = village();
  m.state.magicItems = { 'star-snack': 2 };
  expect(validateSave(m.state)).toBe(false);
});
