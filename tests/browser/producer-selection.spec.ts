import { expect, test, type Page } from '@playwright/test';

async function selectVillageProducer(page: Page, level = 16, charge = 0) {
  await page.clock.setFixedTime(Date.now());
  await page.goto('/?lazyart');
  await expect(page.locator('#loading')).toBeHidden({ timeout: 60000 });
  await page.locator('[data-action="skip-tutorial"]').tap();
  await page.evaluate(async ({ level, charge }) => {
    const { model, scene } = window.__game;
    const { makeBuilding } = await import('/src/game/model.ts');
    const mines = Array.from({ length: 7 }, (_, i) => makeBuilding(10 + i, 'goldmine', 8 + i * 4, 12, level));
    if (charge) mines[0].supercharge = charge;
    model.state.buildings = [makeBuilding(1, 'townhall', 20, 18, charge ? 18 : 14),
      makeBuilding(2, 'builder', 16, 20), ...mines, makeBuilding(20, 'collector', 21, 26, 5),
      makeBuilding(21, 'darkdrill', 16, 26, 1)];
    model.state.nextId = 22;
    model.state.obstacles = [];
    model.state.gold = model.state.elixir = 500000;
    model.state.gems = 100;
    model.changed();
    scene.sync();
  }, { level, charge });
  await select(page, 10);
}
async function select(page: Page, id: number) {
  await page.keyboard.press('b');
  await page.locator(`[data-action="select-building:${id}"]`).tap();
}

test.use({ hasTouch: true, isMobile: true });

test('a seven-mine village shows the four original actions and reopens with the paid boost active', async ({ page }) => {
  await page.setViewportSize({ width: 852, height: 393 });
  await selectVillageProducer(page);
  const menu = page.getByRole('region', { name: 'Selected Gold Mine' });
  const commands = menu.locator('.cannon-commands > button');
  await expect(commands).toHaveCount(4);
  await expect(commands.nth(0)).toHaveAccessibleName('Info');
  await expect(commands.nth(1)).toHaveAccessibleName('Boost, 11 gems');
  await expect(commands.nth(2)).toHaveAccessibleName('Boost All, 77 gems');
  await expect(commands.nth(3)).toHaveAccessibleName('Collect');
  await expect.poll(() => page.evaluate(() => window.__game.scene.selectedNameplateText)).toBe('Gold Mine\nLevel 16');
  const boxes = await commands.evaluateAll(elements => elements.map(el => {
    const b = el.getBoundingClientRect(); return { x: b.x, y: b.y, width: b.width, height: b.height };
  }));
  for (let i = 1; i < boxes.length; i++) {
    expect(boxes[i].y).toBeCloseTo(boxes[0].y);
    expect((boxes[i].x - boxes[i-1].x) / boxes[i].width).toBeCloseTo(1.12, 1);
  }
  const all = commands.nth(2);
  await all.tap();
  const dialog = page.getByRole('dialog', { name: 'Boost Production!' });
  await expect(dialog).toContainText('Double the production of all 7 collectors of this type for 1d?');
  await dialog.getByRole('button', { name: 'Close' }).tap();
  await expect(all).toBeFocused();
  await expect(page.locator('[data-resource="gems"]').first()).toHaveText('100');
  await all.tap();
  await dialog.getByRole('button', { name: 'Boost All for 77 gems' }).tap();
  await expect(menu.locator('.producer-time-left')).toContainText('Boost left:');
  await expect(page.locator('[data-resource="gems"]').first()).toHaveText('23');
  await page.reload();
  await expect(page.locator('#loading')).toBeHidden({ timeout: 60000 });
  await select(page, 16);
  await expect(page.locator('.producer-time-left b')).toHaveText(/\d/);
  await select(page, 20);
  await expect(page.getByRole('button', { name: 'Boost, 4 gems' })).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.__game.scene.selectedNameplateText)).toBe('Elixir Collector\nLevel 5');
});

test('a short gem balance leaves a Drill boost unpaid and a reviewed producer upgrade can be canceled', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await selectVillageProducer(page);
  await page.evaluate(() => { window.__game.model.state.gems = 3; window.__game.model.changed(); });
  await select(page, 21);
  await page.getByRole('button', { name: 'Boost, 7 gems' }).tap();
  const dialog = page.getByRole('dialog', { name: 'Boost Production!' });
  await expect(dialog).toContainText('Double the dark elixir production for 1d?');
  await expect(dialog.getByRole('button', { name: 'Boost for 7 gems' })).toBeDisabled();
  await page.keyboard.press('Escape');
  const upgrade = page.locator('[data-action="upgrade:21"]');
  await upgrade.tap();
  const review = page.getByRole('dialog', { name: 'Upgrade to level 2?' });
  await expect(review).toContainText('Production per hour');
  await expect(review).toContainText('Capacity');
  await page.keyboard.press('Escape');
  await expect(upgrade).toBeFocused();
  await expect(page.locator('[data-resource="gems"]').first()).toHaveText('3');
  expect(await page.evaluate(() => window.__game.model.busy)).toBe(0);
  await upgrade.tap();
  await review.locator('[data-action="producer-upgrade-commit:21,1"]').tap();
  expect(await page.evaluate(() => window.__game.model.busy)).toBe(1);
});

test('a charged mine displays earned and remaining bolts and keeps the update notice clear of selection', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await selectVillageProducer(page, 17, 2);
  const marks = page.locator('.producer-charge-marks');
  await expect(marks.locator('img[src$="charge-on.webp"]')).toHaveCount(2);
  await expect(marks.locator('img[src$="charge-off.webp"]')).toHaveCount(1);
  await page.evaluate(() => {
    const button = document.createElement('button');
    button.id = 'update-ready'; button.textContent = 'Update ready · Reload'; document.body.append(button);
  });
  await expect(page.locator('#update-ready')).toBeHidden();
  await expect(page.getByRole('button', { name: /Supercharge Gold Mine/ })).toBeVisible();
  const all = page.getByRole('button', { name: 'Boost All, 77 gems' });
  await all.tap();
  await page.keyboard.press('Escape');
  await expect(all).toBeFocused();
  await page.getByLabel('More Gold Mine actions').tap();
  await page.getByRole('button', { name: 'Close building' }).tap();
  await expect(marks).toHaveCount(0);
  await expect(page.locator('#update-ready')).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.__game.scene.selectedNameplateText)).toBe('');
});
