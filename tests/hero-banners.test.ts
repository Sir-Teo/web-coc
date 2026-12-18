import { expect, it } from 'vitest';
import { HERO_KINDS, HERO_SOURCE, heroMaxLevel, heroRow } from '../src/game/native-hero-data';
import { bannerInfo, selectedBanner } from '../src/ui/village-object-menu';
import { GameModel, makeBuilding } from '../src/game/model';
import { bannerKey, DECORATION_KINDS } from '../src/game/decorations';
import { chargeTargets } from '../src/game/charge-effects';
import { validateSave } from '../src/game/save';
import { validateReplay } from '../src/game/replay';
import { makeReplayFile, parseReplayFile } from '../src/game/replay-file';

function village(th = 10, hall = 4) {
  const m = new GameModel();
  m.state.obstacles = [];
  m.state.buildings = [
    makeBuilding(1, 'townhall', 20, 20, th),
    makeBuilding(2, 'herohall', 30, 20, hall),
    makeBuilding(3, 'builder', 6, 8, 1),
  ];
  m.state.nextId = 100;
  m.state.tutorial = true;
  m.tick(m.clock);
  expect(validateSave(m.state)).toBe(true);
  return m;
}

it('reserves two tiles per side, checks gates and keeps banners out of Shop inventory', () => {
  const early = village(6, 1);
  early.beginDecoration(bannerKey('king'));
  expect(early.decorationPlacement).toBeNull();
  const m = village();
  expect(m.bannerSlots).toBe(2);
  const gold = m.state.gold;
  m.beginDecoration(bannerKey('duke'));
  expect(m.decorationPlacement).toBeNull();
  m.beginDecoration(bannerKey('king'));
  expect(m.placeDecoration(1, 4)).toBe(false);
  expect(m.placeDecoration(19, 19)).toBe(false);
  expect(m.placeDecoration(8, 8)).toBe(true);
  expect(m.canPlace('wall', 9, 9)).toBe(false);
  expect(m.canPlace('wall', 10, 9)).toBe(true);
  expect(m.canPlaceDecoration(DECORATION_KINDS[0], 8, 8)).toBe(false);
  expect(chargeTargets(m)).toHaveLength(0);
  m.beginDecoration(bannerKey('king'));
  expect(m.decorationPlacement).toBeNull();
  m.beginDecoration(bannerKey('queen'));
  expect(m.placeDecoration(9, 9)).toBe(false);
  expect(m.placeDecoration(10, 8)).toBe(true);
  m.beginDecoration(bannerKey('prince'));
  expect(m.decorationPlacement).toBeNull();
  expect(m.reassignBanner(100, 'queen')).toBe(false);
  expect(m.reassignBanner(100, 'prince')).toBe(true);
  expect(m.state.gold).toBe(gold);
  expect(validateSave(m.state)).toBe(true);
  const corrupt = structuredClone(m.state);
  corrupt.decorations![0].kind = bannerKey('queen');
  expect(validateSave(corrupt)).toBe(false);
  corrupt.decorations![0].kind = bannerKey('duke');
  expect(validateSave(corrupt)).toBe(false);
  expect(validateSave({ ...m.state, stashedDecorations: { [bannerKey('king')]: 1 } })).toBe(false);
});

it('defends the recorded banner even after moving or removing it in the village', () => {
  const m = village();
  m.setHeroLineup(['queen', 'king']);
  m.beginDecoration(bannerKey('prince'));
  expect(m.placeDecoration(12, 14)).toBe(true);
  const restored = new GameModel(structuredClone(m.state));
  const post = restored.heroBanners[0];
  restored.startBattle(0, true);
  const b = restored.battle!;
  expect(b.nativeHeroes?.map(h => h.kind)).toEqual(['queen', 'king']);
  expect(b.defenders).toMatchObject([{ hero: 'prince', home: { x: 13, y: 15 } }]);
  expect(restored.deployBlocked(13, 15)).toBe(true);
  expect(restored.reassignBanner(post.id, 'king')).toBe(false);
  expect(restored.deployNativeHero('king', 6, 6)).toBe(true);
  restored.step(0.05);
  restored.finishBattle();
  const data = restored.state.raidLog![0].replay!;
  expect(validateReplay(data)).toBe(true);
  expect(validateReplay({ ...data, version: 328 })).toBe(false);
  const overlap = structuredClone(data);
  overlap.initial.heroBanners!.push({ kind: 'queen', x: 20, y: 20 });
  expect(validateReplay(overlap)).toBe(false);
  const replay = parseReplayFile(JSON.stringify(makeReplayFile(data)));
  restored.returnHome();
  restored.moveDecoration(post.id);
  expect(restored.placeDecoration(23, 30)).toBe(true);
  expect(restored.heroBanners).toMatchObject([{ x: 23, y: 30 }]);
  expect(restored.stashDecoration(post.id)).toBe(true);
  expect(restored.stashedDecorations).toEqual({});
  expect(validateSave(restored.state)).toBe(true);
  restored.startBattle(0, true);
  expect(restored.battle!.defenders ?? []).toHaveLength(0);
  const viewer = new GameModel();
  expect(viewer.openReplay(replay)).toBe(true);
  expect(viewer.battle!.heroBanners).toEqual([{ kind: 'prince', x: 12, y: 14 }]);
  expect(viewer.battle!.defenders).toMatchObject([{ hero: 'prince', home: { x: 13, y: 15 } }]);
});

it('keeps an upgrading hero’s banner on the board without spawning the defender', () => {
  const m = village();
  m.beginDecoration(bannerKey('queen'));
  expect(m.placeDecoration(8, 18)).toBe(true);
  m.heroProgress('queen')!.upgradeEnd = m.clock + 60000;
  m.startBattle(0, true);
  expect(m.battle!.heroBanners).toEqual([{ kind: 'queen', x: 8, y: 18 }]);
  expect(m.battle!.defenders ?? []).toHaveLength(0);
  expect(m.deployBlocked(9, 19)).toBe(true);
  expect(m.deployBlocked(5, 19)).toBe(false);
});

it.each(HERO_KINDS)('reports the posted %s base stats even with an attack boost', (kind) => {
  const m = village(19, 13);
  m.beginDecoration(bannerKey(kind));
  expect(m.placeDecoration(8, 18)).toBe(true);
  m.state.boosts = { heroes: { start: m.clock, end: m.clock + 3600000, applied: m.clock } };
  const banner = selectedBanner(m)!;
  expect(banner.post.name).toBe('Hero Banner: ' + HERO_SOURCE[kind]);
  for (let level = 1; level <= heroMaxLevel(kind); level++) {
    m.heroProgress(kind)!.level = level;
    const row = heroRow(kind, level);
    const markup = bannerInfo(m, banner);
    expect(markup).toContain(`Level ${level}</th>`);
    expect(markup).toContain(`Alert radius</td><td>${Number(row.AlertRadius) / 100} tiles`);
    expect(markup).toContain(`Hitpoints</td><td>${Number(row.Hitpoints).toLocaleString('en-US')}`);
    expect(markup).toContain(
      `Damage per second</td><td>${Number(row.DPS).toLocaleString('en-US')}`,
    );
  }
  m.stashDecoration(m.selectedDecoration!.id);
  expect(selectedBanner(m)).toBeUndefined();
});
