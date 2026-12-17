import { it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import profile from '../reference/equipment/blizzard-axe-19.json' with { type: 'json' };
import { GameModel, makeBuilding } from '../src/game/model';
import { emptyArmy, emptySpells } from '../src/game/army';
import { decodeNativeArmyCode } from '../src/game/native-army-code';
import { itemRarity, itemStats, itemLevelCap, itemUpgradeCost } from '../src/game/native-hero-data';
import { REPLAY_VERSION, replayBattle, validateReplay, type ReplayData } from '../src/game/replay';
import { equipmentAttributes } from '../src/ui/equipment-attributes';
import { blizzardFrame } from '../src/game/blizzard-field';
import { activationInstructions, repeatItem } from '../src/ui/hero-activation';
import { heroCard, heroDeck } from '../src/ui/hero-deployment';
import { battleHeroView } from '../src/ui/battle-live-view';
import { spawnGarrisonDefender } from '../src/game/garrison-combat';
import { stepNativeSpells } from '../src/game/native-spells';

const slug = 'blizzard-axe';
function raid(level: number, paired = false) {
  const model = new GameModel();
  model.state.obstacles = [];
  model.state.buildings = [makeBuilding(1, 'townhall', 34, 34, 18)];
  model.state.nextId = 100;
  model.state.army = { ...emptyArmy(), giant: 1 };
  model.state.spells = emptySpells();
  model.startBattle(0, true);
  const data = (model as unknown as { recording: ReplayData }).recording;
  data.initial.heroes = [
    {
      kind: 'king',
      level: 1,
      items: [{ slug, level }, ...(paired ? [{ slug: 'barbarian-puppet', level: 1 }] : [])],
    },
  ];
  const battle = (model.battle = replayBattle(data.initial));
  expect(model.deployNativeHero('king', 6, 6)).toBe(true);
  const hero = battle.nativeHeroes![0];
  const king = battle.units.find((u) => u.id === hero.unitId)!;
  return { model, battle, king, hero, data };
}

it('distinguishes manual uses from damage-triggered summons in either equipment slot', () => {
  const { hero } = raid(1, true);
  hero.items.reverse();
  expect(activationInstructions(hero)).toContain('Blizzard Axe up to 3 times');
  expect(activationInstructions(hero)).toContain('4.5s, followed by a 2s cooldown');
  hero.items[1] = { slug, level: 33 };
  expect(activationInstructions(hero)).toContain('6s, followed by a 2s cooldown');
  hero.items[1] = { slug: 'snake-bracelet', level: 27 };
  expect(repeatItem(hero)).toBeUndefined();
  expect(activationInstructions(hero)).toContain('once per attack');
});

it('respects the storm loop delay and restores its phase on seek', () => {
  expect(
    createHash('sha256')
      .update(readFileSync('public/' + profile.storm.path))
      .digest('hex'),
  ).toBe(profile.storm.sha256);
  expect(blizzardFrame(0.249, false)).toBeUndefined();
  expect(blizzardFrame(0.25, false)).toBe(0);
  expect(blizzardFrame(0.75, false)).toBe(12);
  expect(blizzardFrame(0.25 + 16 / 24, false)).toBe(0);
  expect(blizzardFrame(0.75, true)).toBe(0);
  expect(blizzardFrame(0.75, false)).toBe(12);
});

it('uses the labeled idle art, Legendary upgrade gates and six source stat bars', () => {
  expect(profile.icon.frame).toBe(72);
  expect(
    createHash('sha256')
      .update(readFileSync('public/' + profile.icon.path))
      .digest('hex'),
  ).toBe(profile.icon.sha256);
  expect(itemRarity(slug)).toBe('LEGENDARY');
  expect(itemLevelCap(slug, 1)).toBe(15);
  expect(itemLevelCap(slug, 10)).toBe(30);
  expect(itemLevelCap(slug, 11)).toBe(33);
  expect(itemUpgradeCost(slug, 32)).toEqual({ shiny: 4200, glowy: 790, starry: 140 });
  expect(itemUpgradeCost(slug, 33)).toBeNull();
  expect(decodeNativeArmyCode('h0e63u1x0')?.preset.heroes).toEqual([
    { kind: 'king', items: [slug] },
  ]);
  expect(equipmentAttributes(slug, 33).slice(0, 6)).toEqual([
    ['Duration', '6s'],
    ['Aura damage per second', '350'],
    ['Radius', '8 tiles'],
    ['Slowdown', '55%'],
    ['Damage per second', '+280'],
    ['Hitpoint increase', '+5,400'],
  ]);
});

it.each(Array.from({ length: 33 }, (_, i) => i + 1))(
  'resolves the linked ability and pulse count at level %i',
  (level) => {
    const { model, battle, hero, king } = raid(level);
    const tier = 1 + Math.floor(level / 3);
    expect(itemStats(slug, level).abilities).toEqual([
      { name: 'BarbarianKingBlizzardAxe', level: tier },
    ]);
    expect(model.activateNativeHeroAbility('king')).toBe(true);
    const duration = [4.5, 5, 5, 5, 5.5, 5.5, 5.5, 6, 6, 6, 6, 6][tier - 1];
    expect(repeatItem(hero)).toEqual({ slug, level, uses: 3, duration, cooldown: 2 });
    expect(hero.repeat).toMatchObject({ remaining: 2, until: duration, readyAt: duration + 2 });
    expect(battle.nativeSpells?.[0]).toMatchObject({
      name: 'Blizzard Axe Aura',
      level: tier,
      follow: king.id,
      firstHit: 0.4,
      interval: 0.2,
      total: Math.floor(duration * 5),
    });
  },
);

it('allows three swings without retriggering the heal or puppet and gates older recordings', () => {
  const { model, battle, hero, king, data } = raid(1, true);
  const checkCharges = (remaining: number) => {
    const [card] = heroDeck(model);
    expect(card.description).toContain(`Blizzard Axe level 1, ${remaining} of 3 uses left`);
    expect(heroCard(card)).toContain(`data-charges="${remaining}"`);
  };
  checkCharges(3);
  king.hp = 1;
  expect(model.activateNativeHeroAbility('king')).toBe(true);
  checkCharges(2);
  expect(king.hp).toBeGreaterThan(1);
  expect(battleHeroView(model, 'king')).toMatchObject({ enabled: false, label: 'Blizzard 5s' });
  const advance = (to: number) => {
    while (battle.elapsed < to - 1e-9) {
      if (battle.finished) throw Error('Ended early');
      model.step(0.05);
    }
  };
  advance(4.5);
  expect(battleHeroView(model, 'king')).toMatchObject({ enabled: false, label: 'Cooldown 2s' });
  advance(6.45);
  expect(model.activateNativeHeroAbility('king')).toBe(false);
  checkCharges(2);
  advance(6.5);
  const summons = battle.units.length;
  expect(summons).toBeGreaterThan(1);
  king.hp = 1;
  expect(battleHeroView(model, 'king')).toMatchObject({
    enabled: true,
    intent: 'ability',
    label: 'Axe ×2',
  });
  expect(model.activateNativeHeroAbility('king')).toBe(true);
  expect(king.hp).toBe(1);
  expect(hero.abilityAt).toBe(0);
  checkCharges(1);
  advance(13);
  expect(model.activateNativeHeroAbility('king')).toBe(true);
  checkCharges(0);
  advance(19.5);
  expect(model.activateNativeHeroAbility('king')).toBe(false);
  expect(battle.units.length).toBe(summons);
  expect(data.actions.filter((a) => a.type === 'ability')).toHaveLength(3);
  model.finishBattle();
  const replay = model.state.raidLog![0].replay!;
  expect(replay.version).toBe(REPLAY_VERSION);
  expect(validateReplay(replay)).toBe(true);
  expect(validateReplay({ ...replay, version: 327 })).toBe(false);
});

it('follows the King, spares walls, slows instead of stunning, and pulls air and ground defenders', () => {
  const { model, battle, king } = raid(33);
  model.activateNativeHeroAbility('king');
  king.x = 12;
  const a = makeBuilding(3, 'cannon', 13, 6, 1),
    b = makeBuilding(4, 'cannon', 20, 6, 1),
    wall = makeBuilding(5, 'wall', 11, 6, 1);
  battle.buildings = [a, b, wall];
  const air = spawnGarrisonDefender(battle, 'dragon', 5, 1, 12, 14, 0);
  const ground = spawnGarrisonDefender(battle, 'valkyrie', 7, 1, 12, 9, 0);
  const hits: number[] = [];
  const pulse = (at: number) => {
    battle.elapsed = at;
    stepNativeSpells({
      battle,
      damageBuilding: (_, damage) => hits.push(damage),
      effect: () => {},
    });
  };
  pulse(0.39);
  expect(hits).toEqual([]);
  pulse(0.4);
  expect(hits).toEqual([70, 8]);
  expect(ground.frost?.percent).toBe(0.55);
  expect(air.frost?.percent).toBe(0.3);
  for (const d of [air, ground]) {
    expect(d.stunnedUntil).toBeUndefined();
    expect(Math.hypot(d.x - king.x, d.y - king.y)).toBeLessThan(d === air ? 8 : 3);
    expect(d.frost?.until).toBeCloseTo(1.2);
  }
  expect(king.hp).toBe(king.maxHp);
  pulse(0.6);
  expect(hits).toEqual([70, 8, 70, 8]);
});
