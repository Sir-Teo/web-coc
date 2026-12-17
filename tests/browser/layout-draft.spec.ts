import { test, expect, type Page } from '@playwright/test';
import { openVillage } from './open-village';

test.use({ viewport: { width: 844, height: 390 }, hasTouch: true, reducedMotion: 'reduce' });
const action = (page: Page, id: string) => page.locator(`[data-action="${id}"]`);
const positions = (page: Page) =>
  page.evaluate(() => window.__game.model.state.buildings.map((b) => [b.id, b.x, b.y]));
test.beforeEach(async ({ page }) => {
  await openVillage(page, 'tap');
  await page.evaluate(() => {
    const m = window.__game.model;
    m.state.obstacles = [];
    m.state.decorations = [];
    m.changed();
  });
  await action(page, 'edit').tap();
  await action(page, 'layouts').tap();
  await action(page, 'layout-save:0').tap();
  await action(page, 'layout-copy:0').tap();
  await action(page, 'layout-target:1').tap();
});
test('Finish later preserves a cleared slot through reload and cannot activate it', async ({
  page,
}) => {
  const home = await positions(page);
  const tap = (id: string) => action(page, id).tap();
  await tap('layout-edit:1');
  await expect(page.locator('#editor-heading')).toContainText('Layout 2');
  await tap('edit-remove-all');
  await tap('edit-collect-confirm');
  await expect(action(page, 'edit-done')).toHaveText('Finish later');
  await expect(action(page, 'edit-done')).toBeInViewport({ ratio: 0.99 });
  const tray = page.locator('.editor-cards');
  const start = await tray.evaluate((el) => el.scrollLeft);
  await tap('edit-scroll:right');
  await expect.poll(() => tray.evaluate((el) => el.scrollLeft)).toBeGreaterThan(start);
  await tap('edit-scroll:left');
  await page.screenshot({
    path: 'output/menu-evidence/layouts/finish-later.png',
    animations: 'disabled',
  });
  for (const [width, height] of [
    [320, 480],
    [390, 844],
    [640, 320],
    [844, 390],
  ]) {
    await page.setViewportSize({ width, height });
    await expect(action(page, 'edit-done')).toBeInViewport({ ratio: 0.99 });
    const save = (await action(page, 'edit-done').boundingBox())!;
    const inventory = (await page.locator('.editor-tray').boundingBox())!;
    await page.screenshot({
      path: `output/menu-evidence/layouts/draft-${width}.png`,
      animations: 'disabled',
    });
    expect(save.y + save.height <= inventory.y || inventory.x + inventory.width <= save.x).toBe(
      true,
    );
    expect((await tray.boundingBox())!.width).toBeGreaterThanOrEqual(52);
  }
  await tap('edit-done');
  await expect(page.locator('#modal-title')).toHaveText('Save Changes');
  await expect(page.locator('.modal-body')).toContainText('active village stays in place');
  await page.screenshot({
    path: 'output/menu-evidence/layouts/confirm-draft.png',
    animations: 'disabled',
  });
  await page.locator('.decision-no').tap();
  await expect(page.locator('.editor-tray')).toBeVisible();
  await tap('edit-done');
  await tap('edit-save-confirm');
  const second = page.locator('[data-layout-slot="1"]');
  await expect(second).toHaveAttribute('data-layout-state', 'unfinished');
  await expect(second).toContainText(`${home.length} in inventory`);
  for (const verb of ['load', 'copy', 'share'])
    await expect(action(page, `layout-${verb}:1`)).toBeDisabled();
  expect(await positions(page)).toEqual(home);
  await page.screenshot({
    path: 'output/menu-evidence/layouts/unfinished.png',
    animations: 'disabled',
  });
  await page.reload();
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await tap('edit');
  await tap('layouts');
  await tap('layout-select:1');
  await tap('layout-edit:1');
  await expect(page.locator('.editor-tray')).toBeVisible();
  expect(await page.evaluate(() => window.__game.model.editorInventory.length)).toBe(home.length);
  await tap('edit-discard');
  await tap('edit-discard-confirm');
  await expect(second).toHaveAttribute('data-layout-state', 'unfinished');
  expect(await positions(page)).toEqual(home);
});

test('saving an inactive slot keeps home in place until Set as active', async ({ page }) => {
  const home = await positions(page);
  const tap = (id: string) => action(page, id).tap();
  await tap('layout-edit:1');
  await tap('edit-move-all');
  await tap('shift-village:se');
  await tap('shift-confirm');
  const moved = await positions(page);
  expect(moved).not.toEqual(home);
  await tap('edit-done');
  await expect(page.locator('.modal-body')).toContainText('Save Layout 2');
  await tap('edit-save-confirm');
  await expect(action(page, 'layout-select:1')).toHaveAttribute('aria-pressed', 'true');
  expect(await positions(page)).toEqual(home);
  await tap('layout-load:1');
  expect(await positions(page)).toEqual(moved);
  await expect(action(page, 'layout-select:1')).toContainText('Active layout');
  await tap('layout-edit:1');
  await tap('edit-remove-all');
  await tap('edit-collect-confirm');
  await expect(action(page, 'edit-done')).toBeDisabled();
  await expect(action(page, 'edit-done')).toHaveAttribute('title', /active layout/);
  await tap('edit-discard');
  await tap('edit-discard-confirm');
  expect(await positions(page)).toEqual(moved);
});
