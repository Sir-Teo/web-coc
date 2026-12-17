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
