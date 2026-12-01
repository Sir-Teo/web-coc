import { expect, test, type Page } from '@playwright/test';
import { useDevelopedVillage } from './developed-village';

test.use({ isMobile: true, hasTouch: true, viewport: { width: 903, height: 498 } });
test.beforeEach(async ({ page }) => {
  await page.goto('/?lazyart');
  await expect(page.locator('#loading')).toBeHidden({ timeout: 45000 });
  await useDevelopedVillage(page);
  await page.locator('[data-action="skip-tutorial"]').tap();
  await page.locator('.train-add').tap();
  await page.getByRole('button', { name: 'Saved Recipes' }).tap();
});
async function saveCurrent(page: Page, slot: number, name: string) {
  await page.getByRole('button', { name: 'My Army', exact: true }).tap();
  await page.getByRole('button', { name: 'Save current army to a recipe slot' }).tap();
  const row = page.locator(`[data-preset-slot="${slot}"]`);
  await row.getByRole('button', { name: 'Save Army' }).tap();
  const title = row.getByRole('textbox', { name: 'Army name' });
  await title.fill(name);
  await title.press('Tab');
}
for (const [width, height] of [[903,498], [568,320], [390,844]]) {
  test(`editing a saved army is independent of the active army at ${width} × ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const row = page.locator('[data-preset-slot="0"]');
    await saveCurrent(page, 0, 'First raid');
    await expect(row.getByRole('button', { name: 'Edit', exact: true })).toBeVisible();
    const box = (await row.boundingBox())!;
    if (width > height) expect(Math.abs(box.height - box.width * 238 / 1238)).toBeLessThan(1);
    const live = () => page.evaluate(() => window.__game.model.state.army.swordsman);
    const saved = () => page.evaluate(() => window.__game.model.state.armyPresets?.[0]?.army.swordsman);
    const initial = await live();
    const edit = row.getByRole('button', { name: 'Edit', exact: true });
    for (const keep of [false, true]) {
      await edit.tap();
      const editor = page.getByRole('dialog', { name: 'Editing recipe First raid' });
      await expect(editor.getByRole('heading')).toBeFocused();
      await editor.getByRole('button', { name: 'Edit Troops' }).tap();
      const picker = page.getByRole('dialog', { name: 'Troops', exact: true });
      await picker.getByRole('button', { name: 'Add one Barbarian', exact: true }).tap();
      await expect(picker.locator('[data-picker-unit="swordsman"] .picker-count')).toHaveText('×' + (initial + 1));
      await picker.getByRole('button', { name: 'About Barbarian', exact: true }).tap();
      await page.getByRole('button', { name: 'Close dialog' }).tap();
      await expect(picker.getByRole('button', { name: 'About Barbarian', exact: true })).toBeFocused();
      await picker.getByRole('button', { name: 'Close picker' }).tap();
      await editor.getByRole('button', { name: keep ? 'Save' : 'Back to Saved Recipes', exact: true }).tap();
      await expect(edit).toBeFocused();
      expect(await saved()).toBe(initial + Number(keep));
      expect(await live()).toBe(initial);
    }
    await page.reload();
    await expect(page.locator('#loading')).toBeHidden({ timeout: 45000 });
    await page.locator('.train-add').tap();
    await page.getByRole('button', { name: 'Saved Recipes' }).tap();
    await row.getByRole('button', { name: 'Use', exact: true }).tap();
    await expect.poll(live).toBe(initial + 1);
  });
}

test('renaming, reordering and deleting a recipe retain its composition and support undo', async ({ page }) => {
  const row = (i: number) => page.locator(`[data-preset-slot="${i}"]`);
  const title = (i: number) => row(i).getByRole('textbox', { name: 'Army name' });
  await saveCurrent(page, 0, 'Alpha');
  await saveCurrent(page, 1, 'Bravo');
  await title(0).fill('March');
  await title(0).press('Tab');
  await expect(row(0).getByRole('button', { name: 'Reorder March' })).toBeVisible();
  const grip = row(0).locator('.recipe-grip');
  const a = (await grip.boundingBox())!, b = (await row(1).boundingBox())!;
  const touch = await page.context().newCDPSession(page);
  const points = { x: a.x + a.width/2, y: a.y + a.height/2, id: 1 };
  await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [points] });
  await expect(row(0)).toHaveClass(/recipe-lifted/);
  await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ ...points, y: b.y + b.height/2 }] });
  await expect(row(1)).toHaveClass(/recipe-drop/);
  await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await expect(title(1)).toHaveValue('March');
  await expect(title(0)).toHaveValue('Bravo');
  await expect(row(1).locator('.recipe-grip')).toBeFocused();
  await row(1).locator('.recipe-grip').press('ArrowUp');
  await expect(title(0)).toHaveValue('March');
  const trash = row(0).getByRole('button', { name: 'Delete March' });
  await trash.tap();
  const confirm = page.getByRole('dialog', { name: 'Delete recipe?' });
  await expect(confirm.getByRole('button', { name: 'Cancel' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(trash).toBeFocused();
  await trash.tap();
  await confirm.getByRole('button', { name: 'Delete', exact: true }).tap();
  await expect(row(0).getByRole('button', { name: 'Create New' })).toBeFocused();
  await row(0).getByRole('button', { name: 'Undo' }).tap();
  await expect(title(0)).toHaveValue('March');
  await expect(title(1)).toHaveValue('Bravo');
  expect(await page.evaluate(() => window.__game.model.state.armyPresets?.[0]?.army.swordsman)).toBe(12);
});

test('Create New starts a separate empty recipe and cancel leaves its slot empty', async ({ page }) => {
  const row = page.locator('[data-preset-slot="1"]');
  const create = row.getByRole('button', { name: 'Create New' });
  const box = (await row.boundingBox())!;
  expect(Math.abs(box.height - box.width * 148 / 1238)).toBeLessThan(1);
  for (const save of [false, true]) {
    await create.tap();
    const draft = page.getByRole('dialog', { name: 'Editing recipe Army 2' });
    await expect(draft.getByRole('button', { name: 'Edit Troops' })).toContainText('Tap to edit');
    await draft.getByRole('button', { name: 'Edit Troops' }).tap();
    await draft.getByRole('button', { name: 'Add one Barbarian', exact: true }).tap();
    await draft.getByRole('button', { name: 'Close picker' }).tap();
    await draft.getByRole('button', { name: save ? 'Save' : 'Back to Saved Recipes', exact: true }).tap();
    if (!save) await expect(create).toBeFocused();
  }
  await expect(row.getByRole('button', { name: 'Edit', exact: true })).toBeFocused();
  expect(await page.evaluate(() => [window.__game.model.state.army.swordsman, window.__game.model.state.armyPresets![1]!.army.swordsman])).toEqual([12, 1]);
});

test('Share opens the copyable link on the main recipe list when device sharing is unavailable', async ({ page }) => {
  await saveCurrent(page, 0, 'Raid copy');
  await expect(page.locator('#army-code')).toHaveCount(0);
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true });
  });
  await page.locator('[data-preset-slot="0"]').getByRole('button', { name: 'Share' }).tap();
  const field = page.getByRole('textbox', { name: 'Army link' });
  await expect(field).toBeFocused();
  await expect(field).toHaveValue(/#army=1\./);
  await expect(page.locator('.army-import-preview h4')).toHaveText('Raid copy');
});
