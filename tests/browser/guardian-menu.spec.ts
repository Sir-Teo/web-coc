import { expect, test, type Page } from '@playwright/test';
import { openVillage } from './open-village';

test.use({ hasTouch: true, reducedMotion: 'reduce', viewport: { width: 844, height: 390 } });

async function openGuardians(page: Page, funded = true) {
  await openVillage(page, 'tap');
  await page.evaluate(async (funded) => {
    const { makeBuilding } = await import('/src/game/model.ts');
    const { model: m, scene, game, hud } = window.__game;
    scene.paused = true;
    game.loop.sleep();
    const hall = m.townhall!;
    hall.level = 18;
    hall.guardian = 'longshot';
    hall.guardianLevel = 3;
    hall.guardianRoster = { longshot: 3, smasher: 1, logger: 5 };
    m.selected = hall.id;
    for (let i = 0; i < m.maxCount('elixirstorage'); i++)
      m.state.buildings.push(
        makeBuilding(m.state.nextId++, 'elixirstorage', i * 4, 10, m.maxLevel('elixirstorage')),
      );
    m.state.elixir = funded ? 26_000_000 : 12_999_000;
    m.state.gems = 100_000;
    hud.render();
  }, funded);
  await page.locator('.building-menu [data-action="guardians"]').tap();
}

test('Town Hall compares three Guardians and shows the package guide in both orientations', async ({
  page,
}, info) => {
  await openGuardians(page);
  const menu = page.locator('[data-panel=guardians]');
  const help = menu.locator('[data-action=guardian-guide]');
  const guide = page.locator('[data-panel=guardian-guide]');
  await expect(menu.locator('article')).toHaveCount(3);
  await expect(menu.locator('.guardian-line')).toContainText('Longshot');
  await expect(menu.locator('.guardian-picture b')).toHaveText(['3', '1', '5']);
  for (const [width, height] of [
    [844, 390],
    [390, 844],
    [320, 480],
    [568, 320],
    [1440, 960],
  ]) {
    await page.setViewportSize({ width, height });
    for (const panel of [menu, guide]) {
      if (panel === guide) await help.tap();
      await panel
        .locator('img')
        .evaluateAll(async (imgs) =>
          Promise.all(imgs.map((i) => (i as HTMLImageElement).decode())),
        );
      await expect(panel.locator('[data-action=close]')).toBeInViewport({ ratio: 1 });
      const overflow = await panel
        .locator('article,.modal-body button,p,.modal-body,.guardian-cards')
        .evaluateAll((els) =>
          els.filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.className),
        );
      expect.soft(overflow, String(width)).toEqual([]);
      await page.screenshot({
        path: info.outputPath(`${panel === menu ? 'menu' : 'guide'}-${width}.png`),
      });
    }
    await expect(guide.locator('article strong')).toHaveCount(3);
    await guide.locator('[data-action=guardian-continue]').tap();
    await expect(help).toBeFocused();
  }
  await menu.locator('[data-action="roster-info:logger"]').tap();
  await expect(page.locator('.guardian-payment')).toHaveCount(0);
  await page.locator('[data-action=panel-back]').tap();
  await expect(menu.locator('[data-action="roster-info:logger"]')).toBeFocused();
  await menu.locator('[data-action="guardian-details:smasher"]').tap();
  await expect(page.locator('.guardian-payment')).toHaveAccessibleName(/13,000,000 Elixir in 5d/);
  await page.screenshot({ path: info.outputPath('upgrade.png') });
  await page.locator('.guardian-payment').tap();
  await expect(menu.locator('[data-defender=smasher]')).toHaveAttribute(
    'data-guard-state',
    'training',
  );
  await expect(menu.locator('[data-guardian-end]')).toHaveText('5d');
  await expect(menu.locator('[data-action="guardian-select:smasher"]')).toBeDisabled();
  await expect(menu.locator('.guardian-line')).toContainText('Longshot');
  await menu.locator('[data-action="guardian-select:logger"]').tap();
  await expect(menu.locator('.guardian-line')).toContainText('Logger');
  await menu.locator('[data-action=close]').tap();
  await expect(page.locator('.building-menu .context-job-label')).toContainText('Smasher');
  expect(await page.evaluate(() => window.__game.model.state.elixir)).toBe(13_000_000);
});

test('missing Elixir returns to the same Guardian and charges only on confirmation', async ({
  page,
}) => {
  await openGuardians(page, false);
  await page.locator('[data-action="guardian-details:smasher"]').tap();
  const pay = page.locator('.guardian-payment');
  await pay.tap();
  const offer = page.locator('[data-panel=shortfall]');
  await expect(offer).toContainText('Smasher');
  await offer.getByRole('button', { name: 'Cancel' }).tap();
  await expect(pay).toBeFocused();
  expect(await page.evaluate(() => window.__game.model.state.gems)).toBe(100_000);
  await pay.tap();
  await offer.locator('[data-action=shortfall-buy]').tap();
  expect(await page.evaluate(() => window.__game.model.townhall)).toMatchObject({
    guardian: 'longshot',
    guardianTraining: 'smasher',
  });
  await expect(page.locator('[data-action="guardian-select:smasher"]')).toBeDisabled();
  await page.locator('[data-action=panel-back]').tap();
  await expect(page.locator('[data-guardian-end]')).toBeVisible();
});

test('battle previews return to the exact Guardian with the village and its roster intact', async ({
  page,
}, info) => {
  await openGuardians(page);
  await page.locator('[data-action="roster-info:logger"]').tap();
  const launch = page.getByRole('button', { name: 'Watch Logger defend' });
  await expect(launch).toBeVisible();
  await page.evaluate(() => document.fonts.ready.then(() => true));
  await page.waitForFunction(() =>
    performance.getEntriesByType('resource').some((r) => r.name.endsWith('replay-play.png')),
  );
  await page.screenshot({ path: info.outputPath('logger.png') });
  // Collectors continue producing while the viewer is open. Account for that
  // elapsed home time separately from the replay's accelerated clock.
  const snapshot = () =>
    page.evaluate(() => {
      const { lastTick, saveRevision, buildings, ...state } = window.__game.model.state;
      return {
        state,
        saveRevision,
        buildings: buildings.map(({ stored, ...building }) => building),
        lastTick,
        stored: buildings.map((b) => b.stored),
      };
    });
  const before = await snapshot();
  await launch.tap();
  await expect(page.locator('.battle-enemy')).toContainText('Logger · Level 5');
  await page.evaluate(() => {
    const { model: m, scene, game } = window.__game;
    scene.paused = false;
    game.loop.wake();
    m.setReplaySpeed(2);
  });
  await page.waitForFunction(() => (window.__game.model.replay?.time ?? 0) > 2);
  await page.locator('[data-action="replay-pause"]').tap();
  for (const [width, height] of [
    [844, 390],
    [390, 844],
    [568, 320],
  ]) {
    await page.setViewportSize({ width, height });
    await page.waitForFunction(
      (width) => Math.abs(window.__game.scene.scale.canvasBounds.width - width) < 2,
      width,
    );
    await expect
      .poll(() =>
        page.evaluate(async () => {
          const { scene, model } = window.__game;
          const { iso } = await import('/src/game/scene.ts');
          const c = scene.cameras.main;
          const bar = document.querySelector('.replay-controls')!.getBoundingClientRect();
          const hall = model.battle!.buildings.find((b) => b.kind === 'townhall')!;
          const defender = model.battle!.defenders?.find((d) => d.kind === 'guardian');
          if (!defender) return false;
          const actor = scene.heroNativePresentation.sprites.get(defender.id);
          if (!actor?.visible || !actor.texture.key.startsWith('baked:guardians-native/logger/'))
            return false;
          const points = [
            iso(defender.x, defender.y),
            iso(hall.x + 2, hall.y + 2),
            ...model.battle!.units.map((u) => iso(u.x, u.y)),
          ];
          return points.every((p) => {
            const x = ((p.x - c.worldView.left) * c.zoomX) / scene.scale.displayScale.x;
            const y = ((p.y - c.worldView.top) * c.zoomY) / scene.scale.displayScale.y;
            return x > 10 && x < innerWidth - 10 && y > 35 && y < bar.top;
          });
        }),
      )
      .toBe(true);
    await page.screenshot({ path: info.outputPath(`logger-fight-${width}.png`) });
  }
  await page.locator('[data-action="replay-restart"]').tap();
  await expect(page.locator('.battle-enemy')).toContainText('Logger · Level 5');
  await page.getByRole('button', { name: 'Back to details' }).tap();
  await expect(launch).toBeFocused();
  await page.locator('[data-action=panel-back]').tap();
  await expect(page.locator('[data-action="roster-info:logger"]')).toBeFocused();
  const after = await snapshot();
  expect(after.state).toEqual(before.state);
  expect(after.buildings).toEqual(before.buildings);
  expect(after.saveRevision ?? 0).toBeGreaterThanOrEqual(before.saveRevision ?? 0);
  expect(after.lastTick).toBeGreaterThanOrEqual(before.lastTick);
  for (const [i, value] of before.stored.entries())
    if (value !== undefined) expect(after.stored[i]).toBeGreaterThanOrEqual(value);
});

test('Smasher level 6 needs the Shrine and the final upgrade changes the Rage radius', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openGuardians(page);
  const menu = page.locator('[data-panel=guardians]');
  const smasher = menu.locator('[data-action="guardian-details:smasher"]');
  await page.evaluate(() => {
    const { model, hud } = window.__game;
    model.townhall!.guardianRoster!.smasher = 5;
    hud.render();
  });
  await expect(smasher).toHaveText('Town Hall 19');
  await smasher.tap();
  await expect(page.locator('.guardian-payment')).toHaveCount(0);
  await expect(page.locator('[data-panel=roster-info]')).toContainText('Guardian Shrine');
  await page.locator('[data-action=panel-back]').tap();
  await menu.locator('[data-action=close]').tap();
  await page.evaluate(async () => {
    const { makeBuilding } = await import('/src/game/model.ts');
    const { moveGuardians } = await import('/src/game/native-guardians.ts');
    const { model: m, hud } = window.__game;
    const shrine = makeBuilding(m.state.nextId++, 'guardianshrine', 30, 24, 1);
    m.townhall!.level = 19;
    m.state.buildings.push(shrine);
    moveGuardians(m.townhall!, shrine);
    m.selected = shrine.id;
    m.state.elixir = 28_000_000;
    hud.render();
  });
  await page.locator('.building-menu [data-action="guardians"]').tap();
  await smasher.tap();
  const pay = page.locator('.guardian-payment');
  await expect(pay).toHaveAccessibleName(/level 6 for 24,000,000 Elixir in 12d/);
  await page.locator('[data-action=panel-back]').tap();
  await page.evaluate(() => {
    const { model, hud } = window.__game;
    model.guardianHome!.guardianRoster!.smasher = 9;
    hud.render();
  });
  await smasher.tap();
  await expect(pay).toHaveAccessibleName(/level 10 for 28,000,000 Elixir in 14d/);
  await page.screenshot({ path: info.outputPath('shrine-10.png') });
  await pay.tap();
  await expect(menu.locator('[data-guardian-end]')).toHaveText('14d');
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.tick(m.guardianHome!.upgradeEnd!);
    hud.render();
  });
  await expect(smasher).toHaveText('Max level');
  await smasher.tap();
  await expect(pay).toHaveCount(0);
  await expect(page.locator('[data-panel=roster-info]')).toContainText('6 tiles');
  await page.getByRole('button', { name: 'Watch Smasher defend' }).tap();
  await expect(page.locator('.battle-enemy')).toContainText('Smasher · Level 10');
});
