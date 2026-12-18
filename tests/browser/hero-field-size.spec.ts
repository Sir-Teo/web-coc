import { expect, test } from '@playwright/test';
import { openVillage } from './open-village';
import source from '../../reference/heroes/field-size-19.json' with { type: 'json' };
import art from '../../reference/heroes/field-registration-19.json' with { type: 'json' };
import { TROOP_CLIP_SCALE } from '../../src/game/troop-art';

test.use({ viewport: { width: 1200, height: 760 }, reducedMotion: 'reduce' });

for (const heroes of [
  ['king', 'queen', 'warden', 'champion'],
  ['prince', 'duke'],
] as const) {
  test(`field height follows projected idle models for ${heroes.join(', ')}`, async ({
    page,
  }, info) => {
    await openVillage(page);
    let release!: () => void;
    const gate = new Promise<void>((resolve) => (release = resolve));
    await page.route('**/assets/characters/**/atlas.json', async (route) => {
      await gate;
      await route.continue();
    });
    await page.evaluate(async (lineup) => {
      const { makeBuilding } = await import('/src/game/model.ts');
      const { emptyArmy, emptySpells } = await import('/src/game/army.ts');
      const { iso } = await import('/src/game/scene.ts');
      const { scene, model: m } = window.__game;
      scene.paused = true;
      m.state.obstacles = [];
      m.state.buildings = [
        makeBuilding(1, 'townhall', 26, 26, 18),
        makeBuilding(2, 'herohall', 30, 20, 12),
      ];
      m.state.nextId = 100;
      m.tick(m.clock);
      m.state.heroLineup = [...lineup];
      m.state.army = { ...emptyArmy(), swordsman: 1, giant: 1 };
      m.state.spells = emptySpells();
      m.startBattle(0, true);
      for (const kind of ['swordsman', 'giant'] as const) {
        m.activeTroop = kind;
        if (!m.deploy(10, 10)) throw Error('Missing comparison troop');
      }
      for (const kind of lineup)
        if (!m.deployNativeHero(kind, 10, 10)) throw Error('Missing ' + kind);
      const units = m.battle.units;
      units.forEach((unit, i) => {
        const offset = (i - (units.length - 1) / 2) * 1.4;
        unit.x = 14 + offset;
        unit.y = 14 - offset;
      });
      m.changed();
      scene.sync();
      const p = iso(14, 14);
      scene.cameras.main.setZoom(2).centerOn(p.x, p.y - 60);
    }, heroes);
    await page.waitForFunction(() => {
      const { model, scene } = window.__game;
      scene.drawOverlay(0);
      return model.battle.units.every((u) => {
        if (!u.hero) return scene.troopNativePresentation.drewUnit(u.id);
        const sprite = scene.unitSprites.get(u.id);
        return (
          sprite?.visible &&
          sprite.texture.key === 'hero-fallback-' + u.hero &&
          scene.attackerBars.get(u.id)?.group.visible
        );
      });
    });
    const portraits = await page.evaluate(() => {
      const { model, scene } = window.__game;
      return model.battle.units
        .filter((u) => u.hero)
        .map((u) => {
          const sprite = scene.unitSprites.get(u.id);
          return {
            kind: u.hero,
            scaleX: sprite.scaleX,
            scaleY: sprite.scaleY,
            height: sprite.displayHeight,
            rise: sprite.y - scene.attackerBars.get(u.id).group.y,
          };
        });
    });
    await page.screenshot({ path: info.outputPath('portraits.png') });
    release();
    for (const portrait of portraits) {
      const hero = portrait.kind as keyof typeof art;
      expect(portrait.scaleX).toBeCloseTo(portrait.scaleY, 6);
      expect(portrait.height).toBeCloseTo(art[hero].portrait.height, 5);
      expect(portrait.rise).toBeCloseTo(art[hero].scale * art[hero].rise + 4, 3);
    }
    await page.waitForFunction(() => {
      const { model, scene } = window.__game;
      scene.drawOverlay(0);
      return (
        !scene.battleArtPending() &&
        model.battle.units.every((u) =>
          u.hero
            ? scene.heroNativePresentation.drewUnit(u.id) &&
              scene.attackerBars.get(u.id)?.group.visible
            : scene.troopNativePresentation.drewUnit(u.id),
        )
      );
    });
    const views = await page.evaluate(() => {
      const { model, scene, hud } = window.__game;
      hud.render();
      return model.battle.units
        .filter((u) => u.hero)
        .map((u) => {
          const sprite = scene.heroNativePresentation.sprites.get(u.id);
          const bar = scene.attackerBars.get(u.id);
          return {
            kind: u.hero,
            scale: sprite.scaleY,
            widthScale: sprite.scaleX,
            rise: sprite.y - bar.group.y,
            center: bar.group.x - sprite.x,
          };
        });
    });
    expect(views).toHaveLength(heroes.length);
    for (const view of views) {
      const hero = view.kind as keyof typeof art;
      expect(view.scale).toBe(view.widthScale);
      expect(view.center).toBeCloseTo(0, 3);
      expect(view.scale * art[hero].median).toBeCloseTo(
        source.heroes[hero].height * TROOP_CLIP_SCALE,
        3,
      );
      expect(view.rise).toBeCloseTo(view.scale * art[hero].rise + 4, 3);
    }
    await page.screenshot({ path: info.outputPath('lineup.png') });
    await page.evaluate(() => {
      const { model, scene } = window.__game;
      model.returnHome();
      scene.sync();
    });
    await expect.poll(() => page.evaluate(() => window.__game.scene.attackerBars.size)).toBe(0);
  });
}

test('defending Queen keeps her ground point and health badge as the atlas loads', async ({
  page,
}) => {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => (release = resolve));
  await page.route('**/hero-redesign-v1/queen/atlas.json', async (route) => {
    await gate;
    await route.continue();
  });
  await openVillage(page);
  const id = await page.evaluate(async () => {
    const { defendingHeroAnimationRecording } =
      await import('/tests/fixtures/defending-hero-animation.ts');
    const { makeReplayFile, parseReplayFile } = await import('/src/game/replay-file.ts');
    const { iso } = await import('/src/game/scene.ts');
    const { model, scene } = window.__game;
    scene.paused = true;
    const recording = defendingHeroAnimationRecording('queen');
    if (!model.openReplay(parseReplayFile(JSON.stringify(makeReplayFile(recording.data)))))
      throw Error('Defender replay rejected');
    scene.sync();
    const point = iso(7.5, 5);
    scene.cameras.main.setZoom(2).centerOn(point.x, point.y - 30);
    return recording.defenderId;
  });
  await page.waitForFunction((id) => {
    const { scene } = window.__game;
    scene.drawOverlay(0);
    return scene.defenderSprites.get(id)?.visible && scene.defenderBars.get(id)?.group.visible;
  }, id);
  const before = await page.evaluate((id) => {
    const { scene } = window.__game;
    const sprite = scene.defenderSprites.get(id);
    return {
      x: sprite.x,
      y: sprite.y,
      badge: scene.defenderBars.get(id).group.y,
      width: sprite.displayWidth,
      height: sprite.displayHeight,
      aspect: sprite.width / sprite.height,
    };
  }, id);
  release();
  expect(before.width / before.height).toBeCloseTo(before.aspect, 6);
  expect(before.height).toBeCloseTo(art.queen.portrait.height, 6);
  await page.waitForFunction((id) => {
    const { scene } = window.__game;
    scene.drawOverlay(0);
    return scene.heroNativePresentation.sprites.get(id)?.visible;
  }, id);
  const after = await page.evaluate((id) => {
    const { scene } = window.__game;
    const sprite = scene.heroNativePresentation.sprites.get(id);
    return {
      x: sprite.x,
      y: sprite.y,
      badge: scene.defenderBars.get(id).group.y,
      portrait: scene.defenderSprites.get(id)?.visible,
    };
  }, id);
  expect(after.portrait).toBeFalsy();
  expect(after.x).toBeCloseTo(before.x, 5);
  expect(after.y).toBeCloseTo(before.y, 5);
  expect(after.badge).toBeCloseTo(before.badge, 5);
});
