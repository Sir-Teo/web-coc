import { it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import profile from '../reference/equipment/portal-pendant-19.json' with { type: 'json' };
import { GameModel, makeBuilding } from '../src/game/model';
import { emptyArmy, emptySpells } from '../src/game/army';
import { decodeNativeArmyCode } from '../src/game/native-army-code';
import { itemName, itemStats, itemLevelCap, type PetKind } from '../src/game/native-hero-data';
import { hurtUnit, unitSpeedBonus, unitHidden } from '../src/game/native-status';
import { REPLAY_VERSION, replayBattle, validateReplay, type ReplayData } from '../src/game/replay';
import { makeReplayFile, parseReplayFile } from '../src/game/replay-file';
import { equipmentAttributes } from '../src/ui/equipment-attributes';
import { portalFrame } from '../src/game/native-recall';
import { battleHeroView } from '../src/ui/battle-live-view';

const slug = 'cosmic-portal';
function raid(level = 1, pet?: PetKind, spell = false) {
  const model = new GameModel();
  model.state.obstacles = [];
  model.state.buildings = [makeBuilding(1, 'townhall', 32, 32, 18)];
  model.state.nextId = 100;
  model.state.army = { ...emptyArmy(), giant: 2 };
  model.state.spells = { ...emptySpells(), recall: spell ? 1 : 0 };
  model.state.king = undefined;
  model.startBattle(0, true);
  const data = (model as unknown as { recording: ReplayData }).recording;
  data.initial.heroes = [
    {
      kind: 'prince',
      level: 1,
      items: [{ slug, level }],
      ...(pet && { pet: { kind: pet, level: 1 } }),
    },
  ];
  const battle = (model.battle = replayBattle(data.initial));
  expect(model.deployNativeHero('prince', 6, 10)).toBe(true);
  const hero = battle.nativeHeroes![0];
  const old = battle.units.find((u) => u.id === hero.unitId)!;
  const until = (at: number) => {
    while (battle.elapsed < at - 1e-9) {
      if (battle.finished) throw Error('Unexpected end of combat');
      model.step(0.05);
    }
  };
  const giant = (x: number) => {
    model.activeTroop = 'giant';
    expect(model.deploy(x, 10)).toBe(true);
    return battle.units.at(-1)!;
  };
  return { model, battle, old, hero, until, giant };
}

it('connects the original record to the translated name, icon, share code and stat order', () => {
  expect(itemName(slug)).toBe('Portal Pendant');
  expect(itemLevelCap(slug, 9)).toBe(27);
  expect(
    createHash('sha256')
      .update(readFileSync('public/' + profile.icon.path))
      .digest('hex'),
  ).toBe(profile.icon.sha256);
  expect(decodeNativeArmyCode('h6e61u1x0')?.preset.heroes).toEqual([
    { kind: 'prince', items: [slug] },
  ]);
  expect(decodeNativeArmyCode('h4e61u1x0')).toBeNull();
  expect(equipmentAttributes(slug, 27)).toEqual([
    ['Radius', '10 tiles'],
    ['Recall healing', '35%'],
    ['Movement speed', '+56'],
    ['Recall capacity', '400'],
    ['Hitpoint recovery', '1,381'],
    ['Hitpoint increase', '+1,200'],
    ['Haste duration', '8s'],
    ['Activation delay', '0.5s'],
  ]);
});

it.each(Array.from({ length: 27 }, (_, i) => i + 1))(
  'level %i protects for half a second, returns once and starts Haste on redeployment',
  (level) => {
    const { model, battle, old, hero, until, giant } = raid(level);
    const tier = 1 + Math.floor(level / 3);
    expect(itemStats(slug, level).abilities).toEqual([{ name: 'MPCosmicPortal', level: tier }]);
    const near = giant(7),
      far = giant(23);
    near.hp *= 0.1;
    old.hp = 1;
    expect(model.activateNativeHeroAbility('prince')).toBe(true);
    expect(model.activateNativeHeroAbility('prince')).toBe(false);
    const initial = old.hp;
    expect(initial).toBeGreaterThan(1);
    until(0.45);
    expect(unitHidden(old, battle.elapsed)).toBe(true);
    expect(hurtUnit(battle, old, 99999)).toBe(0);
    expect(hero.unitId).toBe(old.id);
    until(0.5);
    expect(hero.unitId).toBeNull();
    expect(battle.units.map((u) => u.id)).toEqual([far.id]);
    expect(battleHeroView(model, 'prince')).toMatchObject({
      state: 'recalled',
      intent: 'deploy',
      enabled: true,
    });
    const bonus = [22, 24, 26, 28, 30, 31, 32, 33, 34, 35][tier - 1] / 100;
    expect(hero.recalledHp).toBeCloseTo(Math.min(initial + old.maxHp * bonus, old.maxHp));
    expect(battle.remaining.giant).toBe(1);
    until(2);
    const returned = giant(9);
    expect(returned.hp).toBeCloseTo(near.maxHp * (0.1 + bonus));
    expect(model.deployNativeHero('prince', 8, 10)).toBe(true);
    expect(model.activateNativeHeroAbility('prince')).toBe(false);
    const prince = battle.units.find((u) => u.id === hero.unitId)!;
    for (const u of [returned, prince]) {
      expect(u.id).not.toBe(old.id);
      expect(unitHidden(u, battle.elapsed)).toBe(false);
      const expiry = battle.elapsed + 3 + tier / 2;
      expect(unitSpeedBonus(u, expiry - 0.01)).toBe(7);
      expect(unitSpeedBonus(u, expiry)).toBe(0);
    }
  },
);

it('keeps a regular Recall Spell and Pendant return in FIFO order for the same troop', () => {
  const { model, battle, giant, until } = raid(1, undefined, true);
  const first = giant(20),
    second = giant(7);
  first.hp = 42;
  second.hp = 55;
  model.activeSpell = 'recall';
  expect(model.castSpell(first.x, first.y)).toBe(true);
  until(1.2);
  expect(battle.recalledHp?.giant).toEqual([42]);
  model.activateNativeHeroAbility('prince');
  until(1.8);
  const normal = giant(5),
    hasted = giant(8);
  expect(normal.hp).toBe(42);
  expect(unitSpeedBonus(normal, battle.elapsed)).toBe(0);
  expect(hasted.hp).toBeCloseTo(55 + second.maxHp * 0.22);
  expect(unitSpeedBonus(hasted, battle.elapsed)).toBe(7);
});

it('replays a no-spell raid both ways through the delay, recall and redeployment', () => {
  const { model, battle, giant, until } = raid(27);
  giant(6);
  until(0.1);
  model.activateNativeHeroAbility('prince');
  const evidence = [];
  for (const at of [0.35, 0.7, 1.2, 2.5]) {
    if (at === 1.2) {
      until(0.9);
      expect(model.deployNativeHero('prince', 8, 10)).toBe(true);
      giant(8);
    }
    until(at);
    evidence.push({ at: battle.elapsed, snapshot: JSON.parse(JSON.stringify(battle)) });
  }
  model.step(0.05);
  model.finishBattle();
  const replay = model.state.raidLog![0].replay!;
  expect(replay.version).toBe(REPLAY_VERSION);
  expect(validateReplay(replay)).toBe(true);
  expect(validateReplay({ ...replay, version: 322 })).toBe(false);
  const viewer = new GameModel();
  expect(viewer.openReplay(parseReplayFile(JSON.stringify(makeReplayFile(replay))))).toBe(true);
  for (const sample of [...evidence, ...evidence.slice().reverse()]) {
    viewer.seekReplay(sample.at);
    while (viewer.replay!.seeking) viewer.step(0.05);
    expect(JSON.parse(JSON.stringify(viewer.battle))).toEqual(sample.snapshot);
  }
});

it.each(['lassi', 'crow'] as const)('keeps the %s pet rules even without a Recall Spell', (pet) => {
  const { model, hero, battle, until, old } = raid(1, pet);
  const companion = battle.units.find((u) => u.id === hero.petId)!;
  companion.hp = companion.maxHp * 0.5;
  // A lethal hit triggers the same delayed portal as manual activation.
  hurtUnit(battle, old, old.hp);
  until(0.1);
  expect(old.native?.effects?.portal).toBeDefined();
  until(0.65);
  expect(hero.unitId).toBeNull();
  expect(battle.nativeRecallPetCapacity).toBe(true);
  expect(model.deployNativeHero('prince', 8, 10)).toBe(true);
  const back = battle.units.find((u) => u.id === hero.petId)!;
  if (pet === 'crow') {
    expect(back).toBe(companion);
    expect(unitSpeedBonus(back, battle.elapsed)).toBe(0);
  } else {
    expect(back.id).not.toBe(companion.id);
    expect(back.hp).toBeCloseTo(companion.maxHp * 0.72);
    expect(unitSpeedBonus(back, battle.elapsed)).toBe(7);
  }
});

it('reserves space for the Prince, spends the remaining budget by housing and skips over-capacity units', () => {
  const { model, battle, hero, until, giant } = raid();
  const larger = giant(7),
    smaller = giant(8);
  larger.housing = 135;
  smaller.housing = 5;
  model.activateNativeHeroAbility('prince');
  until(0.55);
  expect(hero.unitId).toBeNull();
  expect(battle.units.map((u) => u.id)).toEqual([smaller.id]);
  expect(battle.remaining.giant).toBe(1);
});

it('a Recall Spell landing during buildup cannot take the Prince or duplicate his card', () => {
  const { model, battle, old, hero, until } = raid(1, undefined, true);
  model.activeSpell = 'recall';
  expect(model.castSpell(old.x, old.y)).toBe(true);
  const hit = battle.nativeSpells!.find((s) => s.name === 'Recall')!.firstHit;
  until(hit - 0.25);
  expect(model.activateNativeHeroAbility('prince')).toBe(true);
  until(hit + 0.05);
  expect(hero.unitId).toBe(old.id);
  until(hit + 0.55);
  expect(hero.recalledPortalTier).toBe(1);
  expect(battle.nativeRecallEvents?.filter((e) => e.unitId === old.id)).toHaveLength(1);
});

it('plays the portal at its original location and keeps reduced motion static during buildup', () => {
  expect(
    createHash('sha256')
      .update(readFileSync('public/' + profile.ring.path))
      .digest('hex'),
  ).toBe(profile.ring.sha256);
  const { model, battle, until } = raid();
  expect(portalFrame(battle, false)).toBeUndefined();
  model.activateNativeHeroAbility('prince');
  expect(battleHeroView(model, 'prince')?.label).toBe('Recalling');
  until(0.1);
  expect(portalFrame(battle, false)?.pose).toBe(1);
  expect(portalFrame(battle, true)?.pose).toBe(7);
  until(0.45);
  expect(portalFrame(battle, true)?.pose).toBe(7);
  until(0.5);
  expect(portalFrame(battle, true)).toBeUndefined();
  const origin = portalFrame(battle, false)!;
  expect(origin.pose).toBe(6);
  expect(battleHeroView(model, 'prince')?.accessibleLabel).toMatch(/Redeploy Prince.*Haste/);
  model.deployNativeHero('prince', 22, 10);
  until(0.75);
  expect(portalFrame(battle, false)).toMatchObject({ pose: 9, x: origin.x, y: origin.y });
  expect(battleHeroView(model, 'prince')?.label).toBe('Haste 4s');
  until(1.25);
  expect(portalFrame(battle, false)).toBeUndefined();
  until(4);
  expect(battleHeroView(model, 'prince')?.label).toBe('Ability used');
});
