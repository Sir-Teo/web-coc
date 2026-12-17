import { expect, it, vi } from 'vitest';
import { TROOP_KEYS, SPELL_KEYS, maxTroopLevel } from '../src/game/data';
import { HERO_KINDS, PET_KINDS, heroMaxLevel, petMaxLevel } from '../src/game/native-hero-data';
import { maxSpellLevelFor } from '../src/game/troop-progression';
import { GameModel } from '../src/game/model';
import { SQUAD_KEYS } from '../src/game/squads';
import { spikyTowerPreview, unitPreview, previewScene, type PreviewKind } from '../src/game/unit-preview';
import { validateReplay } from '../src/game/replay';
import source from '../reference/hud/unit-previews-19.json';

const roster: [PreviewKind, number][] = [
  ...SQUAD_KEYS.map(k => [k, 3] as [PreviewKind, number]),
  ...TROOP_KEYS.map((k) => [k, maxTroopLevel(k)] as [PreviewKind, number]),
  ...SPELL_KEYS.map((k) => [k, maxSpellLevelFor(k)] as [PreviewKind, number]),
  ...HERO_KINDS.map((k) => [k, heroMaxLevel(k)] as [PreviewKind, number]),
  ...PET_KINDS.map((k) => [k, petMaxLevel(k)] as [PreviewKind, number]),
];
it('resolves all level changes and keeps each selected combat tier', () => {
  expect(roster.length).toBe(107);
  expect(Object.keys(source.scenes)).toHaveLength(104);
  for (const [name, changes] of Object.entries(source.levels)) {
    for (const [level, id] of changes)
      expect(previewScene(name, Number(level))).toBe(source.scenes[id]);
  }
  for (const [kind, max] of roster) {
    expect(unitPreview(kind, 0)).toBeNull();
    expect(unitPreview(kind, max + 1)).toBeNull();
    for (let level = 1; level <= max; level++) {
      const preview = unitPreview(kind, level);
      expect(preview, kind).toBeTruthy();
      const { data, context } = preview!;
      expect(validateReplay(data), kind + ' ' + level).toBe(true);
      const setup = data.initial;
      if (context.family === 'squad') {
        expect(setup.squadLevels).toEqual({ [kind]: level });
        expect(data.actions.some(a => a.type === 'squad' && a.kind === kind)).toBe(true);
      }
      if (context.family === 'troop') expect(setup.troopLevels[kind]).toBe(level);
      if (context.family === 'spell') expect(setup.spellLevels![kind]).toBe(level);
      if (context.family === 'hero')
        expect(setup.heroes?.find((h) => h.kind === kind)?.level).toBe(level);
      if (context.family === 'pet') expect(setup.heroes?.[0].pet).toEqual({ kind, level });
    }
  }
});

it.each([[1, 5], [2, 7]])('plays all level %i Spiky Tower waves against the actual attackers', (level, count) => {
  const { data, context } = spikyTowerPreview(level)!;
  expect(validateReplay(data)).toBe(true);
  expect(validateReplay({ ...data, version: 315 })).toBe(false);
  expect(data.actions.filter(a => a.type === 'troop')).toHaveLength(count);
  const viewer = new GameModel();
  const before = structuredClone(viewer.state);
  expect(viewer.openReplay(data, null, context)).toBe(true);
  const hits = new Set<number>();
  for (let step = 0; step < 400 && !viewer.replay!.complete; step++) {
    viewer.step(0.05);
    for (const p of viewer.battle!.projectiles ?? [])
      if (p.native?.name === 'SpikyTowerProjectile') hits.add(p.targetId);
  }
  expect(viewer.replay!.complete).toBe(true);
  expect(hits.size).toBe(count);
  viewer.returnHome();
  expect(viewer.state).toEqual(before);
});

it('plays every scheduled wave without spending village stock', () => {
  const viewer = new GameModel();
  const before = structuredClone(viewer.state);
  const errors: string[] = [];
  const spies = [
    vi.spyOn(GameModel.prototype, 'deploy'),
    vi.spyOn(GameModel.prototype, 'castSpell'),
    vi.spyOn(GameModel.prototype, 'deployNativeHero'),
  ];
  try {
    for (const [kind, max] of roster)
      for (let level = 1; level <= max; level++) {
        const preview = unitPreview(kind, level);
        if (!preview || !viewer.openReplay(preview.data, null, preview.context)) {
          errors.push(kind + ' ' + level + ' unavailable');
          continue;
        }
        const launch = preview.data.actions.filter((a) => a.type !== 'end');
        for (let tick = 0; tick < 1200 && !viewer.replay?.complete; tick++) viewer.step(0.1);
        const results = spies.flatMap((s) => s.mock.results);
        if (
          !viewer.replay?.complete ||
          results.length !== launch.length ||
          results.some((r) => r.value !== true)
        )
          errors.push(
            kind +
              ' ' +
              level +
              ' completed ' +
              results.filter((r) => r.value === true).length +
              '/' +
              launch.length,
          );
        spies.forEach((s) => s.mockClear());
        viewer.returnHome();
      }
  } finally {
    spies.forEach((s) => s.mockRestore());
  }
  expect(errors).toEqual([]);
  expect(viewer.state).toEqual(before);
}, 60000);

function watch(kind: PreviewKind, level = 1) {
  const m = new GameModel();
  const { data, context } = unitPreview(kind, level)!;
  expect(m.openReplay(data, null, context)).toBe(true);
  const at = (seconds: number) => {
    for (let tick = 0; tick < 600 && !m.replay!.complete && m.replay!.time + 1e-8 < seconds; tick++)
      m.step(0.05);
    return m.battle!;
  };
  return { at, m };
}

it('waits for the Queen to rise and returns the recalled Electro Dragon at the second marker', () => {
  for (let level = 1; level <= maxSpellLevelFor('revive'); level++) {
    const { at } = watch('revive', level);
    expect(at(9).units[0].hp, 'fallen ' + level).toBeLessThanOrEqual(0);
    expect(at(10).units[0].hp, 'revived ' + level).toBeGreaterThan(0);
  }
  for (let level = 1; level <= maxSpellLevelFor('recall'); level++) {
    const { at } = watch('recall', level);
    const hp = at(3).recalledHp?.electrodragon?.[0];
    expect(hp).toBeGreaterThan(0);
    expect(at(4).units[0]).toMatchObject({ kind: 'electrodragon', x: 21, y: 24, hp });
  }
});
it('releases defenders exactly on the Poison markers and restarts without duplicates', () => {
  const { m, at } = watch('poison');
  expect(at(0.95).defenders ?? []).toHaveLength(0);
  expect(at(1).defenders).toHaveLength(1);
  expect(at(1.9).defenders).toHaveLength(4);
  expect(at(2.1).defenders).toHaveLength(5);
  expect(m.restartReplay()).toBe(true);
  expect(at(2.1).defenders).toHaveLength(5);
});

it('keeps the same timed waves and duration across a seek, finish and restart', () => {
  const { m, at } = watch('swordsman');
  const data = m.replayRecording()!;
  const times = data.actions
    .filter((a) => a.type === 'troop')
    .map((a) => Math.round(data.steps.slice(0, a.step).reduce((v, t) => v + t, 0) * 1000));
  expect(times).toEqual([100, 4000, 4050, 4100, 4150, 4200, 4250, 4300, 4350, 4400, 4450]);
  const first = at(4.5).units.map((u) => [u.x, u.y, u.hp]);
  at(30);
  const duration = m.replay!.duration;
  expect(m.replay!.complete).toBe(true);
  expect(validateReplay(m.replayRecording())).toBe(true);
  expect(m.seekReplay(4.5)).toBe(true);
  for (let i = 0; i < 90 && m.replay!.seeking; i++) m.step(0.05);
  expect(m.battle!.units.map((u) => [u.x, u.y, u.hp])).toEqual(first);
  expect(m.restartReplay()).toBe(true);
  at(30);
  expect(m.replay!.duration).toBeCloseTo(duration);
  expect(m.replay!.complete).toBe(true);
});

it('keeps siege passengers out of deployable stock and places the Unicorn beside its King', () => {
  for (const carrier of [
    'battleblimp',
    'stoneslammer',
    'siegebarracks',
    'wallwrecker',
    'battledrill',
    'loglauncher',
    'flameflinger',
  ] as const) {
    const { at } = watch(carrier);
    const b = at(0.1);
    const kind = carrier === 'battleblimp' || carrier === 'stoneslammer' ? 'dragon' : 'pekka';
    expect(b.siegeCargo?.troops, carrier).toEqual([{ kind, level: 1, count: 2 }]);
    expect(b.siegeCargo?.carrierId, carrier).toBe(b.units[0]?.id);
    expect(b.remaining[kind], carrier).toBe(0);
  }
  const { at } = watch('unicorn');
  const battle = at(0.1);
  const king = battle.nativeHeroes![0];
  expect(battle.units.find((u) => u.id === king.unitId)).toMatchObject({
    hero: 'king',
    x: 20,
    y: 15,
  });
  expect(battle.units.find((u) => u.id === king.petId)).toMatchObject({
    kind: 'unicorn',
    x: 20,
    y: 16,
  });
});
