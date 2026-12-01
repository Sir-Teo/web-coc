import { test, expect } from '@playwright/test';

test('Payback aims at the deployed Wizard, draws the shot and leaves the tutorial rubble', async ({ page }) => {
  await page.setViewportSize({ width: 1126, height: 520 });
  await page.goto('/?lazyart');
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await page.locator('[data-action="skip-tutorial"]').click();
  await page.evaluate(() => {
    const { model, scene } = window.__game;
    scene.paused = true;
    model.state.army.wizard = 1;
    model.startCampaign(0);
    scene.sync();
  });
  await page.waitForFunction(() => {
    const { model, scene } = window.__game;
    const cannon = model.battle!.buildings.find(b => b.npc === 'tutorial-cannon')!;
    scene.drawOverlay(0);
    return scene.cannonPresentation.towers.has(cannon.id) && scene.textures.exists('tutorial-cannon-rubble');
  });
  const report = await page.evaluate(() => {
    const { model, scene } = window.__game, battle = model.battle!;
    const cannon = battle.buildings.find(b => b.npc === 'tutorial-cannon')!;
    const pose = () => scene.cannonPresentation.towers.get(cannon.id)?.objects
      .find(o => o.visible && o.alpha > 0)?.getData('nativeCannon');
    const idle = pose();
    model.activeTroop = 'wizard';
    if (!model.deploy(24.5, 28.05)) throw new Error('Wizard deployment failed');
    model.step(0.05);
    scene.sync();
    scene.drawOverlay(0);
    const shot = scene.cannonPresentation.projectiles.get(cannon.id + ':1');
    const aimed = pose(), projectile = shot?.objects.find(o => o.visible)?.getData('nativeCannonProjectile');
    while (cannon.hp > 0 && battle.elapsed < 20) model.step(0.05);
    scene.sync();
    scene.drawOverlay(0);
    const rubble = scene.sprites.get(cannon.id)!;
    return { idle, aimed, projectile, bodyLeft: scene.cannonPresentation.towers.has(cannon.id),
      rubble: { texture: rubble.texture.key, frame: rubble.frame.name, visible: rubble.visible, alpha: rubble.alpha } };
  });
  expect(report.idle.turret).toBe(150);
  expect(report.aimed.turret).toBe(95);
  expect(report.projectile).toMatchObject({ level: 1, export: 'basic_turret_ammo' });
  expect(report.bodyLeft).toBe(false);
  expect(report.rubble).toEqual({ texture: 'tutorial-cannon-rubble', frame: 1, visible: true, alpha: 1 });
});

test('Payback keeps the matched idle pose while the Cannon mesh is unavailable', async ({ page }) => {
  const pages = /\/assets\/native-pages\/[^/]+\/graph-\d+\.(?:png|webp)$/;
  await page.route(pages, route => route.abort());
  await page.goto('/?lazyart');
  await page.locator('[data-action="skip-tutorial"]').click();
  await page.evaluate(() => {
    window.__game.model.startCampaign(0);
    window.__game.scene.sync();
  });
  const shown = () => page.evaluate(() => {
    const { model, scene } = window.__game;
    const id = model.battle!.buildings.find(b => b.npc === 'tutorial-cannon')!.id;
    const im = scene.sprites.get(id)!;
    return { texture: im.texture.key, alpha: im.alpha, mesh: scene.cannonPresentation.towers.has(id) };
  });
  await expect.poll(shown).toEqual({ texture: 'tutorial-cannon-idle', alpha: 1, mesh: false });
  await page.unroute(pages);
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await expect.poll(shown, { timeout: 30000 })
    .toEqual({ texture: 'tutorial-cannon-idle', alpha: 0, mesh: true });
});

test('every original Cannon level retains its bounds, preview, scaffolds and rubble in the live scene', async ({
  page,
  browserName,
}) => {
  await page.goto('/');
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await page.locator('[data-action="skip-tutorial"]').click();
  const report = await page.evaluate(async () => {
    const { cannonVillage } = await import('/tests/fixtures/cannon-battle.ts');
    const { makeBuilding } = await import('/src/game/model.ts');
    const { cannonBounds } = await import('/src/game/cannon-poses.ts');
    const { preloadCannons } = await import('/src/game/cannon-scene.ts');
    const { CANNON_ART, cannonTexture } = await import('/src/game/cannon-art.ts');
    const { iso } = await import('/src/game/scene.ts');
    const { model: m, scene } = window.__game;
    scene.paused = true;
    scene.tweens.pauseAll();
    m.state = cannonVillage();
    scene.sync();
    // This gallery swaps through every level synchronously. Load its previews and
    // mesh pages before checking states so it does not sample a loading fallback.
    preloadCannons(scene, Array.from({ length: 21 }, (_, index) => index + 1));
    await new Promise<void>((resolve) => {
      scene.load.once('complete', resolve);
      scene.load.start();
    });
    scene.drawOverlay();
    const baseline = scene.game.renderer.listenerCount('losewebgl'),
      cases = [];
    for (let level = 1; level <= 21; level++) {
      const tower = (m.state.buildings[5] = makeBuilding(6, 'cannon', 18, 18, level));
      scene.sync();
      scene.drawOverlay();
      const im = scene.sprites.get(6),
        bounds = cannonBounds(level);
      const picked = scene.pickBuilding(im.x + (bounds[0] + bounds[2]) / 2, im.y + bounds[1] + 10, {
        x: 19,
        y: 19,
      });
      m.move(6);
      scene.sync();
      const ghost = scene.ghost;
      const preview = {
        texture: ghost.texture.key,
        width: ghost.displayWidth,
        height: ghost.displayHeight,
        originX: ghost.originX,
        originY: ghost.originY,
      };
      m.cancel();
      scene.sync();
      const states = [];
      for (const state of ['setup', 'constructing', 'upgrading', 'ruin']) {
        delete tower.constructing;
        delete tower.upgradeStart;
        delete tower.upgradeEnd;
        tower.hp = state === 'ruin' ? 0 : tower.maxHp;
        if (state === 'constructing') tower.constructing = true;
        if (state === 'upgrading') {
          tower.upgradeStart = m.clock;
          tower.upgradeEnd = m.clock + 10000;
        }
        scene.sync();
        scene.drawOverlay();
        const view = scene.cannonPresentation.towers.get(6),
          sprite = scene.sprites.get(6);
        states.push({
          state,
          alpha: sprite.alpha,
          crop: sprite.isCropped,
          native: view.objects.map((o) => o.getData('nativeCannon')),
          ruin: !!sprite.getData('nativeCannonRuin'),
        });
      }
      cases.push({
        level,
        picked: picked?.id,
        preview,
        expectedTexture: cannonTexture(level),
        states,
      });
    }
    // Deliberate art-state gallery, separate from home upgrade eligibility.
    m.state.buildings = [1, 7, 15, 21].map((level, i) => {
      const b = makeBuilding(20 + i, 'cannon', 12 + i * 4, 12, level);
      if (i === 1) b.constructing = true;
      if (i === 2) {
        b.upgradeStart = m.clock;
        b.upgradeEnd = m.clock + 10000;
      }
      if (i === 3) b.hp = 0;
      return b;
    });
    m.selected = null;
    scene.sync();
    scene.drawOverlay();
    scene.setZoom(1.5);
    const p = iso(19.5, 13.5);
    scene.cameras.main.centerOn(p.x, p.y - 40);
    return { cases, art: CANNON_ART, baseline, glError: scene.game.renderer.gl.getError() };
  });
  for (const row of report.cases) {
    expect(row.picked).toBe(6);
    expect(row.preview).toEqual({
      texture: row.expectedTexture,
      width: report.art.width,
      height: report.art.height,
      originX: report.art.originX,
      originY: report.art.originY,
    });
    for (const state of row.states) {
      expect(state.alpha).toBe(0);
      expect(state.crop).toBe(false);
      expect(state.native.length).toBeGreaterThan(0);
      expect(
        state.native.every((v) => v.id === 6 && v.level === row.level && v.state === state.state),
      ).toBe(true);
      expect(state.ruin).toBe(state.state === 'ruin');
    }
  }
  expect(report.glError).toBe(0);
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );
  await page.screenshot({
    path: `output/playtest/cannon-home-states-${browserName}.png`,
    animations: 'disabled',
  });
});
