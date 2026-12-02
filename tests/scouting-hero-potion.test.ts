import { describe, expect, it } from 'vitest';
import { GameModel, makeBuilding } from '../src/game/model';

function village() {
  const m = new GameModel();
  m.skipTutorial();
  m.townhall!.level = 14;
  m.state.gold = 8000;
  m.state.buildings.push(makeBuilding(m.state.nextId++, 'herohall', 4, 30, 7),
    makeBuilding(m.state.nextId++, 'pethouse', 10, 30, 1));
  m.state.king = { level: 5 };
  m.state.pets = { levels: { lassi: 1 }, assigned: { king: 'lassi' } };
  m.state.heroLineup = ['king'];
  m.addMagicItem('hero-potion', 2);
  return m;
}

describe('Hero Potion during regular scouting', () => {
  it('boosts the carried heroes and pets for the current fight and records their actual deployed stats', () => {
    const m = village();
    expect(m.findRegularMatch()).toBe(true);
    const b = m.battle!, king = b.nativeHeroes![0], gear = structuredClone(king.items);
    expect(king).toMatchObject({ kind: 'king', level: 5, pet: { kind: 'lassi', level: 1 } });
    const gold = m.state.gold, kingCap = m.townHallHeroLevel('king'), petCap = m.townHallPetLevel('lassi');
    m.step(2);
    expect(m.canBoostScoutingHeroes).toBe(true);
    expect(m.usePotion('hero-potion')).toBe(true);
    expect(m.canBoostScoutingHeroes).toBe(false);
    expect(m.usePotion('hero-potion')).toBe(false);
    expect(m.magicItemCount('hero-potion')).toBe(1);
    expect(m.boostLeft('heroes')).toBe(3600);
    expect(m.battle).toBe(b);
    expect(b.prep).toBe(28);
    expect(m.state.gold).toBe(gold);
    expect(b.remaining).toEqual(b.carriedArmy);
    expect(king).toMatchObject({level: kingCap, levelBoosted: true, pet: {level: petCap}, items: gear});
    expect(m.state.king!.level).toBe(5);
    expect(m.petProgress.levels.lassi).toBe(1);
    expect(m.deployNativeHero('king', 1, 1)).toBe(true);
    m.step(.1);
    const stats = (model: GameModel) => model.battle!.units.slice(0,2).map(u => [u.level, u.maxHp]);
    const live = stats(m);
    expect(live.map(([level]) => level)).toEqual([kingCap, petCap]);
    m.finishBattle();
    const record = m.state.raidLog![0];
    expect(record.replay!.initial.heroes![0]).toMatchObject({ level: kingCap, levelBoosted: true, pet: { level: petCap } });
    expect(record.replay!.actions.map(a => a.type)).toEqual(['hero', 'end']);
    m.returnHome();
    m.tick(m.clock + 3_601_000);
    expect(m.battleHeroLevel('king')).toBe(5);
    expect(m.startReplay(record.id)).toBe(true);
    expect(m.canBoostScoutingHeroes).toBe(false);
    expect(m.usePotion('hero-potion')).toBe(false);
    expect(m.seekReplay(m.replay!.duration)).toBe(true);
    while (m.replay!.seeking) m.step(.1);
    expect(stats(m)).toEqual(live);
    expect(m.magicItemCount('hero-potion')).toBe(1);
  });

  it('recognizes an under-level assigned pet and carries the boost across a paid skip', () => {
    const m = village();
    m.state.king!.level = m.townHallHeroLevel('king');
    m.findRegularMatch();
    expect(m.canBoostScoutingHeroes).toBe(true);
    expect(m.usePotion('hero-potion')).toBe(true);
    expect(m.findRegularMatch(true)).toBe(true);
    expect(m.battle!.nativeHeroes![0].levelBoosted).toBeUndefined();
    expect(m.battle!.nativeHeroes![0].pet!.level).toBe(m.townHallPetLevel('lassi'));
    expect(m.canBoostScoutingHeroes).toBe(false);
    expect(m.magicItemCount('hero-potion')).toBe(1);
  });

  it('requires a held potion and a carried hero or pet below the cap', () => {
    const m = village();
    m.state.king!.level = m.townHallHeroLevel('king');
    m.state.pets!.assigned = {};
    m.findRegularMatch();
    expect(m.canBoostScoutingHeroes).toBe(false);
    expect(m.usePotion('hero-potion')).toBe(false);
    m.returnHome();
    m.state.king!.level = 5;
    m.state.magicItems = {};
    m.findRegularMatch();
    expect(m.canBoostScoutingHeroes).toBe(false);
    expect(m.usePotion('hero-potion')).toBe(false);
    expect(m.boostLeft('heroes')).toBe(0);
  });

  it('keeps the potion when preparation expires, combat starts, a result is open or the raid is a different mode', () => {
    const m = village();
    m.addMagicItem('power-potion');
    m.findRegularMatch();
    expect(m.usePotion('power-potion')).toBe(false);
    for (let i = 0; i < 3; i++) m.step(10);
    expect(m.battle!.started).toBe(true);
    expect(m.usePotion('hero-potion')).toBe(false);
    m.returnHome();
    m.findRegularMatch();
    expect(m.deployNativeHero('king', 1, 1)).toBe(true);
    expect(m.usePotion('hero-potion')).toBe(false);
    m.finishBattle();
    expect(m.usePotion('hero-potion')).toBe(false);
    m.returnHome();
    m.startLadder();
    expect(m.battle).toBeTruthy();
    expect(m.usePotion('hero-potion')).toBe(false);
    expect(m.magicItemCount('hero-potion')).toBe(2);
    expect(m.magicItemCount('power-potion')).toBe(1);
  });
});
