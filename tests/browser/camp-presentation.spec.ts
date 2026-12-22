import { useDevelopedVillage } from './developed-village';
import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await useDevelopedVillage(page);
  await page.locator('#loading').waitFor({ state: 'detached' });
  await page.locator('[data-action="skip-tutorial"]').click();
});

test('camp occupants match army edits, including one Giant rather than five housing spaces', async ({
  page,
}) => {
  await page.locator('.train-add').click();
  await page.locator('[data-action="clear-army"]').click();
  await expect.poll(() => page.evaluate(() => window.__game.scene.ambientUnits.length)).toBe(0);
  await page.locator('[data-action="train:giant"]').click();
  await expect
    .poll(() =>
      page.evaluate(() => window.__game.scene.ambientUnits.map((im) => im.getData('kind'))),
    )
    .toEqual(['giant']);
  for (const kind of ['goblin', 'wallbreaker', 'balloon'])
    await page.locator(`[data-action="train:${kind}"]`).click();
  await expect
    .poll(() =>
      page.evaluate(() => window.__game.scene.ambientUnits.map((im) => im.getData('kind')).sort()),
    )
    .toEqual(['balloon', 'giant', 'goblin', 'wallbreaker']);
  await page.waitForFunction(() =>
    window.__game.scene.ambientUnits.every((im) => !im.getData('isFallback')),
  );
  const result = await page.evaluate(() => {
    const { model, scene } = window.__game;
    const balloon = scene.ambientUnits.find((im) => im.getData('kind') === 'balloon');
    return {
      armySize: model.armySize,
      individualCount: scene.ambientUnits.length,
      balloonDepth: balloon.depth,
      balloonTexture: balloon.texture.key,
      textures: scene.ambientUnits.map((im) => im.texture.key),
    };
  });
  expect(result.armySize).toBe(13);
  expect(result.individualCount).toBe(4);
  expect(result.balloonDepth).toBe(6500);
  expect(result.balloonTexture).toBe('camp-balloon-walk');
  expect(result.textures).toEqual(
    expect.arrayContaining(['camp-goblin-walk', 'camp-wallbreaker-walk']),
  );
  await page.locator('[data-action="clear-army"]').click();
  await expect
    .poll(() =>
      page.evaluate(() => ({
        count: window.__game.scene.ambientUnits.length,
        views: window.__game.scene.campViews.size,
      })),
    )
    .toEqual({ count: 0, views: 0 });
});

test('reduced motion freezes the current camp positions and battle transitions restore the roster', async ({
  page,
}) => {
  await page.evaluate(() => {
    const { model, scene } = window.__game;
    model.state.settings.reducedMotion = true;
    model.changed();
    scene.sync();
  });
  const read = () =>
    page.evaluate(() =>
      window.__game.scene.ambientUnits.map((im) => ({
        id: im.getData('campActor'),
        x: im.x,
        y: im.y,
        frame: im.frame.name,
        visible: im.visible,
      })),
    );
  await page.waitForFunction(() =>
    window.__game.scene.ambientUnits.every((im) => !im.getData('isFallback')),
  );
  const before = await read();
  expect(before.length).toBeGreaterThan(8);
  await page.waitForTimeout(500);
  expect(await read()).toEqual(before);
  await page.evaluate(() => {
    const { model, scene } = window.__game;
    model.startBattle(0, true);
    scene.sync();
  });
  expect((await read()).every((im) => !im.visible)).toBe(true);
  await page.evaluate(() => {
    const { model, scene } = window.__game;
    model.finishBattle();
    model.returnHome();
    scene.sync();
  });
  expect(await read()).toEqual(before);
});

test('all four completed camps host troops, moved camps reanchor, and construction stays empty', async ({
  page,
}) => {
  const result = await page.evaluate(async () => {
    const { makeBuilding } = await import('/src/game/model.ts');
    const { model, scene } = window.__game;
    model.state.settings.reducedMotion = true;
    const camps = [
      makeBuilding(8001, 'camp', 3, 3, 8),
      makeBuilding(8002, 'camp', 20, 3, 8),
      makeBuilding(8003, 'camp', 3, 20, 8),
      makeBuilding(8004, 'camp', 20, 20, 8),
    ];
    model.state.buildings = camps;
    model.state.army = {
      swordsman: 660,
      archer: 0,
      giant: 0,
      wizard: 0,
      balloon: 0,
      goblin: 0,
      wallbreaker: 0,
    };
    scene.sync();
    const count = scene.ambientUnits.length;
    const occupied = [...new Set(scene.ambientUnits.map((im) => im.getData('campId')))];
    model.state.army.swordsman = 4;
    scene.sync();
    const before = scene.ambientUnits[0].x;
    camps[0].x += 6;
    scene.sync();
    const after = scene.ambientUnits[0].x;
    camps[0].constructing = true;
    scene.sync();
    return {
      count,
      occupied,
      before,
      after,
      remaining: scene.ambientUnits.length,
      campIds: scene.ambientUnits.map((im) => im.getData('campId')),
      views: scene.campViews.size,
    };
  });
  expect(result.count).toBe(660);
  expect(result.occupied).toEqual([8001, 8002, 8003, 8004]);
  expect(result.after).not.toBe(result.before);
  expect(result.remaining).toBe(4);
  expect(result.views).toBe(4);
  expect(result.campIds).not.toContain(8001);
});

test('mixed camp occupants remain visible on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => {
    const { model, scene } = window.__game;
    model.state.settings.reducedMotion = true;
    model.state.army = {
      swordsman: 2,
      archer: 2,
      giant: 1,
      wizard: 1,
      balloon: 1,
      goblin: 2,
      wallbreaker: 1,
    };
    model.changed();
    scene.sync();
    const camp = model.state.buildings.find((b) => b.kind === 'camp');
    scene.cameras.main.setZoom(scene.baseZoom * 1.5);
    scene.cameras.main.centerOn(896 + (camp.x - camp.y) * 32, 112 + (camp.x + camp.y + 4) * 16);
  });
  await page.waitForFunction(() =>
    window.__game.scene.ambientUnits.every((im) => !im.getData('isFallback')),
  );
  await page.screenshot({ path: 'output/playtest/camp-roster-phone.png' });
  expect(
    await page.evaluate(() => window.__game.scene.ambientUnits.filter((im) => im.visible).length),
  ).toBe(10);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});

test('a Power Potion resizes the same Electro Dragon sheet and warms the matching battle tier', async ({ page }) => {
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  let graphs = 0;
  await page.route('**/troops-native/electrodragon/graph.json', async route => {
    graphs++;
    await gate;
    await route.continue();
  });
  await page.evaluate(async () => {
    const { model, scene } = window.__game;
    const { emptyArmy } = await import('/src/game/army.ts');
    model.state.army = { ...emptyArmy(), electrodragon: 1 };
    model.townhall.level = 12;
    model.state.troopLevels = { ...model.state.troopLevels, electrodragon: 1 };
    model.addMagicItem('power-potion');
    model.changed();
    scene.sync();
  });
  const width = () => page.evaluate(() => {
    const im = window.__game.scene.ambientUnits[0];
    return im?.texture.key === 'camp-electrodragon-walk' ? im.displayWidth : 0;
  });
  await expect.poll(width).toBeCloseTo(177.358 * 1.2);
  await expect.poll(() => graphs).toBe(1);
  const initial = await width();
  expect(await page.evaluate(() => window.__game.model.usePotion('power-potion'))).toBe(true);
  await expect.poll(width).toBeCloseTo(initial * 1.25);
  release();
  await page.waitForFunction(() =>
    window.__game.scene.troopNativePresentation.levelsReady.get('electrodragon')?.has(3));
  expect(graphs).toBe(1);
  const result = await page.evaluate(() => {
    const { model, scene } = window.__game;
    const home = scene.armyPrefetchSignature;
    model.startBattle(0, true);
    scene.sync();
    const level = model.battle.troopLevels.electrodragon;
    model.tick(model.state.boosts.army.end + 1);
    scene.sync();
    const raid = scene.armyPrefetchSignature;
    model.finishBattle();
    model.returnHome();
    scene.sync();
    return { home, raid, level, expired: scene.armyPrefetchSignature };
  });
  expect(result.level).toBe(3);
  expect(result.home).toContain('electrodragon:3');
  expect(result.raid).toContain('electrodragon:3');
  expect(result.expired).toContain('electrodragon:1');
  await expect.poll(width).toBeCloseTo(initial);
});

test('squad members and siege cargo keep their distinct art tiers', async ({ page }) => {
  const levels = await page.evaluate(async () => {
    const { model, scene } = window.__game;
    const { emptyArmy } = await import('/src/game/army.ts');
    model.state.army = { ...emptyArmy(), barchersquad: 1 };
    model.state.troopLevels = { ...model.state.troopLevels, archer: 3 };
    model.changed();
    model.startBattle(0, true);
    model.battle.siegeCargo = { troops: [{ kind: 'archer', level: 7, count: 1 }] };
    scene.sync();
    return scene.wantedTroopArtLevels().get('archer');
  });
  expect(levels).toEqual([3, 7]);
});

test('mixed deployment uses the APK animation scales at one camera zoom', async ({ page }, info) => {
  await page.setViewportSize({ width: 1024, height: 720 });
  await page.evaluate(async () => {
    const { model, scene } = window.__game;
    const { emptyArmy } = await import('/src/game/army.ts');
    const { iso } = await import('/src/game/scene.ts');
    scene.paused = true;
    model.state.army = { ...emptyArmy(), swordsman: 1, giant: 1, pekka: 1, electrodragon: 1 };
    model.state.troopLevels = { ...model.state.troopLevels, swordsman: 1, giant: 1, pekka: 5, electrodragon: 1 };
    model.changed();
    model.startBattle(0, true);
    scene.sync();
    const center = Array.from({length: 20}, (_, i) => 23 - i).find(n =>
      [-2.25, -0.75, 0.75, 2.25].every(d => !model.deployBlocked(n + d, n - d)));
    if (!center) throw Error('No open deployment line');
    const p = iso(center, center);
    scene.cameras.main.setZoom(2).centerOn(p.x, p.y - 45);
    for (const [i, kind] of ['swordsman', 'giant', 'pekka', 'electrodragon'].entries()) {
      model.activeTroop = kind;
      const offset = (i - 1.5) * 1.5;
      if (!model.deploy(center + offset, center - offset)) throw Error('Deployment failed for ' + kind);
    }
    scene.sync();
  });
  await page.waitForFunction(() => {
    const { model, scene } = window.__game;
    scene.drawOverlay(0);
    return model.battle.units.every(u => scene.troopNativePresentation.drewUnit(u.id));
  }, undefined, { timeout: 12000 });
  const scales = await page.evaluate(() => {
    const { model, scene } = window.__game;
    return model.battle.units.map(u => scene.troopNativePresentation.views.get(u.id).sample.scale);
  });
  expect(scales).toEqual([1.2, 1.2, 1.2 * 1.2, 1.2 * 0.8]);
  await page.screenshot({ path: info.outputPath('mixed-deployment.png') });
});
