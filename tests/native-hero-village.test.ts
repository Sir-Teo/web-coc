import { describe, expect, it } from 'vitest';
import { GameModel, makeBuilding, EPIC_ITEM_GEMS } from '../src/game/model';
import {
  HERO_KINDS,
  ITEM_NAMES,
  heroDefaultItems,
  heroItems,
  heroLevelCap,
  heroSlots,
  heroUpgradeQuote,
  itemLevelCap,
  itemUpgradeCost,
  itemStats,
  oreCaps,
  petLevelCap,
  petUnlockHouse,
  petUpgradeQuote,
} from '../src/game/native-hero-data';
import { heroStatsFor, heroAbilityHeal } from '../src/game/native-heroes';
import { gearFromLegacy } from '../src/game/native-hero-village';
import { validateReplay } from '../src/game/replay';
import { makeReplayFile, parseReplayFile } from '../src/game/replay-file';
import { validateSave } from '../src/game/save';

function village(townhall: number, hall: number, extra: ReturnType<typeof makeBuilding>[] = []) {
  const m = new GameModel();
  m.state.obstacles = [];
  m.state.buildings = [
    makeBuilding(1, 'townhall', 20, 20, townhall),
    makeBuilding(2, 'herohall', 30, 20, hall),
    ...[3, 4, 5, 6, 7].map((id, i) => makeBuilding(id, 'builder', 2 + i * 3, 2, 1)),
    ...extra,
  ];
  m.state.nextId = 1000;
  m.state.gold = 1e9;
  m.state.elixir = 1e9;
  m.state.dark = 1e8;
  m.state.gems = 1e6;
  m.tick(m.clock);
  return m;
}

describe('complete hero roster in the village', () => {
  it('matches the official Hero Hall unlocks, slots, level caps and first upgrades', () => {
    expect(HERO_KINDS.map((kind) => heroLevelCap(kind, 18, 12))).toEqual([
      110, 110, 95, 85, 55, 25,
    ]);
    expect([1, 2, 3, 4, 5, 6, 7, 12].map(heroSlots)).toEqual([1, 1, 2, 2, 3, 3, 4, 4]);
    expect(heroLevelCap('king', 18, 9)).toBe(90);
    expect(heroLevelCap('warden', 18, 5)).toBe(20);
    expect(heroUpgradeQuote('king', 1)).toEqual({
      level: 2,
      cost: 5000,
      seconds: 7200,
      resource: 'dark',
    });
    expect(heroUpgradeQuote('warden', 1)).toMatchObject({ cost: 1_000_000, resource: 'elixir' });
    expect(heroUpgradeQuote('duke', 30)).toBeNull();
  });

  it.each([
    ['king', 115, 13975, 748, 3400],
    ['queen', 115, 3696, 825, 460],
    ['prince', 100, 4660, 780, 1100],
    ['warden', 90, 2754, 369, 295],
    ['champion', 60, 4428, 590, 1600],
    ['duke', 30, 11275, 420, 5000],
  ] as const)('pays for every %s level at Hero Hall 13 and uses the final recovery tier', (kind, level, hp, dps, heal) => {
    const m = village(19, 12);
    const hero = m.heroProgress(kind)!;
    hero.level = level - 5;
    expect(heroLevelCap(kind, 18, 13)).toBe(hero.level);
    expect(m.heroLevelMax(kind)).toBe(hero.level);
    expect(m.upgradeRosterHero(kind)).toBe(false);
    m.heroHall!.level = 13;
    expect(m.heroLevelMax(kind)).toBe(level);
    for (let i = 0; i < 5; ++i) {
      const resource = kind === 'warden' ? 'elixir' : 'dark';
      const cost = kind === 'warden' ? 31_000_000 + 250_000 * i : 500_000 + 5000 * i;
      m.state[resource] = cost;
      expect(m.upgradeRosterHero(kind)).toBe(true);
      expect(m.state[resource]).toBe(0);
      expect(hero.upgradeEnd).toBe(m.clock + 192 * 3600000);
      expect(m.heroSetups().some((h) => h.kind === kind)).toBe(false);
      expect(validateSave(m.state)).toBe(true);
      m.tick(hero.upgradeEnd! + 1);
      expect(hero.level).toBe(level - 4 + i);
    }
    expect(heroUpgradeQuote(kind, level)).toBeNull();
    expect(m.upgradeRosterHero(kind)).toBe(false);
    const setup = { kind, level, items: [] };
    expect(heroStatsFor(setup, 19)).toMatchObject({ hp, dps });
    expect(heroAbilityHeal(setup, 19)).toBe(heal);
    expect(heroAbilityHeal({ ...setup, level: level - 1 }, 19)).toBeLessThan(heal);
    expect(validateSave(m.state)).toBe(true);
    hero.level++;
    expect(validateSave(m.state)).toBe(false);
  });

  it('plays back a level 115 King and keeps the pre-319 recording limit', () => {
    const m = village(19, 13);
    m.state.king!.level = 115;
    m.startBattle(0, true);
    expect(m.deployNativeHero('king', 6, 11)).toBe(true);
    const unit = () => m.battle!.units.find((u) => u.hero === 'king')!;
    const hp = unit().maxHp;
    expect(hp).toBeGreaterThanOrEqual(13975);
    m.step(0.05);
    m.finishBattle();
    const data = m.state.raidLog![0].replay!;
    const viewer = new GameModel();
    expect(viewer.openReplay(parseReplayFile(JSON.stringify(makeReplayFile(data))))).toBe(true);
    viewer.seekReplay(0.05);
    while (viewer.replay!.seeking) viewer.step(0.05);
    expect(viewer.battle!.units.find((u) => u.hero === 'king')!.maxHp).toBe(hp);
    const previous = { ...structuredClone(data), version: 318 };
    expect(validateReplay(previous)).toBe(false);
    previous.initial.heroes!.find((h) => h.kind === 'king')!.level = 110;
    const defender = previous.initial.defendingHeroes!.find((h) => h.kind === 'king')!;
    expect(defender.level).toBe(115);
    expect(validateReplay(previous)).toBe(false);
    defender.level = 110;
    expect(validateReplay(previous)).toBe(true);
  });

  it('adds each hero when its Hero Hall and Town Hall gates are met and upgrades it with a builder', () => {
    const m = village(11, 5);
    expect(['king', 'queen', 'prince', 'warden'].every((k) => m.heroProgress(k as never))).toBe(
      true,
    );
    expect(m.heroProgress('champion')).toBeUndefined();
    expect(m.heroSlotCount).toBe(3);
    expect(m.heroLineup).toEqual(['king', 'queen', 'prince']);
    expect(m.setHeroLineup(['warden', 'queen'])).toBe(true);
    expect(m.heroLineup).toEqual(['warden', 'queen', 'king']);
    const elixir = m.state.elixir;
    expect(m.upgradeRosterHero('warden')).toBe(true);
    expect(elixir - m.state.elixir).toBe(1_000_000);
    expect(m.busy).toBe(1);
    expect(validateSave(m.state)).toBe(true);
    m.tick(m.state.heroes!.warden!.upgradeEnd! + 1);
    expect(m.heroProgress('warden')!.level).toBe(2);
  });

  it.each(['king', 'warden'] as const)('cancels a %s upgrade for half its cost', (kind) => {
    const m = village(11, 5, [makeBuilding(8, 'helperhut', 16, 2)]);
    const level = m.heroProgress(kind)!.level;
    const { resource, cost } = heroUpgradeQuote(kind, level)!;
    const before = m.state[resource];
    expect(m.upgradeRosterHero(kind)).toBe(true);
    const end = m.heroProgress(kind)!.upgradeEnd!;
    m.state.helpers = { builder: { level: 1 } };
    expect(m.assignHelper('builder', { hero: kind, level }, true)).toBe(true);
    const readyAt = m.state.helpers.builder!.readyAt;
    const xp = m.state.xp;
    expect(m.cancelRosterHeroUpgrade(kind)).toBe(true);
    expect(m.state[resource]).toBe(before - cost / 2);
    expect(m.busy).toBe(0);
    expect(m.state.helpers.builder).toEqual({ level: 1, readyAt });
    expect(m.heroProgress(kind)).toEqual({ level });
    expect(m.cancelRosterHeroUpgrade(kind)).toBe(false);
    const restored = new GameModel(structuredClone(m.state));
    restored.tick(end + 1);
    expect(restored.heroProgress(kind)).toEqual({ level });
    expect(restored.state.xp).toBe(xp);
  });

  it('migrates the original King equipment and gates items by Blacksmith level', () => {
    const legacy = gearFromLegacy({
      levels: { puppet: 4, vial: 2, boots: 3 },
      loadout: ['boots', 'vial'],
    });
    expect(legacy.loadouts.king).toEqual(['earthquake-boots', 'rage-vial']);
    expect(legacy.levels['barbarian-puppet']).toBe(4);
    const others = HERO_KINDS.filter((hero) => hero !== 'king');
    expect(others.map((hero) => legacy.loadouts[hero])).toEqual(others.map(heroDefaultItems));
    expect(ITEM_NAMES).toHaveLength(45);
    expect(HERO_KINDS.map((hero) => heroItems(hero).length)).toEqual([9, 8, 7, 7, 8, 6]);
    expect(itemLevelCap('barbarian-puppet', 1)).toBe(9);
    expect(itemLevelCap('giant-gauntlet', 10)).toBe(27);
    expect(itemUpgradeCost('giant-gauntlet', 8)).toEqual({ shiny: 1800, glowy: 200, starry: 10 });
    expect(oreCaps(10)).toEqual({ shiny: 50000, glowy: 5000, starry: 1000 });
    expect(itemStats('vampstache', 1).passive).toBe(true);
    expect(itemStats('rage-vial', 1).passive).toBe(false);
  });

  it('upgrades and equips items with ore, buys Epics and unlocks Commons by Blacksmith level', () => {
    const m = village(12, 6, [makeBuilding(20, 'blacksmith', 40, 40, 5)]);
    // Blacksmith 5 unlocks Vampstache (3), Rage Gem (4), Healer Puppet and Noble Iron (5).
    const gear = m.gear;
    expect(
      ['vampstache', 'rage-gem', 'healer-puppet', 'noble-iron'].every((s) => gear.levels[s] === 1),
    ).toBe(true);
    expect(gear.levels['healing-tome']).toBeUndefined();
    m.state.ores = { shiny: 120, glowy: 0, starry: 0 };
    expect(m.upgradeItem('vampstache', 1)).toBe(true);
    expect(m.gear.levels.vampstache).toBe(2);
    expect(m.state.ores.shiny).toBe(0);
    expect(m.upgradeItem('vampstache', 2)).toBe(false);
    expect(m.upgradeItem('vampstache', 2, 1000)).toBe(true);
    expect(m.equipItem('king', 'vampstache', 1)).toBe(true);
    expect(m.gear.loadouts.king).toEqual(['barbarian-puppet', 'vampstache']);
    expect(m.equipItem('queen', 'vampstache', 0)).toBe(false);
    const gems = m.state.gems;
    expect(m.buyEpicItem('giant-gauntlet')).toBe(true);
    expect(gems - m.state.gems).toBe(EPIC_ITEM_GEMS);
    expect(m.equipItem('king', 'giant-gauntlet', 0)).toBe(true);
    expect(validateSave(m.state)).toBe(true);
  });

  it('unlocks pets with the Pet House, researches one at a time and assigns one pet per hero', () => {
    const m = village(15, 9, [makeBuilding(20, 'pethouse', 40, 40, 4)]);
    const pets = m.petProgress;
    expect(Object.keys(pets.levels).sort()).toEqual(['lassi', 'owl', 'unicorn', 'yak']);
    expect(petUnlockHouse('crow')).toBe(12);
    expect(petLevelCap('lassi', 4)).toBeGreaterThan(1);
    expect(petUpgradeQuote('lassi', 1)).toEqual({
      level: 2,
      cost: 20000,
      seconds: 86400,
      resource: 'dark',
    });
    expect(m.researchPet('lassi')).toBe(true);
    expect(m.researchPet('owl')).toBe(false);
    expect(m.assignPet('king', 'lassi')).toBe(true);
    expect(m.assignPet('queen', 'lassi')).toBe(true);
    expect(m.assignPet('king', 'owl')).toBe(true);
    expect(m.petProgress.assigned).toEqual({ king: 'owl', queen: 'lassi' });
    expect(validateSave(m.state)).toBe(true);

    m.startCampaign(0);
    expect(m.battleHero('queen')?.pet).toBeUndefined();
    expect(m.battleHero('king')?.pet).toMatchObject({ kind: 'owl', level: 1 });
    m.finishBattle();
    const duringUpgrade = m.state.raidLog![0].replay!;
    expect(
      duringUpgrade.initial.heroes?.find((hero) => hero.kind === 'queen')?.pet,
    ).toBeUndefined();
    m.returnHome();

    m.tick(m.state.pets!.research!.end + 1);
    expect(m.petProgress.levels.lassi).toBe(2);
    expect(m.heroSetups().find((hero) => hero.kind === 'queen')?.pet).toEqual({
      kind: 'lassi',
      level: 2,
    });
    expect(m.openReplay(duringUpgrade)).toBe(true);
    expect(m.battleHero('queen')?.pet).toBeUndefined();
  });
  it('keeps both level 15 companions in a village and portable attack recording', () => {
    const m = village(18, 12, [makeBuilding(20, 'pethouse', 40, 40, 12)]);
    m.state.pets!.levels.diggy = 15;
    m.state.pets!.levels.jelly = 15;
    expect(m.assignPet('king', 'diggy')).toBe(true);
    expect(m.assignPet('queen', 'jelly')).toBe(true);
    expect(validateSave(m.state)).toBe(true);
    m.startCampaign(0);
    m.finishBattle();
    const replay = m.state.raidLog![0].replay!;
    const viewer = new GameModel();
    expect(viewer.openReplay(parseReplayFile(JSON.stringify(makeReplayFile(replay))))).toBe(true);
    expect(viewer.battleHero('king')?.pet).toEqual({ kind: 'diggy', level: 15 });
    expect(viewer.battleHero('queen')?.pet).toEqual({ kind: 'jelly', level: 15 });
    m.state.pets!.levels.diggy = 16;
    expect(validateSave(m.state)).toBe(false);
  });
  it('switches only the undeployed Warden and preserves his attack stance through replay', () => {
    const m = village(11, 5);
    expect(m.setHeroLineup(['warden'])).toBe(true);
    expect(m.setBattleWardenMode('air')).toBe(false);
    m.startBattle(0, true);
    expect(m.setBattleWardenMode('air')).toBe(true);
    expect(m.setBattleWardenMode('air')).toBe(false);
    expect(m.setBattleWardenMode('ground')).toBe(true);
    expect(m.battleHero('warden')).not.toHaveProperty('wardenAir');
    expect(m.battle!.started).toBe(false);
    expect(m.deploy(6, 11)).toBe(true);
    m.step(0.05);
    expect(m.setBattleWardenMode('air')).toBe(true);
    expect(m.wardenMode).toBe('ground');
    expect(m.deployNativeHero('warden', 6, 11)).toBe(true);
    expect(m.setBattleWardenMode('ground')).toBe(false);
    const unit = m.battle!.units.find((u) => u.hero === 'warden')!;
    expect(unit.kind).toBe('grandwardenair');
    m.step(0.05);
    const at = m.battle!.elapsed;
    m.finishBattle();
    expect(m.wardenMode).toBe('ground');
    const data = m.state.raidLog![0].replay!;
    expect(data.initial.heroes?.find((hero) => hero.kind === 'warden')?.wardenAir).toBe(true);
    const viewer = new GameModel();
    expect(viewer.openReplay(parseReplayFile(JSON.stringify(makeReplayFile(data))))).toBe(true);
    expect(viewer.setBattleWardenMode('ground')).toBe(false);
    viewer.seekReplay(at);
    while (viewer.replay!.seeking) viewer.step(0.05);
    expect(viewer.battle!.units.find((u) => u.hero === 'warden')?.kind).toBe(unit.kind);
  });

  it('locks Warden stance for supplied armies and heroes returning from Recall', () => {
    const m = village(11, 5);
    m.setHeroLineup(['warden']);
    m.startBattle(0, true);
    m.battle!.fixedArmy = true;
    expect(m.setBattleWardenMode('air')).toBe(false);
    delete m.battle!.fixedArmy;
    const warden = m.battleHero('warden')!;
    warden.deployed = true;
    warden.recalledHp = 500;
    expect(m.setBattleWardenMode('air')).toBe(false);
    expect(warden.wardenAir).toBeUndefined();
  });

  it('uses the pinned Warden alternate layer and range in battle and portable replays', () => {
    const m = village(11, 5);
    m.townhall!.x = m.townhall!.y = 36;
    m.state.buildings.push(makeBuilding(21, 'camp', 28, 28, 4));
    m.state.army.archer = 0;
    m.state.buildings.push(makeBuilding(20, 'airdefense', 12, 10, 8));
    expect(m.setHeroLineup(['warden'])).toBe(true);
    expect(m.wardenMode).toBe('ground');
    m.toggleWardenMode();
    m.saveArmyPreset(0, 'Air Warden');
    const code = m.armyShareCode(0);
    m.toggleWardenMode();
    expect(m.wardenMode).toBe('ground');
    expect(code).toBeTruthy();
    expect(m.useSharedArmy(code!)).toBe(true);
    expect(m.wardenMode).toBe('air');
    expect(validateSave(m.state)).toBe(true);
    m.startBattle(0, true);
    expect(m.deployNativeHero('warden', 6.9, 11.5)).toBe(true);
    const air = m.battle!.units[0];
    expect(air.kind).toBe('grandwardenair');
    expect(m.unitStats(air)).toMatchObject({ flying: true, range: 6.5 });
    m.step(0.05);
    const at = m.battle!.elapsed;
    const snapshot = JSON.parse(JSON.stringify(m.battle));
    expect(m.battle!.projectiles?.some((shot) => shot.targetId === air.id && shot.toAir)).toBe(
      true,
    );
    m.step(0.05);
    m.finishBattle();
    const data = m.state.raidLog![0].replay!;
    expect(data.initial.heroes?.[0].wardenAir).toBe(true);
    const viewer = new GameModel();
    expect(viewer.openReplay(parseReplayFile(JSON.stringify(makeReplayFile(data))))).toBe(true);
    for (const time of [at, 0, at]) {
      viewer.seekReplay(time);
      while (viewer.replay!.seeking) viewer.step(0.05);
      if (time === at) expect(JSON.parse(JSON.stringify(viewer.battle))).toEqual(snapshot);
    }
    expect(validateReplay({ ...data, version: 248 })).toBe(false);
    const older = structuredClone(data);
    older.version = 248;
    delete older.initial.heroes![0].wardenAir;
    expect(viewer.openReplay(older)).toBe(true);
    viewer.seekReplay(at);
    while (viewer.replay!.seeking) viewer.step(0.05);
    const ground = viewer.battle!.units[0];
    expect(ground.kind).toBe('grandwarden');
    expect(viewer.unitStats(ground)).toMatchObject({ range: 7, wallJumper: true });
    expect(viewer.battle!.projectiles?.some((shot) => shot.targetId === ground.id)).toBe(false);
  });
});

it.each([4, 5, 6, 7])('respects the King’s Practice defense availability at Town Hall %i', (tier) => {
  const m = village(tier, 1);
  m.startBattle(0, true);
  expect(m.battleHero('king')).toMatchObject({ level: 1 });
  const defenders = m.battle!.defenders?.filter(d => d.kind === 'hero') ?? [];
  expect(defenders).toHaveLength(tier < 7 ? 0 : 1);
  expect(m.deployNativeHero('king', 10, 10)).toBe(true);
  m.step(0.05);
  m.finishBattle();
  const recording = m.state.raidLog![0].replay!;
  expect(recording.initial.defendingHeroes ?? []).toHaveLength(tier < 7 ? 0 : 1);
  const viewer = new GameModel();
  expect(viewer.openReplay(recording)).toBe(true);
  expect(viewer.battle!.defenders?.filter(d => d.kind === 'hero') ?? []).toHaveLength(defenders.length);
  if (tier === 6) {
    // Earlier builds could record the King on defense here. Playback follows that snapshot.
    viewer.returnHome();
    const old = structuredClone(recording);
    old.initial.defendingHeroes = [{ kind: 'king', level: 1, x: 32, y: 22 }];
    expect(viewer.openReplay(old)).toBe(true);
    expect(viewer.battle!.defenders?.some(d => d.kind === 'hero')).toBe(true);
  }
});
