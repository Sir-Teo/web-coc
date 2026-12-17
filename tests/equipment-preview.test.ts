import { expect, it, vi } from 'vitest';
import { GameModel } from '../src/game/model';
import { ITEM_BY_SLUG, itemHero, itemMaxLevel, itemName } from '../src/game/native-hero-data';
import { equipmentPreview } from '../src/game/unit-preview';
import { validateReplay } from '../src/game/replay';
import source from '../reference/hud/equipment-previews-19.json';

it('uses the level-linked equipment scene and ordered activation times for every item', () => {
  expect(equipmentPreview('unknown', 1)).toBeNull();
  expect(Object.keys(source.levels).sort()).toEqual([...ITEM_BY_SLUG.values()].sort());
  const scenes = new Set<string>();
  let levels = 0;
  for (const [slug, name] of ITEM_BY_SLUG) {
    const max = itemMaxLevel(slug);
    for (const invalid of [0, 1.5, max + 1]) expect(equipmentPreview(slug, invalid)).toBeNull();
    for (let level = 1; level <= max; level++) {
      const changes = source.levels[name as keyof typeof source.levels];
      const id = changes
        .filter(([start]) => Number(start) <= level)
        .at(-1)![1] as keyof typeof source.scenes;
      const scene = source.scenes[id];
      scenes.add(id);
      const demo = equipmentPreview(slug, level);
      expect(demo, slug).toBeTruthy();
      const { data, context } = demo!;
      expect(validateReplay(data), slug + ' ' + level).toBe(true);
      expect(context).toMatchObject({
        family: 'equipment',
        equipmentSlug: slug,
        title: itemName(slug),
        level,
        cameraScale: Number(scene.camera[0][0]) / 100,
      });
      expect(data.initial.buildings.map((b) => [b.x, b.y])).toEqual(
        scene.buildings.map(([, x, y]) => [x, y]),
      );
      expect(data.initial.heroes?.find((h) => h.kind === itemHero(slug))?.items).toEqual([
        { slug, level },
      ]);
      const actions = data.actions.filter((a) => a.type === 'ability');
      expect(
        actions.map((a) =>
          Math.round(data.steps.slice(0, a.step).reduce((acc, t) => acc + t, 0) * 1000),
        ),
      ).toEqual(scene.actors.filter((row) => Number(row[7]) > 0).map((row) => row[7]));
      levels++;
    }
  }
  expect(scenes.size).toBe(51);
  expect(levels).toBe(1005);
});

it('runs every equipment scenario with no village spend', () => {
  const viewer = new GameModel();
  const before = structuredClone(viewer.state);
  const failures: string[] = [];
  const deploy = vi.spyOn(GameModel.prototype, 'deployNativeHero');
  const ability = vi.spyOn(GameModel.prototype, 'activateNativeHeroAbility');
  const troop = vi.spyOn(GameModel.prototype, 'deploy');
  try {
    for (const slug of ITEM_BY_SLUG.keys()) {
      for (let level = 1; level <= itemMaxLevel(slug); level++) {
        const { data, context } = equipmentPreview(slug, level)!;
        if (!viewer.openReplay(data, null, context)) {
          failures.push(slug + level + ' could not open');
          continue;
        }
        for (let n = 0; n < 600 && !viewer.replay!.complete; n++) viewer.step(0.1);
        const stat = [deploy, ability, troop]
          .map((spy, i) => {
            const calls = spy.mock.results.filter((_, j) => i !== 1 || !spy.mock.calls[j][1]);
            const expected = data.actions.filter(
              (a) => a.type === ['hero', 'ability', 'troop'][i],
            ).length;
            const successes = calls.filter((c) => c.value === true).length;
            spy.mockClear();
            return successes === expected
              ? ''
              : ['hero', 'ability', 'troop'][i] + ' ' + successes + '/' + expected;
          })
          .filter(Boolean);
        if (!viewer.replay!.complete || stat.length)
          failures.push(slug + ' ' + level + ' ' + stat.join(' '));
        viewer.returnHome();
      }
    }
  } finally {
    vi.restoreAllMocks();
  }
  expect(viewer.state).toEqual(before);
  expect(failures).toEqual([]);
}, 60000);

it.each([
  [1, 3490, 4990],
  [13, 3570, 5070],
  [19, 3240, 4740],
])('redeploys the recalled Prince at the second level %i marker', (level, ability, redeploy) => {
  const { data, context } = equipmentPreview('cosmic-portal', level)!;
  const viewer = new GameModel();
  expect(viewer.openReplay(data, null, context)).toBe(true);
  const princeAt = (ms: number) => {
    expect(viewer.seekReplay(ms / 1000)).toBe(true);
    for (let i = 0; i < 100 && viewer.replay!.seeking; i++) viewer.step(0.05);
    expect(viewer.replay!.seeking).toBe(false);
    const princes = viewer.battle!.nativeHeroes!.filter((h) => h.kind === 'prince');
    expect(princes).toHaveLength(1);
    return princes[0];
  };
  const original = princeAt(ability - 1).unitId;
  expect(original).not.toBeNull();
  expect(princeAt(ability).abilityUsed).toBe(true);
  const recalled = princeAt(redeploy - 1);
  expect(recalled.unitId).toBeNull();
  const hp = recalled.recalledHp;
  expect(hp).toBeGreaterThan(0);
  const restored = princeAt(redeploy);
  expect(restored.unitId).not.toBe(original);
  expect(restored.items).toEqual([{ slug: 'cosmic-portal', level }]);
  expect(restored.abilityUsed).toBe(true);
  expect(viewer.battle!.units.find((u) => u.id === restored.unitId)).toMatchObject({
    x: 18,
    y: 24,
    hp,
  });
  expect(princeAt(redeploy - 1).recalledHp).toBe(hp);
});

it.each([1, 6, 7, 33])(
  'plays two inputs on one King and restores the defending wave at level %i',
  (level) => {
    const { data, context } = equipmentPreview('blizzard-axe', level)!;
    const guards = [
      ['giant', 31, 31],
      ['giant', 32, 31],
    ];
    if (level >= 7) guards.push(['wizard', 30, 31], ['valkyrie', 29, 29]);
    expect(context.guards?.map((g) => [g.kind, g.x, g.y])).toEqual(guards);
    expect(data.actions.filter((a) => a.type === 'hero')).toEqual([
      { type: 'hero', hero: 'king', step: 2, x: 22, y: 17 },
    ]);
    const viewer = new GameModel();
    expect(viewer.openReplay(data, null, context)).toBe(true);
    const at = (ms: number) => {
      expect(viewer.seekReplay(ms / 1000)).toBe(true);
      for (let i = 0; i < 100 && viewer.replay!.seeking; i++) viewer.step(0.05);
      expect(viewer.replay!.seeking).toBe(false);
      return viewer.battle!;
    };
    const start = at(100);
    expect(start.defenders?.map((d) => [d.kind, d.x, d.y])).toEqual(guards);
    expect(start.defenders?.every((d) => d.spawnedAt === 0.1)).toBe(true);
    const id = start.nativeHeroes![0].unitId;
    expect(at(2999).nativeHeroes![0].abilityUsed).toBeFalsy();
    expect(at(3000).nativeHeroes![0].repeat?.remaining).toBe(2);
    expect(at(6000).units.filter((u) => u.kind === 'wizard')).toHaveLength(level < 7 ? 4 : 0);
    expect(at(12999).nativeHeroes![0].repeat?.remaining).toBe(2);
    const end = at(13000);
    expect(end.nativeHeroes![0]).toMatchObject({ unitId: id, repeat: { remaining: 1 } });
    const wave = structuredClone(end.defenders);
    expect(at(3000).nativeHeroes![0].repeat?.remaining).toBe(2);
    expect(at(13000).defenders).toEqual(wave);
    expect(at(100).defenders?.map((d) => [d.kind, d.x, d.y])).toEqual(guards);
  },
);
