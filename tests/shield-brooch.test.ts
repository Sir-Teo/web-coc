import { expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import profile from '../reference/equipment/shield-brooch-19.json' with { type: 'json' };
import { broochFrame } from '../src/game/shield-brooch-view';
import { GameModel, makeBuilding } from '../src/game/model';
import { decodeNativeArmyCode } from '../src/game/native-army-code';
import { encodeArmy, decodeArmy } from '../src/game/army-share';
import { itemStats, itemLevelCap, itemUpgradeCost } from '../src/game/native-hero-data';
import { equipmentAttributes } from '../src/ui/equipment-attributes';
import { hurtUnit, unitEffects } from '../src/game/native-status';
import { spawnSkeleton } from '../src/game/defenders';
import { validateReplay } from '../src/game/replay';
import { makeReplayFile, parseReplayFile } from '../src/game/replay-file';
import { frostFlakeBattle } from './fixtures/native-frost-flake';

const slug = 'shield-brooch';
function deploy(level = 1) {
  const r = frostFlakeBattle(level, undefined, [{ slug, level }]);
  const champion = r.battle.units.find((u) => u.id === r.championId)!;
  return { ...r, champion };
}

it('matches the source icon, record order, ore gates, stat order and original link roster', () => {
  const png = readFileSync(new URL('../public/' + profile.icon.path, import.meta.url));
  expect(createHash('sha256').update(png).digest('hex')).toBe(profile.icon.sha256);
  expect([1, 3, 5, 7, 8, 9].map((level) => itemLevelCap(slug, level))).toEqual([
    12, 15, 18, 21, 24, 27,
  ]);
  expect(itemUpgradeCost(slug, 8)).toEqual({ shiny: 1800, glowy: 100, starry: 10 });
  expect(itemUpgradeCost(slug, 27)).toBeNull();
  expect(equipmentAttributes(slug, 27)).toEqual([
    ['Damage absorbed', '8,500'],
    ['Burst damage', '4,000'],
    ['Burst radius', '6 tiles'],
    ['Damage per second', '+84'],
    ['Hitpoint increase', '+700'],
  ]);
  const preset = decodeNativeArmyCode('h4e62u1x0')!.preset;
  expect(preset.heroes).toEqual([{ kind: 'champion', items: [slug] }]);
  expect(decodeArmy(encodeArmy(preset)!)!.heroes).toEqual(preset.heroes);
  expect(decodeNativeArmyCode('h1e62u1x0')).toBeNull();
  expect(decodeNativeArmyCode('h4e62_62u1x0')).toBeNull();
});

it.each(Array.from({ length: 27 }, (_, i) => i + 1))(
  'level %i protects through the breaking hit and bursts once at the current position',
  (level) => {
    const { model, battle, champion, until } = deploy(level);
    const stats = itemStats(slug, level);
    expect(stats).toMatchObject({
      passive: false,
      abilities: [{ name: 'ShieldBroochShield', level }],
    });
    expect(model.activateNativeHeroAbility('champion')).toBe(true);
    expect(model.activateNativeHeroAbility('champion')).toBe(false);
    const effects = unitEffects(champion);
    const shield = effects.brooch!;
    expect(shield).toMatchObject({
      remaining: shield.capacity,
      delay: 0.192,
      level,
      spell: 'ShieldBroochBurst',
    });
    const hp = champion.hp;
    expect(hurtUnit(battle, champion, shield.capacity - 1)).toBe(0);
    expect(shield.remaining).toBe(1);
    expect(hurtUnit(battle, champion, 99999)).toBe(0);
    expect(shield.burstAt).toBeCloseTo(0.192);
    expect(hurtUnit(battle, champion, 300, 0.19)).toBe(0);
    expect(champion.hp).toBe(hp);
    expect(champion.native!.damageTaken ?? 0).toBe(0);
    until(0.15);
    // Keep the hero and target stationary through the first spell frame.
    champion.x = 10;
    champion.cooldown = 3;
    const target = battle.buildings[1],
      far = battle.buildings[2];
    target.hp = target.maxHp = 10000;
    const farHp = far.hp;
    const defender = spawnSkeleton(battle, makeBuilding(33, 'skeletontrap', 0, 0, 1), 0, 0);
    Object.assign(defender, { x: champion.x + 1, y: champion.y, hp: 10000, maxHp: 10000 });
    until(0.2);
    const damage = [1250, 1550, 1850, 2150, 2450, 2750, 3100, 3350, 3700, 4000][
      Math.floor(level / 3)
    ];
    expect(target.hp).toBe(10000 - damage);
    expect(defender.hp).toBe(10000 - damage);
    expect(far.hp).toBe(farHp);
    expect(effects.brooch).toBeUndefined();
    expect(hurtUnit(battle, champion, 30)).toBe(30);
    until(0.35);
    expect(target.hp).toBe(10000 - damage);
  },
);

it('applies existing immunity and reductions before charging the shield', () => {
  const { model, battle, champion } = deploy(27);
  model.activateNativeHeroAbility('champion');
  const e = unitEffects(champion);
  e.shield = { until: 2, percent: 0.5 };
  e.iceBlockShield = { until: 1, percent: 1 };
  hurtUnit(battle, champion, 1000, 0.1);
  expect(e.brooch!.remaining).toBe(8500);
  hurtUnit(battle, champion, 1000, 1.1);
  expect(e.brooch!.remaining).toBe(8000);
});

it('resolves automatic activation once and clears the old shield on Recall', () => {
  const { model, battle, champion, until } = deploy();
  hurtUnit(battle, champion, champion.hp);
  until(0.05);
  expect(champion.hp).toBeGreaterThan(0);
  expect(champion.native?.effects?.brooch?.remaining).toBe(2650);
  model.activeSpell = 'recall';
  expect(model.castSpell(champion.x, champion.y)).toBe(true);
  const due = battle.nativeSpells!.find((s) => s.name === 'Recall')!.firstHit;
  until(due + 0.1);
  expect(model.deployNativeHero('champion', 6.9, 11.5)).toBe(true);
  expect(battle.units.find((u) => u.hero === 'champion')?.native?.effects?.brooch).toBeUndefined();
  expect(model.activateNativeHeroAbility('champion')).toBe(false);
});

it('replays actual defensive hits, shield break and burst across seeks and rejects pre-322 injection', () => {
  const { model, battle, champion, until } = deploy();
  until(0.1);
  expect(model.activateNativeHeroAbility('champion')).toBe(true);
  const evidence = [];
  for (let i = 0; i < 1200; i++) {
    model.step(0.05);
    const barrier = champion.native?.effects?.brooch;
    if (
      !barrier ||
      (barrier.remaining < barrier.capacity && !evidence.length) ||
      barrier.burstAt !== undefined
    )
      evidence.push({ at: battle.elapsed, snapshot: JSON.parse(JSON.stringify(battle)) });
    if (!barrier || champion.hp <= 0 || battle.finished) break;
  }
  expect(evidence.length).toBeGreaterThanOrEqual(3);
  expect(champion.native?.effects?.brooch).toBeUndefined();
  model.step(0.05);
  model.finishBattle();
  const replay = model.state.raidLog![0].replay!;
  expect(validateReplay(replay)).toBe(true);
  expect(validateReplay({ ...replay, version: 321 })).toBe(false);
  const viewer = new GameModel();
  expect(viewer.openReplay(parseReplayFile(JSON.stringify(makeReplayFile(replay))))).toBe(true);
  for (const sample of [...evidence, ...evidence.slice().reverse()]) {
    viewer.seekReplay(sample.at);
    while (viewer.replay!.seeking) viewer.step(0.05);
    expect(JSON.parse(JSON.stringify(viewer.battle))).toEqual(sample.snapshot);
  }
});

it('keeps the three-stage pulse on the battle clock and freezes motion without hiding charge', () => {
  const data = readFileSync(new URL('../public/' + profile.dome.path, import.meta.url));
  expect(createHash('sha256').update(data).digest('hex')).toBe(profile.dome.sha256);
  const { model, battle, champion, until } = deploy();
  until(0.5);
  model.activateNativeHeroAbility('champion');
  const barrier = unitEffects(champion).brooch!;
  expect(broochFrame(barrier, 0.5, false)).toEqual({ stage: 0, frame: 0 });
  hurtUnit(battle, champion, 1325);
  expect(broochFrame(barrier, 1.5, false)).toEqual({ stage: 1, frame: 30 });
  hurtUnit(battle, champion, 1000);
  expect(broochFrame(barrier, 2.7, false)).toEqual({ stage: 2, frame: 6 });
  expect(broochFrame(barrier, 2.7, true)).toEqual({ stage: 2, frame: 0 });
});
