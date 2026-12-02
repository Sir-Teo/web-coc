import { expect, test, type Page } from '@playwright/test';

test.use({ hasTouch: true, isMobile: true });

async function village(page: Page, geared: boolean) {
  await page.goto('/?lazyart');
  await expect(page.locator('#loading')).toBeHidden({ timeout: 60000 });
  await page.locator('[data-action="skip-tutorial"]').tap();
  await page.evaluate(async geared => {
    const { model, scene } = window.__game;
    const { makeBuilding } = await import('/src/game/model.ts');
    const tower = makeBuilding(3, 'archertower', 22, 25, 11);
    if (geared) tower.geared = true;
    model.state.buildings = [makeBuilding(1, 'townhall', 15, 15, 14),
      makeBuilding(2, 'builder', 13, 22), tower, makeBuilding(4, 'goldstorage', 19, 19, 15)];
    model.state.obstacles = [];
    model.state.gold = 3500000;
    model.state.nextId = 5;
    model.changed();
    scene.sync();
  }, geared);
  await page.keyboard.press('b');
  await page.locator('[data-action="select-building:3"]').tap();
}

for (const [width, height] of [[852, 393], [390, 844]]) {
  test(`selecting and inspecting the geared Archer Tower at ${width}×${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await village(page, true);
    const row = page.getByRole('region', { name: 'Selected Archer Tower' });
    const buttons = row.locator('.cannon-commands button');
    await expect(buttons).toHaveCount(3);
    await expect(buttons.nth(0)).toHaveAccessibleName('Info');
    await expect(buttons.nth(1)).toHaveAccessibleName(/Upgrade Archer Tower/);
    for (const fast of [true, false]) {
      const name = fast ? 'Fast Attack' : 'Long Range';
      const mode = fast ? 'fast' : 'long';
      const toggle = buttons.nth(2);
      await expect(toggle).toHaveAccessibleName(new RegExp(name + ' mode'));
      await expect(toggle).toHaveCSS('background-image', new RegExp('archer-tower-mode-' + mode));
      const rim = await page.evaluate(() => {
        const { scene } = window.__game;
        const sprite = scene.children.list.find(child => 'texture' in child &&
          (child as Phaser.GameObjects.Image).texture.key === 'home-defense-range') as Phaser.GameObjects.Image;
        return sprite && sprite.visible ? [sprite.displayWidth, sprite.displayHeight] : [];
      });
      const range = fast ? 8 : 10;
      expect(rim[0]).toBeCloseTo(range * 64 * Math.SQRT2);
      expect(rim[1]).toBeCloseTo(range * 48 * Math.SQRT2);
      await buttons.nth(0).tap();
      const dialog = page.getByRole('dialog', { name: 'Archer Tower Level 11' });
      await expect(dialog.getByRole('img', { name: new RegExp(name) })).toBeVisible();
      await expect(dialog.locator('.ci-tiles dt')).toHaveText(['Hitpoints:', 'Damage per second:', 'Range:', 'Damage type:', 'Targets:']);
      await expect(dialog.locator('.ci-tiles')).toContainText(fast ? '8 Tiles' : '10 Tiles');
      const field = dialog.locator('.at-field');
      await expect(field).toHaveAttribute('data-scenario', fast ? 'AirAndGroundDefense' : 'AirAndGroundDefense4');
      await expect(field.locator('.at-platform').first()).toHaveCSS('background-image', new RegExp('11-' + mode + '\\.webp'));
      await expect(field.locator('.at-air')).toHaveAttribute('data-tile', fast ? '29,29' : '31,31');
      await expect(field.locator('.at-air')).toHaveCSS('--deploy', fast ? '5500ms' : '4500ms');
      await dialog.getByRole('button', { name: 'Archer Tower details' }).tap();
      await expect(dialog.getByRole('row', { name: /Attack speed/ })).toContainText(fast ? '0.25s' : '0.5s');
      await expect(dialog).toContainText(name + ' mode');
      await dialog.getByRole('button', { name: 'Close dialog' }).tap();
      await expect(buttons.nth(0)).toBeFocused();
      if (fast) {
        await toggle.tap();
        await expect(toggle).toBeFocused();
      }
    }
    await page.reload();
    await expect(page.locator('#loading')).toBeHidden({ timeout: 60000 });
    await page.keyboard.press('b');
    await page.locator('[data-action="select-building:3"]').tap();
    await expect(row.getByRole('button', { name: 'Long Range mode. Switch to Fast Attack' })).toBeVisible();
  });
}

test('the Gear Up review uses the lowered platform and commissions the Master Builder', async ({ page }) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await village(page, false);
  const gear = page.locator('[data-action="gear-up:3"]');
  await gear.tap();
  const review = page.getByRole('dialog', { name: 'Gear Up Building?' });
  await expect(review.getByRole('img', { name: 'Geared level 11 Archer Tower' })).toHaveAttribute('src', /11-fast.webp$/);
  await expect(review).toContainText('7d');
  await review.getByRole('button', { name: 'Close dialog' }).tap();
  await expect(gear).toBeFocused();
  await gear.tap();
  await review.getByRole('button', { name: 'Gear Up Archer Tower for 3,000,000 gold' }).tap();
  await expect(page.getByRole('button', { name: /Finish Archer Tower now with gems/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /mode. Switch/ })).toHaveCount(0);
  expect(await page.evaluate(() => window.__game.model.state.gold)).toBe(500000);
});
