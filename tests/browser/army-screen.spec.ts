import { expect, test } from '@playwright/test';

test.use({ isMobile: true, hasTouch: true });

for (const [width, height] of [[568, 320], [844, 390], [390, 844]]) {
  test(`Army editing, recipes and attack at ${width} × ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/?lazyart');
    await expect(page.locator('#loading')).toBeHidden({ timeout: 45000 });
    await page.locator('[data-action="skip-tutorial"]').tap();
    await page.locator('.train-add').tap();
    const editor = page.getByRole('dialog', { name: 'Edit Army' });
    await expect(editor.locator('.army-tile').first()).toBeInViewport({ ratio: 1 });
    await editor.locator('[data-action="train:swordsman"]').tap();
    await editor.getByRole('button', { name: 'Back to Army overview' }).tap();
    const overview = page.getByRole('dialog', { name: 'Army', exact: true });
    const troops = overview.getByRole('button', { name: 'Edit Troops' });
    await expect(troops).toContainText('23/30');
    await expect(troops).toContainText('×13');
    await overview.getByRole('button', { name: 'Saved Recipes' }).tap();
    const saved = page.getByRole('dialog', { name: 'Saved Recipes' });
    await saved.getByRole('button', { name: 'Cookbook' }).tap();
    await page.getByRole('dialog', { name: 'Cookbook' }).getByRole('button', { name: 'Army', exact: true }).tap();
    await troops.tap();
    await editor.locator('.army-chip[data-action="remove-troop:swordsman"]').tap();
    await editor.getByRole('button', { name: 'Back to Army overview' }).tap();
    await expect(troops).toContainText('22/30');
    await overview.getByRole('button', { name: 'Attack!' }).tap();
    const campaign = page.getByRole('dialog', { name: 'Single Player' });
    await expect(campaign).toBeVisible();
    await campaign.locator('[data-action="attack:0"]').tap();
    await expect(page.locator('.battle-enemy h2')).toHaveText('Payback');
    const barbarian = page.locator('[data-action="troop:swordsman"]');
    await expect(barbarian.locator('.troop-count')).toHaveText('x12');
    await page.waitForFunction(() => !window.__game.scene.battleArtPending());
    await expect(page.locator('.cloud-veil')).toBeHidden();
    await barbarian.tap();
    const drop = await page.evaluate(() => {
      const { model, scene, game } = window.__game;
      for (let y = 2.5; y < 46; y++) {
        for (let x = 2.5; x < 46; x++) {
          if (model.deployBlocked(x, y)) continue;
          const p = scene.screenFor(x, y);
          if (document.elementFromPoint(p.x, p.y) === game.canvas) return { x: p.x, y: p.y };
        }
      }
      throw new Error('No visible legal deployment tile');
    });
    await page.touchscreen.tap(drop.x, drop.y);
    await expect(barbarian.locator('.troop-count')).toHaveText('x11');
  });
}

test('an empty roster explains how to edit and Close returns to the Home roster', async ({ page }) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await page.goto('/?lazyart');
  await expect(page.locator('#loading')).toBeHidden({ timeout: 45000 });
  await page.locator('[data-action="skip-tutorial"]').tap();
  await page.locator('.train-add').tap();
  await page.locator('[data-action="clear-army"]').tap();
  await page.locator('[data-action="close-drawer"]').tap();
  await page.getByRole('button', { name: 'Current army roster' }).tap();
  const opener = page.locator('.home-overview');
  await opener.tap();
  const overview = page.getByRole('dialog', { name: 'Army', exact: true });
  await expect(overview.getByRole('button', { name: 'Edit Troops' })).toContainText('Tap to edit');
  await expect(overview.getByRole('button', { name: 'Attack!' })).toBeDisabled();
  await overview.getByRole('button', { name: 'Cookbook' }).tap();
  await page.getByRole('button', { name: 'Close dialog' }).tap();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(opener).toBeFocused();
});
